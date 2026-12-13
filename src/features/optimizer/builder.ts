import { evaluateBuild, itemMathStatus } from "../../engine";
import type { Build, ItemPick, Mysterium } from "../../engine";
import type { GameData } from "../../data/schema";
import { metricValues } from "../planner/candidates";
import type { PlannerState } from "../planner/state";
import type { TormentPick } from "./model";
import { prophecySlots, rankProphecies, withProphecies, type ProphecyChoice } from "./prophecies";
import {
  bestWeapon, defaultPools, finiteOrZero, gains, GEAR_KINDS, GEAR_SLOTS, searchPick, withRingFrom,
  type Found, type SearchGearSlot, type SearchOptions, type SearchSpec,
} from "./search";
import { backupAllowed, DASH_RINGS, STYLE_DISTANCE_M, styleBeads, type PlayStyle } from "./styles";

// The builder (design 6.2–6.6 and 6.10): the best build around the weapons the player chose, for the player's
// attributes, Gnosis, Mysterium and planner settings. It runs the general search on a spec of the player's limits
// (plan decisions 2–5):
// - the Main, a chosen Backup and a chosen Demonic stay; an empty Backup and Demonic are filled after the gear, and
//   the gear and beads are then searched once more with every weapon fixed;
// - items outside the math stay where they are: their gear slots are left out of the search, and their beads are
//   locked in the first rosary slots;
// - only beads in the math whose requirements the attributes meet go in;
// - the player's item keeps its Mysterium in its slot, and any other item gets Mysterium III;
// - the current gear and beads stay unless the search finds a better build (plan decision 3).
// With a playstyle (not "any") the builder also follows its rules: the style's beads are locked first (a bead the
// attributes cannot carry, or one with no rosary slot left, is left out with a note), an empty Backup is one the style
// allows, a Hit and run build wears a dash ring, the proposal always takes the search's result, and it measures at the
// player's distance or else the style's. "Any" is exactly as described above.
// The Prophecies are then ranked on the proposed build. Pure: the game data comes in as a parameter, so the builder
// also runs in the optimizer worker.

/**
 * `notes` say which rules of the playstyle the builder could not meet; `placedStyleBeads` are the style's beads that
 * hold a rosary slot in the proposal, in their order. Both are empty for "any".
 */
export type BuilderProposal = { state: PlannerState; prophecies: ProphecyChoice[]; notes: string[]; placedStyleBeads: string[] };

const MYSTERIUM_III: Mysterium = 3;

const inMath = (data: GameData, kind: "bead" | "spell" | "magicalItem", slug: string) =>
  itemMathStatus(data, kind, slug) !== "not-in-math";

/** Whether the attributes meet every requirement of the bead, as the engine counts them (a non-finite one as 0). */
function requirementsMet(slug: string, attributes: Build["attributes"], data: GameData): boolean {
  const bead = data.beads.find((b) => b.slug === slug);
  return bead !== undefined && bead.requirements.every((r) => finiteOrZero(attributes[r.attribute]) >= r.value);
}

const beadName = (slug: string, data: GameData) => data.beads.find((b) => b.slug === slug)?.name ?? slug;

/** "Blood 20", "Blood 20 and Arsenal 40", "Flesh 20, Blood 30 and Arsenal 40". */
function requirementsText(slug: string, data: GameData): string {
  const parts = (data.beads.find((b) => b.slug === slug)?.requirements ?? []).map((r) => `${r.attribute} ${r.value}`);
  return parts.length < 3 ? parts.join(" and ") : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

/**
 * The beads a playstyle locks, in order: the style's beads whose requirements are met (the scenario may ignore them),
 * then the player's beads outside the math that hold a slot, as many as the rosary holds. A bead that is not met or
 * finds no slot gets a note; a player's bead with no slot is unslotted, as one that never held a slot is. `placed` are
 * the style's beads among the locked ones: the search puts the locked beads first, so they hold the rosary slots.
 */
function styleLocks(
  state: PlannerState, data: GameData, style: PlayStyle, rosarySlots: number, outside: { locked: string[]; unslotted: string[] },
): { locked: string[]; unslotted: string[]; notes: string[]; placed: string[] } {
  const { build, scenario } = state;
  const notes: string[] = [];
  const met: string[] = [];
  for (const slug of styleBeads(style, [build.weapons.main?.slug ?? null, build.weapons.backup?.slug ?? null], data)) {
    if (scenario.ignoreAttributes || requirementsMet(slug, build.attributes, data)) met.push(slug);
    else notes.push(`${beadName(slug, data)} needs ${requirementsText(slug, data)}.`);
  }
  const wanted = [...new Set([...met, ...outside.locked])];
  const locked = wanted.slice(0, rosarySlots);
  const dropped = wanted.slice(rosarySlots);
  for (const slug of dropped) notes.push(`No rosary slot left for ${beadName(slug, data)}.`);
  return {
    locked,
    unslotted: [...outside.unslotted, ...dropped.filter((slug) => outside.locked.includes(slug))],
    notes,
    placed: met.filter((slug) => locked.includes(slug)),
  };
}

/**
 * The player's beads outside the math, split by whether they hold a rosary slot now. The slots go as the engine gives
 * them (src/engine/resolve.ts, "Beads"): a bead counts when it is known, not a duplicate, and its requirements are met
 * by the attributes (unless the scenario ignores them); the first `rosarySlots` such beads hold the slots and the rest
 * get "tooManyBeads". Only a bead outside the math that holds a slot is locked; one that does not stays on the list
 * after the builder's beads (plan decision 12).
 */
function beadsOutsideMath(state: PlannerState, data: GameData, rosarySlots: number): { locked: string[]; unslotted: string[] } {
  const { build, scenario } = state;
  const locked: string[] = [];
  const unslotted: string[] = [];
  const seen = new Set<string>();
  let counted = 0;
  for (const slug of build.beads) {
    if (seen.has(slug)) continue;
    seen.add(slug);
    const outside = !inMath(data, "bead", slug);
    const known = data.beads.some((b) => b.slug === slug);
    if (known && (scenario.ignoreAttributes || requirementsMet(slug, build.attributes, data))) {
      if (counted++ < rosarySlots) { if (outside) locked.push(slug); continue; }
    }
    if (outside) unslotted.push(slug);
  }
  return { locked, unslotted };
}

/** Plan decision 2: the player's item in this slot keeps its Mysterium; any other item gets Mysterium III. */
function withMysterium(players: ItemPick | null, slug: string | null): ItemPick | null {
  if (slug === null) return null;
  return { slug, mysterium: players?.slug === slug ? players.mysterium : MYSTERIUM_III };
}

/** The player's pick: the weapons, the gear and the beads as they are now. */
function currentPick(build: Build, main: string): TormentPick {
  return {
    main, backup: build.weapons.backup?.slug ?? null, demonic: build.weapons.demonic,
    lightSpell: build.lightSpell?.slug ?? null, heavySpell: build.heavySpell?.slug ?? null,
    relic: build.relic?.slug ?? null, fetish: build.fetish?.slug ?? null, ring: build.ring?.slug ?? null,
    beads: [...build.beads],
  };
}

/**
 * The player's state with the pick in it, by the Mysterium rule; the rest (scenario, attributes, Gnosis, melee,
 * incense, Arcana and Prophecies) as it is. The gear slots outside the search keep the player's items, and the beads
 * are the pick's, then the player's beads outside the math that have no slot.
 */
function stateFor(
  state: PlannerState, gearSlots: readonly SearchGearSlot[], unslotted: readonly string[], pick: TormentPick,
): PlannerState {
  const { build } = state;
  const gear = (slot: SearchGearSlot) =>
    (gearSlots.includes(slot) ? withMysterium(build[slot], pick[slot]) : build[slot]);
  return {
    ...state,
    build: {
      ...build,
      weapons: {
        main: withMysterium(build.weapons.main, pick.main),
        backup: withMysterium(build.weapons.backup, pick.backup),
        demonic: pick.demonic,
      },
      lightSpell: gear("lightSpell"), heavySpell: gear("heavySpell"),
      relic: gear("relic"), fetish: gear("fetish"), ring: gear("ring"),
      beads: [...pick.beads, ...unslotted.filter((slug) => !pick.beads.includes(slug))],
    },
  };
}

/**
 * The builder's spec (plan decisions 2, 4 and 5): scored by `metricValues`; the rosary of the player's Gnosis; the
 * player's beads outside the math that hold a slot locked, in their order; the gear slots that are empty or hold an item in the math;
 * the beads in the math whose requirements the player's attributes meet.
 */
function builderSpec(
  state: PlannerState, data: GameData, options: SearchOptions, style: PlayStyle = "any",
): { spec: SearchSpec; notes: string[]; placed: string[] } {
  const { build } = state;
  const hitAndRun = style === "hitAndRun";
  // A Hit and run build keeps a dash ring of the player's as it is, and otherwise changes the ring, whatever it is now.
  const dashRing = build.ring !== null && DASH_RINGS.includes(build.ring.slug);
  const gearSlots = GEAR_SLOTS.filter((slot) => {
    const item = build[slot];
    if (slot === "ring" && hitAndRun) return !dashRing;
    return item === null || inMath(data, GEAR_KINDS[slot], item.slug);
  });
  const pools = options.pools ?? defaultPools(data);
  const rosarySlots = data.gnosis.find((g) => g.level === build.gnosis)?.rosarySlots ?? 1;
  const outside = beadsOutsideMath(state, data, rosarySlots);
  const { locked, unslotted, notes, placed } = style === "any"
    ? { ...outside, notes: [], placed: [] }
    : styleLocks(state, data, style, rosarySlots, outside);
  const spec: SearchSpec = {
    data,
    evaluate: options.evaluate ?? evaluateBuild,
    pools: {
      ...pools,
      beads: pools.beads.filter((slug) => requirementsMet(slug, build.attributes, data)),
      rings: hitAndRun ? [...DASH_RINGS] : pools.rings,
    },
    stateOf: (pick) => stateFor(state, gearSlots, unslotted, pick),
    scoreOf: metricValues,
    locked,
    rosarySlots,
    gearSlots,
  };
  return { spec, notes, placed };
}

/**
 * Plan decision 4, as the Torment search does it: an empty Backup gets the standard weapon other than the Main with
 * the best Backup sustained DPS (at Mysterium III, by the spec's state), then an empty Demonic the demonic weapon with
 * the best damage per load.
 */
function withEmptyWeaponsFilled(spec: SearchSpec, pick: TormentPick, styled = false): TormentPick {
  // With a playstyle, a Backup that costs stamina needs its bead in the build.
  const backups = spec.pools.backups
    .filter((slug) => slug !== pick.main && (!styled || backupAllowed(slug, pick.beads, spec.data)));
  const withBackup = pick.backup !== null
    ? pick
    : bestWeapon(spec, backups, (backup) => ({ ...pick, backup }), (r) => r.backup?.sustainedDps)?.pick ?? pick;
  if (withBackup.demonic !== null) return withBackup;
  const demonic = bestWeapon(
    spec, spec.pools.demonics, (slug) => ({ ...withBackup, demonic: slug }), (r) => r.demonic?.ammoEconomy,
  );
  return demonic?.pick ?? withBackup;
}

/**
 * Plan decision 3: the pick with the gear and beads the search finds best for its weapons (starting from the pick
 * too) when they score better than `now`, the pick's own values; otherwise the pick as it is.
 */
function withBestGear(
  spec: SearchSpec, pick: TormentPick, now: readonly number[], attributes: Build["attributes"],
): TormentPick {
  const found = searchFrom(spec, pick, attributes);
  return gains(now, found.score) ? found.pick : pick;
}

/** The search's result for the pick's weapons, starting from the pick's items and beads. */
function searchFrom(spec: SearchSpec, pick: TormentPick, attributes: Build["attributes"]): Found {
  // The search's base is the pick's weapons and the items in the gear slots it leaves out.
  const base: TormentPick = { ...pick, beads: [] };
  for (const slot of spec.gearSlots) base[slot] = null;
  // Its start is the pick less the beads in the math whose requirements the attributes do not meet.
  // A bead outside the math that is not locked has no slot; stateFor puts it back after the builder's beads.
  const usable = (slug: string) => inMath(spec.data, "bead", slug)
    ? requirementsMet(slug, attributes, spec.data)
    : spec.locked.includes(slug);
  return searchPick(spec, base, { ...pick, beads: pick.beads.filter(usable) });
}

/** One pass of the builder with a playstyle: the search's own result for the pick's weapons, a dash ring for Hit and run. */
function stylePass(
  state: PlannerState, data: GameData, options: SearchOptions, style: PlayStyle, pick: TormentPick,
): { spec: SearchSpec; notes: string[]; placed: string[]; pick: TormentPick } {
  const { spec, notes, placed } = builderSpec(state, data, options, style);
  const found = searchFrom(spec, pick, state.build.attributes);
  return { spec, notes, placed, pick: (style === "hitAndRun" ? withRingFrom(spec, found, DASH_RINGS) : found).pick };
}

/**
 * The builder with a playstyle: the search's result always counts, and a Backup the builder fills is searched again
 * with its own bead locked, for the style's beads depend on the weapons.
 */
function buildInStyle(state: PlannerState, data: GameData, options: SearchOptions, style: PlayStyle, main: string) {
  const first = stylePass(state, data, options, style, currentPick(state.build, main));
  const filled = withEmptyWeaponsFilled(first.spec, first.pick, true);
  if (filled.backup === first.pick.backup && filled.demonic === first.pick.demonic) return first;
  const { weapons } = state.build;
  const withWeapons: PlannerState = {
    ...state,
    build: { ...state.build, weapons: { ...weapons, backup: withMysterium(weapons.backup, filled.backup), demonic: filled.demonic } },
  };
  return stylePass(withWeapons, data, options, style, filled);
}

/**
 * The best build around the state's weapons (design 6.2–6.6 and 6.10); null without a Main weapon. With a playstyle
 * it follows the style's rules, reports in `notes` those it could not meet and in `placedStyleBeads` the style's beads
 * it placed.
 */
export function buildAround(
  state: PlannerState, data: GameData, options: SearchOptions & { style?: PlayStyle } = {},
): BuilderProposal | null {
  const { build } = state;
  if (build.weapons.main === null) return null;
  const style = options.style ?? "any";
  const main = build.weapons.main.slug;
  let spec: SearchSpec;
  let pick: TormentPick;
  let notes: string[];
  let placedStyleBeads: string[];
  if (style === "any") {
    ({ spec } = builderSpec(state, data, options));
    const valuesOf = (s: PlannerState) => metricValues(spec.evaluate(s.build, s.scenario, data)).map(finiteOrZero);
    const first = withBestGear(spec, currentPick(build, main), valuesOf(state), build.attributes);
    const filled = withEmptyWeaponsFilled(spec, first);
    // Once the builder has filled a weapon, that weapon's values break ties in the score, so the gear and beads are
    // searched once more with every weapon fixed, from the first pass's result. Without this pass, building again could
    // still change them.
    pick = filled.backup === first.backup && filled.demonic === first.demonic
      ? filled
      : withBestGear(spec, filled, valuesOf(spec.stateOf(filled)), build.attributes);
    notes = [];
    placedStyleBeads = [];
  } else {
    // The player's distance counts with a style; without one the style's own is used.
    const styled: PlannerState = {
      ...state, scenario: { ...state.scenario, distance: state.scenario.distance ?? STYLE_DISTANCE_M[style] },
    };
    ({ spec, pick, notes, placed: placedStyleBeads } = buildInStyle(styled, data, options, style, main));
  }
  const proposed = spec.stateOf(pick);
  // Below Gnosis IV there are no Prophecy slots, so the builder chooses no Prophecies (design 6.10) and leaves the
  // player's as they are. From Gnosis IV on, the Prophecies it ranks replace the player's (owner choice 11).
  if (prophecySlots(build.gnosis, data) === 0) return { state: proposed, prophecies: [], notes, placedStyleBeads };
  const prophecies = rankProphecies(proposed, data, spec.evaluate);
  return { state: withProphecies(proposed, prophecies), prophecies, notes, placedStyleBeads };
}

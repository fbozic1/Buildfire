import { evaluateBuild, itemMathStatus } from "../../engine";
import type { Build, ItemPick, Mysterium } from "../../engine";
import type { GameData } from "../../data/schema";
import { metricValues } from "../planner/candidates";
import type { PlannerState } from "../planner/state";
import type { TormentPick } from "./model";
import { prophecySlots, rankProphecies, withProphecies, type ProphecyChoice } from "./prophecies";
import {
  bestWeapon, defaultPools, finiteOrZero, gains, GEAR_KINDS, GEAR_SLOTS, searchPick,
  type SearchGearSlot, type SearchOptions, type SearchSpec,
} from "./search";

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
// The Prophecies are then ranked on the proposed build. Pure: the game data comes in as a parameter, so the builder
// also runs in the optimizer worker.

export type BuilderProposal = { state: PlannerState; prophecies: ProphecyChoice[] };

const MYSTERIUM_III: Mysterium = 3;

const inMath = (data: GameData, kind: "bead" | "spell" | "magicalItem", slug: string) =>
  itemMathStatus(data, kind, slug) !== "not-in-math";

/** Whether the attributes meet every requirement of the bead, as the engine counts them (a non-finite one as 0). */
function requirementsMet(slug: string, attributes: Build["attributes"], data: GameData): boolean {
  const bead = data.beads.find((b) => b.slug === slug);
  return bead !== undefined && bead.requirements.every((r) => finiteOrZero(attributes[r.attribute]) >= r.value);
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
function builderSpec(state: PlannerState, data: GameData, options: SearchOptions): SearchSpec {
  const { build } = state;
  const gearSlots = GEAR_SLOTS.filter((slot) => {
    const item = build[slot];
    return item === null || inMath(data, GEAR_KINDS[slot], item.slug);
  });
  const pools = options.pools ?? defaultPools(data);
  const rosarySlots = data.gnosis.find((g) => g.level === build.gnosis)?.rosarySlots ?? 1;
  const { locked, unslotted } = beadsOutsideMath(state, data, rosarySlots);
  return {
    data,
    evaluate: options.evaluate ?? evaluateBuild,
    pools: { ...pools, beads: pools.beads.filter((slug) => requirementsMet(slug, build.attributes, data)) },
    stateOf: (pick) => stateFor(state, gearSlots, unslotted, pick),
    scoreOf: metricValues,
    locked,
    rosarySlots,
    gearSlots,
  };
}

/**
 * Plan decision 4, as the Torment search does it: an empty Backup gets the standard weapon other than the Main with
 * the best Backup sustained DPS (at Mysterium III, by the spec's state), then an empty Demonic the demonic weapon with
 * the best damage per load.
 */
function withEmptyWeaponsFilled(spec: SearchSpec, pick: TormentPick): TormentPick {
  const backups = spec.pools.backups.filter((slug) => slug !== pick.main);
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
  // The search's base is the pick's weapons and the items in the gear slots it leaves out.
  const base: TormentPick = { ...pick, beads: [] };
  for (const slot of spec.gearSlots) base[slot] = null;
  // Its start is the pick less the beads in the math whose requirements the attributes do not meet.
  // A bead outside the math that is not locked has no slot; stateFor puts it back after the builder's beads.
  const usable = (slug: string) => inMath(spec.data, "bead", slug)
    ? requirementsMet(slug, attributes, spec.data)
    : spec.locked.includes(slug);
  const found = searchPick(spec, base, { ...pick, beads: pick.beads.filter(usable) });
  return gains(now, found.score) ? found.pick : pick;
}

/** The best build around the state's weapons (design 6.2–6.6 and 6.10); null without a Main weapon. */
export function buildAround(state: PlannerState, data: GameData, options: SearchOptions = {}): BuilderProposal | null {
  const { build } = state;
  if (build.weapons.main === null) return null;
  const spec = builderSpec(state, data, options);
  const valuesOf = (s: PlannerState) => metricValues(spec.evaluate(s.build, s.scenario, data)).map(finiteOrZero);
  const first = withBestGear(spec, currentPick(build, build.weapons.main.slug), valuesOf(state), build.attributes);
  const filled = withEmptyWeaponsFilled(spec, first);
  // Once the builder has filled a weapon, that weapon's values break ties in the score, so the gear and beads are
  // searched once more with every weapon fixed, from the first pass's result. Without this pass, building again could
  // still change them.
  const pick = filled.backup === first.backup && filled.demonic === first.demonic
    ? filled
    : withBestGear(spec, filled, valuesOf(spec.stateOf(filled)), build.attributes);
  const proposed = spec.stateOf(pick);
  // Below Gnosis IV there are no Prophecy slots, so the builder chooses no Prophecies (design 6.10) and leaves the
  // player's as they are. From Gnosis IV on, the Prophecies it ranks replace the player's (owner choice 11).
  if (prophecySlots(build.gnosis, data) === 0) return { state: proposed, prophecies: [] };
  const prophecies = rankProphecies(proposed, data, spec.evaluate);
  return { state: withProphecies(proposed, prophecies), prophecies };
}

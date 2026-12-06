import { evaluateBuild, itemMathStatus } from "../../engine";
import type { GameData } from "../../data/schema";
import type { PlannerState } from "../planner/state";

// Ranks the Prophecies to take for a build (design 6.10): a Prophecy is worth the average Main sustained DPS that its
// Arcana would add to the build. Prophecies only bring Arcana of their type, so this is the Arcana they can offer.

export type ProphecyChoice = {
  slug: string;
  name: string;
  /** The average Main DPS gain over all the Prophecy's Arcana. */
  average: number;
  /** The Arcanum with the largest gain; null when none gains. */
  best: { slug: string; name: string; gain: number } | null;
};

/** A gain must be larger than this; values closer than this are a tie. */
const EPSILON = 1e-9;
const nameOrder = new Intl.Collator("en");

/** Prophecy slots at this Gnosis (gnosis.json): 0 below IV, then 3, 5, 7, 7. */
export function prophecySlots(gnosis: number, data: GameData): number {
  return data.gnosis.find((g) => g.level === gnosis)?.prophecySlots ?? 0;
}

function mainDps(state: PlannerState, data: GameData, evaluate: typeof evaluateBuild): number {
  const dps = evaluate(state.build, state.scenario, data).main?.sustainedDps;
  return dps !== undefined && Number.isFinite(dps) ? dps : 0;
}

/** The Prophecies to take for this build, best first (design 6.10); [] without a Main or below Gnosis IV. */
export function rankProphecies(
  state: PlannerState, data: GameData, evaluate: typeof evaluateBuild = evaluateBuild,
): ProphecyChoice[] {
  const slots = prophecySlots(state.build.gnosis, data);
  if (slots === 0 || !state.build.weapons.main) return [];
  const base = mainDps(state, data, evaluate);
  const owned = new Set(state.build.arcana.map((a) => a.slug));
  const gains = new Map<string, number>();
  const gainOf = (slug: string): number => {
    if (owned.has(slug) || itemMathStatus(data, "arcanum", slug) === "not-in-math") return 0;
    let gain = gains.get(slug);
    if (gain === undefined) {
      const withArcanum = { ...state, build: { ...state.build, arcana: [...state.build.arcana, { slug, tier: 0 }] } };
      gain = mainDps(withArcanum, data, evaluate) - base;
      if (!Number.isFinite(gain)) gain = 0;
      gains.set(slug, gain);
    }
    return gain;
  };

  const choices: ProphecyChoice[] = [];
  for (const prophecy of data.prophecies) {
    const arcana = data.arcana.filter((a) => a.prophecyTypes.includes(prophecy.arcanaType));
    if (arcana.length === 0) continue;
    let sum = 0;
    let best: ProphecyChoice["best"] = null;
    for (const arcanum of arcana) {
      const gain = gainOf(arcanum.slug);
      sum += gain;
      if (gain <= EPSILON) continue;
      const better = best === null || gain > best.gain + EPSILON
        || (gain >= best.gain - EPSILON && nameOrder.compare(arcanum.name, best.name) < 0);
      if (better) best = { slug: arcanum.slug, name: arcanum.name, gain };
    }
    const average = sum / arcana.length;
    if (average > EPSILON) choices.push({ slug: prophecy.slug, name: prophecy.name, average, best });
  }
  choices.sort((a, b) => (Math.abs(a.average - b.average) > EPSILON ? b.average - a.average : nameOrder.compare(a.name, b.name)));
  return choices.slice(0, slots);
}

/** The state with the build's Prophecies set to the choices' slugs, in order. */
export function withProphecies(state: PlannerState, choices: readonly ProphecyChoice[]): PlannerState {
  return { ...state, build: { ...state.build, prophecies: choices.map((c) => c.slug) } };
}

/** "Prophecy of the Bull" -> "Bull". */
export function prophecyShortName(name: string): string {
  return name.replace(/^Prophecy of (the )?/i, "");
}

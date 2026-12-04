import type { Attribute, GameStat, GameStats } from "../data/schema";
import type { AssumptionTracker } from "./assumptions";
import { evalCurve } from "./curves";

export type PlayerStats = {
  blessedAim: number;
  blessedAimChance: number;
  weaponHandling: number;
  ammoReserves: number;
  weaponRange: number;
  elementalDuration: number;
};

const ATTRIBUTES: readonly Attribute[] = ["Flesh", "Blood", "Mind", "Witchery", "Arsenal", "Faith"];

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

// Every game curve starts with a key of 1.1374318e-8 at x = 0 (an editor artifact), so a value
// below 1e-6 counts as 0; otherwise a build with no attributes would get stats of about 1e-8.
const curveValue = (curve: GameStat["curve"], x: number): number => {
  const v = evalCurve(curve, x);
  return Math.abs(v) < 1e-6 ? 0 : v;
};

function statValue(stat: GameStat, attributes: Readonly<Record<Attribute, number>>): number {
  const x = ATTRIBUTES.reduce((acc, a) => {
    const level = attributes[a];
    return acc + (stat.weights[a] ?? 0) * (Number.isFinite(level) ? Math.max(0, level) : 0);
  }, 0);
  const y = curveValue(stat.curve, x);
  const v = stat.normalized ? stat.min + (stat.max - stat.min) * clamp(y, 0, 1) : clamp(y, stat.min, stat.max);
  return Number.isFinite(v) ? v : stat.min;
}

export function playerStats(
  attributes: Readonly<Record<Attribute, number>>, stats: GameStats, track: AssumptionTracker,
): PlayerStats {
  if (ATTRIBUTES.some((a) => Number.isFinite(attributes[a]) && attributes[a] > 0)) track.use("A-ATTR-INPUT");
  const blessedAim = statValue(stats.blessedAim, attributes);
  const chance = curveValue(stats.blessedAimChance.curve, blessedAim);
  return {
    blessedAim,
    blessedAimChance: Number.isFinite(chance) ? clamp(chance, 0, 1) : 0,
    weaponHandling: statValue(stats.weaponHandling, attributes),
    ammoReserves: statValue(stats.ammoReserves, attributes),
    weaponRange: statValue(stats.weaponRange, attributes),
    elementalDuration: statValue(stats.elementalDuration, attributes),
  };
}

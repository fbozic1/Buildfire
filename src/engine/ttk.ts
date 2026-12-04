import type { TormentModifierKey } from "../data/schema";
import type { AssumptionTracker } from "./assumptions";
import type { CycleResult } from "./cycle";
import type { ActiveEffect } from "./resolve";
import { variantHealthMultiplier, type Target } from "./target";

/** Health of the target after variant, Torment and Weakened Enemies; null for targets without health. */
export function effectiveHealth(
  target: Target, effects: readonly ActiveEffect[], tormentKeys: ReadonlySet<TormentModifierKey>, track: AssumptionTracker,
): number | null {
  if (target.health === null) return null;
  track.use("A-GNOSIS-HP");
  let health = target.health * variantHealthMultiplier(target.variant, track);
  if (tormentKeys.has("healthUp")) health *= track.value("A-T-HEALTH");
  if (tormentKeys.has("healthDown")) health /= track.value("A-T-HEALTH");
  let weakened = 0;
  for (const e of effects) if (e.effect.type === "enemyHealth") weakened += e.value;
  return health * Math.max(0, 1 + weakened);
}

export type TimeToKill = { shots: number | null; seconds: number | null };

/** Counts weapon hits only, starting from a full magazine. */
export function timeToKill(health: number, perShot: number, c: CycleResult): TimeToKill {
  if (!(perShot > 0) || !Number.isFinite(perShot) || !Number.isFinite(health) || !(c.rateOfFire > 0)) {
    return { shots: null, seconds: null };
  }
  const shots = Math.max(1, Math.ceil(health / perShot - 1e-9));
  const seconds = (shots - 1) / c.rateOfFire + Math.floor((shots - 1) / c.shotsPerMag) * c.reloadSeconds;
  // Shots or seconds that overflow to Infinity (a vanishingly small hit) give no time to kill, like no damage.
  if (!Number.isFinite(shots) || !Number.isFinite(seconds)) return { shots: null, seconds: null };
  return { shots, seconds };
}

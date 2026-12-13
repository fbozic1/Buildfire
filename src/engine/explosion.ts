import type { Elements, GameCurve, GameStatuses } from "../data/schema";
import { evalCurve } from "./curves";
import { resistanceOf, stage } from "./hit";
import { hitStatusFactor, type StatusState } from "./status";
import type { Target } from "./target";

export type LodgedExplosion = { damage: number; slugCurve: GameCurve; extraDamagePerTarget: number; damageType: "Physical" | "Fire" };

/** The share of the explosion for the k-th slug (0-based) lodged in one target. The game reads the curve at k for the first two slugs and half a step later from the third (in-game H1–H2: 1, 1, 0.6, 0.4, then 0.3). */
export function slugFactor(curve: GameCurve, k: number): number {
  return evalCurve(curve, k < 2 ? k : k + 0.5);
}

/** The slugs each target holds: as even as possible, never more targets than slugs. */
function spread(slugs: number, targets: number): number[] {
  const n = Math.min(Math.floor(targets), Math.floor(slugs));
  if (!(n >= 1)) return [];
  const whole = Math.floor(slugs);
  const base = Math.floor(whole / n);
  const extra = whole % n;
  return Array.from({ length: n }, (_, i) => base + (i < extra ? 1 : 0));
}

/** The explosion damage of one magazine: `slugs` slugs spread as evenly as possible over `targets` targets (never more targets than slugs), before the target factor. Each explosion gains `extraDamagePerTarget` for every other target holding a slug. */
export function explosionPerMagazine(ex: LodgedExplosion, slugs: number, targets: number): number {
  const held = spread(slugs, targets);
  if (held.length === 0) return 0;
  let total = 0;
  for (const count of held) for (let k = 0; k < count; k++) total += ex.damage * slugFactor(ex.slugCurve, k);
  return total * (1 + ex.extraDamagePerTarget * (held.length - 1));
}

/** The most slugs any one target gets when `slugs` are spread over `targets`. */
export function slugsPerTarget(slugs: number, targets: number): number {
  return spread(slugs, targets)[0] ?? 0;
}

/**
 * What the target does to an explosion: Freeze, Stun and Burn as for a hit, and the target's resistance to the explosion's
 * damage type. No crit, weak spot, build bonus or Torment rule for hits applies (A-HANGFIRE).
 */
export function explosionTargetFactor(
  statuses: StatusState, elements: Elements, gameStatuses: GameStatuses, target: Target, damageType: LodgedExplosion["damageType"],
): number {
  const stun = statuses.stunUptime * (gameStatuses.stun.damageTakenMultiplier - 1);
  const resistance = Math.max(0, 1 - (target.resistances[resistanceOf(damageType)] ?? 0) / 100);
  return stage(statuses.freeze.expected) * stage(stun) * hitStatusFactor(statuses, elements, gameStatuses) * resistance;
}

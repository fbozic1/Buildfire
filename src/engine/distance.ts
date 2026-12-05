import type { GameData, TormentModifierKey } from "../data/schema";
import type { AssumptionTracker } from "./assumptions";
import { evalCurve } from "./curves";
import type { WeaponStats } from "./weaponStats";

// Distance, damage falloff and the 18 m rule of Torments III and IV (spec 6.6). A distance is in metres;
// null means each weapon is measured within its own full-damage range, so nothing falls off.

/** A finite distance of 0 m or more; anything else counts as no distance. */
const valid = (d: number | null): number | null => (d !== null && Number.isFinite(d) && d >= 0 ? d : null);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/**
 * The distance every weapon is measured at: the scenario's distance, or null for each weapon's full-damage range.
 * Torment IV ("normal damage only to distant enemies") puts an unset distance at its range rule (18 m).
 */
export function evaluationDistance(
  distance: number | null, keys: ReadonlySet<TormentModifierKey>, rangeRuleM: number,
): number | null {
  const d = valid(distance);
  return d === null && keys.has("rangeRuleFar") ? rangeRuleM : d;
}

/** The falloff share without recording assumptions; see falloffFactor. */
function falloffAt(d: number | null, ws: WeaponStats): number {
  const at = valid(d);
  if (at === null || ws.falloff === null) return 1;
  const { rangeM: fall, value, cutoffM } = ws.falloff;
  const full = ws.rangeM.aimed;
  // No hit lands past the cut-off, even where aiming stretches the full-damage range beyond it.
  if (at >= cutoffM) return 0;
  if (at <= full) return 1;
  // Past the full-damage range and the falloff range (or at once when the falloff range is 0): the weapon's floor.
  if (at >= full + fall) return clamp01(value);
  return clamp01(1 - ((1 - value) * (at - full)) / fall);
}

/**
 * A-FALLOFF: full damage up to the aimed full-damage range (A-ADS-RANGE), then a linear drop over the falloff range
 * to the weapon's floor (FalloffValue), which holds until the cut-off range; nothing past it. 1 without a distance
 * or without falloff numbers (a weapon on wiki numbers), and then no assumption is recorded.
 */
export function falloffFactor(d: number | null, ws: WeaponStats, track: AssumptionTracker): number {
  if (valid(d) === null || ws.falloff === null) return 1;
  track.use("A-ADS-RANGE");
  track.use("A-FALLOFF");
  return falloffAt(d, ws);
}

/** The damage of one hit at a distance: Whisper's distance curve (0 m when unset), or the base damage times its falloff. */
export function damageAt(ws: WeaponStats, d: number | null): number {
  if (ws.damageCurve) return evalCurve(ws.damageCurve, valid(d) ?? 0);
  return ws.damage * falloffAt(d, ws);
}

/**
 * A-T-RANGE: Torment III counts normal damage only within the range rule (18 m) and Torment IV only from it on;
 * a hit on the wrong side keeps the A-T-RANGE share. No distance means no penalty (Torment IV sets 18 m itself).
 */
export function tormentRangeFactor(
  d: number | null, keys: ReadonlySet<TormentModifierKey>, rangeRuleM: number, track: AssumptionTracker,
): number {
  const at = valid(d);
  if (at === null) return 1;
  const outside = (keys.has("rangeRuleClose") && at > rangeRuleM) || (keys.has("rangeRuleFar") && at < rangeRuleM);
  return outside ? track.value("A-T-RANGE") : 1;
}

/** The farthest distance the planner offers: the shortest cut-off range of the game's weapons, 100 m without any. */
export function maxDistanceM(data: GameData): number {
  const cutoffs = data.game.weapons.map((w) => w.cutoffRangeM.min);
  return cutoffs.length === 0 ? 100 : Math.min(...cutoffs);
}

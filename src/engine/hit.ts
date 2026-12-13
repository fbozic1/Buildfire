import type { DamageCategory, Elements, GameStatuses, Resistances, TormentModifierKey, Weapon } from "../data/schema";
import { classUptime, type AssumptionTracker } from "./assumptions";
import { damageAt, falloffFactor, tormentRangeFactor } from "./distance";
import { appliesTo, type ActiveEffect } from "./resolve";
import { hitStatusFactor, type StatusState } from "./status";
import type { Target, WeakSpot } from "./target";
import type { HitBreakdown, Role } from "./types";
import type { WeaponStats } from "./weaponStats";

export type HitInput = {
  /** The wiki weapon: the non-automatic scope of damage effects reads it. */
  weapon: Weapon;
  /** The weapon's numbers; `damage` is the base damage D, or `damageCurve` gives it by distance (Whisper). */
  ws: WeaponStats;
  role: Role;
  effects: readonly ActiveEffect[];
  /** Final Blessed Aim chance (base plus beads), computed by evaluate.ts. */
  blessedChance: number;
  target: Target;
  statuses: StatusState;
  tormentKeys: ReadonlySet<TormentModifierKey>;
  elements: Elements;
  gameStatuses: GameStatuses;
  /** The distance the hit lands at, from evaluationDistance; null is within the weapon's full-damage range. */
  distance: number | null;
  /** The range rule of Torments III and IV in metres (game.torments.rangeRuleM). */
  rangeRuleM: number;
  track: AssumptionTracker;
};

// A-CRIT: a crit on a section multiplies by its base × (1 + (crit − 1) × the weapon's CriticalSectionMultiplier).
// On the standard weak spot (1, 1.2) this is the wiki's crit percentage (wiki: 38 × 1.34 ≈ 51).
export function sectionMultiplier(spot: WeakSpot, csm: number): number {
  return Math.max(0, spot.base * (1 + (spot.crit - 1) * csm));
}

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** Nothing crits under noCrits, and a weapon that cannot crit never does. */
export function canCrit(tormentKeys: ReadonlySet<TormentModifierKey>, ws: Pick<WeaponStats, "noCrit">): boolean {
  return !tormentKeys.has("noCrits") && !ws.noCrit;
}

const sumOf = (effects: readonly ActiveEffect[], type: ActiveEffect["effect"]["type"]) =>
  effects.reduce((acc, e) => (e.effect.type === type ? acc + e.value : acc), 0);

// A-BLESSED: base Blessed Aim chance (from attributes, or the player's override) plus Blessed Aim beads.
export function blessedAimChance(base: number, effects: readonly ActiveEffect[]): number {
  return clamp01(base + sumOf(effects, "blessedAim"));
}

export function critChances(w: number, pBA: number, tormentKeys: ReadonlySet<TormentModifierKey>): { crit: number; blessed: number } {
  if (tormentKeys.has("noCrits")) return { crit: 0, blessed: 0 };
  return { crit: w + (1 - w) * pBA, blessed: (1 - w) * pBA };
}

/** Damage categories whose bonuses add up; bonuses on the current BaseDamage each multiply instead. */
type Summed = Exclude<DamageCategory, "baseDamageCurrent">;

/** A pool or stage multiplies by 1 plus its bonuses, never by less than 0. */
export const stage = (sum: number) => Math.max(0, 1 + sum);

type DamageResistance = keyof Pick<Resistances, "physical" | "fire" | "earth" | "water" | "air">;

// A-RES: a hit is reduced by the target's resistance to its damage type. Every bullet is Physical except Tempest's,
// which is Air. A type without its own resistance counts as physical, so an unknown type never throws.
export function resistanceOf(damageType: WeaponStats["damageType"]): DamageResistance {
  switch (damageType) {
    case "Fire": return "fire";
    case "Earth": return "earth";
    case "Water": return "water";
    case "Air": return "air";
    default: return "physical";
  }
}

/**
 * The expected damage of one hit, in the game's stages (spec 6.4):
 * E_hit = B · P · Σ p_t · c_t · Q_t · E_el · T_I · (1 − r) · range rule, where B starts from D × falloff.
 * The breakdown: base = D (Whisper: its curve at the distance), falloffFactor = falloff (Whisper: 1),
 * critFactor = Σ p_t · c_t, bonusFactor = B / (D · falloff) · P · T_I, rangeFactor = the Torment range rule,
 * statusFactor = E_el · (Σ p_t · c_t · Q_t) / (Σ p_t · c_t), so the factors multiply into `expected`.
 */
export function expectedHit(input: HitInput): HitBreakdown {
  const { weapon, ws, role, effects, target, statuses, tormentKeys, gameStatuses, track } = input;
  const critOnly = tormentKeys.has("critOnly");

  // Damage effects: value × uptime class × condition, added up per category.
  const sums: Record<Summed, number> = {
    baseDamage: 0, weaponPower: 0, crit: 0, nonCrit: 0, powerful: 0, eliteAscended: 0, burning: 0, frozen: 0, elemental: 0,
  };
  let currentValue = 1;
  let stacked = false;
  for (const e of effects) {
    const fx = e.effect;
    if (fx.type !== "damage" || !appliesTo(fx.appliesTo, role, weapon)) continue;
    stacked = true;
    // A-POWERFUL decides which targets count as powerful, so it is listed where a powerful bonus applies.
    if (fx.category === "powerful") track.use("A-POWERFUL");
    const condition =
      fx.category === "burning" ? statuses.burn.uptime
      : fx.category === "frozen" ? statuses.freeze.uptime
      : fx.category === "elemental" ? statuses.anyUptime
      : fx.category === "powerful" ? (target.powerful ? 1 : 0)
      : fx.category === "eliteAscended" ? (target.eliteAndAscended ? 1 : 0)
      : 1;
    const amount = e.value * classUptime(fx.uptime, track) * condition;
    if (fx.category === "baseDamageCurrent") currentValue *= stage(amount);
    else sums[fx.category] += amount;
  }

  // Freeze (with Torment power) and Stun come from the statuses; each is its own PostAdd factor (A-STACK, measured in G5).
  const freeze = statuses.freeze.expected;
  const stun = statuses.stunUptime * (gameStatuses.stun.damageTakenMultiplier - 1);
  if (freeze > 0 && stun > 0) stacked = true;
  // Torment I is a stage of its own, after the pure-damage modifiers; A-T1-SCOPE says whether it reaches your weapons.
  let torment = 1;
  if (tormentKeys.has("rangedDamageUp") && track.value("A-T1-SCOPE") >= 0.5) {
    torment = stage(track.value("A-T-DMG"));
    stacked = true;
  }
  // A-STACK: bonuses add up within a pool; pools and stages multiply, and every PostAdd bonus is a factor of its own.
  if (stacked) track.use("A-STACK");

  // Kinds of hit: normal, weak spot (share w) and Blessed Aim, which crits like a weak-spot hit (A-WEAKSPOT).
  // Under Torment VI, or with a weapon that cannot crit, only normal hits are left and no crit assumption is read.
  const critable = canCrit(tormentKeys, ws);
  const w = critable ? clamp01(track.value("A-WEAKSPOT")) : 0;
  const p = critable ? clamp01(input.blessedChance) : 0;
  if (critable) track.use("A-CRIT");
  const blessedBonus = critable ? sumOf(effects, "blessedHits") : 0;
  const cWeak = critable ? sectionMultiplier(target.weakSpot, ws.csm) * ws.cdm * stage(sums.crit) : 0;
  const cBlessed = cWeak * (1 + blessedBonus);

  // PostAdd: Freeze, Stun, Anti-Element and Cleansing Fire multiply each other (G5: 224 -> 336 -> 370),
  // and Blindfire is one more factor on normal hits only. Anti-Element's condition (statuses.anyUptime) includes
  // Freeze, and the product treats the two as independent (A-STATUS-IND); at partial Freeze uptime this is slightly
  // low (about 1 % at uptime 0.5) and exact at uptime 0 or 1.
  const qCrit = stage(freeze) * stage(stun) * stage(sums.elemental) * stage(sums.eliteAscended);
  const qNormal = qCrit * stage(sums.nonCrit);

  const pNormal = critOnly ? 0 : (1 - w) * (1 - p);
  const crits = w * cWeak + (1 - w) * p * cBlessed;
  let critFactor = pNormal + crits;
  let staged = pNormal * qNormal + crits * qCrit;
  // Critical Burn: on a burning enemy every hit crits on the weak spot (burn uptime only).
  if (critable && effects.some((e) => e.effect.type === "critOnStatus" && e.effect.status === "burn")) {
    const allCrit = w * cWeak + (1 - w) * cWeak * (1 + p * blessedBonus);
    const u = statuses.burn.uptime;
    critFactor = (1 - u) * critFactor + u * allCrit;
    staged = (1 - u) * staged + u * allCrit * qCrit;
  }

  // Elements: Burn (raised by Shock) and the bonuses against burning and frozen enemies.
  const elementFactor = hitStatusFactor(statuses, input.elements, gameStatuses) * stage(sums.burning) * stage(sums.frozen);
  const statusFactor = elementFactor * (critFactor > 0 ? staged / critFactor : qNormal);

  // B / D: BaseDamage from the base value, from the current value, and WeaponPower; then PreAdd and Torment I.
  const bonusFactor = stage(sums.baseDamage) * currentValue * stage(sums.weaponPower) * stage(sums.powerful) * torment;

  const resistanceFactor = Math.max(0, 1 - (target.resistances[resistanceOf(ws.damageType)] ?? 0) / 100);

  // Distance (spec 6.6): Whisper's curve gives its damage at the distance; other weapons fall off past their aimed range.
  const base = ws.damageCurve ? damageAt(ws, input.distance) : ws.damage;
  const falloff = ws.damageCurve ? 1 : falloffFactor(input.distance, ws, track);
  // Torments III and IV: a hit on the wrong side of the range rule keeps the A-T-RANGE share.
  const rangeFactor = tormentRangeFactor(input.distance, tormentKeys, input.rangeRuleM, track);

  return {
    base, critFactor, bonusFactor, resistanceFactor, falloffFactor: falloff, rangeFactor, statusFactor,
    expected: base * critFactor * bonusFactor * resistanceFactor * falloff * rangeFactor * statusFactor,
  };
}

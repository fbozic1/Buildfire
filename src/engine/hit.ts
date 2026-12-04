import type { Elements, GameStatuses, TormentModifierKey, Weapon } from "../data/schema";
import { classUptime, type AssumptionTracker } from "./assumptions";
import { appliesTo, type ActiveEffect } from "./resolve";
import { hitStatusFactor, type StatusState } from "./status";
import type { Target } from "./target";
import type { HitBreakdown, Role } from "./types";

export type CritParams = {
  /** Weak-spot hit chance. */
  w: number;
  /** Blessed Aim chance. */
  pBA: number;
  /** Crit multiplier. */
  mc: number;
  critBonus: number;
  nonCritBonus: number;
  blessedBonus: number;
  critOnly: boolean;
  noCrits: boolean;
};

export type HitInput = {
  weapon: Weapon;
  role: Role;
  baseDamage: number;
  effects: readonly ActiveEffect[];
  /** Final Blessed Aim chance (base plus beads), computed by evaluate.ts. */
  blessedChance: number;
  target: Target;
  statuses: StatusState;
  tormentKeys: ReadonlySet<TormentModifierKey>;
  elements: Elements;
  gameStatuses: GameStatuses;
  track: AssumptionTracker;
};

// A-CRIT: the crit multiplier is the weapon's crit damage percentage (wiki: 38 x 1.34 ~ 51).
export const critMultiplier = (critDamagePct: number): number => critDamagePct / 100;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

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

export function expectedCrit(p: CritParams): number {
  const n = 1 + p.nonCritBonus;
  // Without crits only normal hits are left, and when only crits deal damage they deal nothing.
  if (p.noCrits) return p.critOnly ? 0 : n;
  const c = p.mc * (1 + p.critBonus);
  return (p.critOnly ? 0 : (1 - p.w) * (1 - p.pBA) * n) + p.w * c + (1 - p.w) * p.pBA * c * (1 + p.blessedBonus);
}

type Bucket = "weapon" | "powerful" | "eliteAscended" | "burning" | "frozen" | "elemental" | "torment";
const BUCKETS: readonly Bucket[] = ["weapon", "powerful", "eliteAscended", "burning", "frozen", "elemental", "torment"];

export function expectedHit(input: HitInput): HitBreakdown {
  const { weapon, role, effects, target, statuses, tormentKeys, track } = input;
  const noCrits = tormentKeys.has("noCrits");
  const critOnly = tormentKeys.has("critOnly");

  // Damage effects: value x uptime class x condition, summed per category.
  const sums: Record<Bucket, number> = { weapon: 0, powerful: 0, eliteAscended: 0, burning: 0, frozen: 0, elemental: 0, torment: 0 };
  let critBonus = 0;
  let nonCritBonus = 0;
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
    if (fx.category === "crit") critBonus += amount;
    else if (fx.category === "nonCrit") nonCritBonus += amount;
    else sums[fx.category] += amount;
  }
  // Torment I raises ranged damage; A-T1-SCOPE says whether it reaches the player's weapons.
  if (tormentKeys.has("rangedDamageUp") && track.value("A-T1-SCOPE") >= 0.5) {
    sums.torment += track.value("A-T-DMG");
    stacked = true;
  }
  // A-STACK: bonuses add within a category and multiply across categories.
  if (stacked) track.use("A-STACK");
  const bonusFactor = BUCKETS.reduce((acc, b) => acc * Math.max(0, 1 + sums[b]), 1);

  // Crits. Under Torment VI nothing crits, so the crit assumptions are not read.
  let critFactor: number;
  if (noCrits) {
    critFactor = expectedCrit({ w: 0, pBA: 0, mc: 0, critBonus: 0, nonCritBonus, blessedBonus: 0, critOnly, noCrits });
  } else {
    const w = clamp01(track.value("A-WEAKSPOT"));
    const pBA = clamp01(input.blessedChance);
    const mc = critMultiplier(weapon.critDamagePct);
    track.use("A-CRIT");
    const blessedBonus = sumOf(effects, "blessedHits");
    const params: CritParams = { w, pBA, mc, critBonus, nonCritBonus, blessedBonus, critOnly, noCrits };
    critFactor = expectedCrit(params);
    // Critical Burn: every hit on a burning enemy is critical (burn uptime only).
    if (effects.some((e) => e.effect.type === "critOnStatus" && e.effect.status === "burn")) {
      const c = mc * (1 + critBonus);
      const allCrit = w * c + (1 - w) * c * (1 + pBA * blessedBonus);
      const u = statuses.burn.uptime;
      critFactor = (1 - u) * critFactor + u * allCrit;
    }
  }

  const resistanceFactor = Math.max(0, 1 - (target.resistances.physical ?? 0) / 100);

  // A-T-RANGE / A-FALLOFF: Torment range rules apply to close or far weapons; falloff itself is not modelled.
  track.use("A-FALLOFF");
  const close = weapon.range === "Close";
  const rangeHit = (tormentKeys.has("rangeRuleClose") && !close) || (tormentKeys.has("rangeRuleFar") && close);
  const rangeFactor = rangeHit ? track.value("A-T-RANGE") : 1;

  const statusFactor = hitStatusFactor(statuses, input.elements, input.gameStatuses);
  const base = input.baseDamage;
  return {
    base, critFactor, bonusFactor, resistanceFactor, rangeFactor, statusFactor,
    expected: base * critFactor * bonusFactor * resistanceFactor * rangeFactor * statusFactor,
  };
}

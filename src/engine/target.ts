import type { EnemyType, GameData, GameEnemy, GameSection, Rank, Resistances } from "../data/schema";
import type { AssumptionTracker } from "./assumptions";
import { sectionMultiplier } from "./hit";
import { indexData } from "./lookup";
import type { EngineWarning, Scenario, TargetKind, Variant } from "./types";

export type WeakSpot = { base: number; crit: number };
export const STANDARD_WEAK_SPOT: WeakSpot = { base: 1, crit: 1.2 };

export type Target = {
  kind: TargetKind;
  slug: string | null;
  /** "crowd", "boss" or an enemy slug. */
  label: string;
  rank: Rank;
  type: EnemyType;
  health: number | null;
  powerful: boolean;
  weakSpot: WeakSpot;
  durationRow: "normal" | "major" | "boss";
  /** Only both variants together (Cleansing Fire, spec 6.9). */
  eliteAndAscended: boolean;
  variant: Variant;
  resistances: Resistances;
  extraTargets: number;
};

/**
 * The main weak spot (A-WEAKSPOT): the default critical section (enabled or not), else the one with the highest
 * multiplier, base × crit (the section multiplier at a weapon factor of 1), else standard.
 */
export function weakSpotOf(sections: readonly GameSection[]): WeakSpot {
  let best: WeakSpot | null = null;
  for (const s of sections) {
    const c = s.critical;
    if (!c) continue;
    const spot = { base: c.base, crit: c.crit };
    if (c.isDefault) return spot;
    if (!best || sectionMultiplier(spot, 1) > sectionMultiplier(best, 1)) best = spot;
  }
  return best ?? STANDARD_WEAK_SPOT;
}

// A-POWERFUL: Miniboss, Boss and Whispered enemies are powerful; variants do not change that.
export const isPowerful = (type: EnemyType) => type === "Miniboss" || type === "Boss" || type === "Whispered";

const durationRowOf = (type: EnemyType): Target["durationRow"] =>
  type === "Minor" ? "normal" : type === "Major" ? "major" : "boss";

export function crowdTarget(scenario: Scenario, track: AssumptionTracker): Target {
  return {
    kind: "crowd", slug: null, label: "crowd", rank: "Minor", type: "Minor", health: null, powerful: false,
    weakSpot: STANDARD_WEAK_SPOT, durationRow: "normal", eliteAndAscended: scenario.variant === "eliteAscended",
    variant: scenario.variant, resistances: {},
    // A-CROWD: how many extra targets a crowd offers to chains.
    extraTargets: Math.round(track.value("A-CROWD")),
  };
}

export function bossTarget(): Target {
  return {
    kind: "boss", slug: null, label: "boss", rank: "Familiar", type: "Boss", health: null, powerful: true,
    weakSpot: STANDARD_WEAK_SPOT, durationRow: "boss", eliteAndAscended: false, variant: "normal",
    resistances: {}, extraTargets: 0,
  };
}

// Plan decision 8: type of an enemy without game data, from its wiki rank ("Other" is Major).
const wikiType = (rank: Rank): EnemyType =>
  rank === "Minor" ? "Minor" : rank === "Faithful" ? "Miniboss" : rank === "Familiar" ? "Boss" : "Major";

/** Percent resistances: bullets and elements from `resistances`, statuses from `statusResistances`. */
function gameResistances(g: GameEnemy, wiki: Resistances): Resistances {
  const r = g.resistances, s = g.statusResistances;
  const pct = (a: number, b: number) => (a + b) * 100;
  return {
    ...(wiki.stun !== undefined ? { stun: wiki.stun } : {}),
    physical: pct(r.global, r.physical), fire: pct(r.global, r.fire), earth: pct(r.global, r.earth),
    water: pct(r.global, r.water), air: pct(r.global, r.air),
    burn: pct(s.global, s.fire), freeze: pct(s.global, s.water), shock: pct(s.global, s.air),
    decay: pct(s.global, s.earth), stagger: pct(s.global, s.physical),
  };
}

export function enemyTarget(
  slug: string, variant: Variant, data: GameData, track: AssumptionTracker, warnings: EngineWarning[] | null,
): Target | null {
  const index = indexData(data);
  const enemy = index.enemies.get(slug);
  if (!enemy) {
    warnings?.push({ code: "unknownItem", slug });
    return null;
  }
  const needsElite = variant === "elite" || variant === "eliteAscended";
  const needsAscended = variant === "ascended" || variant === "eliteAscended";
  const available = (!needsElite || enemy.variants.includes("Elite")) && (!needsAscended || enemy.variants.includes("Ascended"));
  let actual = variant;
  if (!available) {
    actual = "normal";
    warnings?.push({ code: "variantUnavailable", slug });
  }
  track.use("A-RES");
  const game = index.gameEnemies.get(slug);
  const type = game?.type ?? wikiType(enemy.rank);
  return {
    kind: "enemy", slug, label: slug, rank: enemy.rank, type, health: game?.health ?? enemy.health,
    powerful: isPowerful(type), weakSpot: game ? weakSpotOf(game.sections) : STANDARD_WEAK_SPOT,
    durationRow: durationRowOf(type), eliteAndAscended: actual === "eliteAscended", variant: actual,
    resistances: game ? gameResistances(game, enemy.resistances) : enemy.resistances, extraTargets: 0,
  };
}

/** A-VARIANT: Elite and Ascended each double health, together they quadruple it. */
export function variantHealthMultiplier(v: Variant, track: AssumptionTracker): number {
  if (v === "normal") return 1;
  track.use("A-VARIANT");
  return v === "eliteAscended" ? 4 : 2;
}

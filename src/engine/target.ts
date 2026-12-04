import type { GameData, Rank, Resistances } from "../data/schema";
import type { AssumptionTracker } from "./assumptions";
import { indexData } from "./lookup";
import type { EngineWarning, Scenario, TargetKind, Variant } from "./types";

export type Target = {
  kind: TargetKind;
  slug: string | null;
  /** "crowd", "boss" or an enemy slug. */
  label: string;
  rank: Rank;
  health: number | null;
  powerful: boolean;
  eliteOrAscended: boolean;
  variant: Variant;
  resistances: Resistances;
  extraTargets: number;
};

/**
 * A-POWERFUL: Elite and Ascended variants count as powerful only when the player switches the flag on.
 * Targets only peek at it; the hit lists it when a powerful bonus applies.
 */
const variantPowerful = (variant: Variant, track: AssumptionTracker) =>
  variant !== "normal" && (track.peek("A-POWERFUL") ?? 0) >= 0.5;

export function crowdTarget(scenario: Scenario, track: AssumptionTracker): Target {
  return {
    kind: "crowd", slug: null, label: "crowd", rank: "Minor", health: null,
    powerful: variantPowerful(scenario.variant, track),
    eliteOrAscended: scenario.variant !== "normal", variant: scenario.variant, resistances: {},
    // A-CROWD: how many extra targets a crowd offers to chains.
    extraTargets: Math.round(track.value("A-CROWD")),
  };
}

export function bossTarget(): Target {
  return {
    kind: "boss", slug: null, label: "boss", rank: "Familiar", health: null, powerful: true,
    eliteOrAscended: false, variant: "normal", resistances: {}, extraTargets: 0,
  };
}

export function enemyTarget(
  slug: string, variant: Variant, data: GameData, track: AssumptionTracker, warnings: EngineWarning[] | null,
): Target | null {
  const enemy = indexData(data).enemies.get(slug);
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
  // A-POWERFUL: Faithful and Familiar enemies, and "Other" enemies with at least 1500 HP.
  const powerful =
    enemy.rank === "Faithful" || enemy.rank === "Familiar" || (enemy.rank === "Other" && enemy.health >= 1500) ||
    variantPowerful(actual, track);
  return {
    kind: "enemy", slug, label: slug, rank: enemy.rank, health: enemy.health, powerful,
    eliteOrAscended: actual !== "normal", variant: actual, resistances: enemy.resistances, extraTargets: 0,
  };
}

export function variantHealthMultiplier(v: Variant, track: AssumptionTracker): number {
  if (v === "normal") return 1;
  track.use("A-VARIANT");
  return v === "eliteAscended" ? 4 : 2;
}

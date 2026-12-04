import { describe, expect, it } from "vitest";
import { gameData } from "../data";
import type { TormentModifierKey } from "../data/schema";
import { fireCycle } from "./cycle";
import type { ActiveEffect } from "./resolve";
import { bossTarget, enemyTarget, type Target } from "./target";
import { DEFAULT_ATTRIBUTES } from "./defaults";
import { playerStats } from "./stats";
import { activeEffect, testWeapon, tracker } from "./test-helpers";
import { effectiveHealth, timeToKill } from "./ttk";
import type { Variant } from "./types";
import { weaponStats } from "./weaponStats";

const gun = testWeapon();
const c = fireCycle(weaponStats({
  weapon: gun, game: undefined, override: null, mysterium: 0, role: "main", effects: [],
  stats: playerStats(DEFAULT_ATTRIBUTES, gameData.game.stats, tracker()), values: gameData.game.values, track: tracker(),
}), "main", [], tracker());
describe("timeToKill", () => {
  it("counts shots and reloads from a full magazine", () => {
    expect(timeToKill(100, 12, c)).toEqual({ shots: 9, seconds: 0.8 });
    expect(timeToKill(240, 12, c)).toEqual({ shots: 20, seconds: 1.9 });
    const long = timeToKill(300, 12, c);
    expect(long.shots).toBe(25);
    expect(long.seconds).toBeCloseTo(2.4 + 2, 12);
  });
  it("returns null when no damage lands", () => {
    expect(timeToKill(100, 0, c)).toEqual({ shots: null, seconds: null });
    expect(timeToKill(100, Number.NaN, c)).toEqual({ shots: null, seconds: null });
  });
  it("returns null instead of an infinite time to kill", () => {
    expect(timeToKill(200, 5e-324, c)).toEqual({ shots: null, seconds: null });
    expect(timeToKill(1.7e308, 1, { ...c, rateOfFire: 0.1 })).toEqual({ shots: null, seconds: null });
  });
  it("never needs fewer than one shot", () => {
    expect(timeToKill(0, 12, c)).toEqual({ shots: 1, seconds: 0 });
  });
});
describe("effectiveHealth", () => {
  const swordsman = (v: Variant = "normal") => enemyTarget("swordsman", v, gameData, tracker(), null)!;
  const hp = (t: Target, keys: string[] = [], effects: ActiveEffect[] = []) =>
    effectiveHealth(t, effects, new Set(keys as TormentModifierKey[]), tracker());
  it("applies variants, Torments and Weakened Enemies", () => {
    expect([hp(swordsman()), hp(swordsman("elite")), hp(swordsman("eliteAscended"))]).toEqual([200, 400, 600]);
    // A-T-HEALTH: ×2 more health (Torment VII), ×0.5 less (Torment VI), from the game files.
    expect(hp(swordsman(), ["healthUp"])).toBe(400);
    expect(hp(swordsman(), ["healthDown"])).toBe(100);
    expect(hp(swordsman(), [], [activeEffect({ type: "enemyHealth", value: -0.1 })])).toBeCloseTo(180, 9);
    expect(hp(bossTarget())).toBeNull();
  });
});

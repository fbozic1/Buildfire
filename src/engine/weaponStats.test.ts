import { describe, expect, it } from "vitest";
import { gameData } from "../data";
import { DEFAULT_ATTRIBUTES } from "./defaults";
import { playerStats } from "./stats";
import { activeEffect, testWeapon, tracker } from "./test-helpers";
import { valueAt, weaponStats } from "./weaponStats";

const ws = (slug: string, over: Partial<Parameters<typeof weaponStats>[0]> = {}) => {
  const weapon = gameData.weapons.find((w) => w.slug === slug)!;
  return weaponStats({
    weapon, game: gameData.game.weapons.find((w) => w.slug === slug), override: null, mysterium: 0, role: "main", effects: [],
    stats: playerStats(DEFAULT_ATTRIBUTES, gameData.game.stats, tracker()), values: gameData.game.values, track: tracker(), ...over,
  });
};
const handling = (h: number) => ({ ...playerStats(DEFAULT_ATTRIBUTES, gameData.game.stats, tracker()), weaponHandling: h });

describe("weaponStats", () => {
  it("valueAt puts rating 0 at the weak end", () => {
    expect(valueAt(10, 20, 0, false)).toBe(10);
    expect(valueAt(10, 20, 100, false)).toBe(20);
    expect(valueAt(100, 200, 0, true)).toBe(200);
    expect(valueAt(100, 200, 100, true)).toBe(100);
  });
  it("picks Hangfire's fire rate by Mysterium", () =>
    expect(([0, 1, 2, 3] as const).map((m) => +ws("hangfire", { mysterium: m }).rateOfFire.toFixed(3))).toEqual([1.818, 2.222, 2, 2.222]));
  it("reads Hangfire's slug explosion by Mysterium", () => {
    expect(ws("hangfire", { mysterium: 0 }).lodgedExplosion).toBeNull();
    expect(ws("hangfire", { mysterium: 1 }).lodgedExplosion).toMatchObject({ damage: 30, extraDamagePerTarget: 0, damageType: "Physical" });
    expect(ws("hangfire", { mysterium: 2 }).lodgedExplosion).toMatchObject({ extraDamagePerTarget: 0.25 });
    expect(ws("hangfire", { mysterium: 3 }).lodgedExplosion).toMatchObject({ damageType: "Fire" });
    expect(ws("midas", { mysterium: 3 }).lodgedExplosion).toBeNull();
  });
  it("applies the clamps", () => {
    expect(ws("tribunal").rateOfFire).toBeCloseTo(1000 / 600, 9);
    expect(ws("striga").reloadSeconds).toBeCloseTo(3, 9);
  });
  it("shortens reload with Weapon Handling down to the clamp", () => {
    expect(ws("angelus", { stats: handling(1) }).reloadSeconds).toBeCloseTo(2, 9);
    const fastReload = activeEffect({ type: "reloadTime", value: -0.6 });
    expect(ws("midas", { stats: handling(0.5), effects: [{ ...fastReload, value: -0.6 }] }).reloadSeconds).toBeCloseTo(1.5, 9);
  });
  it("keeps total ammo with Large Magazine", () => {
    const s = ws("angelus", { effects: [{ ...activeEffect({ type: "magSize", value: 0.75 }), value: 0.75 }] });
    expect(s.clipSize).toBe(123);
    expect(s.clipSize + s.reserves).toBe(490);
  });
  it("averages Tempest's ramp over a magazine", () => {
    const s = ws("tempest");
    expect(s.damage).toBeCloseTo(13 * 1.6125, 9);
    expect(s.clipSize).toBe(40);
    expect(s.rateOfFire).toBeCloseTo(10, 9);
  });
  it("carries the damage type of the tier row, Physical on wiki numbers", () => {
    expect([ws("tempest").damageType, ws("all-seeing-eye").damageType]).toEqual(["Air", "Physical"]);
    expect(ws("all-seeing-eye", { weapon: testWeapon(), game: undefined }).damageType).toBe("Physical");
  });
  it("uses aimed range and falloff", () => {
    const s = ws("all-seeing-eye");
    expect(s).toMatchObject({ rangeM: { hip: 17, aimed: 17 * 1.8 }, falloff: { rangeM: 6, value: 0.05, cutoffM: 100 }, reloadSeconds: 4 });
  });
  it("gives Whisper a distance curve, 220 at 0 m, and no crit", () => {
    const override = gameData.weaponOverrides.find((o) => o.slug === "whisper") ?? null;
    const s = ws("whisper", { override });
    expect(s.damage).toBeCloseTo(220, 9);
    expect(s.damageCurve).not.toBeNull();
    expect(s.noCrit).toBe(true);
  });
  it("gives Whisper full damage only as far as its curve keeps 220, without the archetype's falloff", () => {
    // The curve holds 220 up to its 5 m key; the archetype's 20 m range and 8 m falloff do not apply to it.
    expect(ws("whisper")).toMatchObject({ rangeM: { hip: 5, aimed: 5 }, falloff: null });
  });
  it("records the interpretations it applies", () => {
    const track = tracker();
    ws("hangfire", { mysterium: 0, track });
    const ids = track.list().map((u) => u.id);
    expect(ids).toContain("A-TIER-INDEX");
    expect(ids).toContain("A-MAXAMMO");
  });
  it("records the damage ramp only for a weapon that has one", () => {
    const ids = (slug: string) => {
      const track = tracker();
      ws(slug, { track });
      return track.list().map((u) => u.id);
    };
    expect(ids("tempest")).toContain("A-RAMP");
    expect(ids("angelus")).not.toContain("A-RAMP");
    expect(ids("koschei")).not.toContain("A-RAMP");
  });
  it("falls back to wiki numbers without game data", () => {
    const s = ws("all-seeing-eye", { weapon: testWeapon(), game: undefined });
    expect(s).toMatchObject({ damage: 10, rateOfFire: 10, clipSize: 20, maxAmmo: 120, reloadSeconds: 2, csm: 2.5, falloff: null });
  });
});

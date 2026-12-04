import { describe, expect, it } from "vitest";
import { gameData } from "../data";
import type { Weapon } from "../data/schema";
import { ammoEconomy, burstHitDps, fireCycle, refillSeconds, shellReloadSeconds, sustainedHitDps } from "./cycle";
import { DEFAULT_ATTRIBUTES } from "./defaults";
import type { ActiveEffect } from "./resolve";
import { playerStats } from "./stats";
import { activeEffect, testWeapon, tracker } from "./test-helpers";
import type { Role } from "./types";
import { weaponStats } from "./weaponStats";

const stats = playerStats(DEFAULT_ATTRIBUTES, gameData.game.stats, tracker());
const statsFor = (weapon: Weapon, effects: ActiveEffect[] = [], role: Role = "main") => weaponStats({
  weapon, game: gameData.game.weapons.find((w) => w.slug === weapon.slug), override: null, mysterium: 0, role, effects, stats,
  values: gameData.game.values, track: tracker(),
});
const real = (slug: string) => statsFor(gameData.weapons.find((w) => w.slug === slug)!);
const echoStats = real("echo");
const koscheiStats = real("koschei");
const aseStats = real("all-seeing-eye");

const gun = testWeapon(); // RoF 10, mag 20, reload 2, Auto, reserves 100 (no game data: the wiki path)
const cycle = (w = gun, effects: ActiveEffect[] = [], role: Role = "main", track = tracker()) =>
  fireCycle(statsFor(w, effects, role), role, effects, track);

describe("fireCycle", () => {
  it("computes burst and sustained DPS", () => {
    expect(burstHitDps(12, cycle())).toBe(120);
    expect(sustainedHitDps(12, cycle())).toBe(60);
  });
  it("takes rate, magazine and reload from the weapon stats once", () => {
    expect(cycle(gun, [activeEffect({ type: "reloadTime", value: -0.3 })]).reloadSeconds).toBeCloseTo(1.4, 12);
    const rof = activeEffect({ type: "rateOfFire", value: 0.2, appliesTo: "nonAutomatic" });
    expect(cycle(gun, [rof]).rateOfFire).toBe(10);
    expect(cycle(testWeapon({ fireMode: "Single Shot" }), [rof]).rateOfFire).toBe(12);
    expect(cycle(gun, [activeEffect({ type: "magSize", value: 0.4 })]).magSize).toBe(28);
  });
  it("applies ammo save, the final bullet and free reloads", () => {
    expect(cycle(gun, [activeEffect({ type: "ammoSaveChance", value: 0.25 })]).shotsPerMag).toBeCloseTo(20 / 0.75, 12);
    expect(sustainedHitDps(12, cycle(gun, [activeEffect({ type: "finalBullet", value: 1 })]))).toBe(63);
    expect(cycle(gun, [activeEffect({ type: "reloadFree", uptime: "low" })]).reloadSeconds).toBe(1.5);
  });
  it("computes ammo per full load", () => {
    expect(ammoEconomy(12, cycle(), 0)).toBe(1440);
    expect(ammoEconomy(12, cycle(gun, [activeEffect({ type: "totalAmmo", value: 0.2 })]), 0)).toBeCloseTo(1728, 9);
    const depleted = activeEffect({ type: "ammoReserves", value: -0.5, appliesTo: "main" });
    expect(ammoEconomy(12, cycle(gun, [depleted]), 0)).toBe(840);
    expect(ammoEconomy(12, cycle(gun, [depleted], "backup"), 0)).toBe(1440);
    expect(ammoEconomy(12, cycle(), 0.5)).toBe(2160);
  });
  it("never produces NaN or Infinity for a weapon that cannot fire", () => {
    const dead = cycle(gun, [activeEffect({ type: "rateOfFire", value: -1 })]);
    expect(dead.rateOfFire).toBe(0);
    expect(sustainedHitDps(12, dead)).toBe(0);
    expect(burstHitDps(12, dead)).toBe(0);
  });
  it("chains Echo's shell montages", () => expect(shellReloadSeconds(echoStats, 6)).toBeCloseTo(7.44, 1));
  it("never counts negative shells", () => {
    const t = shellReloadSeconds(echoStats, 1);
    expect(Number.isFinite(t) && t > 0).toBe(true);
    expect(shellReloadSeconds(echoStats, 11)).toBeGreaterThan(shellReloadSeconds(echoStats, 6));
  });
  it("records A-SHELL for a shell reload", () => {
    const track = tracker();
    fireCycle(echoStats, "main", [], track);
    expect(track.list().map((u) => u.id)).toContain("A-SHELL");
  });
  it("refills Koschei from empty", () => {
    expect(refillSeconds(koscheiStats.refill!, 36)).toBeCloseTo(4.2, 2);
    expect(refillSeconds(koscheiStats.refill!, 63)).toBeGreaterThan(refillSeconds(koscheiStats.refill!, 36));
    const track = tracker();
    expect(fireCycle(koscheiStats, "main", [], track).reloadSeconds).toBeCloseTo(4.2, 2);
    expect(track.list().map((u) => u.id)).toContain("A-KOSCHEI");
  });
  it("adds the automatic reload delay", () =>
    expect(fireCycle(aseStats, "main", [], tracker()).reloadSeconds).toBeCloseTo(4.25, 9));
});

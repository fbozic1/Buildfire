import { describe, expect, it } from "vitest";
import { ammoEconomy, burstHitDps, fireCycle, sustainedHitDps } from "./cycle";
import type { ActiveEffect } from "./resolve";
import { activeEffect, testWeapon, tracker } from "./test-helpers";
import type { Role } from "./types";

const gun = testWeapon(); // RoF 10, mag 20, reload 2, Auto, reserves 100
const cycle = (w = gun, effects: ActiveEffect[] = [], role: Role = "main", track = tracker()) => fireCycle(w, role, effects, track);

describe("fireCycle", () => {
  it("computes burst and sustained DPS", () => {
    expect(burstHitDps(12, cycle())).toBe(120);
    expect(sustainedHitDps(12, cycle())).toBe(60);
  });
  it("reloads shotguns and lever-action rifles shell by shell", () => {
    const track = tracker();
    expect(cycle(testWeapon({ weaponType: "Shotgun", reloadSpeed: 0.6, magSize: 6 }), [], "main", track).reloadSeconds).toBeCloseTo(3.6, 12);
    expect(cycle(testWeapon({ weaponType: "Lever Action Rifle", reloadSpeed: 0.6, magSize: 8 })).reloadSeconds).toBeCloseTo(4.8, 12);
    expect(cycle(testWeapon({ weaponType: "Shotgun", reloadSpeed: 2.5, magSize: 3 })).reloadSeconds).toBe(2.5);
    expect(track.list().map((u) => u.id)).toContain("A-SHELL");
  });
  it("applies fire-cycle effects", () => {
    expect(cycle(gun, [activeEffect({ type: "reloadTime", value: -0.3 })]).reloadSeconds).toBeCloseTo(1.4, 12);
    const rof = activeEffect({ type: "rateOfFire", value: 0.2, appliesTo: "nonAutomatic" });
    expect(cycle(gun, [rof]).rateOfFire).toBe(10);
    expect(cycle(testWeapon({ fireMode: "Single Shot" }), [rof]).rateOfFire).toBe(12);
    expect(cycle(gun, [activeEffect({ type: "magSize", value: 0.4 })]).magSize).toBe(28);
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
});

import { describe, expect, it } from "vitest";
import { gameData } from "../data";
import type { ActiveEffect } from "./resolve";
import {
  ailmentPower, chainShare, computeStatuses, coverage, decayDps, decayTickDamage, durationFactor, expectedStrongest,
  hitStatusFactor, procUptime, rankDurationRatio, type StatusInput,
} from "./status";
import { bossTarget, enemyTarget } from "./target";
import { activeEffect, tracker } from "./test-helpers";

const fx = activeEffect;
const input = (effects: ActiveEffect[], over: Partial<StatusInput> = {}): StatusInput => ({
  effects, target: bossTarget(), critChance: 0.4, blessedChance: 0, rateOfFire: 10,
  tormentKeys: new Set(), elements: gameData.elements, gameStatuses: gameData.game.statuses, elementalDuration: 1,
  track: tracker(), ...over,
});
const burn = (over = {}) => fx({ type: "status", status: "burn", uptime: "always", ...over });

describe("uptime helpers", () => {
  it("coverage", () => {
    expect([coverage(0.5, 1), coverage(1, 0.3), coverage(0.5, 0), coverage(0, 3)]).toEqual([0.5, 1, 0, 0]);
    expect(coverage(0.5, 2)).toBeCloseTo(0.75, 12);
    expect(coverage(0.75, 0.3)).toBeCloseTo(1 - 0.25 ** 0.3, 12);
  });
  it("procUptime", () => expect(procUptime(0.12, 3, 10)).toBeCloseTo(1 - 0.88 ** 30, 12));
  it("expectedStrongest", () => {
    expect(expectedStrongest([{ value: 0.25, uptime: 1 }, { value: 0.5, uptime: 0.5 }])).toEqual({ expected: 0.375, uptime: 1, strongest: 0.5 });
    expect(expectedStrongest([])).toEqual({ expected: 0, uptime: 0, strongest: 0 });
  });
  it("durationFactor never drops below zero", () => {
    const acute = fx({ type: "statusDuration", value: -0.7, mode: "flat" });
    expect(durationFactor([acute], 1, undefined)).toBeCloseTo(0.3, 12);
    expect(durationFactor([acute, fx({ type: "statusDuration", value: 0.25 })], 1, undefined)).toBeCloseTo(0.55, 12);
    expect([durationFactor([], 1, 50), durationFactor([], 1, 100), durationFactor([], 1, -100)]).toEqual([0.5, 0, 2]);
    expect(durationFactor([fx({ type: "statusDuration", value: -1.5, mode: "separate" })], 1, undefined)).toBe(0);
  });
  it("scales duration with Witchery and adds Acute flat", () => {
    const acute = fx({ type: "statusDuration", value: -0.7, mode: "flat" });
    const durBead = fx({ type: "statusDuration", value: 0.25, mode: "relative" });
    expect(durationFactor([acute, durBead], 1, undefined)).toBeCloseTo(0.55, 12);
    expect(durationFactor([acute], 1.299, undefined)).toBeCloseTo(0.599, 12);
    expect(durationFactor([acute], 0.5, undefined)).toBe(0);
  });
  it("applies separate duration effects as their own factor", () =>
    expect(durationFactor([fx({ type: "statusDuration", value: 0.25, mode: "separate" })], 2, undefined)).toBeCloseTo(2.5, 12));
  it("shortens Freeze on bosses and lengthens Decay", () => {
    expect(rankDurationRatio("freeze", "boss", gameData.game.statuses)).toBeCloseTo(0.25, 12);
    expect(rankDurationRatio("decay", "boss", gameData.game.statuses)).toBe(3);
    expect(rankDurationRatio("burn", "major", gameData.game.statuses)).toBe(1);
  });
});

describe("computeStatuses", () => {
  it("lets ailment power boost only bead-affected sources", () => {
    const acute = fx({ type: "ailmentPower", value: 1 });
    expect(computeStatuses(input([burn(), acute])).burn.expected).toBe(0.5);
    expect(computeStatuses(input([burn({ magnitude: 0.5, affectedByBeads: false }), acute])).burn.expected).toBe(0.5);
  });
  it("combines sources by the strongest active one", () =>
    expect(computeStatuses(input([burn(), burn({ magnitude: 0.5, uptime: "medium" })])).burn).toEqual({ uptime: 1, expected: 0.375, strongest: 0.5 }));
  it("shortens statuses by the target's status resistance", () => {
    const halberdier = enemyTarget("halberdier", "normal", gameData, tracker(), null)!;   // burn 50
    expect(computeStatuses(input([burn({ uptime: "medium" })], { target: halberdier })).burn.uptime).toBeCloseTo(1 - 0.5 ** 0.5, 12);
  });
  it("uses a proc uptime for Blessed Aim triggers", () =>
    expect(computeStatuses(input([burn({ uptime: { on: "blessed", seconds: 3 } })], { blessedChance: 0.12 })).burn.uptime)
      .toBeCloseTo(1 - 0.88 ** 30, 12));
  it("lets the player override uptimes", () => {
    const s = computeStatuses(input([], { track: tracker({ "A-UPTIME-BURN": 0.6, "A-UPTIME-DECAY": 0.6 }) }));
    expect(s.burn).toMatchObject({ uptime: 0.6, expected: 0.15 });
    expect(s.decay.expected).toBe(0);
  });
  it("keeps a status off an immune target even under an override", () => {
    const golem = enemyTarget("stone-golem", "normal", gameData, tracker(), null)!;   // burn 100
    expect(computeStatuses(input([], { target: golem, track: tracker({ "A-UPTIME-BURN": 1 }) })).burn)
      .toMatchObject({ uptime: 0, expected: 0 });
  });
  it("handles stun", () => {
    expect(computeStatuses(input([])).stunUptime).toBe(0);
    expect(computeStatuses(input([], { track: tracker({ "A-UPTIME-STUN": 0.5 }) })).stunUptime).toBe(0.5);
    expect(computeStatuses(input([], { track: tracker({ "A-UPTIME-STUN": 0.5 }), tormentKeys: new Set(["noStun"]) })).stunUptime).toBe(0);
  });
  it("applies Torment status power", () =>
    expect(computeStatuses(input([burn()], { tormentKeys: new Set(["burnPowerUp"]), track: tracker({ "A-T-POWER": 2 }) })).burn.expected).toBe(0.5));
  it("combines uptimes for the elemental bonus", () =>
    expect(computeStatuses(input([burn({ uptime: "medium" }), fx({ type: "status", status: "freeze", uptime: "medium" })], { target: { ...bossTarget(), durationRow: "normal" } })).anyUptime).toBe(0.75));
});

describe("status damage", () => {
  const state = (effects: ActiveEffect[]) => computeStatuses(input(effects));
  const shock = (chain: number) => fx({ type: "status", status: "shock", uptime: "always", chain });
  const decay = (tick: number) => fx({ type: "status", status: "decay", uptime: "always", tick });
  const e = gameData.elements;
  const gs = gameData.game.statuses;
  it("counts only Burn, since Freeze and Stun join the hit's PostAdd stage", () => {
    const freeze = fx({ type: "status", status: "freeze", uptime: "always" });
    expect(hitStatusFactor(state([burn()]), e, gs)).toBe(1.25);
    expect(hitStatusFactor(state([freeze]), e, gs)).toBe(1);
    expect(hitStatusFactor(state([burn(), freeze]), e, gs)).toBe(1.25);
    expect(hitStatusFactor({ ...state([burn()]), stunUptime: 1 }, e, gs)).toBe(1.25);
  });
  it("raises the Burn bonus ×2.3 on shocked targets", () => expect(hitStatusFactor(state([burn(), shock(0.3)]), e, gs)).toBeCloseTo(1.575, 12));
  it("chains Shock only to extra targets", () => {
    expect(chainShare(state([shock(0.75)]), 2, undefined, e)).toBe(1.125);
    expect(chainShare(state([shock(0.75)]), 0, undefined, e)).toBe(0);
    expect(chainShare(state([shock(0.75)]), 2, 50, e)).toBe(0.5625);
  });
  it("adds Decay with tick rate, Necrosis and Earth resistance", () => {
    expect(decayDps(state([decay(15)]), e, gs, undefined, tracker())).toBe(60);
    expect(decayDps(state([decay(15), fx({ type: "decayTick", value: 0.2 })]), e, gs, undefined, tracker())).toBeCloseTo(72, 12);
    expect(decayDps(state([decay(15)]), e, gs, 100, tracker())).toBe(0);
  });
  it("does not boost Decay ticks with Stun", () =>
    expect(decayTickDamage({ ...state([fx({ type: "status", status: "decay", uptime: "always", tick: 10 })]), stunUptime: 1 }, e, gs, undefined)).toBe(10));
  it("boosts weapon statuses with Barachiel's status power", () => {
    const b = { ...burn(), source: { kind: "weapon" as const, slug: "test" } };
    const power = fx({ type: "weaponStatusPower", value: 0.25 });
    expect(state([b, power]).burn.expected).toBeCloseTo(0.3125, 12);
    expect(state([burn(), power]).burn.expected).toBeCloseTo(0.25, 12);
  });
  it("scales spell statuses by spell status power", () => {
    const power = fx({ type: "spellStatusPower", value: -0.75 });
    const fromSpell = { ...burn(), source: { kind: "spell" as const, slug: "test" } };
    const fromWeapon = { ...burn(), source: { kind: "weapon" as const, slug: "test" } };
    expect(state([fromSpell, power]).burn.expected).toBeCloseTo(0.0625, 12);
    expect(state([fromWeapon, power]).burn.expected).toBeCloseTo(0.25, 12);
  });
  it("shortens Freeze coverage by enemy rank", () => {
    const freeze = fx({ type: "status", status: "freeze", uptime: "medium" });
    const boss = computeStatuses(input([freeze])).freeze.uptime;
    expect(boss).toBeCloseTo(1 - 0.5 ** 0.25, 12);
  });
});

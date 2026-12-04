import { describe, expect, it } from "vitest";
import { gameData } from "../data";
import type { EffectInput } from "../data/schema";
import {
  critChances, critMultiplier, expectedCrit, expectedHit, type CritParams, type HitInput,
} from "./hit";
import type { ActiveEffect } from "./resolve";
import { bossTarget, crowdTarget, enemyTarget } from "./target";
import { activeEffect, noStatuses, scenarioWith, testWeapon, tracker } from "./test-helpers";

const base: CritParams = { w: 0.4, pBA: 0, mc: 1.5, critBonus: 0, nonCritBonus: 0, blessedBonus: 0, critOnly: false, noCrits: false };
describe("expectedCrit", () => {
  it("matches the spec formula", () => expect(expectedCrit(base)).toBeCloseTo(1.2, 12));
  it("adds Blessed Aim and Blessed Hits", () => expect(expectedCrit({ ...base, pBA: 0.2, blessedBonus: 0.5 })).toBeCloseTo(0.48 + 0.6 + 0.27, 12));
  it("drops non-critical hits under Torment IV", () => expect(expectedCrit({ ...base, pBA: 0.2, critOnly: true })).toBeCloseTo(0.78, 12));
  it("has no crits under Torment VI", () => expect(expectedCrit({ ...base, nonCritBonus: 0.2, noCrits: true })).toBeCloseTo(1.2, 12));
  it("deals nothing when only crits count and nothing can crit", () =>
    expect(expectedCrit({ ...base, critOnly: true, noCrits: true })).toBe(0));
  it("applies crit and non-crit bonuses to their own hits", () =>
    expect(expectedCrit({ ...base, critBonus: 0.15, nonCritBonus: 0.2 })).toBeCloseTo(0.72 + 0.69, 12));
  it("matches the wiki example 38 × 1.34 ≈ 51", () => expect(Math.round(38 * critMultiplier(134))).toBe(51));
});

describe("critChances", () => {
  it("adds Blessed Aim outside weak spots", () => {
    const c = critChances(0.4, 0.2, new Set());
    expect(c.crit).toBeCloseTo(0.52, 12);
    expect(c.blessed).toBeCloseTo(0.12, 12);
  });
  it("is zero without crits", () => expect(critChances(0.4, 0.2, new Set(["noCrits"]))).toEqual({ crit: 0, blessed: 0 }));
});

describe("expectedHit", () => {
  const gun = testWeapon();   // damage 10, crit 150 %
  const hit = (effects: ActiveEffect[], over: Partial<HitInput> = {}) => expectedHit({
    weapon: gun, role: "main", baseDamage: gun.damage, effects, target: crowdTarget(scenarioWith({}), tracker()),
    blessedChance: 0, statuses: noStatuses(), tormentKeys: new Set(), elements: gameData.elements, gameStatuses: gameData.game.statuses, track: tracker(), ...over,
  });
  const dmg = (category: string, value: number, uptime = "always") => activeEffect({ type: "damage", category, value, uptime } as EffectInput);
  it("multiplies the parts", () => expect(hit([]).expected).toBeCloseTo(12, 12));
  it("adds within a category and multiplies across", () => {
    const effects = [dmg("weapon", 0.1), dmg("weapon", 0.15), dmg("powerful", 0.25)];
    expect(hit(effects, { target: bossTarget() }).bonusFactor).toBeCloseTo(1.5625, 12);
    expect(hit(effects).bonusFactor).toBeCloseTo(1.25, 12);
  });
  it("weights conditional bonuses", () => {
    expect(hit([dmg("weapon", 0.4, "medium")]).bonusFactor).toBeCloseTo(1.2, 12);
    expect(hit([dmg("burning", 0.25)], { statuses: { ...noStatuses(), burn: { uptime: 0.5, expected: 0.125, strongest: 0.25 } } }).bonusFactor).toBeCloseTo(1.125, 12);
    expect(hit([dmg("elemental", 0.1)], { statuses: { ...noStatuses(), anyUptime: 0.75 } }).bonusFactor).toBeCloseTo(1.075, 12);
    expect(hit([dmg("eliteAscended", 1)], { target: crowdTarget(scenarioWith({ variant: "eliteAscended" }), tracker()) }).bonusFactor).toBe(2);
    expect(hit([dmg("eliteAscended", 1)], { target: crowdTarget(scenarioWith({ variant: "elite" }), tracker()) }).bonusFactor).toBe(1);
    expect(hit([activeEffect({ type: "damage", category: "weapon", value: -0.25, appliesTo: "main" })], { role: "backup" }).bonusFactor).toBe(1);
  });
  it("uses the Blessed Aim chance it is given", () =>
    expect(hit([activeEffect({ type: "blessedHits", value: 0.5 })], { blessedChance: 0.2 }).critFactor).toBeCloseTo(1.35, 12));
  it("applies physical resistance without going negative", () => {
    const enemy = (slug: string) => enemyTarget(slug, "normal", gameData, tracker(), null)!;
    expect(hit([], { target: enemy("grenadier") }).resistanceFactor).toBeCloseTo(0.65, 12);
    expect(hit([], { target: enemy("stone-golem") }).resistanceFactor).toBeCloseTo(0.4, 12);
    expect(hit([], { target: { ...enemy("husk"), resistances: { physical: 150 } } }).resistanceFactor).toBe(0);
  });
  it("applies the Torment range rules", () => {
    const close = testWeapon({ range: "Close" });
    expect(hit([], { tormentKeys: new Set(["rangeRuleClose"]) }).rangeFactor).toBe(0.5);
    expect(hit([], { weapon: close, tormentKeys: new Set(["rangeRuleClose"]) }).rangeFactor).toBe(1);
    expect(hit([], { weapon: close, tormentKeys: new Set(["rangeRuleFar"]) }).rangeFactor).toBe(0.5);
    expect(hit([], { tormentKeys: new Set(["rangeRuleClose"]), track: tracker({ "A-T-RANGE": 0.3 }) }).rangeFactor).toBe(0.3);
  });
  it("applies Torment I to your weapons unless A-T1-SCOPE is 0", () => {
    expect(hit([], { tormentKeys: new Set(["rangedDamageUp"]) }).bonusFactor).toBe(1.25);
    expect(hit([], { tormentKeys: new Set(["rangedDamageUp"]), track: tracker({ "A-T1-SCOPE": 0 }) }).bonusFactor).toBe(1);
  });
  it("counts every hit on a burning enemy as critical with Critical Burn", () =>
    expect(hit([activeEffect({ type: "critOnStatus", status: "burn" })],
      { statuses: { ...noStatuses(), burn: { uptime: 0.5, expected: 0, strongest: 0 } } }).critFactor).toBeCloseTo(0.5 * 1.2 + 0.5 * 1.5, 12));
  it("records the assumptions it uses", () => {
    const track = tracker();
    hit([], { track });
    expect(track.list().map((u) => u.id)).toEqual(["A-CRIT", "A-FALLOFF", "A-WEAKSPOT"]);
  });
  it("reads no crit assumptions under Torment VI and ignores Critical Burn", () => {
    const track = tracker();
    const r = hit([activeEffect({ type: "critOnStatus", status: "burn" })],
      { tormentKeys: new Set(["noCrits"]), track, statuses: { ...noStatuses(), burn: { uptime: 1, expected: 0, strongest: 0 } } });
    expect(r.critFactor).toBe(1);
    expect(track.list().map((u) => u.id)).toEqual(["A-FALLOFF"]);
  });
  const ids = (effects: ActiveEffect[], over: Partial<HitInput> = {}) => {
    const track = tracker();
    hit(effects, { track, ...over });
    return track.list().map((u) => u.id);
  };
  it("records A-STACK only when a damage effect applies", () => {
    expect(ids([dmg("weapon", 0.1)])).toContain("A-STACK");
    expect(ids([activeEffect({ type: "damage", category: "weapon", value: 0.1, appliesTo: "main" })], { role: "backup" })).not.toContain("A-STACK");
    expect(ids([], { tormentKeys: new Set(["rangedDamageUp"]) })).toContain("A-STACK");
  });
  it("records A-POWERFUL only when a powerful bonus applies", () => {
    expect(ids([dmg("powerful", 0.25)])).toContain("A-POWERFUL");
    expect(ids([activeEffect({ type: "damage", category: "powerful", value: 0.25, appliesTo: "main" })], { role: "backup" })).not.toContain("A-POWERFUL");
    expect(ids([dmg("weapon", 0.1)], { target: bossTarget() })).not.toContain("A-POWERFUL");
  });
});

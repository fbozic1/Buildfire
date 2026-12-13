import { describe, expect, it } from "vitest";
import { gameData } from "../data";
import type { EffectInput } from "../data/schema";
import type { ActiveEffect } from "./resolve";
import { ailmentPower, chainShare, computeStatuses, decayTickDamage } from "./status";
import { bossTarget } from "./target";
import { DEFAULT_SCENARIO } from "./defaults";
import { evaluateBuild } from "./evaluate";
import { activeEffect, buildWith, scenarioWith, tracker } from "./test-helpers";
import type { Scenario } from "./types";

// Golden values from https://witchfire.wiki.gg/wiki/Elements (spec §9).
const beadFx = (slug: string) =>
  gameData.effects.find((x) => x.kind === "bead" && x.slug === slug)!.effects
    .filter((x) => x.type === "ailmentPower")
    .map((x) => activeEffect(x));
const apb = beadFx("ailment-power-bead-i");
const acute = beadFx("acute-ailment-bead");
const state = (effects: ActiveEffect[]) => computeStatuses({
  effects, target: bossTarget(), critChance: 0, blessedChance: 0, rateOfFire: 1,
  tormentKeys: new Set(), elements: gameData.elements, gameStatuses: gameData.game.statuses, elementalDuration: 1, track: tracker(),
});
const always = (over: object) => activeEffect({ type: "status", uptime: "always", ...over } as EffectInput);

describe("wiki golden values", () => {
  it("bead multipliers: 1.25, 2 and 2.25", () =>
    expect([ailmentPower(apb), ailmentPower(acute), ailmentPower([...apb, ...acute])]).toEqual([1.25, 2, 2.25]));
  it("Burn magnitudes: 25 / 31.25 / 50 / 56.25 %", () =>
    expect([[], apb, acute, [...apb, ...acute]].map((b) => state([always({ status: "burn" }), ...b]).burn.expected))
      .toEqual([0.25, 0.3125, 0.5, 0.5625]));
  it("Decay with Burn: 15 × 1.25 × 1.5 = 28.125", () =>
    expect(decayTickDamage(state([always({ status: "decay", tick: 15 }), always({ status: "burn" })]), gameData.elements, gameData.game.statuses, undefined))
      .toBeCloseTo(28.125, 12));
  it("Shock bounces: Fatum 75 % then 37.5 %", () => {
    const fatum = state([always({ status: "shock", chain: 0.75 })]);
    expect(chainShare(fatum, 1, undefined, gameData.elements)).toBe(0.75);
    expect(chainShare(fatum, 2, undefined, gameData.elements) - 0.75).toBe(0.375);
  });
});

// Hand-computed with the neutral build: Crowd, w = 0.4, Blessed Aim 0, Mysterium 0 (spec §9).
// The Crowd's standard weak spot (1, 1.2) gives 1 + 0.2 × CSM, the wiki's crit percentage (spec §6.5).
const solo = (slug: string, slot: "main" | "demonic" = "main", scenario: Scenario = DEFAULT_SCENARIO) => {
  const weapons = slot === "main" ? { main: { slug, mysterium: 0 as const }, backup: null, demonic: null } : { main: null, backup: null, demonic: slug };
  return evaluateBuild(buildWith({ weapons }), scenario, gameData)[slot]!;
};
describe("hand-computed DPS", () => {
  it("All-Seeing Eye (bolt action)", () => {
    const r = solo("all-seeing-eye");
    expect(r.hit.expected).toBeCloseTo(38 * (0.6 + 0.4 * 1.34), 9);
    expect(r.burstDps).toBeCloseTo(38 * 1.136 * 1, 9);
    expect(r.sustainedDps).toBeCloseTo((6 * 38 * 1.136) / (6 / 1 + 4.25), 9);
  });
  it("Angelus (auto rifle)", () => expect(solo("angelus").sustainedDps).toBeCloseTo((70 * 13 * 1.072) / (70 / (1000 / 120) + 4), 9));
  it("Echo (shotgun, shell reload)", () => expect(solo("echo").sustainedDps).toBeCloseTo((6 * 95 * 1.04) / (6 / (1000 / 560) + (3.1318927 + 4 * 0.69898856 + 2.75) / (0.7 / 0.6)), 9));
  it("Vulture per full load", () => expect(solo("vulture", "demonic").ammoEconomy).toBeCloseTo((5 + 10) * 200 * 1.2, 9));
  it("Tempest uses the ramp average of the game files", () =>
    expect(solo("tempest", "demonic").ammoEconomy).toBeCloseTo((40 + 120) * 20.9625 * 1.12, 9));
  it("Tempest on a Galley Slave: Air resistance 60 %, not physical 50 %", () => {
    const r = solo("tempest", "demonic", scenarioWith({ target: "enemy", enemy: "galley-slave" }));
    expect(r.hit.resistanceFactor).toBeCloseTo(0.4, 12);
    expect(r.hit.expected).toBeCloseTo(20.9625 * 1.12 * 0.4, 9);
    // Time to kill on the reference Galley Slave (health 3000): ⌈3000 ÷ (20.9625 × 1.12 × 0.4)⌉ = 320 shots.
    expect(r.ttk.find((t) => t.enemy === "galley-slave")?.shots).toBe(320);
  });
  it("All-Seeing Eye on a Holy Sister: head ×(1 + 0.5 × 1.7) = ×1.85, physical resistance 35 %", () =>
    expect(solo("all-seeing-eye", "main", scenarioWith({ target: "enemy", enemy: "holy-sister" })).hit.expected)
      .toBeCloseTo(38 * (0.6 + 0.4 * 1.85) * 0.65, 9));
  it("All-Seeing Eye at Mysterium 0 has no health-threshold bonus", () =>
    expect(solo("all-seeing-eye", "main", scenarioWith({})).hit.expected).toBeCloseTo(38 * 1.136, 9));
  it("Freeze and Stun multiply: ×3, as G5 measured for Freeze and Anti-Element", () =>
    expect(solo("all-seeing-eye", "main", scenarioWith({ overrides: { "A-UPTIME-FREEZE": 1, "A-UPTIME-STUN": 1 } })).hit.expected)
      .toBeCloseTo(38 * 1.136 * 3, 9));
});

// Hand-computed at a distance (spec §6.6): damage falls off past the aimed range, Torments III and IV check 18 m.
describe("hand-computed hits at a distance", () => {
  it("All-Seeing Eye at 33.6 m: full damage to 17 × 1.8 = 30.6 m, then 6 m down to 5 %, so ×(1 − 0.95 × 3 ÷ 6)", () =>
    expect(solo("all-seeing-eye", "main", scenarioWith({ distance: 33.6 })).hit.expected).toBeCloseTo(38 * 1.136 * (1 - 0.95 * 0.5), 9));
  it("Echo in Torment IV: 18 m is past 9 × 1.1 + 8 = 17.9 m, so the 10 % floor, and only weak-spot crits count", () => {
    const r = solo("echo", "main", scenarioWith({ torment: "iv" }));
    expect([r.distance, r.hit.falloffFactor, r.hit.rangeFactor]).toEqual([18, 0.1, 1]);
    expect(r.hit.expected).toBeCloseTo(95 * 0.1 * 0.4 * 1.1, 9);
  });
  it("All-Seeing Eye in Torment III at 20 m: ×1.5 for ranged damage, ×0.5 past 18 m when A-T-RANGE is 0.5", () =>
    expect(solo("all-seeing-eye", "main", scenarioWith({ torment: "iii", distance: 20, overrides: { "A-T-RANGE": 0.5 } })).hit.expected)
      .toBeCloseTo(38 * 1.136 * 1.5 * 0.5, 9));
  it("All-Seeing Eye in Torment III at 20 m deals nothing past 18 m by default", () =>
    expect(solo("all-seeing-eye", "main", scenarioWith({ torment: "iii", distance: 20 })).hit.expected).toBe(0));
  it("Whisper at 12 m: 50 from its distance curve", () =>
    expect(solo("whisper", "demonic", scenarioWith({ distance: 12 })).hit.expected).toBeCloseTo(50, 3));
});

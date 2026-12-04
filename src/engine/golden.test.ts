import { describe, expect, it } from "vitest";
import { gameData } from "../data";
import type { EffectInput } from "../data/schema";
import type { ActiveEffect } from "./resolve";
import { ailmentPower, chainShare, computeStatuses, decayTickDamage } from "./status";
import { bossTarget } from "./target";
import { activeEffect, tracker } from "./test-helpers";

// Golden values from https://witchfire.wiki.gg/wiki/Elements (spec §9).
const beadFx = (slug: string) =>
  gameData.effects.find((x) => x.kind === "bead" && x.slug === slug)!.effects
    .filter((x) => x.type === "ailmentPower")
    .map((x) => activeEffect(x));
const apb = beadFx("ailment-power-bead-i");
const acute = beadFx("acute-ailment-bead");
const state = (effects: ActiveEffect[]) => computeStatuses({
  effects, target: bossTarget(tracker()), critChance: 0, blessedChance: 0, rateOfFire: 1,
  tormentKeys: new Set(), elements: gameData.elements, track: tracker(),
});
const always = (over: object) => activeEffect({ type: "status", uptime: "always", ...over } as EffectInput);

describe("wiki golden values", () => {
  it("bead multipliers: 1.25, 2 and 2.25", () =>
    expect([ailmentPower(apb), ailmentPower(acute), ailmentPower([...apb, ...acute])]).toEqual([1.25, 2, 2.25]));
  it("Burn magnitudes: 25 / 31.25 / 50 / 56.25 %", () =>
    expect([[], apb, acute, [...apb, ...acute]].map((b) => state([always({ status: "burn" }), ...b]).burn.expected))
      .toEqual([0.25, 0.3125, 0.5, 0.5625]));
  it("Decay with Burn: 15 × 1.25 × 1.5 = 28.125", () =>
    expect(decayTickDamage(state([always({ status: "decay", tick: 15 }), always({ status: "burn" })]), gameData.elements, undefined))
      .toBeCloseTo(28.125, 12));
  it("Shock bounces: Fatum 75 % then 37.5 %", () => {
    const fatum = state([always({ status: "shock", chain: 0.75 })]);
    expect(chainShare(fatum, 1, undefined, gameData.elements)).toBe(0.75);
    expect(chainShare(fatum, 2, undefined, gameData.elements) - 0.75).toBe(0.375);
  });
});

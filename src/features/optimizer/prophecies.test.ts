import { describe, expect, it } from "vitest";
import { gameData } from "../../data";
import { evaluateBuild, itemMathStatus } from "../../engine";
import type { GnosisLevelNumber } from "../../engine";
import { initialPlannerState } from "../planner/state";
import type { PlannerState } from "../planner/state";
import { defaultTormentSettings, toPlannerState } from "./model";
import { prophecyShortName, rankProphecies, withProphecies } from "./prophecies";
import { storedTormentBuilds } from "./stored";

const pick = storedTormentBuilds("i", "crowd")![0]!.pick;
const baseState = toPlannerState(pick, { ...defaultTormentSettings("i", gameData), target: "crowd" }, gameData);

function atGnosis(gnosis: GnosisLevelNumber): PlannerState {
  return { ...baseState, build: { ...baseState.build, gnosis, prophecies: [], arcana: [] } };
}
function addArcanum(state: PlannerState, slug: string): PlannerState {
  return { ...state, build: { ...state.build, arcana: [...state.build.arcana, { slug, tier: 0 }] } };
}
function arcanaOf(prophecySlug: string) {
  const prophecy = gameData.prophecies.find((p) => p.slug === prophecySlug)!;
  return gameData.arcana.filter((a) => a.prophecyTypes.includes(prophecy.arcanaType));
}
function mainDps(state: PlannerState): number {
  const v = evaluateBuild(state.build, state.scenario, gameData).main?.sustainedDps ?? 0;
  return Number.isFinite(v) ? v : 0;
}
function averageInTest(prophecySlug: string): number {
  const state = atGnosis(6);
  const base = mainDps(state);
  const arcana = arcanaOf(prophecySlug);
  let sum = 0;
  for (const a of arcana) {
    if (itemMathStatus(gameData, "arcanum", a.slug) === "not-in-math") continue;
    sum += mainDps(addArcanum(state, a.slug)) - base;
  }
  return sum / arcana.length;
}
function inMathArcanaWithAProphecy() {
  const types = new Set(gameData.prophecies.map((p) => p.arcanaType));
  return gameData.arcana.filter(
    (a) => itemMathStatus(gameData, "arcanum", a.slug) !== "not-in-math" && a.prophecyTypes.some((t) => types.has(t)),
  );
}

describe("rankProphecies", () => {
  it("gives no Prophecies below Gnosis IV", () => expect(rankProphecies(atGnosis(3), gameData)).toEqual([]));
  it("fills at most the Gnosis's Prophecy slots", () => {
    expect(rankProphecies(atGnosis(4), gameData).length).toBeLessThanOrEqual(3);
    expect(rankProphecies(atGnosis(5), gameData).length).toBeLessThanOrEqual(5);
    expect(rankProphecies(atGnosis(6), gameData).length).toBeLessThanOrEqual(7);
  });
  it("ranks by the average gain of the Prophecy's Arcana", () => {
    const choices = rankProphecies(atGnosis(6), gameData);
    expect(choices.length).toBeGreaterThan(0);
    const top = choices[0]!;
    expect(top.average).toBeCloseTo(averageInTest(top.slug), 9);
    for (let i = 1; i < choices.length; i++) {
      expect(choices[i - 1]!.average).toBeGreaterThanOrEqual(choices[i]!.average - 1e-9);
    }
  });
  it("counts an Arcanum the build already has as no gain", () => {
    const before = rankProphecies(atGnosis(6), gameData)[0]!;
    const after = rankProphecies(addArcanum(atGnosis(6), before.best!.slug), gameData);
    expect(after.find((c) => c.slug === before.slug)?.best?.slug).not.toBe(before.best!.slug);
  });
  it("never picks a Prophecy whose Arcana are all outside the math", () => {
    const slugs = rankProphecies(atGnosis(6), gameData).map((c) => c.slug);
    expect(slugs).not.toContain("prophecy-of-air");
    expect(slugs).not.toContain("prophecy-of-witchfire");
  });
  it("measures each Arcanum once", () => {
    let calls = 0;
    rankProphecies(atGnosis(6), gameData, (b, s, d) => { calls++; return evaluateBuild(b, s, d); });
    expect(calls).toBeLessThanOrEqual(1 + inMathArcanaWithAProphecy().length);
  });
  it("gives no Prophecies without a Main weapon", () => expect(rankProphecies(initialPlannerState(), gameData)).toEqual([]));
});

describe("prophecyShortName and withProphecies", () => {
  it("shortens Prophecy names", () => {
    expect(prophecyShortName("Prophecy of the Bull")).toBe("Bull");
    expect(prophecyShortName("Prophecy of Dead Eyes")).toBe("Dead Eyes");
    expect(prophecyShortName("Prophecy of Fire")).toBe("Fire");
  });
  it("sets the build's Prophecies in order", () => {
    const choices = rankProphecies(atGnosis(6), gameData);
    expect(withProphecies(atGnosis(6), choices).build.prophecies).toEqual(choices.map((c) => c.slug));
  });
});

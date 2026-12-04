import { describe, expect, it } from "vitest";
import { gameData } from "../data";
import { bossTarget, crowdTarget, enemyTarget, variantHealthMultiplier } from "./target";
import { scenarioWith, tracker } from "./test-helpers";
import type { EngineWarning, Variant } from "./types";

describe("targets", () => {
  it("builds the generic targets", () => {
    expect(crowdTarget(scenarioWith({ variant: "elite" }), tracker())).toMatchObject(
      { kind: "crowd", label: "crowd", rank: "Minor", powerful: false, eliteOrAscended: true, variant: "elite", extraTargets: 2, resistances: {} });
    expect(bossTarget()).toMatchObject(
      { kind: "boss", label: "boss", rank: "Familiar", powerful: true, eliteOrAscended: false, variant: "normal", extraTargets: 0 });
    expect(crowdTarget(scenarioWith({}), tracker({ "A-CROWD": 3.6 })).extraTargets).toBe(4);
  });
  it("marks powerful enemies", () => {
    const p = (slug: string, v: Variant = "normal", o = {}) => enemyTarget(slug, v, gameData, tracker(o), null)!.powerful;
    expect([p("anointer"), p("widow"), p("watch-commander"), p("sentinel"), p("handgunner")]).toEqual([true, true, true, false, false]);
    expect(p("handgunner", "elite")).toBe(false);
    expect(p("handgunner", "elite", { "A-POWERFUL": 1 })).toBe(true);
  });
  it("decides powerful targets without recording A-POWERFUL", () => {
    const t = tracker({ "A-POWERFUL": 1 });
    expect(crowdTarget(scenarioWith({ variant: "elite" }), t).powerful).toBe(true);
    expect(enemyTarget("handgunner", "elite", gameData, t, null)!.powerful).toBe(true);
    expect(enemyTarget("widow", "normal", gameData, t, null)!.powerful).toBe(true);
    expect(t.list().map((u) => u.id)).not.toContain("A-POWERFUL");
  });
  it("falls back to normal for variants an enemy lacks", () => {
    const warnings: EngineWarning[] = [];
    expect(enemyTarget("widow", "elite", gameData, tracker(), warnings)!.variant).toBe("normal");
    expect(enemyTarget("swordsman", "eliteAscended", gameData, tracker(), warnings)!.variant).toBe("eliteAscended");
    expect(enemyTarget("arcabusier", "eliteAscended", gameData, tracker(), null)!.variant).toBe("normal");
    expect(enemyTarget("no-such-enemy", "normal", gameData, tracker(), warnings)).toBeNull();
    expect(warnings).toEqual([{ code: "variantUnavailable", slug: "widow" }, { code: "unknownItem", slug: "no-such-enemy" }]);
  });
  it("multiplies variant health", () =>
    expect((["normal", "elite", "ascended", "eliteAscended"] as const).map((v) => variantHealthMultiplier(v, tracker()))).toEqual([1, 2, 2, 4]));
});

import { describe, expect, it } from "vitest";
import { gameData } from "../data";
import { bossTarget, crowdTarget, enemyTarget, STANDARD_WEAK_SPOT, variantHealthMultiplier, weakSpotOf } from "./target";
import { scenarioWith, tracker } from "./test-helpers";
import type { EngineWarning, Variant } from "./types";

describe("targets", () => {
  it("builds the generic targets", () => {
    expect(crowdTarget(scenarioWith({ variant: "elite" }), tracker())).toMatchObject(
      { kind: "crowd", label: "crowd", rank: "Minor", type: "Minor", powerful: false, weakSpot: STANDARD_WEAK_SPOT, durationRow: "normal",
        eliteAndAscended: false, variant: "elite", extraTargets: 2, resistances: {} });
    expect(crowdTarget(scenarioWith({ variant: "eliteAscended" }), tracker()).eliteAndAscended).toBe(true);
    expect(bossTarget()).toMatchObject(
      { kind: "boss", label: "boss", rank: "Familiar", type: "Boss", powerful: true, weakSpot: STANDARD_WEAK_SPOT, durationRow: "boss",
        eliteAndAscended: false, variant: "normal", extraTargets: 0 });
    expect(crowdTarget(scenarioWith({}), tracker({ "A-CROWD": 3.6 })).extraTargets).toBe(4);
  });
  const t = (slug: string, v: Variant = "normal") => enemyTarget(slug, v, gameData, tracker(), [])!;
  it("reads weak spots", () => {
    expect(t("husk").weakSpot).toEqual({ base: 1, crit: 1.2 });
    expect(t("holy-sister").weakSpot).toEqual({ base: 1, crit: 1.5 });
    expect(t("executioner").weakSpot.crit).toBe(1);
    expect(weakSpotOf([])).toEqual(STANDARD_WEAK_SPOT);
  });
  it("takes the section with the highest multiplier when none is the default", () => {
    // Invented sections: the highest crit is the Horn (1 × 1.5 = 1.5), the highest multiplier the Core (2 × 1.2 = 2.4).
    const section = (name: string, base: number, crit: number) =>
      ({ name, critical: { base, crit, isDefault: false, enabled: true }, hitPoints: 0, blocksDamage: false });
    expect(weakSpotOf([section("Horn", 1, 1.5), section("Core", 2, 1.2)])).toEqual({ base: 2, crit: 1.2 });
    expect(weakSpotOf([section("Core", 2, 1.2), section("Horn", 1, 1.5)])).toEqual({ base: 2, crit: 1.2 });
  });
  it("counts Miniboss, Boss and Whispered as powerful", () =>
    expect(["stone-golem", "anointer", "dimacher", "prophet-of-the-whispering-god", "warden"].map((s) => t(s).powerful)).toEqual([false, true, true, true, false]));
  it("does not make variants powerful and does not record A-POWERFUL", () => {
    const tr = tracker({ "A-POWERFUL": 1 });
    expect(crowdTarget(scenarioWith({ variant: "elite" }), tr).powerful).toBe(false);
    expect(enemyTarget("handgunner", "elite", gameData, tr, null)!.powerful).toBe(false);
    expect(tr.list().map((u) => u.id)).not.toContain("A-POWERFUL");
  });
  it("maps types to duration rows", () => expect([t("husk"), t("grenadier"), t("anointer")].map((x) => x.durationRow)).toEqual(["normal", "major", "boss"]));
  it("reads resistances from the game files", () => {
    const g = gameData.game.enemies.find((e) => e.slug === "husk")!;
    expect(t("husk").resistances).toMatchObject({
      physical: (g.resistances.global + g.resistances.physical) * 100, burn: (g.statusResistances.global + g.statusResistances.fire) * 100,
    });
    expect(t("husk").health).toBe(g.health);
  });
  it("multiplies variant health", () =>
    expect((["normal", "elite", "ascended", "eliteAscended"] as const).map((v) => variantHealthMultiplier(v, tracker()))).toEqual([1, 2, 2, 4]));
  it("falls back to wiki data", () => {
    const data = { ...gameData, game: { ...gameData.game, enemies: [] } };
    expect(enemyTarget("anointer", "normal", data, tracker(), [])).toMatchObject({ type: "Miniboss", weakSpot: STANDARD_WEAK_SPOT, powerful: true });
  });
  it("treats a wiki Other enemy without game data as a non-powerful Major", () => {
    const data = { ...gameData, game: { ...gameData.game, enemies: [] } };
    expect(enemyTarget("stone-golem", "normal", data, tracker(), [])).toMatchObject({ rank: "Other", type: "Major", powerful: false, durationRow: "major" });
  });
  it("falls back to normal for variants an enemy lacks", () => {
    const warnings: EngineWarning[] = [];
    expect(enemyTarget("widow", "elite", gameData, tracker(), warnings)!.variant).toBe("normal");
    expect(enemyTarget("swordsman", "eliteAscended", gameData, tracker(), warnings)!.variant).toBe("eliteAscended");
    expect(enemyTarget("arcabusier", "eliteAscended", gameData, tracker(), null)!.variant).toBe("normal");
    expect(enemyTarget("no-such-enemy", "normal", gameData, tracker(), warnings)).toBeNull();
    expect(warnings).toEqual([{ code: "variantUnavailable", slug: "widow" }, { code: "unknownItem", slug: "no-such-enemy" }]);
  });
});

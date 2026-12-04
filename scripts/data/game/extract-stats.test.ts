import { describe, expect, it } from "vitest";
import { GameStatsSchema, GameStatusesSchema, GameTormentsSchema } from "../../../src/data/schema";
import { extractStats, extractStatuses, extractTorments } from "./extract-stats";
import { FIXTURE_MANIFEST, FIXTURE_ROOT } from "./fixtures";

describe("extractStats", () => {
  it("returns weights, normalisation, range and curve for all five stats", () => {
    const s = extractStats(FIXTURE_ROOT, FIXTURE_MANIFEST.stats);
    expect(GameStatsSchema.safeParse(s).success).toBe(true);
    expect(s.blessedAim.weights).toEqual({ Flesh: 0, Mind: 0, Blood: 0, Witchery: 0, Arsenal: 0.4, Faith: 0.6 });
    expect(s.blessedAim.normalized).toBe(true);
    expect([s.blessedAim.min, s.blessedAim.max]).toEqual([0, 0.8]);
    expect(s.blessedAim.curve.keys).toHaveLength(2);
    expect(s.weaponRange.normalized).toBe(false);
    expect(s.blessedAimChance.curve.keys[1]?.value).toBe(0.35);
    expect(s.blessedAim.source).toContain("Stat.Main.TestAim");
  });
});

describe("extractStatuses", () => {
  it("gives null for an element missing from a map and metres for the shock range", () => {
    const s = extractStatuses(FIXTURE_ROOT, FIXTURE_MANIFEST.statuses);
    expect(GameStatusesSchema.safeParse(s).success).toBe(true);
    expect(s.durations.normal).toEqual({ burn: null, shock: 6, freeze: 8, decay: 5 });
    expect(s.durations.major.burn).toBe(7);
    expect(s.shock).toEqual({ share: 0.3, rangeM: 15 });
    expect(s.decay.damagePerSecond).toBe(10);
    expect(s.freeze.damageTakenMultiplier).toBe(1.5);
    expect(s.stun.damageTakenMultiplier).toBe(2);
  });
});

describe("extractTorments", () => {
  it("returns sorted, unique pairs and skips a pair without a key", () => {
    const t = extractTorments(FIXTURE_ROOT, FIXTURE_MANIFEST.torments);
    expect(GameTormentsSchema.safeParse(t).success).toBe(true);
    expect(t.exclusivePairs).toEqual([["critOnly", "noCrits"], ["healthDown", "healthUp"]]);
    expect(t.rangeRuleM).toBe(20);
    expect(t.rangedDamageMultiplier).toBe(1.7);
    expect(t.healthUpCoefficient).toBe(0.9);
    expect(t.healthDownCoefficient).toBe(-0.4);
  });
});

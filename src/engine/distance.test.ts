import { describe, expect, it } from "vitest";
import { gameData } from "../data";
import { DEFAULT_ATTRIBUTES } from "./defaults";
import { damageAt, evaluationDistance, falloffFactor, maxDistanceM, tormentRangeFactor } from "./distance";
import { playerStats } from "./stats";
import { tracker } from "./test-helpers";
import { weaponStats } from "./weaponStats";

// Weapon numbers at Mysterium 0 with attributes 0, from the game files (as in weaponStats.test.ts).
const statsOf = (slug: string) => {
  const weapon = gameData.weapons.find((w) => w.slug === slug)!;
  return weaponStats({
    weapon, game: gameData.game.weapons.find((w) => w.slug === slug),
    override: gameData.weaponOverrides.find((o) => o.slug === slug) ?? null, mysterium: 0,
    role: weapon.range === "Demonic" ? "demonic" : "main", effects: [],
    stats: playerStats(DEFAULT_ATTRIBUTES, gameData.game.stats, tracker()), values: gameData.game.values, track: tracker(),
  });
};
// All-Seeing Eye: full damage to 17 m, aimed 17 × 1.8 = 30.6 m, then 6 m down to 5 %, cut off at 100 m.
const aseStats = statsOf("all-seeing-eye");
// Whisper: 220 up to 5 m, 50 from 11 m.
const whisperStats = statsOf("whisper");
const ids = (track: ReturnType<typeof tracker>) => track.list().map((u) => u.id);

describe("evaluationDistance", () => {
  it("ignores invalid distances", () => expect([-1, Number.NaN, Infinity].map((d) => evaluationDistance(d, new Set(), 18))).toEqual([null, null, null]));
  it("puts Torment IV at 18 m by default", () => expect(evaluationDistance(null, new Set(["rangeRuleFar"]), 18)).toBe(18));
  it("keeps a set distance, under Torment IV too", () => {
    expect(evaluationDistance(0, new Set(), 18)).toBe(0);
    expect(evaluationDistance(12.5, new Set(["rangeRuleFar"]), 18)).toBe(12.5);
    expect(evaluationDistance(1000, new Set(), 18)).toBe(1000);
  });
  it("leaves the distance unset without Torment IV", () => {
    expect(evaluationDistance(null, new Set(), 18)).toBeNull();
    expect(evaluationDistance(null, new Set(["rangeRuleClose"]), 18)).toBeNull();
  });
  it("treats an invalid distance as no distance, so Torment IV still uses 18 m", () =>
    expect([-1, Number.NaN, -Infinity].map((d) => evaluationDistance(d, new Set(["rangeRuleFar"]), 18))).toEqual([18, 18, 18]));
});

describe("falloffFactor", () => {
  it("drops damage linearly to the floor", () => {
    const ws = { ...aseStats, rangeM: { hip: 10, aimed: 10 }, falloff: { rangeM: 8, value: 0.1, cutoffM: 100 } };
    expect([5, 10, 14, 18, 50, 101].map((d) => falloffFactor(d, ws, tracker()))).toEqual([1, 1, 0.55, 0.1, 0.1, 0]);
  });
  it("starts the drop at the aimed range of the game files", () => {
    expect(falloffFactor(30.6, aseStats, tracker())).toBe(1);
    expect(falloffFactor(33.6, aseStats, tracker())).toBeCloseTo(1 - 0.95 * (3 / 6), 12);
    expect(falloffFactor(40, aseStats, tracker())).toBe(0.05);
    expect(falloffFactor(100, aseStats, tracker())).toBe(0);
  });
  it("jumps to the floor when the falloff range is 0", () => {
    const ws = { ...aseStats, rangeM: { hip: 10, aimed: 10 }, falloff: { rangeM: 0, value: 0.1, cutoffM: 100 } };
    expect([10, 10.5, 99].map((d) => falloffFactor(d, ws, tracker()))).toEqual([1, 0.1, 0.1]);
  });
  it("deals nothing past the cut-off, even where the aimed range reaches beyond it", () => {
    // Hailstorm with a high Weapon Range stat: hip 25 m, aimed 25 × 4.5 = 112.5 m, cut-off still 100 m.
    const ws = { ...aseStats, rangeM: { hip: 25, aimed: 112.5 } };
    expect([99, 100, 105].map((d) => falloffFactor(d, ws, tracker()))).toEqual([1, 0, 0]);
  });
  it("is 1 without a distance or without falloff numbers, and records nothing then", () => {
    const track = tracker();
    expect(falloffFactor(null, aseStats, track)).toBe(1);
    expect(falloffFactor(50, { ...aseStats, falloff: null }, track)).toBe(1);
    expect(ids(track)).toEqual([]);
  });
  it("records the aimed range and the falloff shape when a distance applies", () => {
    const track = tracker();
    falloffFactor(10, aseStats, track);
    expect(ids(track)).toEqual(["A-ADS-RANGE", "A-FALLOFF"]);
  });
  it("stays between 0 and 1 for any distance", () => {
    for (const d of [-5, 0, 17, 30.6, 33, 36.6, 99.9, 100, 1000, Number.NaN, Infinity, -Infinity, Number.MAX_VALUE]) {
      const f = falloffFactor(d, aseStats, tracker());
      expect(f >= 0 && f <= 1, String(d)).toBe(true);
    }
  });
});

describe("damageAt", () => {
  it("gives Whisper its distance curve", () => expect(damageAt(whisperStats, null)).toBe(220));
  it("follows Whisper's curve without falloff", () => {
    expect(damageAt(whisperStats, 5)).toBe(220);
    expect(damageAt(whisperStats, 12)).toBeCloseTo(50, 3);
    expect(damageAt(whisperStats, 8)).toBeLessThan(220);
    expect(damageAt(whisperStats, 8)).toBeGreaterThan(50);
  });
  it("multiplies other weapons' damage by their falloff", () => {
    expect(damageAt(aseStats, null)).toBe(38);
    expect(damageAt(aseStats, 30.6)).toBe(38);
    expect(damageAt(aseStats, 33.6)).toBeCloseTo(38 * (1 - 0.95 * 0.5), 12);
    expect(damageAt(aseStats, 150)).toBe(0);
  });
});

describe("tormentRangeFactor", () => {
  it("penalises the wrong side of 18 m", () => {
    expect(tormentRangeFactor(20, new Set(["rangeRuleClose"]), 18, tracker())).toBe(0.5);
    expect(tormentRangeFactor(18, new Set(["rangeRuleFar"]), 18, tracker())).toBe(1);
    expect(tormentRangeFactor(null, new Set(["rangeRuleClose"]), 18, tracker())).toBe(1);
  });
  it("keeps full damage on the allowed side and without a range rule", () => {
    expect(tormentRangeFactor(18, new Set(["rangeRuleClose"]), 18, tracker())).toBe(1);
    expect(tormentRangeFactor(10, new Set(["rangeRuleFar"]), 18, tracker())).toBe(0.5);
    expect(tormentRangeFactor(30, new Set(["rangeRuleFar"]), 18, tracker())).toBe(1);
    expect(tormentRangeFactor(5, new Set(), 18, tracker())).toBe(1);
    expect(tormentRangeFactor(Number.NaN, new Set(["rangeRuleClose", "rangeRuleFar"]), 18, tracker())).toBe(1);
  });
  it("uses the player's A-T-RANGE and records it only when the penalty applies", () => {
    expect(tormentRangeFactor(20, new Set(["rangeRuleClose"]), 18, tracker({ "A-T-RANGE": 0.3 }))).toBe(0.3);
    const track = tracker();
    tormentRangeFactor(10, new Set(["rangeRuleClose"]), 18, track);
    expect(ids(track)).toEqual([]);
    tormentRangeFactor(20, new Set(["rangeRuleClose"]), 18, track);
    expect(ids(track)).toEqual(["A-T-RANGE"]);
  });
});

describe("maxDistanceM", () => {
  it("caps the distance at the shortest cut-off range", () => expect(maxDistanceM(gameData)).toBe(100));
});

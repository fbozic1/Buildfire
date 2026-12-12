import { describe, expect, it } from "vitest";
import { gameData } from "../../data";
import { DEFAULT_SCENARIO, emptyBuild } from "../../engine";
import type { Build } from "../../engine";
import type { PlannerState } from "../planner/state";
import { corruptedSlugs, costText, rankCorruptions, TIER_ORDER, type RankedCorruption } from "./ranking";

const midas = { slug: "midas", mysterium: 0 } as const;
const cricket = { slug: "cricket", mysterium: 0 } as const;
const state = (over: Partial<Build>): PlannerState => ({
  build: { ...emptyBuild(), weapons: { main: midas, backup: null, demonic: null }, ...over },
  scenario: DEFAULT_SCENARIO,
});
const find = (list: RankedCorruption[], slug: string): RankedCorruption => {
  const row = list.find((c) => c.slug === slug);
  if (!row) throw new Error(`no row for ${slug}`);
  return row;
};
const withBackup = () => state({ weapons: { main: midas, backup: cricket, demonic: null } });

describe("rankCorruptions", () => {
  it("lists the 24 Corrupted Arcana", () => {
    expect(corruptedSlugs(gameData)).toHaveLength(24);
    expect(corruptedSlugs(gameData)).toEqual(expect.arrayContaining(["dulled-primary", "brittle-knuckles", "silent-secondary"]));
  });
  it("returns nothing without a Main weapon", () => {
    expect(rankCorruptions({ build: emptyBuild(), scenario: DEFAULT_SCENARIO }, {}, gameData)).toEqual([]);
  });
  it("puts Dulled Primary at a quarter of Main DPS, Severe", () => {
    const c = find(rankCorruptions(state({}), {}, gameData), "dulled-primary");
    expect(c.losses!.main).toBeCloseTo(0.25, 9);
    expect(c.score).toBeCloseTo(0.25, 9);
    expect(c.tier).toBe("severe");
    expect(costText(c)).toBe("\u221225\u00A0% Main DPS");
  });
  it("makes Dulled Secondary Free without a Backup and counts half its loss with one", () => {
    expect(find(rankCorruptions(state({}), {}, gameData), "dulled-secondary").tier).toBe("free");
    const c = find(rankCorruptions(withBackup(), {}, gameData), "dulled-secondary");
    expect(c.losses!.backup).toBeCloseTo(0.25, 9);
    expect(c.score).toBeCloseTo(0.125, 9);
    expect(c.tier).toBe("moderate");
  });
  it("makes the Secondary curses Free once Silent Secondary is taken", () => {
    const list = rankCorruptions(withBackup(), { "silent-secondary": 1 }, gameData);
    expect(find(list, "dulled-secondary").tier).toBe("free");
    expect(find(list, "depleted-secondary").tier).toBe("free");
    expect(find(list, "silent-secondary").taken).toBe(1);
  });
  it("measures the next copy against the copies already taken", () => {
    // Pool 1 - 0.50 -> 1 - 0.75: the third copy costs half of what is left.
    expect(find(rankCorruptions(state({}), { "dulled-primary": 2 }, gameData), "dulled-primary").losses!.main).toBeCloseTo(0.5, 9);
  });
  it("counts a copy in the planner and a taken copy both", () => {
    const planner = state({ arcana: [{ slug: "dulled-primary", tier: 0 }] });
    expect(find(rankCorruptions(planner, { "dulled-primary": 1 }, gameData), "dulled-primary").losses!.main).toBeCloseTo(0.5, 9);
  });
  it("keeps a spell curse at least Mild while the spell slot is filled", () => {
    expect(find(rankCorruptions(state({}), {}, gameData), "silent-light-spell").tier).toBe("free");
    const c = find(rankCorruptions(state({ lightSpell: { slug: "blight-cyst", mysterium: 0 } }), {}, gameData), "silent-light-spell");
    expect(TIER_ORDER.indexOf(c.tier)).toBeGreaterThanOrEqual(TIER_ORDER.indexOf("mild"));
    expect(c.note).toBe("Direct spell damage is not in the math.");
  });
  it("gives the arcana without damage their fixed tiers", () => {
    const list = rankCorruptions(state({}), {}, gameData);
    expect(find(list, "stamina-halved")).toMatchObject({ tier: "severe", score: null, note: "Max Stamina halved: fewer sprints and dashes." });
    expect(find(list, "no-retreat").tier).toBe("moderate");
    expect(find(list, "health-halved").tier).toBe("mild");
    expect(find(list, "depleted-secondary")).toMatchObject({ tier: "free", note: "No cost: that weapon is empty or already silent." });
  });
  it("orders by tier, then computed by score, then fixed ones", () => {
    const list = rankCorruptions(state({}), {}, gameData);
    const tiers = list.map((c) => TIER_ORDER.indexOf(c.tier));
    expect(tiers).toEqual([...tiers].sort((a, b) => a - b));
    const severe = list.filter((c) => c.tier === "severe");
    expect(severe.findIndex((c) => c.score === null)).toBeGreaterThan(severe.findIndex((c) => c.slug === "dulled-primary"));
    expect(list).toHaveLength(24);
  });
  it("never gives NaN or Infinity", () => {
    for (const c of rankCorruptions(state({}), { "silent-demonic": 1 }, gameData)) {
      if (c.losses) for (const v of Object.values(c.losses)) expect(Number.isFinite(v)).toBe(true);
    }
  });
});

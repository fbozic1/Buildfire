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
const cyst = { slug: "blight-cyst", mysterium: 0 } as const;
const vulture = (): PlannerState => state({ weapons: { main: midas, backup: null, demonic: "vulture" } });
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
  it("keeps a taken Silent Secondary in its place and shows the tier of another copy", () => {
    const c = find(rankCorruptions(withBackup(), { "silent-secondary": 1 }, gameData), "silent-secondary");
    expect(c.tier).toBe("severe");
    expect(c.losses!.backup).toBeCloseTo(1, 9);
    expect(c).toMatchObject({ taken: 1, another: "free" });
  });
  it("measures the next copy against the copies already taken", () => {
    // The taken second copy took the pool from 0.75 to 0.5; a third would take it from 0.5 to 0.25.
    const c = find(rankCorruptions(state({}), { "dulled-primary": 2 }, gameData), "dulled-primary");
    expect(c.losses!.main).toBeCloseTo(1 / 3, 9);
    expect(c.another).toBe("severe");
    expect(find(rankCorruptions(state({}), {}, gameData), "dulled-primary").another).toBeNull();
  });
  it("counts a copy in the planner and a taken copy both", () => {
    const planner = state({ arcana: [{ slug: "dulled-primary", tier: 0 }] });
    const c = find(rankCorruptions(planner, { "dulled-primary": 1 }, gameData), "dulled-primary");
    expect(c.losses!.main).toBeCloseTo(1 / 3, 9);
    expect(c.another).toBe("severe");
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
  it("puts Depleted Demonic in Moderate right after Depleted Primary, and Free without a Demonic weapon", () => {
    const list = rankCorruptions(vulture(), {}, gameData);
    expect(find(list, "depleted-demonic")).toMatchObject({ tier: "moderate", note: "Half the Demonic ammo reserves." });
    expect(list.findIndex((c) => c.slug === "depleted-demonic")).toBe(list.findIndex((c) => c.slug === "depleted-primary") + 1);
    expect(find(rankCorruptions(state({}), {}, gameData), "depleted-demonic")).toMatchObject({
      tier: "free", note: "No cost: that weapon is empty or already silent.",
    });
  });
  it("gives every fixed row no tier for another copy, also when taken", () => {
    const list = rankCorruptions(state({}), { "health-halved": 1, "depleted-demonic": 2, "stamina-halved": 1 }, gameData);
    for (const slug of ["health-halved", "depleted-demonic", "stamina-halved", "no-retreat"]) expect(find(list, slug).another).toBeNull();
    expect(find(list, "health-halved").taken).toBe(1);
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

describe("rankCorruptions: silenced slots and stacked copies", () => {
  const AT_LEAST_MILD = TIER_ORDER.indexOf("mild");
  it("keeps a taken Silent Light Spell in its place, and Dulled Witchcraft Free once the Light Spell is silenced", () => {
    const list = rankCorruptions(state({ lightSpell: cyst }), { "silent-light-spell": 1 }, gameData);
    const c = find(list, "silent-light-spell");
    expect(TIER_ORDER.indexOf(c.tier)).toBeGreaterThanOrEqual(AT_LEAST_MILD);
    expect(c).toMatchObject({ note: "Direct spell damage is not in the math.", another: "free" });
    expect(find(list, "dulled-witchcraft")).toMatchObject({ tier: "free", note: null });
  });
  it("keeps Dulled Witchcraft at least Mild while a Heavy Spell is equipped", () => {
    const list = rankCorruptions(state({ lightSpell: cyst, heavySpell: { slug: "burning-stake", mysterium: 0 } }), { "silent-light-spell": 1 }, gameData);
    expect(TIER_ORDER.indexOf(find(list, "dulled-witchcraft").tier)).toBeGreaterThanOrEqual(AT_LEAST_MILD);
  });
  it("treats a ring as filled until Silent Ring is taken", () => {
    const s = state({ ring: { slug: "dynamo-ring", mysterium: 0 } });
    const c = find(rankCorruptions(s, {}, gameData), "silent-ring");
    expect(TIER_ORDER.indexOf(c.tier)).toBeGreaterThanOrEqual(AT_LEAST_MILD);
    expect(c.note).toBe("Its other effects are lost too.");
    expect(find(rankCorruptions(s, { "silent-ring": 1 }, gameData), "silent-ring")).toMatchObject({ another: "free" });
    expect(find(rankCorruptions({ ...s, build: { ...s.build, arcana: [{ slug: "silent-ring", tier: 0 }] } }, {}, gameData), "silent-ring"))
      .toMatchObject({ tier: "free", note: null });
  });
  it("counts a Silent arcanum in the planner's own arcana like a taken one", () => {
    const s = state({ lightSpell: cyst, arcana: [{ slug: "silent-light-spell", tier: 0 }] });
    const list = rankCorruptions(s, {}, gameData);
    expect(find(list, "silent-light-spell")).toMatchObject({ tier: "free", note: null });
    expect(find(list, "dulled-witchcraft")).toMatchObject({ tier: "free", note: null });
  });
  it("does not call a curse Free when only stacked copies zero its role", () => {
    const list = rankCorruptions(vulture(), { "dulled-demonic": 2 }, gameData);
    expect(find(list, "silent-demonic")).toMatchObject({ tier: "mild", note: "Assumes repeated copies add up.", another: null });
    // The taken second copy zeroed the pool (0.5 to 0) and keeps its place; a third copy is the stack floor.
    const place = find(list, "dulled-demonic");
    expect(place).toMatchObject({ tier: "severe", another: "mild" });
    expect(place.losses!.demonic).toBeCloseTo(1, 9);
    const main = find(rankCorruptions(state({}), { "dulled-primary": 4 }, gameData), "dulled-primary");
    expect(main).toMatchObject({ tier: "severe", another: "mild" });
    expect(find(rankCorruptions(state({}), { "dulled-primary": 3 }, gameData), "dulled-primary").another).toBe("severe");
  });
});

describe("costText", () => {
  it("says No DPS effect when there is a note but no loss, and No cost without a note", () => {
    const none = { main: 0, backup: 0, demonic: 0 };
    const row = { slug: "x", name: "X", tier: "mild", score: 0, losses: none, taken: 0, another: null } as const;
    expect(costText({ ...row, note: "Some note." })).toBe("No DPS effect \u00B7 Some note.");
    expect(costText({ ...row, note: null })).toBe("No cost for this build");
  });
});

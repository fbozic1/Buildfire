import { describe, expect, it } from "vitest";
import { gameData } from "../data";
import type { Attribute } from "../data/schema";
import { DEFAULT_ATTRIBUTES } from "./defaults";
import { playerStats } from "./stats";
import { tracker } from "./test-helpers";

const at = (over: Partial<Record<Attribute, number>>) => playerStats({ ...DEFAULT_ATTRIBUTES, ...over }, gameData.game.stats, tracker());

describe("playerStats", () => {
  it("follows the Blessed Aim curve", () => {
    expect(at({ Faith: 10, Arsenal: 10 }).blessedAimChance).toBeCloseTo(0, 2);
    expect(at({ Faith: 30, Arsenal: 30 }).blessedAimChance).toBeCloseTo(0.172, 2);
    expect(at({ Faith: 100, Arsenal: 100 }).blessedAimChance).toBeCloseTo(0.35, 2);
  });
  it("derives the other stats", () => {
    expect(at({ Witchery: 30 }).elementalDuration).toBeCloseTo(1.299, 2);
    expect(at({ Arsenal: 30, Blood: 30 }).weaponHandling).toBeCloseTo(0.6, 2);
    expect(at({ Arsenal: 50, Mind: 50 }).ammoReserves).toBeCloseTo(0.7, 2);
    expect(at({ Arsenal: 25 }).weaponRange).toBeCloseTo(0.52, 2);
  });
  it("is exactly zero (or 1 for duration) with no attributes", () => {
    const s = at({});
    expect(s.blessedAim).toBe(0);
    expect(s.blessedAimChance).toBe(0);
    expect(s.weaponHandling).toBe(0);
    expect(s.ammoReserves).toBe(0);
    expect(s.weaponRange).toBe(0);
    expect(s.elementalDuration).toBe(1);
  });
  it("stays in range for bad attributes", () => {
    const s = at({ Faith: Number.NaN, Arsenal: -5, Witchery: 1000 });
    expect(s.blessedAimChance).toBe(0);
    expect(s.elementalDuration).toBeCloseTo(1.5, 9);
    for (const v of Object.values(s)) expect(Number.isFinite(v)).toBe(true);
  });
  it("lists A-ATTR-INPUT only when an attribute is set", () => {
    const none = tracker();
    playerStats(DEFAULT_ATTRIBUTES, gameData.game.stats, none);
    expect(none.list().map((u) => u.id)).not.toContain("A-ATTR-INPUT");
    const some = tracker();
    playerStats({ ...DEFAULT_ATTRIBUTES, Faith: 5 }, gameData.game.stats, some);
    expect(some.list().map((u) => u.id)).toContain("A-ATTR-INPUT");
  });
});

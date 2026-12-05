import { describe, expect, it } from "vitest";
import { gameData } from "../data";
import { isApproximate, itemMathNote, itemMathStatus, weaponNote } from "./mathStatus";

describe("math labels", () => {
  it("labels items", () => {
    expect(itemMathStatus(gameData, "weapon", "koschei")).toBe("in-math");
    expect(itemMathStatus(gameData, "bead", "ailment-power-bead-i")).toBe("in-math");
    expect(itemMathStatus(gameData, "bead", "bead-of-barachiel")).toBe("partial");
    expect(itemMathStatus(gameData, "bead", "sprint-bead")).toBe("not-in-math");
    expect(itemMathStatus(gameData, "arcanum", "putrefaction")).toBe("not-in-math");
    expect(itemMathNote(gameData, "arcanum", "putrefaction")).toMatch(/max health/);
    expect(itemMathNote(gameData, "bead", "sprint-bead")).toBeNull();
    expect(itemMathStatus(gameData, "melee", "katar")).toBe("not-in-math");
  });
  it("marks approximate weapons", () => {
    const approx = (slug: string) => isApproximate(gameData, gameData.weapons.find((w) => w.slug === slug)!);
    // Spec 6.2: the charge of Falling Star, Judgment and Hypnosis stays a note with the ≈ mark.
    expect(["koschei", "martyr", "falling-star", "tempest", "judgment", "hypnosis", "all-seeing-eye"].map(approx))
      .toEqual([true, true, true, false, true, true, false]);
  });
});

describe("weaponNote", () => {
  it("returns a weapon's note from the overrides", () => {
    expect(weaponNote(gameData, "judgment")).toMatch(/^Charged shots/);
    expect(weaponNote(gameData, "midas")).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import { gameData } from "../../data";
import { arcanumTierCount } from "../../engine";
import { arcanumTierLabels, tierLabelsFromNote } from "./labels";

const NBSP = "\u00A0";

describe("tierLabelsFromNote", () => {
  it("reads the first run of values with its sign and unit", () => {
    expect(tierLabelsFromNote("+15 / 20 / 25 % damage to burning enemies.", 3))
      .toEqual([`I · +15${NBSP}%`, `II · +20${NBSP}%`, `III · +25${NBSP}%`]);
    expect(tierLabelsFromNote("Reloads 30 / 45 / 60 % faster.", 3)).toEqual([`I · 30${NBSP}%`, `II · 45${NBSP}%`, `III · 60${NBSP}%`]);
    expect(tierLabelsFromNote("10 / 15 / 20 % chance of double damage, counted as +10 / 15 / 20 %.", 3))
      .toEqual([`I · 10${NBSP}%`, `II · 15${NBSP}%`, `III · 20${NBSP}%`]);
    expect(tierLabelsFromNote("Enemies have 10 / 15 % less health.", 2)).toEqual([`I · 10${NBSP}%`, `II · 15${NBSP}%`]);
  });
  it("reads a minus sign, a seconds unit and a slash without spaces", () => {
    expect(tierLabelsFromNote("-1/2 s cooldown.", 2)).toEqual([`I · -1${NBSP}s`, `II · -2${NBSP}s`]);
    expect(tierLabelsFromNote("Lasts 5 / 6 / 7 seconds.", 3)).toEqual(["I · 5", "II · 6", "III · 7"]);
  });
  it("gives the numerals alone without a run or with a run of another length", () => {
    expect(tierLabelsFromNote("No numbers here.", 3)).toEqual(["I", "II", "III"]);
    expect(tierLabelsFromNote(null, 2)).toEqual(["I", "II"]);
    expect(tierLabelsFromNote("10 / 15 % less health.", 3)).toEqual(["I", "II", "III"]);
  });
});

describe("arcanumTierLabels", () => {
  it("labels Accelerant and Weakened Enemies from their notes", () => {
    expect(arcanumTierLabels(gameData, "accelerant")).toEqual([`I · +15${NBSP}%`, `II · +20${NBSP}%`, `III · +25${NBSP}%`]);
    expect(arcanumTierLabels(gameData, "weakened-enemies")).toEqual([`I · 10${NBSP}%`, `II · 15${NBSP}%`]);
  });
  it("gives every arcanum with several tiers value labels, one per tier", () => {
    const several = gameData.arcana.filter((a) => arcanumTierCount(gameData, a.slug) > 1);
    expect(several).toHaveLength(28);
    for (const a of several) {
      const labels = arcanumTierLabels(gameData, a.slug);
      expect(labels, a.slug).toHaveLength(arcanumTierCount(gameData, a.slug));
      for (const label of labels) expect(label, a.slug).toMatch(/^[IV]+ · /);
    }
  });
});

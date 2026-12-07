import { describe, expect, it } from "vitest";
import { sectionBase, weakSpotItems } from "./sections";

describe("sectionBase", () => {
  it("names a section by its part", () => {
    expect(sectionBase("Skull_LF")).toBe("Skull");
    expect(sectionBase("WingRB")).toBe("Wing");
    expect(sectionBase("HeadSpore2")).toBe("Head spore");
    expect(sectionBase("handCrit")).toBe("Hand");
    expect(sectionBase("MainBody")).toBe("Main body");
    expect(sectionBase("Baloon")).toBe("Balloon");
  });
});

describe("weakSpotItems", () => {
  it("merges sections with the same part and multiplier", () => {
    const skulls = ["Skull_LF", "Skull_LB", "Skull_RF", "Skull_RB"].map((name) => ({ name, multiplier: 2.25 }));
    expect(weakSpotItems([...skulls, { name: "Head", multiplier: 1.8 }])).toEqual(["Skull (4 spots) ×2.25", "Head ×1.8"]);
  });
});

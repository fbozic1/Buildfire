// @vitest-environment node
import { describe, expect, it } from "vitest";
import { parseEffectLine, parseRequirements, parseScalesWith, splitLines, wikitextToPlain } from "./wikitext";

describe("wikitextToPlain", () => {
  it("unwraps links, formatting and entities; <br> becomes a newline", () => {
    expect(wikitextToPlain("[[Flesh]] 25<br>[[Blood]] 20")).toBe("Flesh 25\nBlood 20");
    expect(wikitextToPlain("[[Witch Mountain|the mountain]] is ''cold''<br />&amp; dark")).toBe("the mountain is cold\n& dark");
    expect(wikitextToPlain("")).toBe("");
  });
  it("splitLines drops empty lines", () => expect(splitLines("a<br><br>b")).toEqual(["a", "b"]));
});
describe("parseRequirements", () => {
  it("parses attribute lines", () => {
    expect(parseRequirements("[[Arsenal]] 20<br>[[Faith]] 40")).toEqual([
      { attribute: "Arsenal", value: 20 }, { attribute: "Faith", value: 40 }]);
    expect(parseRequirements("")).toEqual([]);
  });
  it("rejects unknown lines", () =>
    expect(() => parseRequirements("[[Faith]] forty")).toThrow("Unrecognized requirement: Faith forty"));
});
describe("parseEffectLine", () => {
  it.each([
    ["Weapon damage: +10% / +13% / +15%", { label: "Weapon damage", upTo: false, values: [10, 13, 15], unit: "%" }],
    ["Damage to powerful enemies: up to +25%", { label: "Damage to powerful enemies", upTo: true, values: [25], unit: "%" }],
    ["Enemy damage: -39.99% / -60%", { label: "Enemy damage", upTo: false, values: [-39.99, -60], unit: "%" }],
    ["Damage from powerful enemies: up to −30%", { label: "Damage from powerful enemies", upTo: true, values: [-30], unit: "%" }],
    ["Duration: 4s / 6s / 8s", { label: "Duration", upTo: false, values: [4, 6, 8], unit: "s" }],
    ["Explosion range: 11m / 13m", { label: "Explosion range", upTo: false, values: [11, 13], unit: "m" }],
    ["Bolt damage: 30 HP", { label: "Bolt damage", upTo: false, values: [30], unit: "HP" }],
  ])("parses %s", (line, expected) => expect(parseEffectLine(line)).toEqual(expected));
  it.each(["Duration: 4s, RPM: +30%", "Ailment Immunity", "Damage boost +30% / +40% / +50%"])(
    "returns null for %s", (line) => expect(parseEffectLine(line)).toBeNull());
});
describe("parseScalesWith", () => {
  it("finds the scaling attribute", () =>
    expect(parseScalesWith(["Damage to powerful enemies: up to +25%", "The bead's power grows with Faith"])).toBe("Faith"));
  it("returns null without one", () => expect(parseScalesWith([])).toBeNull());
});

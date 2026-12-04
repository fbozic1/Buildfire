// @vitest-environment node
import { describe, expect, it } from "vitest";
import { normalizeEnemy, normalizeIncense, normalizeOmen, normalizeProphecy } from "./normalize";
import type { CargoRow } from "./types";

const row = (o: Record<string, string>): CargoRow => ({ page: o.name, description: "", ...o });

describe("normalizeEnemy", () => {
  it("maps ranks, resistances (incl. negative) and thresholds", () => expect(normalizeEnemy(row({ name: "Anointer",
    rank: "Faithful", gnosis: "3", health: "2600", damage: "4 - 35", variants: "", physicalResistance: "35", fireResistance: "75",
    airResistance: "35", decayResistance: "-100", freezeResistance: "50", staggerResistance: "80", earthResistance: "",
    exhaustThreshold: "60 / 90", stunThreshold: "100" }))).toMatchObject({
    slug: "anointer", rank: "Faithful", rankLabel: "Faithful", gnosis: 3, health: 2600, damage: "4 - 35", variants: [],
    resistances: { physical: 35, fire: 75, air: 35, decay: -100, freeze: 50, stagger: 80 },
    exhaustThreshold: "60 / 90", stunThreshold: 100 }));
  it("omits empty resistances", () => {
    const { resistances } = normalizeEnemy(row({ name: "Husk", rank: "Minor", gnosis: "0", health: "100", fireResistance: "10", earthResistance: "" }));
    expect(resistances).toEqual({ fire: 10 });
  });
  it("parses variants", () => {
    expect(normalizeEnemy(row({ name: "Husk", rank: "Minor", gnosis: "0", health: "100", variants: "Elite", stunThreshold: "100" })).variants).toEqual(["Elite"]);
    expect(normalizeEnemy(row({ name: "Z", rank: "Minor", gnosis: "0", health: "80", variants: "Elite / Ascended", stunThreshold: "" })))
      .toMatchObject({ variants: ["Elite", "Ascended"], stunThreshold: null });
  });
  it("keeps unknown ranks as Other with the raw label", () => expect(normalizeEnemy(row({ name: "Bonsaire, The Illuminated",
    rank: "Bonsaire", gnosis: "0", health: "1600", stunThreshold: "100" }))).toMatchObject({
    slug: "bonsaire-the-illuminated", rank: "Other", rankLabel: "Bonsaire" }));
  it("fails with the table and name prefix on a bad health number", () =>
    expect(() => normalizeEnemy(row({ name: "Husk", rank: "Minor", gnosis: "0", health: "lots" })))
      .toThrow('[Enemy] Husk: field "health" is not a number: "lots"'));
  it("fails on an unknown variant, naming the field", () =>
    expect(() => normalizeEnemy(row({ name: "Husk", rank: "Minor", gnosis: "0", health: "100", variants: "Elite / Cursed" })))
      .toThrow('[Enemy] Husk: field "variants" has an unknown value: "Cursed"'));
  it("fails on a gnosis outside 0-7", () =>
    expect(() => normalizeEnemy(row({ name: "Husk", rank: "Minor", gnosis: "8", health: "100" })))
      .toThrow(/^\[Enemy\] Husk: field "gnosis": /));
  it("fails on a bad resistance number, naming the key", () =>
    expect(() => normalizeEnemy(row({ name: "Husk", rank: "Minor", gnosis: "0", health: "100", fireResistance: "x" })))
      .toThrow('[Enemy] Husk: field "fireResistance" is not a number: "x"'));
});

describe("normalizeIncense / Prophecy / Omen", () => {
  it("incense skips empty ingredient names and keeps missing amounts as null", () => {
    expect(normalizeIncense(row({ name: "Restoration Incense", type: "Recipe", ingredient1: "Angelica", amount1: "",
      ingredient2: "", amount2: "2" })).ingredients).toEqual([{ name: "Angelica", amount: null }]);
    expect(normalizeIncense(row({ name: "Bloodthirst Incense", type: "Recipe", ingredient1: "Eryngium", amount1: "3",
      ingredient2: "Maiden's Hair", amount2: "2" })).ingredients).toEqual([{ name: "Eryngium", amount: 3 }, { name: "Maiden's Hair", amount: 2 }]);
  });
  it("incense fails on a bad amount", () =>
    expect(() => normalizeIncense(row({ name: "Restoration Incense", ingredient1: "Angelica", amount1: "two" })))
      .toThrow('[Alchemy] Restoration Incense: field "amount1" is not a number: "two"'));
  it("prophecy", () => expect(normalizeProphecy(row({ name: "Prophecy of Air", description: "x",
    omenName: "Omen of the Indifferent Cosmos", arcanaType: "Air Element" }))).toMatchObject({
    slug: "prophecy-of-air", omen: "Omen of the Indifferent Cosmos", arcanaType: "Air Element" }));
  it("prophecy fails with an empty omen name", () =>
    expect(() => normalizeProphecy(row({ name: "Prophecy of Air", omenName: "", arcanaType: "Air Element" })))
      .toThrow(/^\[Prophecies\] Prophecy of Air: field "omen": /));
  it("omen from a template page links to the Prophecies page", () => expect(normalizeOmen({ page: "Template:CargoDeclare/Omens",
    name: "Omen of Rot", effect: "Unveils three Arcana instead of two." })).toMatchObject({
    slug: "omen-of-rot", description: "Unveils three Arcana instead of two.", wikiUrl: "https://witchfire.wiki.gg/wiki/Prophecies" }));
  it("omen fails with the table prefix on a missing name", () =>
    expect(() => normalizeOmen({ page: "Template:CargoDeclare/Omens", effect: "x" })).toThrow(/^\[Omens\] Template:CargoDeclare\/Omens: /));
});

// @vitest-environment node
import { describe, expect, it } from "vitest";
import { normalizeArcanum, normalizeBead, normalizeMagicalItem, normalizeMelee, normalizeSpell, normalizeWeapon } from "./normalize";
import type { CargoRow } from "./types";

const row = (o: Record<string, string>): CargoRow => ({ page: o.name, description: "Test description.", ...o });
const weapon = (o: Record<string, string>) => row({ element1: "", element2: "", element3: "", ...o });
const ROTWEAVER = weapon({ name: "Rotweaver", rangeCategory: "Close Range Weapon", type: "Machine Pistol", element1: "Earth",
  fireMode: "Auto", damage: "8", criticalDamage: "110", stunPower: "low", adsRange: "11", hipfireRange: "10", rateOfFire: "15.1",
  reloadSpeed: "3.3", stability: "low", mobility: "very high", magSize: "60", ammoReserves: "480" });

describe("normalizeWeapon", () => {
  it("maps a full row", () => expect(normalizeWeapon(ROTWEAVER)).toEqual({
    slug: "rotweaver", name: "Rotweaver", description: "Test description.", wikiUrl: "https://witchfire.wiki.gg/wiki/Rotweaver",
    weaponType: "Machine Pistol", range: "Close", elements: ["Earth"], fireMode: "Auto", damage: 8, critDamagePct: 110,
    stunPower: "low", stability: "low", mobility: "very high", adsRange: 11, hipfireRange: 10, rateOfFire: 15.1,
    reloadSpeed: 3.3, magSize: 60, ammoReserves: 480 }));
  it("collects up to three elements", () =>
    expect(normalizeWeapon({ ...ROTWEAVER, name: "Fatum", page: "Fatum", element1: "Fire", element2: "Water", element3: "Air" }).elements)
      .toEqual(["Fire", "Water", "Air"]));
  it("maps demonic range and normalizes 'Semi Auto'", () => {
    const w = normalizeWeapon({ ...ROTWEAVER, rangeCategory: "Demonic Weapon", fireMode: "Semi Auto" });
    expect([w.range, w.fireMode]).toEqual(["Demonic", "Semi-Auto"]);
  });
  it("names table, item and field on bad numbers", () =>
    expect(() => normalizeWeapon({ ...ROTWEAVER, damage: "" })).toThrow('[Weapons] Rotweaver: field "damage" is not a number: ""'));
  it("names table, item and field on an unknown range category", () =>
    expect(() => normalizeWeapon({ ...ROTWEAVER, rangeCategory: "Huge Range Weapon" }))
      .toThrow('[Weapons] Rotweaver: field "rangeCategory" has an unknown value: "Huge Range Weapon"'));
  it("names table, item and field on an unknown element", () =>
    expect(() => normalizeWeapon({ ...ROTWEAVER, element2: "Void" }))
      .toThrow('[Weapons] Rotweaver: field "element2" has an unknown value: "Void"'));
  it("names table, item and field on a schema failure", () =>
    expect(() => normalizeWeapon({ ...ROTWEAVER, stunPower: "gigantic" })).toThrow(/^\[Weapons\] Rotweaver: field "stunPower": /));
  it("prefixes every failure of a sparse row with the table and item", () =>
    expect(() => normalizeWeapon({ page: "Bad", name: "Bad", damage: "" })).toThrow("[Weapons] Bad"));
});

describe("normalizeBead", () => {
  it("parses effects and requirements", () => expect(normalizeBead(row({ name: "Ailment Power Bead I", type: "Spell Bead",
    description: "Ailment Power: +25%", requirement: "[[Witchery]] 15" }))).toMatchObject({
    slug: "ailment-power-bead-i", beadType: "Spell Bead", description: "Ailment Power: +25%",
    effects: [{ label: "Ailment Power", upTo: false, values: [25], unit: "%" }],
    requirements: [{ attribute: "Witchery", value: 15 }], scalesWith: null }));
  it("handles multi-line 'up to' beads without requirements", () => expect(normalizeBead(row({ name: "Bead of Cain",
    type: "Fallen Preyer Bead", requirement: "",
    description: "Damage to powerful enemies: up to +25%<br>Damage from powerful enemies: up to -30%<br>The bead's power grows with Faith" })))
    .toMatchObject({ requirements: [], scalesWith: "Faith",
      description: "Damage to powerful enemies: up to +25%\nDamage from powerful enemies: up to -30%\nThe bead's power grows with Faith",
      effects: [{ label: "Damage to powerful enemies", upTo: true, values: [25], unit: "%" },
                { label: "Damage from powerful enemies", upTo: true, values: [-30], unit: "%" }] }));
  it("keeps prose-only beads with empty effects", () => expect(normalizeBead(row({ name: "Blessed Hits Bead", type: "Weapon Bead",
    description: "Blessed Aim hits deal 50% more damage", requirement: "[[Arsenal]] 20<br>[[Faith]] 40" })).effects).toEqual([]));
  it("names table, item and field on an unrecognized requirement", () =>
    expect(() => normalizeBead(row({ name: "Odd Bead", type: "Stat Bead", requirement: "Luck 5" })))
      .toThrow('[Beads] Odd Bead: field "requirement": Unrecognized requirement: Luck 5'));
});

describe("other loadout tables", () => {
  it("arcanum", () => expect(normalizeArcanum(row({ name: "Accelerant", prophecyTypes: "Fire Element",
    description: "Burning enemies receive even more damage.", effects: "Damage to burning enemies: +15% / +25%" }))).toMatchObject({
    prophecyTypes: ["Fire Element"], effectsText: "Damage to burning enemies: +15% / +25%",
    effects: [{ label: "Damage to burning enemies", upTo: false, values: [15, 25], unit: "%" }] }));
  it("arcanum prophecy types split on commas", () => {
    expect(normalizeArcanum(row({ name: "X", prophecyTypes: "Health,Variety", effects: "" })).prophecyTypes).toEqual(["Health", "Variety"]);
    expect(normalizeArcanum(row({ name: "Y", prophecyTypes: "", effects: "" })).prophecyTypes).toEqual([]);
  });
  it("spell", () => expect(normalizeSpell(row({ name: "Burning Stake", type: "Heavy Spell", element1: "Fire", element2: "",
    charges: "1", recharge: "60" }))).toMatchObject({ kind: "Heavy", elements: ["Fire"], charges: 1, recharge: 60 }));
  it("spell with an unknown type", () =>
    expect(() => normalizeSpell(row({ name: "Odd Spell", type: "Medium Spell", element1: "", element2: "", charges: "1", recharge: "60" })))
      .toThrow('[Spells] Odd Spell: field "type" has an unknown value: "Medium Spell"'));
  it("magical items", () => {
    expect(normalizeMagicalItem(row({ name: "Painted Tooth", type: "Relic", element: "Fire" }))).toMatchObject({ kind: "Relic", element: "Fire" });
    expect(normalizeMagicalItem(row({ name: "Mandrake", type: "Fetish", element: "" })).element).toBeNull();
  });
  it("magical item with an unknown type", () =>
    expect(() => normalizeMagicalItem(row({ name: "Odd Item", type: "Amulet", element: "" })))
      .toThrow('[MagicalItems] Odd Item: field "type" has an unknown value: "Amulet"'));
  it("melee", () => expect(normalizeMelee(row({ name: "Zweihander", type: "Melee Weapon", element: "Fire", specialAttack: "Hold melee.",
    baseDamage: "20", chargedDamage: "50", specialDamage: "180, 120" }))).toMatchObject({
    element: "Fire", baseDamage: 20, chargedDamage: 50, specialDamage: "180, 120" }));
  it("melee with a bad number", () =>
    expect(() => normalizeMelee(row({ name: "Zweihander", element: "", specialAttack: "", baseDamage: "x", chargedDamage: "50", specialDamage: "" })))
      .toThrow('[MeleeWeapons] Zweihander: field "baseDamage" is not a number: "x"'));
});

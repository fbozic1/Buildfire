import { describe, expect, it } from "vitest";
import { GameWeaponSchema } from "../../../src/data/schema";
import { extractWeapons } from "./extract-weapons";
import { FIXTURE_MANIFEST, FIXTURE_ROOT } from "./fixtures";

describe("extractWeapons", () => {
  const weapons = extractWeapons(FIXTURE_ROOT, FIXTURE_MANIFEST.weapons);
  const [rifle, shotgun] = weapons;

  it("reads the archetype ranges, clamps and burst", () => {
    expect(rifle).toMatchObject({
      slug: "test-rifle",
      source: "Weapons/Data/Archetypes.json#Test.Rifle",
      firingMode: "auto",
      timeBetweenShotsMs: { min: 60, max: 90 },
      clamps: { damage: { max: null } },
      burst: null,
    });
    expect(rifle!.baseRangeM.min).toBe(13);
    expect(shotgun!.burst).toEqual({ size: 3, delayS: 0.1 });
  });

  it("reads one tier per row in rarity order", () => {
    expect(rifle!.tiers.map((t) => t.rarity)).toEqual(["Common", "Rare", "Epic", "Legendary"]);
    expect(rifle!.tiers[0]!.pellets).toBe(1);
    expect(shotgun!.tiers[0]!.pellets).toBe(6);
    expect(shotgun!.tiers[0]!.damageType).toBe("Air");
  });

  it("reads the stamina costs of aiming and firing", () => {
    expect(rifle!.staminaAimDrain).toEqual({ min: 5, max: 10 });
    expect(rifle!.tiers.map((t) => t.staminaFireCost)).toEqual([10, 10, 10, 10]);
    expect(shotgun!.staminaAimDrain).toEqual({ min: 0, max: 0 });
    expect(shotgun!.tiers[0]!.staminaFireCost).toBe(0);
  });

  it("fails the export when the stamina fields are missing", () => {
    const w = FIXTURE_MANIFEST.weapons[0]!;
    expect(() => extractWeapons(FIXTURE_ROOT, [{ ...w, tierRows: ["TestRifle.NoStamina"] }])).toThrow(/StaminaFireCost/);
    expect(() => extractWeapons(FIXTURE_ROOT, [{ ...w, archetypeRow: "Test.NoAim" }])).toThrow(/StaminaDrainOnTargeting/);
  });

  it("reads the shell reload montage chain", () => {
    expect(rifle!.shellReload).toBeNull();
    expect(shotgun!.shellReload!.chain.map((s) => [s.count, s.montage.lengthS, s.montage.sequenceEndS])).toEqual([
      ["one", 3.2, 3.1],
      ["clipMinusTwo", 0.7, 0.69],
      ["one", 2.75, null],
    ]);
    expect(shotgun!.shellReload!.oneShell.lengthS).toBe(0.7);
  });

  it("produces data that passes the schema, sorted by slug", () => {
    for (const w of weapons) expect(() => GameWeaponSchema.parse(w)).not.toThrow();
    expect(weapons.map((w) => w.slug)).toEqual(["test-rifle", "test-shotgun"]);
  });

  it("names the weapon and the file when a row is missing", () => {
    expect(() => extractWeapons(FIXTURE_ROOT, [{ ...FIXTURE_MANIFEST.weapons[0]!, archetypeRow: "Missing.Row" }])).toThrow(/test-rifle.*Archetypes/);
  });
});

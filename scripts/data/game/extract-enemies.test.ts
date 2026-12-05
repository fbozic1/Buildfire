import { describe, expect, it } from "vitest";
import { GameEnemySchema } from "../../../src/data/schema";
import { extractEnemies } from "./extract-enemies";
import { GameDataError } from "./fmodel";
import { FIXTURE_MANIFEST, FIXTURE_ROOT } from "./fixtures";

describe("extractEnemies", () => {
  const [husk] = extractEnemies(FIXTURE_ROOT, FIXTURE_MANIFEST.enemies);

  it("reads health and resistances", () => {
    expect(GameEnemySchema.safeParse(husk).success).toBe(true);
    expect(husk).toMatchObject({ slug: "test-husk", blueprint: "Characters/Test/BP_TestHusk.json", health: 120 });
    expect(husk!.resistances).toEqual({ global: 0.1, physical: 0.2, fire: -0.5, earth: 0, water: 0, air: 0 });
    expect(husk!.statusResistances).toEqual({ global: 0.25, physical: 0, fire: 0, earth: 0, water: 0, air: 1 });
  });

  it("resolves the type through the lore enum", () => {
    expect(husk!.type).toBe("Miniboss");
  });

  it("inherits the sections of the parent blueprint", () => {
    expect(husk!.sections.map((s) => s.name)).toEqual(["Head", "Body", "Shell"]);
    expect(husk!.sections[0]!.critical).toEqual({ base: 1, crit: 1.2, isDefault: true, enabled: true });
  });

  it("keeps a switched-off critical section with enabled false", () => {
    expect(husk!.sections[1]!.critical).toEqual({ base: 1, crit: 1.2, isDefault: false, enabled: false });
    expect(husk!.sections[2]!.critical).toBeNull();
  });

  it("reads hit points and damage blocking of a breakable section", () => {
    expect(husk!.sections[2]).toMatchObject({ hitPoints: 30, blocksDamage: true });
    expect(husk!.sections[0]).toMatchObject({ hitPoints: 0, blocksDamage: false });
  });

  it("orders enemies by code point, not by locale", () => {
    const entries = ["test-husk", "Test-husk"].map((slug) => ({ ...FIXTURE_MANIFEST.enemies[0]!, slug }));
    expect(extractEnemies(FIXTURE_ROOT, entries).map((x) => x.slug)).toEqual(["Test-husk", "test-husk"]);
  });

  it("names the slug, file and field of a missing row", () => {
    const bad = [{ ...FIXTURE_MANIFEST.enemies[0]!, enemyDataRow: "Missing" }];
    expect(() => extractEnemies(FIXTURE_ROOT, bad)).toThrow(GameDataError);
    expect(() => extractEnemies(FIXTURE_ROOT, bad)).toThrow(/test-husk.*EnemyData/);
  });

  it("stops on a missing resistance instead of reading 0", () => {
    const bad = [{ ...FIXTURE_MANIFEST.enemies[0]!, enemyDataRow: "TestBrokenHusk" }];
    expect(() => extractEnemies(FIXTURE_ROOT, bad)).toThrow(GameDataError);
    expect(() => extractEnemies(FIXTURE_ROOT, bad)).toThrow("enemy test-husk: Gameplay/AI/Data/EnemyData.json → EarthResistance: missing");
  });

  it("stops on a missing weak-spot multiplier instead of reading 1", () => {
    const bad = [{ ...FIXTURE_MANIFEST.enemies[0]!, blueprint: "Characters/Test/BP_TestBroken.json" }];
    expect(() => extractEnemies(FIXTURE_ROOT, bad)).toThrow(GameDataError);
    expect(() => extractEnemies(FIXTURE_ROOT, bad)).toThrow(
      "enemy test-husk: Characters/Test/BP_TestBroken.json (Sections[0].CriticalInfo) → CriticalDamageMultiplier: missing");
  });
});

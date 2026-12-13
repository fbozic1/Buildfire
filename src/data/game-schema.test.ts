import { describe, expect, it } from "vitest";
import type { z } from "zod";
import { ClampSchema, GameFilesSchema } from "./schema";

type Sample = z.input<typeof GameFilesSchema>;

const mkCurve = () => ({
  keys: [{ time: 0, value: 1, interp: "linear" as const, arriveTangent: 0, leaveTangent: 0 }],
});
const mkMontage = () => ({ lengthS: 1.5, sequenceEndS: null, source: "Montage_A" });
const mkRange = () => ({ min: 1, max: 2 });
const mkClamp = () => ({ min: 1, max: null });
const mkResist = () => ({ global: 1, physical: 1, fire: 1, earth: 1, water: 1, air: 1 });
const mkStat = () => ({
  weights: { Flesh: 0, Blood: 0, Mind: 0, Witchery: 0, Arsenal: 1, Faith: 0 },
  curve: mkCurve(), normalized: true, min: 0, max: 1, source: "Stat_A",
});
const mkDurations = () => ({ burn: 5, shock: null, freeze: 3, decay: null });

function sample(): Sample {
  return {
    meta: { gameVersion: "0.9.6", source: "game-files" },
    weapons: [{
      slug: "test-gun", source: "BP_TestGun", firingMode: "auto", staminaAimDrain: mkRange(),
      damage: mkRange(), timeBetweenShotsMs: mkRange(), reloadTimeMs: mkRange(), baseRangeM: mkRange(),
      falloffRangeM: mkRange(), cutoffRangeM: mkRange(), falloffValue: 0.5,
      clamps: { damage: mkClamp(), timeBetweenShotsMs: mkClamp(), reloadTimeMs: mkClamp(), baseRangeM: mkClamp() },
      burst: null, autoReloadDelayS: 0, maxAmmo: 100, csm: 1, cdm: 1, opticsMultiplier: 1,
      statModifiers: { reloadTimeMs: 0, maxAmmo: 0, rangeM: 0 },
      tiers: [{
        rarity: "Common", clipSize: 10, pellets: 1, damageType: "Physical",
        indices: { damage: 50, rateOfFire: 50, reload: 50, range: 50 }, staminaFireCost: 0, source: "DT_Tier",
      }],
      shellReload: { oneShell: mkMontage(), chain: [{ montage: mkMontage(), count: "one" }] },
    }],
    enemies: [{
      slug: "test-enemy", source: "DT_Enemy", blueprint: "BP_Enemy", type: "Minor", health: 100,
      resistances: mkResist(), statusResistances: mkResist(),
      sections: [{ name: "Head", critical: { base: 1, crit: 2, isDefault: false, enabled: true }, hitPoints: 0, blocksDamage: false }],
    }],
    stats: {
      blessedAim: mkStat(), weaponHandling: mkStat(), ammoReserves: mkStat(), weaponRange: mkStat(),
      elementalDuration: mkStat(),
      blessedAimChance: { curve: mkCurve(), source: "Curve_A" },
    },
    statuses: {
      durations: { normal: mkDurations(), major: mkDurations(), boss: mkDurations() },
      shock: { share: 0.5, rangeM: 5 }, decay: { damagePerSecond: 1 },
      freeze: { damageTakenMultiplier: 1.2 }, stun: { damageTakenMultiplier: 1.3 },
      sources: { shock: "Src" },
    },
    torments: {
      rangedDamageMultiplier: 1.1, healthUpCoefficient: 1, healthDownCoefficient: 1,
      statusPowerAdd: 0.1, decayPowerAdd: 0.1, rangeRuleM: 10,
      exclusivePairs: [["healthUp", "healthDown"]], sources: { a: "Src" },
    },
    values: { "bead.test-bead.power": { value: 1, source: "f" } },
  };
}

describe("GameFilesSchema", () => {
  it("accepts a minimal valid object", () => {
    expect(GameFilesSchema.safeParse(sample()).success).toBe(true);
  });

  it.each([
    ["a weapon without tiers", ["weapons", 0, "tiers"], (s: Sample) => { s.weapons[0]!.tiers = []; }],
    ["five tiers", ["weapons", 0, "tiers"], (s: Sample) => { s.weapons[0]!.tiers = Array(5).fill(s.weapons[0]!.tiers[0]); }],
    ["falloffValue above 1", ["weapons", 0, "falloffValue"], (s: Sample) => { s.weapons[0]!.falloffValue = 1.5; }],
    ["an unknown enemy type", ["enemies", 0, "type"], (s: Sample) => { (s.enemies[0] as { type: string }).type = "Elite"; }],
    ["a curve without keys", ["stats", "blessedAim", "curve", "keys"], (s: Sample) => { s.stats.blessedAim.curve.keys = []; }],
    ["a value key with an unknown kind", ["values"], (s: Sample) => { s.values["relic.x.y"] = { value: 1, source: "f" }; }],
    ["an unknown shell step count", ["weapons", 0, "shellReload", "chain", 0, "count"], (s: Sample) => { (s.weapons[0]!.shellReload!.chain[0] as { count: string }).count = "two"; }],
  ] as [string, (string | number)[], (s: Sample) => void][])("rejects %s", (_n, path, mutate) => {
    expect(GameFilesSchema.safeParse(sample()).success).toBe(true);
    const s = sample();
    mutate(s);
    const r = GameFilesSchema.safeParse(s);
    expect(r.success).toBe(false);
    if (r.success) return;
    // Every issue must come from the mutated field, so no case fails for another reason.
    for (const issue of r.error.issues) expect(issue.path.slice(0, path.length)).toEqual(path);
  });

  it("accepts a clamp without an upper bound", () =>
    expect(ClampSchema.parse({ min: 20, max: null })).toEqual({ min: 20, max: null }));
});

import { describe, expect, it } from "vitest";
import { gameData } from "./index";

describe("game-file data", () => {
  const g = gameData.game;
  const w = (s: string) => g.weapons.find((x) => x.slug === s)!;
  const e = (s: string) => g.enemies.find((x) => x.slug === s)!;

  it("covers every wiki weapon and enemy", () => {
    expect(g.weapons.map((x) => x.slug)).toEqual(gameData.weapons.map((x) => x.slug).sort());
    expect(g.enemies.map((x) => x.slug)).toEqual(gameData.enemies.map((x) => x.slug).sort());
  });

  it("holds the weapon numbers checked in the reports", () => {
    expect(w("all-seeing-eye")).toMatchObject({ csm: 1.7, cdm: 1, maxAmmo: 102, autoReloadDelayS: 0.25, falloffValue: 0.05, timeBetweenShotsMs: { min: 1000, max: 1000 } });
    expect(w("angelus")).toMatchObject({ csm: 0.9, maxAmmo: 490, timeBetweenShotsMs: { min: 120, max: 120 }, statModifiers: { reloadTimeMs: -2000 } });
    expect(w("hangfire").timeBetweenShotsMs).toEqual({ min: 450, max: 550 });
    expect(w("hangfire").tiers.map((t) => t.indices.rateOfFire)).toEqual([0, 100, 50, 100]);
    expect(w("midas")).toMatchObject({ reloadTimeMs: { min: 4000, max: 4000 }, clamps: { reloadTimeMs: { min: 1500, max: 4000 } } });
    expect(w("tribunal").clamps.timeBetweenShotsMs.max).toBe(600);
    expect(w("striga").clamps.reloadTimeMs.max).toBe(3000);
    expect(w("koschei").burst).toEqual({ size: 3, delayS: 0.3 });
    expect(w("echo").tiers[0]).toMatchObject({ clipSize: 6, pellets: 6 });
    expect(w("echo").shellReload?.chain).toHaveLength(3);
    expect(w("midas").shellReload).toBeNull();
    expect(w("tempest").tiers[0]!.damageType).toBe("Air");
  });

  it("holds the enemy facts checked in the reports", () => {
    const def = (s: string) => e(s).sections.find((x) => x.critical?.isDefault)?.critical;
    expect(def("husk")).toMatchObject({ base: 1, crit: 1.2, enabled: true });
    expect(def("holy-sister")?.crit).toBe(1.5);
    expect(e("holy-sister").sections.some((x) => x.critical?.crit === 2)).toBe(true);
    expect(def("executioner")?.crit).toBe(1);
    expect([e("stone-golem").type, e("concelebrant").type, e("anointer").type, e("sentinel").type]).toEqual(["Major", "Boss", "Miniboss", "Minor"]);
    expect(e("prophet-of-the-whispering-god").type).toBe("Whispered");
  });

  it("matches the wiki's health and resistance sums", () => {
    const status = { stagger: "physical", burn: "fire", decay: "earth", freeze: "water", shock: "air" } as const;
    for (const we of gameData.enemies) {
      const ge = e(we.slug); expect(ge.health, we.slug).toBe(we.health);
      // No stun and no exhaust threshold: the wiki shows stagger immunity as 100, while the game encodes it as empty
      // stagger threshold lists, not as a resistance. Warden is currently the only such enemy.
      const staggerImmune = we.stunThreshold === null && we.exhaustThreshold === "";
      for (const k of ["physical", "fire", "earth", "water", "air"] as const)
        if (we.resistances[k] !== undefined) expect((ge.resistances.global + ge.resistances[k]) * 100, `${we.slug} ${k}`).toBeCloseTo(we.resistances[k]!, 0);
      for (const [k, el] of Object.entries(status) as [keyof typeof status, (typeof status)[keyof typeof status]][])
        if (we.resistances[k] !== undefined && !(k === "stagger" && staggerImmune)) expect((ge.statusResistances.global + ge.statusResistances[el]) * 100, `${we.slug} ${k}`).toBeCloseTo(we.resistances[k]!, 0);
    }
  });

  it("holds statuses, Torments and stats", () => {
    expect(g.statuses.durations).toEqual({ normal: { burn: null, shock: 6, freeze: 8, decay: 5 }, major: { burn: 7, shock: 4, freeze: 3, decay: 10 }, boss: { burn: null, shock: 4, freeze: 2, decay: 15 } });
    expect(g.statuses).toMatchObject({ shock: { share: 0.3, rangeM: 14 }, decay: { damagePerSecond: 10 }, freeze: { damageTakenMultiplier: 1.5 }, stun: { damageTakenMultiplier: 2 } });
    expect(g.torments).toMatchObject({ rangedDamageMultiplier: 1.5, healthUpCoefficient: 1, healthDownCoefficient: -0.5, statusPowerAdd: 300, decayPowerAdd: 200, rangeRuleM: 18 });
    expect(g.torments.exclusivePairs).toEqual(expect.arrayContaining([["healthDown", "healthUp"], ["critOnly", "noCrits"], ["rangeRuleClose", "rangeRuleFar"]]));
    expect(g.stats.blessedAim.weights).toMatchObject({ Faith: 0.9, Arsenal: 0.1 });
    expect(g.stats.elementalDuration).toMatchObject({ min: 1, max: 1.5, normalized: true });
    expect((g.values["spell.stormball.shockChain"]!.value as number[]).map((x) => +x.toFixed(4))).toEqual([0.225, 0.3, 0.375, 0.375]);
  });

  it("keeps the registry's Torment values equal to the game files", () => {
    // The engine reads A-T-DMG and A-T-HEALTH, while the math page prints game.torments: a patch must change both.
    const value = (id: string) => gameData.assumptions.find((a) => a.id === id)?.value ?? Number.NaN;
    expect(1 + value("A-T-DMG")).toBeCloseTo(g.torments.rangedDamageMultiplier, 12);
    expect(value("A-T-HEALTH")).toBeCloseTo(1 + g.torments.healthUpCoefficient, 12);
    expect(1 / value("A-T-HEALTH")).toBeCloseTo(1 + g.torments.healthDownCoefficient, 12);
  });
});

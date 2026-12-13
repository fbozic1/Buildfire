import { describe, expect, it } from "vitest";
import { gameData } from "../data";
import { fireCycle } from "./cycle";
import { DEFAULT_ATTRIBUTES, DEFAULT_SCENARIO, emptyBuild } from "./defaults";
import { evaluateBuild, neutralSustainedDps, neutralWeaponStats } from "./evaluate";
import { playerStats } from "./stats";
import { activeEffect, buildWith, scenarioWith, tracker } from "./test-helpers";
import type { Build, Scenario } from "./types";
import { weaponStats } from "./weaponStats";

const pick = (slug: string) => ({ slug, mysterium: 0 as const });
const usedIds = (build: Build, scenario: Scenario = DEFAULT_SCENARIO) =>
  evaluateBuild(build, scenario, gameData).assumptionsUsed.map((u) => u.id);
describe("evaluateBuild", () => {
  it("applies each copy of a Corrupted arcanum, adding up in the WeaponPower pool", () => {
    const build = (arcana: string[]) => ({
      ...emptyBuild(), weapons: { main: { slug: "midas", mysterium: 0 as const }, backup: null, demonic: null },
      arcana: arcana.map((slug) => ({ slug, tier: 0 })),
    });
    const dps = (arcana: string[]) => evaluateBuild(build(arcana), DEFAULT_SCENARIO, gameData).main!.sustainedDps;
    expect(dps(["dulled-primary"]) / dps([])).toBeCloseTo(0.75, 9);
    expect(dps(["dulled-primary", "dulled-primary"]) / dps([])).toBeCloseTo(0.5, 9);
    expect(evaluateBuild(build(["dulled-primary", "dulled-primary"]), DEFAULT_SCENARIO, gameData).warnings).toEqual([]);
    expect(evaluateBuild(build(["dulled-primary", "dulled-primary"]), DEFAULT_SCENARIO, gameData).assumptionsUsed.map((a) => a.id))
      .toContain("A-CORRUPT-STACK");
  });
  const cainBuild = buildWith({ gnosis: 1, beads: ["bead-of-cain"], attributes: { ...DEFAULT_ATTRIBUTES, Faith: 100 },
    weapons: { main: pick("angelus"), backup: pick("midas"), demonic: "vulture" } });
  const angelus = buildWith({ weapons: { main: pick("angelus"), backup: null, demonic: null } });
  it("measures Main on the chosen target and Backup on the other one", () => {
    const crowd = evaluateBuild(cainBuild, DEFAULT_SCENARIO, gameData);
    expect([crowd.main!.target, crowd.backup!.target, crowd.demonic!.target]).toEqual(["crowd", "boss", "crowd"]);
    expect([crowd.main!.hit.bonusFactor, crowd.backup!.hit.bonusFactor]).toEqual([1, 1.25]);
    const boss = evaluateBuild(cainBuild, scenarioWith({ target: "boss" }), gameData);
    expect([boss.main!.hit.bonusFactor, boss.backup!.hit.bonusFactor]).toEqual([1.25, 1]);
    const widow = evaluateBuild(cainBuild, scenarioWith({ target: "enemy", enemy: "widow" }), gameData);
    expect([widow.main!.target, widow.backup!.target]).toEqual(["widow", "widow"]);
    expect(widow.main!.hit.resistanceFactor).toBeCloseTo(0.45, 12);
  });
  it("adds Shock chains on a Crowd", () => {
    // Lightning Bolt: chain 0.6 at uptime low 0.25, so Shock expected = 0.15; the 2 extra Crowd targets give
    // chain share = 0.15 × (1 + 0.5) = 0.225. Angelus: E_hit = 13 × 1.072, hit DPS = 70 × E_hit ÷ (70 ÷ (1000/120) + 4).
    const r = evaluateBuild({ ...angelus, lightSpell: pick("lightning-bolt") }, DEFAULT_SCENARIO, gameData).main!;
    const eHit = 13 * 1.072;
    const hitDps = (70 * eHit) / (70 / (1000 / 120) + 4);
    const share = 0.25 * 0.6 * (1 + 0.5);
    expect(r.chainDps).toBeCloseTo(hitDps * share, 9);
    expect(r.sustainedDps).toBeCloseTo(hitDps * (1 + share), 9);
    expect(r.burstDps).toBeCloseTo(eHit * (1000 / 120) * (1 + share), 9);
  });
  it("lists A-SHOCK-BURN only when Shock chains meet Burn", () => {
    const shocked = { ...angelus, lightSpell: pick("lightning-bolt") };
    expect(usedIds(shocked)).not.toContain("A-SHOCK-BURN");
    expect(usedIds({ ...shocked, heavySpell: pick("burning-stake") })).toContain("A-SHOCK-BURN");
  });
  it("adds All-Seeing Eye's hits on the other Crowd enemies", () => {
    // M2: a crit deals 35 to each of the 2 extra targets; crit chance 0.4. Sustained shots per second
    // 6 ÷ (6 ÷ 1 + 4.25) (reload 4 s plus the 0.25 s automatic delay), so crowd hits = 35 × 2 × 0.4 × 6 ÷ 10.25; burst adds 35 × 2 × 0.4 × fire rate 1 = 28.
    // Hit: E_hit = 38 × 1.136 × (1 + 1/3) (M1 +100 % on a third of a kill's hits, measured in G1 and G8).
    const r = evaluateBuild(buildWith({ weapons: { main: { slug: "all-seeing-eye", mysterium: 2 }, backup: null, demonic: null } }),
      DEFAULT_SCENARIO, gameData).main!;
    const eHit = 38 * 1.136 * (1 + 1 / 3);
    expect(r.crowdHitDps).toBeCloseTo(35 * 2 * 0.4 * (6 / (6 / 1 + 4.25)), 9);
    expect(r.burstDps).toBeCloseTo(eHit * 1 + 35 * 2 * 0.4 * 1, 9);
    expect(r.sustainedDps).toBeCloseTo((6 * eHit) / (6 / 1 + 4.25) + 35 * 2 * 0.4 * (6 / (6 / 1 + 4.25)), 9);
  });
  it("gives time to kill for the reference enemies", () =>
    expect(evaluateBuild(cainBuild, DEFAULT_SCENARIO, gameData).main!.ttk.map((t) => t.enemy)).toEqual(["swordsman", "grenadier", "galley-slave"]));
  it("measures time to kill with each reference enemy's own resistances", () => {
    // Grenadier (physical 35, health 440): E_hit = 13 × 1.072 × 0.65, so ⌈440 ÷ E_hit⌉ = ⌈48.57⌉ = 49 shots,
    // the 48 after the first at 1000/120 per second and no reload (48 < 70 in the magazine).
    const shots = Math.ceil(440 / (13 * 1.072 * 0.65));
    const row = evaluateBuild(angelus, DEFAULT_SCENARIO, gameData).main!.ttk.find((t) => t.enemy === "grenadier")!;
    expect(row).toMatchObject({ variant: "normal", shots });
    expect(row.seconds).toBeCloseTo((shots - 1) / (1000 / 120) + Math.floor((shots - 1) / 70) * 4, 9);
  });
  it("survives a messy build", () => {
    const r = evaluateBuild(buildWith({
      weapons: { main: pick("vulture"), backup: pick("echo"), demonic: "no-such-demonic" },
      beads: ["no-such-bead", "health-bead-i", "health-bead-ii"], arcana: [{ slug: "accelerant", tier: -2 }],
    }), scenarioWith({ target: "enemy", enemy: "no-such-enemy", variant: "ascended" }), gameData);
    expect(r.warnings).toEqual([
      { code: "wrongSlot", slug: "vulture" }, { code: "unknownItem", slug: "no-such-demonic" }, { code: "unknownItem", slug: "no-such-bead" },
      { code: "beadRequirementsUnmet", slug: "health-bead-ii" }, { code: "tierClamped", slug: "accelerant" },
      { code: "unknownItem", slug: "no-such-enemy" },
    ]);
    expect([r.main, r.demonic]).toEqual([null, null]);
    expect(r.backup!.target).toBe("boss");
    expect(Number.isFinite(r.backup!.sustainedDps)).toBe(true);
  });
  it("measures on the Crowd when the enemy target names no enemy", () => {
    const r = evaluateBuild(cainBuild, scenarioWith({ target: "enemy", enemy: null }), gameData);
    expect(r.warnings).toEqual([{ code: "unknownItem" }]);
    expect([r.main!.target, r.backup!.target]).toEqual(["crowd", "boss"]);
  });
  it("returns zero damage and no time to kill when no hit can count", () => {
    const r = evaluateBuild(angelus, scenarioWith({ torment: "iv", overrides: { "A-WEAKSPOT": 0 } }), gameData).main!;
    expect([r.burstDps, r.sustainedDps, r.ammoEconomy]).toEqual([0, 0, 0]);
    expect(r.ttk.every((t) => t.shots === null && t.seconds === null)).toBe(true);
  });
  it("deals no damage when only crits count and nothing can crit", () => {
    const r = evaluateBuild(angelus, scenarioWith({ torment: "alpha", alphaModifiers: ["critOnly", "noCrits"] }), gameData).main!;
    expect([r.burstDps, r.sustainedDps, r.ammoEconomy]).toEqual([0, 0, 0]);
    expect(r.ttk.map((t) => [t.shots, t.seconds])).toEqual([[null, null], [null, null], [null, null]]);
  });
  it("zeroes a silenced Backup weapon", () => {
    const r = evaluateBuild(buildWith({ weapons: { main: pick("angelus"), backup: pick("midas"), demonic: null },
      arcana: [{ slug: "silent-secondary", tier: 0 }] }), DEFAULT_SCENARIO, gameData);
    expect(r.backup).toMatchObject({ disabled: true, sustainedDps: 0, burstDps: 0 });
  });
  it("does not list A-CROWD when nothing is measured on a Crowd", () =>
    expect(usedIds(angelus, scenarioWith({ target: "boss" }))).not.toContain("A-CROWD"));
  it("lists A-POWERFUL only when a powerful bonus uses it", () => {
    expect(usedIds(angelus)).not.toContain("A-POWERFUL");
    expect(usedIds(cainBuild)).toContain("A-POWERFUL");
  });
  it("lists no crit assumptions under Torment VI", () =>
    expect(usedIds(cainBuild, scenarioWith({ torment: "vi" })).filter((id) => ["A-WEAKSPOT", "A-BLESSED", "A-CRIT"].includes(id))).toEqual([]));
  it("raises DPS with Faith and lets A-BLESSED replace the computed chance", () => {
    const dps = (b: Build, overrides: Record<string, number> = {}) =>
      evaluateBuild(b, scenarioWith({ overrides }), gameData).main!.sustainedDps;
    const faith = { ...angelus, attributes: { ...DEFAULT_ATTRIBUTES, Faith: 60 } };
    expect(dps(faith)).toBeGreaterThan(dps(angelus));
    expect(dps(faith, { "A-BLESSED": 0 })).toBeCloseTo(dps(angelus), 12);
  });
  it("lists A-BLESSED only when a Blessed Aim bead adds to the chance", () => {
    const bead = { ...angelus, beads: ["blessed-aim-bead-i"], attributes: { ...DEFAULT_ATTRIBUTES, Faith: 15 } };
    expect(usedIds(bead)).toContain("A-BLESSED");
    expect(usedIds(angelus)).not.toContain("A-BLESSED");
    expect(usedIds(bead, scenarioWith({ torment: "vi" }))).not.toContain("A-BLESSED");
  });
  it("is deterministic", () => {
    const a = evaluateBuild(cainBuild, scenarioWith({ torment: "vii" }), gameData);
    expect(evaluateBuild(cainBuild, scenarioWith({ torment: "vii" }), gameData)).toEqual(a);
  });
  it("lists the assumptions it used", () => {
    const ids = evaluateBuild(cainBuild, DEFAULT_SCENARIO, gameData).assumptionsUsed.map((u) => u.id);
    expect(ids).toEqual([...new Set(ids)].sort());
    expect(ids).toEqual(expect.arrayContaining(["A-CROWD", "A-ROSARY-SLOTS", "A-TTK", "A-WEAKSPOT"]));
    expect(ids).not.toContain("A-UPTO");
    expect(evaluateBuild(cainBuild, scenarioWith({ ignoreAttributes: true }), gameData).assumptionsUsed.map((u) => u.id)).toContain("A-UPTO");
  });
  it("flags ammo for Torment VII", () => {
    expect(evaluateBuild(cainBuild, scenarioWith({ torment: "vii" }), gameData).ammoRelevant).toBe(true);
    expect(evaluateBuild(cainBuild, DEFAULT_SCENARIO, gameData).ammoRelevant).toBe(false);
  });
  it("gives the neutral DPS for the Library", () => {
    expect(neutralSustainedDps(gameData, "all-seeing-eye")).toBeCloseTo((6 * 38 * 1.136) / (6 / 1 + 4.25), 9);
    expect(neutralSustainedDps(gameData, "vulture")).toBeGreaterThan(0);
    expect(neutralSustainedDps(gameData, "no-such-gun")).toBeNull();
  });
  it("gives the neutral weapon numbers for the Library", () => {
    expect(neutralWeaponStats(gameData, "all-seeing-eye")).toMatchObject({
      damage: 38, rateOfFire: 1, clipSize: 6, reloadSeconds: 4, rangeM: { hip: 17, aimed: 30.6 }, falloff: { rangeM: 6, value: 0.05, cutoffM: 100 },
    });
    expect(neutralWeaponStats(gameData, "whisper")).toMatchObject({ damage: 220, noCrit: true, rangeM: { hip: 5, aimed: 5 }, falloff: null });
    expect(neutralWeaponStats(gameData, "no-such-gun")).toBeNull();
  });
  it("gives every weapon its numbers at Mysterium 0 with attributes 0", () => {
    for (const weapon of gameData.weapons) {
      const role = weapon.range === "Demonic" ? "demonic" : "main";
      const expected = weaponStats({
        weapon, game: gameData.game.weapons.find((g) => g.slug === weapon.slug),
        override: gameData.weaponOverrides.find((o) => o.slug === weapon.slug) ?? null, mysterium: 0, role, effects: [],
        stats: playerStats(DEFAULT_ATTRIBUTES, gameData.game.stats, tracker()), values: gameData.game.values, track: tracker(),
      });
      expect(neutralWeaponStats(gameData, weapon.slug), weapon.slug).toEqual(expected);
    }
  });
});

describe("distance", () => {
  const solo = (slug: string, s: Partial<Scenario> = {}) => {
    const demonic = gameData.weapons.find((w) => w.slug === slug)?.range === "Demonic";
    const weapons = demonic ? { main: null, backup: null, demonic: slug } : { main: pick(slug), backup: null, demonic: null };
    return evaluateBuild(buildWith({ weapons }), scenarioWith(s), gameData)[demonic ? "demonic" : "main"]!;
  };
  it("measures each weapon within its full-damage range by default", () => {
    const r = solo("echo");
    expect(r.distance).toBeNull();
    expect([r.hit.falloffFactor, r.hit.rangeFactor]).toEqual([1, 1]);
  });
  it("puts every weapon at 18 m under Torment IV", () => {
    const echo = solo("echo", { torment: "iv" });
    expect(echo.distance).toBe(18);
    expect(echo.hit.falloffFactor).toBeLessThan(1);
    // Hailstorm aims to 15 × 4.5 = 67.5 m, so 18 m is within its full-damage range.
    expect(solo("hailstorm", { torment: "iv" }).hit.falloffFactor).toBe(1);
  });
  it("gives each weapon its full-damage range", () => {
    expect(solo("all-seeing-eye").rangeM).toEqual({ hip: 17, aimed: 30.6 });
    expect(solo("hailstorm").rangeM).toEqual({ hip: 15, aimed: 67.5 });
    // Whisper deals its full 220 only up to 5 m (its distance curve), at any set distance.
    expect(solo("whisper").rangeM).toEqual({ hip: 5, aimed: 5 });
    expect(solo("whisper", { distance: 15 }).rangeM).toEqual({ hip: 5, aimed: 5 });
  });
  it("uses a set distance for every weapon and ignores an invalid one", () => {
    const r = evaluateBuild(buildWith({ weapons: { main: pick("echo"), backup: pick("hailstorm"), demonic: "whisper" } }),
      scenarioWith({ distance: 30 }), gameData);
    expect([r.main!.distance, r.backup!.distance, r.demonic!.distance]).toEqual([30, 30, 30]);
    expect(r.main!.hit.falloffFactor).toBe(0.1);
    expect(r.backup!.hit.falloffFactor).toBe(1);
    // Whisper's own curve gives its damage by distance: 50 from 11 m.
    expect(r.demonic!.hit.falloffFactor).toBe(1);
    expect(r.demonic!.hit.base).toBeCloseTo(50, 3);
    for (const distance of [-3, Number.NaN, Infinity]) expect(solo("echo", { distance }).distance).toBeNull();
  });
  it("applies the 18 m rule of Torment III only at a set distance", () => {
    expect(solo("all-seeing-eye", { torment: "iii" }).hit.rangeFactor).toBe(1);
    expect(solo("all-seeing-eye", { torment: "iii", distance: 18 }).hit.rangeFactor).toBe(1);
    expect(solo("all-seeing-eye", { torment: "iii", distance: 20 }).hit.rangeFactor).toBe(0.5);
    expect(solo("all-seeing-eye", { torment: "iv", distance: 10 }).hit.rangeFactor).toBe(0.5);
  });
  it("gives a finite DPS of at least 0 at 1000 m", () => {
    const r = evaluateBuild(buildWith({ weapons: { main: pick("all-seeing-eye"), backup: pick("echo"), demonic: "whisper" } }),
      scenarioWith({ distance: 1000 }), gameData);
    for (const w of [r.main!, r.backup!, r.demonic!]) {
      for (const dps of [w.sustainedDps, w.burstDps, w.ammoEconomy]) expect(Number.isFinite(dps) && dps >= 0, w.slug).toBe(true);
      expect(w.distance).toBe(1000);
    }
    expect(r.main!.hit.falloffFactor).toBe(0);
  });
  it("lists the falloff assumptions only when a distance applies", () => {
    const echo = buildWith({ weapons: { main: pick("echo"), backup: null, demonic: null } });
    expect(usedIds(echo)).not.toContain("A-FALLOFF");
    expect(usedIds(echo, scenarioWith({ distance: 12 }))).toEqual(expect.arrayContaining(["A-ADS-RANGE", "A-FALLOFF"]));
    expect(usedIds(echo, scenarioWith({ torment: "iv" }))).toEqual(expect.arrayContaining(["A-ADS-RANGE", "A-FALLOFF"]));
    // Whisper's curve is game data, so its distance damage reads neither.
    const whisper = buildWith({ weapons: { main: null, backup: null, demonic: "whisper" } });
    expect(usedIds(whisper, scenarioWith({ distance: 12 })).filter((id) => ["A-ADS-RANGE", "A-FALLOFF"].includes(id))).toEqual([]);
  });
});

describe("evaluateBuild for the planner", () => {
  const midasMain = { ...buildWith({}), weapons: { main: pick("midas"), backup: null, demonic: null } };
  it("lists the chosen enemy's time to kill first, then the reference enemies", () => {
    const r = evaluateBuild(midasMain, { ...DEFAULT_SCENARIO, target: "enemy", enemy: "husk" }, gameData);
    expect(r.main!.ttk.map((t) => t.enemy)).toEqual(["husk", "swordsman", "grenadier", "galley-slave"]);
  });
  it("does not repeat a reference enemy that is the target", () => {
    const r = evaluateBuild(midasMain, { ...DEFAULT_SCENARIO, target: "enemy", enemy: "grenadier" }, gameData);
    expect(r.main!.ttk.map((t) => t.enemy)).toEqual(["grenadier", "swordsman", "galley-slave"]);
  });
  it("warns that a weapon that cannot crit deals no damage when only crits count", () => {
    const whisper = buildWith({ weapons: { main: null, backup: null, demonic: "whisper" } });
    expect(evaluateBuild(whisper, { ...DEFAULT_SCENARIO, torment: "iv" }, gameData).warnings)
      .toContainEqual({ code: "critOnlyNoCrit", slug: "whisper" });
    expect(evaluateBuild(whisper, DEFAULT_SCENARIO, gameData).warnings)
      .not.toContainEqual({ code: "critOnlyNoCrit", slug: "whisper" });
  });
  it("lists A-ADS-RANGE when an aimed range comes from the game files", () => {
    expect(usedIds(midasMain, DEFAULT_SCENARIO)).toContain("A-ADS-RANGE");
  });
});

describe("Hangfire's slug explosions", () => {
  const hangfire = (mysterium: 0 | 1 | 2 | 3, s: Partial<Scenario> = {}, slug = "hangfire") =>
    evaluateBuild(buildWith({ weapons: { main: { slug, mysterium }, backup: null, demonic: null } }), scenarioWith(s), gameData);
  const ids = (r: ReturnType<typeof hangfire>) => r.assumptionsUsed.map((u) => u.id);
  const ws = (mysterium: 0 | 1 | 2 | 3) => weaponStats({
    weapon: gameData.weapons.find((w) => w.slug === "hangfire")!, game: gameData.game.weapons.find((g) => g.slug === "hangfire"),
    override: gameData.weaponOverrides.find((o) => o.slug === "hangfire") ?? null, mysterium, role: "main", effects: [],
    stats: playerStats(DEFAULT_ATTRIBUTES, gameData.game.stats, tracker()), values: gameData.game.values, track: tracker(),
  });
  const cycleSeconds = (mysterium: 0 | 1 | 2 | 3) => {
    const c = fireCycle(ws(mysterium), "main", [], tracker());
    return c.shotsPerMag / c.rateOfFire + c.reloadSeconds;
  };
  it("has no explosion at Mysterium 0", () => {
    const r = hangfire(0);
    expect(r.main!.explosionDps).toBe(0);
    expect(ids(r)).not.toContain("A-HANGFIRE");
    expect(ids(r)).not.toContain("A-HANGFIRE-RULES");
  });
  it("adds 108 per magazine on a boss at Mysterium I, and lists both assumptions", () => {
    const r = hangfire(1, { target: "boss" });
    expect(r.main!.explosionDps * cycleSeconds(1)).toBeCloseTo(108, 6);
    expect(ids(r)).toEqual(expect.arrayContaining(["A-HANGFIRE", "A-HANGFIRE-RULES", "A-HANGFIRE-TAIL"]));
  });
  it("gives a crowd 270 against the boss's 108 at Mysterium II, with no tail", () => {
    const crowd = hangfire(2);
    const boss = hangfire(2, { target: "boss" });
    expect(crowd.main!.explosionDps / boss.main!.explosionDps).toBeCloseTo(270 / 108, 9);
    expect(ids(crowd)).toContain("A-CROWD");
    expect(ids(crowd)).not.toContain("A-HANGFIRE-TAIL");
  });
  it("puts every slug in one target when A-CROWD is 0", () => {
    const alone = hangfire(2, { overrides: { "A-CROWD": 0 } });
    expect(alone.main!.explosionDps).toBeCloseTo(hangfire(2, { target: "boss" }).main!.explosionDps, 9);
    expect(ids(alone)).toContain("A-HANGFIRE-TAIL");
  });
  it("counts the explosion in full under Torment IV, while hits only count crits", () => {
    const plain = hangfire(1, { target: "boss" }).main!;
    const iv = hangfire(1, { target: "boss", torment: "iv" }).main!;
    expect(iv.explosionDps).toBeCloseTo(plain.explosionDps, 9);
    expect(iv.hit.expected).toBeLessThan(plain.hit.expected);
  });
  it("takes the chosen enemy's Physical resistance at Mysterium I and II, and Fire at III", () => {
    // The Anointer resists Physical 35 and Fire 75.
    const anointer = { target: "enemy" as const, enemy: "anointer", overrides: { "A-UPTIME-BURN": 0 } };
    const boss = (m: 1 | 2 | 3) => hangfire(m, { target: "boss", overrides: { "A-UPTIME-BURN": 0 } }).main!.explosionDps;
    expect(hangfire(1, anointer).main!.explosionDps / boss(1)).toBeCloseTo(0.65, 9);
    expect(hangfire(2, anointer).main!.explosionDps / boss(2)).toBeCloseTo(0.65, 9);
    expect(hangfire(3, anointer).main!.explosionDps / boss(3)).toBeCloseTo(0.25, 9);
  });
  it("adds the explosions of every magazine to the ammo economy, but nothing to burst DPS", () => {
    const r = hangfire(1, { target: "boss" }).main!;
    const w = ws(1);
    const magazines = (w.clipSize + w.reserves) / w.clipSize;
    expect(r.ammoEconomy).toBeCloseTo((w.clipSize + w.reserves) * r.hit.expected + 108 * magazines, 6);
    const hitDps = (w.clipSize * r.hit.expected) / cycleSeconds(1);
    expect(r.sustainedDps).toBeCloseTo(hitDps + r.dotDps + r.explosionDps, 6);
    expect(r.burstDps).toBeCloseTo(r.hit.expected * w.rateOfFire + r.dotDps, 6);
  });
  it("keeps the whole-slug floor through the engine: 8 slugs over 3 targets with the ammo-saving bead", () => {
    // The bead needs Arsenal 15 and Faith 30; those attributes also change the cycle, so the cycle is read with them too.
    const attributes = { ...DEFAULT_ATTRIBUTES, Arsenal: 15, Faith: 30 };
    const build = buildWith({ weapons: { main: { slug: "hangfire", mysterium: 2 }, backup: null, demonic: null }, beads: ["ammo-preservation-bead"], attributes });
    const r = evaluateBuild(build, scenarioWith({}), gameData).main!;
    const save = activeEffect({ type: "ammoSaveChance", value: 0.25 });
    const w = weaponStats({
      weapon: gameData.weapons.find((x) => x.slug === "hangfire")!, game: gameData.game.weapons.find((g) => g.slug === "hangfire"),
      override: gameData.weaponOverrides.find((o) => o.slug === "hangfire") ?? null, mysterium: 2, role: "main", effects: [save],
      stats: playerStats(attributes, gameData.game.stats, tracker()), values: gameData.game.values, track: tracker(),
    });
    const c = fireCycle(w, "main", [save], tracker());
    expect(c.shotsPerMag).toBeCloseTo(8, 9);
    expect(r.explosionDps * (c.shotsPerMag / c.rateOfFire + c.reloadSeconds)).toBeCloseTo(324, 6);
  });
  it("leaves other weapons untouched", () => {
    const r = hangfire(0, {}, "midas");
    expect(r.main!.explosionDps).toBe(0);
    expect(ids(r)).not.toContain("A-HANGFIRE");
    expect(ids(r)).not.toContain("A-HANGFIRE-RULES");
  });
});

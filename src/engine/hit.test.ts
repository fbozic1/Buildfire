import { describe, expect, it } from "vitest";
import { gameData } from "../data";
import type { DamageCategory, TormentModifierKey } from "../data/schema";
import { DEFAULT_ATTRIBUTES } from "./defaults";
import { canCrit, critChances, expectedHit, sectionMultiplier, type HitInput } from "./hit";
import { playerStats } from "./stats";
import type { StatusState } from "./status";
import { bossTarget, crowdTarget, enemyTarget, STANDARD_WEAK_SPOT } from "./target";
import { activeEffect, noStatuses, scenarioWith, testWeapon, tracker } from "./test-helpers";
import { weaponStats, type WeaponStats } from "./weaponStats";

// All-Seeing Eye at Mysterium 0 from the game files: damage 38, CriticalSectionMultiplier 1.7, CriticalDamageMultiplier 1,
// full damage to 17 × 1.8 = 30.6 m aimed, then 6 m down to 5 %.
const ase = gameData.weapons.find((w) => w.slug === "all-seeing-eye")!;
const statsOf = (weapon: typeof ase) => weaponStats({
  weapon, game: gameData.game.weapons.find((w) => w.slug === weapon.slug),
  override: gameData.weaponOverrides.find((o) => o.slug === weapon.slug) ?? null, mysterium: 0, role: "main",
  effects: [], stats: playerStats(DEFAULT_ATTRIBUTES, gameData.game.stats, tracker()), values: gameData.game.values, track: tracker(),
});
const aseStats = statsOf(ase);
/** One All-Seeing Eye hit on the Crowd within its full-damage range; `keys` are the Torment modifiers. */
const hit = ({ keys = [], ...over }: Partial<HitInput> & { keys?: TormentModifierKey[] } = {}) => expectedHit({
  weapon: ase, ws: aseStats, role: "main", effects: [], blessedChance: 0, target: crowdTarget(scenarioWith({}), tracker()),
  statuses: noStatuses(), tormentKeys: new Set(keys), elements: gameData.elements, gameStatuses: gameData.game.statuses,
  distance: null, rangeRuleM: gameData.game.torments.rangeRuleM, track: tracker(), ...over,
});
const bonus = (category: DamageCategory, value: number) => activeEffect({ type: "damage", category, value });
const frozenAndStunned: StatusState = {
  ...noStatuses(), freeze: { uptime: 1, expected: 0.5, strongest: 0.5 }, stunUptime: 1, anyUptime: 1,
};
const burning = (uptime: number): StatusState => ({ ...noStatuses(), burn: { uptime, expected: 0, strongest: 0 }, anyUptime: uptime });
const criticalBurn = activeEffect({ type: "critOnStatus", status: "burn" });
// Crowd, w = 0.4, no Blessed Aim: normal hits 0.6, weak-spot hits 0.4 × 1.34 (the standard weak spot with CSM 1.7).
const normal = 0.6;
const weakSpot = 0.4 * 1.34;

describe("sectionMultiplier", () => {
  it("uses the enemy's weak spot", () => {
    expect(sectionMultiplier({ base: 1, crit: 1.5 }, 1.7)).toBeCloseTo(1.85, 12);
    expect(sectionMultiplier({ base: 1, crit: 1 }, 1.7)).toBe(1);
    expect(sectionMultiplier(STANDARD_WEAK_SPOT, 1.7)).toBeCloseTo(1.34, 12);
  });
  it("matches the wiki example 38 × 1.34 ≈ 51", () => expect(Math.round(38 * sectionMultiplier(STANDARD_WEAK_SPOT, 1.7))).toBe(51));
  it("scales the section's base multiplier too", () => expect(sectionMultiplier({ base: 1.5, crit: 1.5 }, 1.7)).toBeCloseTo(2.775, 12));
  it("gives the wiki crit percentage on the standard weak spot for every weapon that can crit", () => {
    for (const g of gameData.game.weapons) {
      if (gameData.weaponOverrides.some((o) => o.slug === g.slug && o.noCrit)) continue;
      const wiki = gameData.weapons.find((w) => w.slug === g.slug)!;
      expect(sectionMultiplier(STANDARD_WEAK_SPOT, g.csm), g.slug).toBeCloseTo(wiki.critDamagePct / 100, 9);
    }
  });
});

describe("critChances", () => {
  it("adds Blessed Aim outside weak spots", () => {
    const c = critChances(0.4, 0.2, new Set());
    expect(c.crit).toBeCloseTo(0.52, 12);
    expect(c.blessed).toBeCloseTo(0.12, 12);
  });
  it("is zero without crits", () => expect(critChances(0.4, 0.2, new Set(["noCrits"]))).toEqual({ crit: 0, blessed: 0 }));
});

describe("expectedHit", () => {
  it("multiplies the parts", () => expect(hit().expected).toBeCloseTo(38 * (normal + weakSpot), 12));
  it("multiplies Freeze and Stun as their own PostAdd factors", () =>
    expect(hit({ statuses: frozenAndStunned }).statusFactor).toBeCloseTo(3, 12));
  it("multiplies Freeze and Anti-Element, as measured in G5 (224 -> 336 -> 370)", () =>
    expect(hit({ effects: [bonus("elemental", 0.1)], statuses: { ...frozenAndStunned, stunUptime: 0 } }).statusFactor)
      .toBeCloseTo(1.5 * 1.1, 12));
  it("compounds current-value bonuses and adds base-value ones", () =>
    expect(hit({ effects: [bonus("baseDamage", 0.1), bonus("baseDamage", 0.2), bonus("baseDamageCurrent", 0.2), bonus("baseDamageCurrent", 0.25)] }).bonusFactor)
      .toBeCloseTo(1.3 * 1.2 * 1.25, 12));
  it("multiplies Torment I as its own stage", () => expect(hit({ keys: ["rangedDamageUp"] }).bonusFactor).toBeCloseTo(1.5, 12));
  it("never crits with a no-crit weapon", () => expect(hit({ ws: { ...aseStats, noCrit: true } }).critFactor).toBe(1));
  it("multiplies the breakdown into the expected hit", () => {
    const product = (h: ReturnType<typeof hit>) =>
      h.base * h.critFactor * h.bonusFactor * h.resistanceFactor * h.falloffFactor * h.rangeFactor * h.statusFactor;
    const h = hit({ effects: [bonus("powerful", 0.25)], target: bossTarget() });
    expect(product(h)).toBeCloseTo(h.expected, 12);
    // At 33.6 m in Torment III: halfway down the falloff and past 18 m. A-T-RANGE is set to 0.5 so the product stays informative.
    const far = hit({
      effects: [bonus("powerful", 0.25)], target: bossTarget(), keys: ["rangedDamageUp", "rangeRuleClose"], distance: 33.6,
      track: tracker({ "A-T-RANGE": 0.5 }),
    });
    expect([far.falloffFactor, far.rangeFactor]).toEqual([expect.closeTo(1 - 0.95 * 0.5, 12), 0.5]);
    expect(product(far)).toBeCloseTo(far.expected, 12);
  });
  it("lets damage fall off at a distance", () => {
    const h = hit({ distance: 33.6 });
    expect(h.base).toBe(38);
    expect(h.falloffFactor).toBeCloseTo(1 - 0.95 * 0.5, 12);
    expect(h.expected).toBeCloseTo(38 * (1 - 0.95 * 0.5) * (normal + weakSpot), 12);
    expect([hit().falloffFactor, hit({ distance: 30.6 }).falloffFactor, hit({ distance: 150 }).expected]).toEqual([1, 1, 0]);
  });
  it("takes Whisper's damage from its distance curve, without falloff", () => {
    const whisper = gameData.weapons.find((w) => w.slug === "whisper")!;
    const h = (distance: number | null) => hit({ weapon: whisper, ws: statsOf(whisper), role: "demonic", distance });
    expect([h(null).base, h(null).falloffFactor, h(null).expected]).toEqual([220, 1, 220]);
    expect(h(12).base).toBeCloseTo(50, 3);
    expect(h(12).falloffFactor).toBe(1);
  });

  it("multiplies the weapon power pool with the base damage pool", () => {
    expect(hit({ effects: [bonus("baseDamage", 0.15), bonus("weaponPower", 0.25)] }).bonusFactor).toBeCloseTo(1.15 * 1.25, 12);
    expect(hit({ effects: [bonus("weaponPower", 0.25), bonus("weaponPower", 0.3)] }).bonusFactor).toBeCloseTo(1.55, 12);
  });
  it("adds the bonus against powerful enemies as its own stage", () => {
    const effects = [bonus("baseDamage", 0.1), bonus("baseDamage", 0.15), bonus("powerful", 0.25)];
    expect(hit({ effects, target: bossTarget() }).bonusFactor).toBeCloseTo(1.5625, 12);
    expect(hit({ effects }).bonusFactor).toBeCloseTo(1.25, 12);
  });
  it("weights conditional bonuses", () => {
    expect(hit({ effects: [activeEffect({ type: "damage", category: "baseDamage", value: 0.4, uptime: "medium" })] }).bonusFactor).toBeCloseTo(1.2, 12);
    expect(hit({ effects: [bonus("burning", 0.25)], statuses: { ...noStatuses(), burn: { uptime: 0.5, expected: 0.125, strongest: 0.25 } } }).statusFactor)
      .toBeCloseTo(1.125 * 1.125, 12);
    expect(hit({ effects: [bonus("frozen", 0.2)], statuses: { ...noStatuses(), freeze: { uptime: 0.5, expected: 0.25, strongest: 0.5 } } }).statusFactor)
      .toBeCloseTo(1.25 * 1.1, 12);
    expect(hit({ effects: [bonus("elemental", 0.1)], statuses: { ...noStatuses(), anyUptime: 0.75 } }).statusFactor).toBeCloseTo(1.075, 12);
    expect(hit({ effects: [bonus("eliteAscended", 1)], target: crowdTarget(scenarioWith({ variant: "eliteAscended" }), tracker()) }).statusFactor).toBeCloseTo(2, 12);
    expect(hit({ effects: [bonus("eliteAscended", 1)], target: crowdTarget(scenarioWith({ variant: "elite" }), tracker()) }).statusFactor).toBe(1);
    expect(hit({ effects: [activeEffect({ type: "damage", category: "weaponPower", value: -0.25, appliesTo: "main" })], role: "backup" }).bonusFactor).toBe(1);
  });
  it("multiplies the other PostAdd bonuses with Freeze and Stun, and Burn as before", () => {
    expect(hit({ effects: [bonus("elemental", 0.2)], statuses: frozenAndStunned }).statusFactor).toBeCloseTo(3.6, 12);
    const burnAndFreeze: StatusState = { ...frozenAndStunned, burn: { uptime: 1, expected: 0.25, strongest: 0.25 }, stunUptime: 0 };
    expect(hit({ statuses: burnAndFreeze }).statusFactor).toBeCloseTo(1.25 * 1.5, 12);
  });
  it("gives Blindfire's non-critical bonus to normal hits only, as one more PostAdd factor", () =>
    expect(hit({ effects: [bonus("nonCrit", 0.2)], statuses: frozenAndStunned }).expected).toBeCloseTo(38 * (normal * 3.6 + weakSpot * 3), 12));
  it("multiplies all four PostAdd bonuses on an Elite and Ascended enemy", () => {
    const elite = { ...crowdTarget(scenarioWith({}), tracker()), eliteAndAscended: true };
    expect(hit({ target: elite, effects: [bonus("elemental", 0.1), bonus("eliteAscended", 0.5)], statuses: frozenAndStunned }).statusFactor)
      .toBeCloseTo(1.5 * 2 * 1.1 * 1.5, 12);
  });
  it("uses the multiplied PostAdd for Critical Burn's all-crit hits", () => {
    const effects = [criticalBurn, bonus("elemental", 0.1)];
    const withFreeze = hit({ effects, statuses: { ...burning(1), freeze: { uptime: 1, expected: 0.5, strongest: 0.5 } } }).expected;
    expect(withFreeze / hit({ effects, statuses: burning(1) }).expected).toBeCloseTo(1.5, 12);
  });

  it("crits on the target's own weak spot", () => {
    const sister = enemyTarget("holy-sister", "normal", gameData, tracker(), null)!;   // head: base 1, crit 1.5
    expect(hit({ target: sister }).critFactor).toBeCloseTo(normal + 0.4 * 1.85, 12);
  });
  it("multiplies a crit by the weapon's crit damage and by Deadeye", () => {
    expect(hit({ ws: { ...aseStats, cdm: 1.5 } }).critFactor).toBeCloseTo(normal + weakSpot * 1.5, 12);
    expect(hit({ effects: [bonus("crit", 0.15)] }).critFactor).toBeCloseTo(normal + weakSpot * 1.15, 12);
  });
  it("adds Blessed Aim and Blessed Hits outside weak spots", () =>
    expect(hit({ effects: [activeEffect({ type: "blessedHits", value: 0.5 })], blessedChance: 0.2 }).critFactor)
      .toBeCloseTo(0.6 * 0.8 + weakSpot + 0.6 * 0.2 * 1.34 * 1.5, 12));
  it("drops non-critical hits under Torment IV", () =>
    expect(hit({ blessedChance: 0.2, keys: ["critOnly"] }).critFactor).toBeCloseTo(weakSpot + 0.6 * 0.2 * 1.34, 12));
  it("has only normal hits under Torment VI", () => {
    const h = hit({ effects: [bonus("nonCrit", 0.2)], blessedChance: 0.2, keys: ["noCrits"] });
    expect(h.critFactor).toBe(1);
    expect(h.statusFactor).toBeCloseTo(1.2, 12);
  });
  it("deals nothing when only crits count and nothing can crit", () => {
    const h = hit({ keys: ["critOnly", "noCrits"] });
    expect([h.critFactor, h.statusFactor, h.expected]).toEqual([0, 1, 0]);
  });
  it("counts every hit on a burning enemy as critical with Critical Burn", () => {
    expect(hit({ effects: [criticalBurn], statuses: burning(0.5) }).critFactor).toBeCloseTo(0.5 * (normal + weakSpot) + 0.5 * 1.34, 12);
    // Every hit is then a crit, so Blindfire's non-critical bonus no longer applies.
    expect(hit({ effects: [criticalBurn, bonus("nonCrit", 0.2)], statuses: burning(1) }).expected).toBeCloseTo(38 * 1.34, 12);
  });
  it("applies physical resistance without going negative", () => {
    const enemy = (slug: string) => enemyTarget(slug, "normal", gameData, tracker(), null)!;
    expect(hit({ target: enemy("grenadier") }).resistanceFactor).toBeCloseTo(0.65, 12);
    expect(hit({ target: enemy("stone-golem") }).resistanceFactor).toBeCloseTo(0.4, 12);
    expect(hit({ target: { ...enemy("husk"), resistances: { physical: 150 } } }).resistanceFactor).toBe(0);
  });
  it("uses the resistance of the weapon's damage type: Tempest is Air", () => {
    const bladesman = enemyTarget("bladesman", "normal", gameData, tracker(), null)!;   // physical 20 %, Air 40 %
    const tempest = gameData.weapons.find((w) => w.slug === "tempest")!;
    expect(hit({ weapon: tempest, ws: statsOf(tempest), role: "demonic", target: bladesman }).resistanceFactor).toBeCloseTo(0.6, 12);
    expect(hit({ target: bladesman }).resistanceFactor).toBeCloseTo(0.8, 12);
    // Each game damage type reads its own resistance; an unknown one falls back to physical and never throws.
    const typed = (damageType: string) =>
      hit({ ws: { ...aseStats, damageType: damageType as WeaponStats["damageType"] }, target: { ...bladesman, resistances: { physical: 10, fire: 20, earth: 30, water: 40, air: 50 } } }).resistanceFactor;
    expect(["Physical", "Fire", "Earth", "Water", "Air", "Plasma"].map(typed).map((f) => +f.toFixed(12))).toEqual([0.9, 0.8, 0.7, 0.6, 0.5, 0.9]);
    expect(hit({ ws: { ...aseStats, damageType: "Air" }, target: bossTarget() }).resistanceFactor).toBe(1);
  });
  it("applies the Torment range rules by distance, not by weapon range", () => {
    const close = testWeapon({ range: "Close" });
    expect(hit({ keys: ["rangeRuleClose"], distance: 20 }).rangeFactor).toBe(0);
    expect(hit({ keys: ["rangeRuleClose"], distance: 18 }).rangeFactor).toBe(1);
    expect(hit({ keys: ["rangeRuleClose"] }).rangeFactor).toBe(1);
    expect(hit({ keys: ["rangeRuleFar"], distance: 10 }).rangeFactor).toBe(0);
    expect(hit({ weapon: close, keys: ["rangeRuleFar"], distance: 20 }).rangeFactor).toBe(1);
    expect(hit({ weapon: close, keys: ["rangeRuleClose"], distance: 20 }).rangeFactor).toBe(0);
    expect(hit({ keys: ["rangeRuleClose"], distance: 20, track: tracker({ "A-T-RANGE": 0.3 }) }).rangeFactor).toBe(0.3);
  });
  it("applies Torment I to your weapons unless A-T1-SCOPE is 0", () => {
    expect(hit({ keys: ["rangedDamageUp"], track: tracker({ "A-T-DMG": 0.25 }) }).bonusFactor).toBe(1.25);
    expect(hit({ keys: ["rangedDamageUp"], track: tracker({ "A-T1-SCOPE": 0 }) }).bonusFactor).toBe(1);
  });
  it("stays finite for a weapon without damage", () => {
    const h = hit({ ws: { ...aseStats, damage: 0 }, effects: [bonus("baseDamage", 0.5)], statuses: frozenAndStunned });
    expect(h.expected).toBe(0);
    expect(Object.values(h).every((x) => Number.isFinite(x))).toBe(true);
  });

  const ids = (over: Parameters<typeof hit>[0] = {}) => {
    const track = tracker();
    hit({ track, ...over });
    return track.list().map((u) => u.id);
  };
  it("records the assumptions it uses", () => expect(ids()).toEqual(["A-CRIT", "A-WEAKSPOT"]));
  it("records the falloff assumptions only at a distance, and A-T-RANGE only when the penalty applies", () => {
    expect(ids({ distance: 12 })).toEqual(["A-ADS-RANGE", "A-CRIT", "A-FALLOFF", "A-WEAKSPOT"]);
    expect(ids({ keys: ["rangeRuleClose"], distance: 12 })).not.toContain("A-T-RANGE");
    expect(ids({ keys: ["rangeRuleClose"], distance: 20 })).toContain("A-T-RANGE");
  });
  it("reads no crit assumptions when nothing can crit, and ignores Critical Burn", () => {
    const track = tracker();
    expect(hit({ effects: [criticalBurn], keys: ["noCrits"], track, statuses: burning(1) }).critFactor).toBe(1);
    expect(track.list().map((u) => u.id)).toEqual([]);
    expect(ids({ ws: { ...aseStats, noCrit: true } })).toEqual([]);
  });
  it("records A-STACK when a damage bonus, Torment I, or Freeze with Stun applies", () => {
    expect(ids({ effects: [bonus("baseDamage", 0.1)] })).toContain("A-STACK");
    expect(ids({ effects: [activeEffect({ type: "damage", category: "baseDamage", value: 0.1, appliesTo: "main" })], role: "backup" })).not.toContain("A-STACK");
    expect(ids({ keys: ["rangedDamageUp"] })).toContain("A-STACK");
    expect(ids({ statuses: frozenAndStunned })).toContain("A-STACK");
    expect(ids({ statuses: { ...frozenAndStunned, stunUptime: 0 } })).not.toContain("A-STACK");
  });
  it("records A-POWERFUL only when a powerful bonus applies", () => {
    expect(ids({ effects: [bonus("powerful", 0.25)] })).toContain("A-POWERFUL");
    expect(ids({ effects: [activeEffect({ type: "damage", category: "powerful", value: 0.25, appliesTo: "main" })], role: "backup" })).not.toContain("A-POWERFUL");
    expect(ids({ effects: [bonus("baseDamage", 0.1)], target: bossTarget() })).not.toContain("A-POWERFUL");
  });
});

describe("canCrit", () => {
  it("cannot crit under noCrits or with a weapon that cannot crit", () => {
    expect(canCrit(new Set(["noCrits"]), { noCrit: false })).toBe(false);
    expect(canCrit(new Set(), { noCrit: true })).toBe(false);
    expect(canCrit(new Set(), { noCrit: false })).toBe(true);
  });
});

import { describe, expect, it } from "vitest";
import { gameData } from "../data";
import { arcanumTierCount, effectsFor, resolveBuild, resolveTormentKeys, type ResolvedBuild } from "./resolve";
import { buildWith, scenarioWith, tracker } from "./test-helpers";
import type { Build, EngineWarning, Mysterium, Scenario } from "./types";

const run = (b: Partial<Build>, s: Partial<Scenario> = {}) => {
  const warnings: EngineWarning[] = [];
  const track = tracker(s.overrides ?? {});
  return { r: resolveBuild(buildWith(b), scenarioWith(s), gameData, track, warnings), warnings, track };
};
const values = (r: ResolvedBuild, slug: string) => r.effects.filter((e) => e.source.slug === slug).map((e) => e.value);
const high = { Flesh: 50, Blood: 50, Mind: 50, Witchery: 50, Arsenal: 50, Faith: 50 };

describe("resolveBuild", () => {
  it("resolves bead values and arcanum tiers", () => {
    const { r, warnings } = run({ gnosis: 3, beads: ["ailment-power-bead-i"], attributes: high, arcana: [{ slug: "firepower-boost", tier: 1 }] });
    expect(warnings).toEqual([]);
    expect(values(r, "ailment-power-bead-i")).toEqual([0.25]);
    expect(values(r, "firepower-boost")).toEqual([0.13]);
  });
  it("applies Mysterium gates and scopes weapon Mysteria to their role", () => {
    const { r } = run({ heavySpell: { slug: "burning-stake", mysterium: 1 },
      weapons: { main: { slug: "koschei", mysterium: 3 }, backup: null, demonic: null } });
    expect(r.effects.filter((e) => e.source.slug === "burning-stake").map((e) => e.effect)).toMatchObject([{ status: "burn", magnitude: 0.3125 }]);
    expect(r.effects.filter((e) => e.source.slug === "koschei")).toMatchObject([{ scope: "main", effect: { status: "decay", tick: 7 } }]);
    expect(effectsFor(r, "backup").some((e) => e.source.slug === "koschei")).toBe(false);
  });
  it("clamps an out-of-range Mysterium into 0–3 with a warning", () => {
    // Burning Stake's Burn is 25 % at M0, 31.25 % at M1 and 37.5 % at M2–3.
    const stake = (mysterium: number) => {
      const { r, warnings } = run({ heavySpell: { slug: "burning-stake", mysterium: mysterium as Mysterium } });
      return { burn: r.effects.map((e) => (e.effect.type === "status" ? e.effect.magnitude : null)), warnings };
    };
    const clamped = [{ code: "mysteriumClamped", slug: "burning-stake" }];
    expect(stake(5)).toEqual({ burn: [0.375], warnings: clamped });
    expect(stake(-1)).toEqual({ burn: [0.25], warnings: clamped });
    expect(stake(Number.NaN)).toEqual({ burn: [0.25], warnings: clamped });
    expect(stake(1.5)).toEqual({ burn: [0.3125], warnings: clamped });
    expect(stake(1)).toEqual({ burn: [0.3125], warnings: [] });
    expect(stake(2)).toEqual({ burn: [0.375], warnings: [] });
  });
  it("clamps weapon and item Mysteria too and warns in pick order", () => {
    const { r, warnings } = run({
      weapons: { main: { slug: "koschei", mysterium: 5 as Mysterium }, backup: null, demonic: null },
      heavySpell: { slug: "burning-stake", mysterium: Number.NaN as Mysterium },
      relic: { slug: "painted-tooth", mysterium: 1.5 as Mysterium },
      beads: ["no-such-bead"], arcana: [{ slug: "firepower-boost", tier: 7 }],
    });
    expect(r.weapons.main!.mysterium).toBe(3);
    expect(r.effects.filter((e) => e.source.slug === "koschei").map((e) => e.effect)).toMatchObject([{ status: "decay", tick: 7 }]);
    expect(warnings).toEqual([
      { code: "mysteriumClamped", slug: "koschei" }, { code: "mysteriumClamped", slug: "burning-stake" },
      { code: "mysteriumClamped", slug: "painted-tooth" }, { code: "unknownItem", slug: "no-such-bead" },
      { code: "tierClamped", slug: "firepower-boost" },
    ]);
  });
  it("scales Bead of Cain with Faith and uses its maximum when attributes are ignored", () => {
    const faith = (Faith: number) => values(run({ gnosis: 1, beads: ["bead-of-cain"], attributes: { ...high, Faith } }).r, "bead-of-cain")[0];
    expect(faith(40)).toBeCloseTo(0.16, 10);
    expect(faith(0)).toBeCloseTo(0.1, 10);
    expect(faith(200)).toBe(0.25);
    const ignored = run({ gnosis: 1, beads: ["bead-of-cain"] }, { ignoreAttributes: true });
    expect(values(ignored.r, "bead-of-cain")).toEqual([0.25]);
    expect(ignored.track.list().map((u) => u.id)).toContain("A-UPTO");
  });
  it("treats a non-finite or negative attribute as 0 and a NaN tier as 0", () => {
    const bad = run({ gnosis: 1, beads: ["bead-of-cain"], attributes: { ...high, Faith: Number.NaN } });
    expect(values(bad.r, "bead-of-cain")[0]).toBeCloseTo(0.1, 10);
    const negative = run({ gnosis: 1, beads: ["bead-of-cain"], attributes: { ...high, Faith: -100 } });
    expect(values(negative.r, "bead-of-cain")[0]).toBeCloseTo(0.1, 10);
    const t = run({ arcana: [{ slug: "firepower-boost", tier: Number.NaN }] });
    expect(t.warnings).toEqual([{ code: "tierClamped", slug: "firepower-boost" }]);
    expect(values(t.r, "firepower-boost").every(Number.isFinite)).toBe(true);
  });
  it("drops invalid picks with warnings and never throws", () => {
    const { r, warnings } = run({
      gnosis: 1, attributes: high,
      weapons: { main: { slug: "vulture", mysterium: 0 }, backup: { slug: "no-such-gun", mysterium: 0 }, demonic: "angelus" },
      lightSpell: { slug: "burning-stake", mysterium: 0 },
      beads: ["health-bead-i", "health-bead-i", "no-such-bead", "blessed-hits-bead", "ammo-preservation-bead"],
      arcana: [{ slug: "firepower-boost", tier: 7 }],
    });
    expect(warnings).toEqual([
      { code: "wrongSlot", slug: "vulture" }, { code: "unknownItem", slug: "no-such-gun" }, { code: "wrongSlot", slug: "angelus" },
      { code: "wrongSlot", slug: "burning-stake" }, { code: "duplicateItem", slug: "health-bead-i" },
      { code: "unknownItem", slug: "no-such-bead" }, { code: "tooManyBeads", slug: "ammo-preservation-bead" },
      { code: "tierClamped", slug: "firepower-boost" },
    ]);
    expect(r.weapons).toEqual({ main: null, backup: null, demonic: null });
    expect(values(r, "blessed-hits-bead")).toEqual([0.5]);
    expect(values(r, "firepower-boost")).toEqual([0.15]);
  });
  it("checks bead requirements unless attributes are ignored", () => {
    expect(run({ beads: ["blessed-hits-bead"] }).warnings).toEqual([{ code: "beadRequirementsUnmet", slug: "blessed-hits-bead" }]);
    expect(run({ beads: ["blessed-hits-bead"] }, { ignoreAttributes: true }).warnings).toEqual([]);
  });
  it("does not let an unmet bead take a rosary slot", () => {
    const { warnings } = run({ gnosis: 0, beads: ["health-bead-i", "health-bead-ii"] });
    expect(warnings.some((w) => w.code === "tooManyBeads")).toBe(false);
  });
  it("rejects the same weapon twice", () => {
    const { r, warnings } = run({ weapons: { main: { slug: "angelus", mysterium: 0 }, backup: { slug: "angelus", mysterium: 0 }, demonic: null } });
    expect(warnings).toEqual([{ code: "duplicateItem", slug: "angelus" }]);
    expect(r.weapons.backup).toBeNull();
  });
  it("silences slots", () => {
    const { r } = run({ relic: { slug: "painted-tooth", mysterium: 0 }, arcana: [{ slug: "silent-relic", tier: 0 }, { slug: "silent-secondary", tier: 0 }] });
    expect(r.effects.some((e) => e.source.slug === "painted-tooth")).toBe(false);
    expect([...r.disabled]).toEqual(["backup"]);
  });
});

describe("resolveTormentKeys", () => {
  const keys = (s: Partial<Scenario>) => {
    const w: EngineWarning[] = [];
    return { keys: [...resolveTormentKeys(scenarioWith(s), gameData, w)].sort(), w };
  };
  it("reads the modifiers of a Torment", () => expect(keys({ torment: "vii" }).keys).toEqual(["burnPowerUp", "healthUp", "noAmmoDrops"]));
  it("is empty without a Torment", () => expect(keys({}).keys).toEqual([]));
  it("takes at most three Alpha modifiers", () => {
    // Only Critical Hits and No Crits exclude each other in the game, so the pick also gets that warning.
    const a = keys({ torment: "alpha", alphaModifiers: ["critOnly", "noCrits", "healthUp", "noStun"] });
    expect(a.keys).toEqual(["critOnly", "healthUp", "noCrits"]);
    expect(a.w).toEqual([{ code: "tooManyAlphaModifiers" }, { code: "incompatibleAlphaModifiers" }]);
  });
  it("warns about Alpha modifiers the game never combines, and keeps them", () => {
    const a = keys({ torment: "alpha", alphaModifiers: ["healthUp", "healthDown"] });
    expect(a.keys).toEqual(["healthDown", "healthUp"]);
    expect(a.w).toEqual([{ code: "incompatibleAlphaModifiers" }]);
    expect(keys({ torment: "alpha", alphaModifiers: ["rangeRuleClose", "noStun", "rangeRuleFar"] }).w)
      .toEqual([{ code: "incompatibleAlphaModifiers" }]);
  });
  it("checks only the Alpha modifiers it takes", () => {
    expect(keys({ torment: "alpha", alphaModifiers: ["healthUp", "critOnly", "rangeRuleFar"] }).w).toEqual([]);
    expect(keys({ torment: "alpha", alphaModifiers: ["healthUp", "noStun", "critOnly", "healthDown"] }).w).toEqual([{ code: "tooManyAlphaModifiers" }]);
  });
});

describe("repeated arcana", () => {
  it("still rejects a repeated regular arcanum", () => {
    const { r, warnings } = run({ arcana: [{ slug: "accelerant", tier: 0 }, { slug: "accelerant", tier: 0 }] });
    expect(warnings).toEqual([{ code: "duplicateItem", slug: "accelerant" }]);
    expect(r.effects.filter((e) => e.source.slug === "accelerant")).toHaveLength(1);
  });
});

describe("arcanumTierCount", () => {
  it("is the longest value list of the arcanum's effects, at least 1", () => {
    expect(arcanumTierCount(gameData, "accelerant")).toBe(3);
    expect(arcanumTierCount(gameData, "weakened-enemies")).toBe(2);
    expect(arcanumTierCount(gameData, "bonus-witchfire")).toBe(1);
    expect(arcanumTierCount(gameData, "no-such-arcanum")).toBe(1);
  });
  it("is the count the clamp uses: the last tier passes, the one after warns", () => {
    expect(run({ arcana: [{ slug: "accelerant", tier: 2 }] }).warnings).toEqual([]);
    expect(run({ arcana: [{ slug: "accelerant", tier: 3 }] }).warnings).toEqual([{ code: "tierClamped", slug: "accelerant" }]);
  });
});

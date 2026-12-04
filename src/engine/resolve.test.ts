import { describe, expect, it } from "vitest";
import { gameData } from "../data";
import { effectsFor, resolveBuild, resolveTormentKeys, type ResolvedBuild } from "./resolve";
import { buildWith, scenarioWith, tracker } from "./test-helpers";
import type { Build, EngineWarning, Scenario } from "./types";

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
    const { r } = run({ heavySpell: { slug: "burning-stake", mysterium: 2 },
      weapons: { main: { slug: "koschei", mysterium: 3 }, backup: null, demonic: null } });
    expect(r.effects.filter((e) => e.source.slug === "burning-stake").map((e) => e.effect)).toMatchObject([{ status: "burn", magnitude: 0.3125 }]);
    expect(r.effects.filter((e) => e.source.slug === "koschei")).toMatchObject([{ scope: "main", effect: { status: "decay", tick: 7 } }]);
    expect(effectsFor(r, "backup").some((e) => e.source.slug === "koschei")).toBe(false);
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
  it("treats a non-finite attribute as 0 and a NaN tier as 0", () => {
    const bad = run({ gnosis: 1, beads: ["bead-of-cain"], attributes: { ...high, Faith: Number.NaN } });
    expect(values(bad.r, "bead-of-cain")[0]).toBeCloseTo(0.1, 10);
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
    const a = keys({ torment: "alpha", alphaModifiers: ["critOnly", "noCrits", "healthUp", "noStun"] });
    expect(a.keys).toEqual(["critOnly", "healthUp", "noCrits"]);
    expect(a.w).toEqual([{ code: "tooManyAlphaModifiers" }]);
  });
});

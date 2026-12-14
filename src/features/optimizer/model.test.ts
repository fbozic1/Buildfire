import { describe, expect, it } from "vitest";
import { evaluateBuild } from "../../engine";
import { gameData } from "../../data";
import {
  bareState, defaultTormentSettings, defaultWeakSpot, isDefaultTormentSettings, pickBuild, requiredAttributes, toPlannerState, tormentKeys, tormentScore,
  type TormentPick, type TormentSettings,
} from "./model";

const weapons = gameData.weapons;
const main = weapons[0]!.slug;
const backup = weapons[1]!.slug;
const spell = gameData.spells[0]!.slug;
const ring = gameData.magicalItems.find((m) => m.kind === "Ring")!.slug;

const pick: TormentPick = {
  main, backup, demonic: null, lightSpell: spell, heavySpell: null, relic: null, fetish: null, ring,
  beads: ["ammo-preservation-bead", "blessed-hits-bead"],
};

describe("defaults", () => {
  it("reads the default weak spot from the registry", () => {
    expect(defaultWeakSpot(gameData)).toBe(gameData.assumptions.find((a) => a.id === "A-WEAKSPOT")!.value);
    expect(defaultWeakSpot(gameData)).toBe(0.4);
  });
  it("starts on Crowd with the default weak spot, the default style and Ailment Immunity locked in IV", () => {
    expect(defaultTormentSettings("iv", gameData)).toEqual({
      torment: "iv", alphaModifiers: [], target: "crowd", weakSpot: 0.4, style: "hitAndRun",
      lockedBeads: ["ailment-immunity-bead"],
    });
    expect(defaultTormentSettings("i", gameData)).toMatchObject({ style: "close", lockedBeads: [] });
  });
  it("leaves the advised ammo beads of VII unlocked", () => {
    expect(defaultTormentSettings("vii", gameData).lockedBeads).toEqual([]);
    expect(defaultTormentSettings("v", gameData).lockedBeads).toEqual(["ailment-immunity-bead"]);
    expect(defaultTormentSettings("viii", gameData).lockedBeads).toEqual(["ailment-immunity-bead"]);
  });
  it("knows its default settings", () => {
    const settings = defaultTormentSettings("iv", gameData);
    expect(isDefaultTormentSettings(settings, gameData)).toBe(true);
    expect(isDefaultTormentSettings({ ...settings, target: "boss" }, gameData)).toBe(true);
    expect(isDefaultTormentSettings({ ...settings, style: "long" }, gameData)).toBe(false);
    expect(isDefaultTormentSettings({ ...settings, lockedBeads: [] }, gameData)).toBe(false);
    expect(isDefaultTormentSettings({ ...settings, lockedBeads: [...settings.lockedBeads, "bead-of-cain"] }, gameData)).toBe(false);
    expect(isDefaultTormentSettings({ ...settings, weakSpot: 0.5 }, gameData)).toBe(false);
    expect(isDefaultTormentSettings({ ...defaultTormentSettings("alpha", gameData), alphaModifiers: [] }, gameData)).toBe(false);
  });
  it("assumes the style's distance in the scenario", () => {
    expect(toPlannerState(pick, defaultTormentSettings("iv", gameData), gameData).scenario.distance).toBe(12);
    expect(toPlannerState(pick, defaultTormentSettings("i", gameData), gameData).scenario.distance).toBe(7);
  });
});

describe("requiredAttributes", () => {
  it("takes the highest requirement per attribute", () => {
    expect(requiredAttributes(["ailment-immunity-bead"], gameData)).toEqual({
      Flesh: 30, Blood: 0, Mind: 0, Witchery: 30, Arsenal: 0, Faith: 0,
    });
    expect(requiredAttributes(["ammo-preservation-bead", "blessed-hits-bead"], gameData)).toEqual({
      Flesh: 0, Blood: 0, Mind: 0, Witchery: 0, Arsenal: 20, Faith: 40,
    });
  });
  it("is all zeros for no beads", () => {
    expect(Object.values(requiredAttributes([], gameData))).toEqual([0, 0, 0, 0, 0, 0]);
  });
});

describe("toPlannerState", () => {
  const settings = (over: Partial<TormentSettings> = {}): TormentSettings => ({
    ...defaultTormentSettings("iv", gameData), ...over,
  });
  it("builds the Torment's Gnosis, Mysterium III and empty remaining slots", () => {
    const { build } = toPlannerState(pick, settings({ lockedBeads: [] }), gameData);
    expect(build.gnosis).toBe(5);
    expect(build.weapons).toEqual({
      main: { slug: main, mysterium: 3 }, backup: { slug: backup, mysterium: 3 }, demonic: null,
    });
    expect(build.lightSpell).toEqual({ slug: spell, mysterium: 3 });
    expect(build.ring).toEqual({ slug: ring, mysterium: 3 });
    expect(build.heavySpell).toBeNull();
    expect(build.relic).toBeNull();
    expect(build.fetish).toBeNull();
    expect(build.melee).toBeNull();
    expect(build.incense).toBeNull();
    expect(build.arcana).toEqual([]);
    expect(build.prophecies).toEqual([]);
    expect(build.attributes).toEqual(requiredAttributes(pick.beads, gameData));
  });
  it("uses Gnosis VII for Torment VII", () => {
    expect(toPlannerState(pick, settings({ torment: "vii" }), gameData).build.gnosis).toBe(7);
  });
  it("puts locked beads first, without repeats, and counts their requirements", () => {
    const s = settings({ lockedBeads: ["ailment-immunity-bead", "blessed-hits-bead"] });
    const { build } = toPlannerState(pick, s, gameData);
    expect(build.beads).toEqual(["ailment-immunity-bead", "blessed-hits-bead", "ammo-preservation-bead"]);
    expect(build.attributes).toEqual(requiredAttributes(build.beads, gameData));
    expect(build.attributes.Flesh).toBe(30);
  });
  it("describes the scenario", () => {
    const { scenario } = toPlannerState(pick, settings({ target: "boss" }), gameData);
    expect(scenario).toMatchObject({
      target: "boss", torment: "iv", enemy: null, variant: "normal", alphaModifiers: [], ignoreAttributes: false,
      distance: 12, overrides: {},
    });
  });
  it("keeps Alpha modifiers only for Alpha", () => {
    const keys = ["critOnly", "noStun", "healthUp"] as const;
    const alpha = toPlannerState(pick, settings({ torment: "alpha", alphaModifiers: [...keys] }), gameData);
    expect(alpha.scenario.alphaModifiers).toEqual([...keys]);
    const other = toPlannerState(pick, settings({ alphaModifiers: [...keys] }), gameData);
    expect(other.scenario.alphaModifiers).toEqual([]);
  });
  it("overrides the weak spot only when it differs from the default", () => {
    expect(toPlannerState(pick, settings({ weakSpot: 0.4 }), gameData).scenario.overrides).toEqual({});
    expect(toPlannerState(pick, settings({ weakSpot: 0.6 }), gameData).scenario.overrides).toEqual({ "A-WEAKSPOT": 0.6 });
  });
});

describe("bareState", () => {
  it("has only the Main at Mysterium III, no beads and zero attributes", () => {
    const s = defaultTormentSettings("vii", gameData);
    const { build, scenario } = bareState(main, s, gameData);
    expect(build.weapons).toEqual({ main: { slug: main, mysterium: 3 }, backup: null, demonic: null });
    expect(build.beads).toEqual([]);
    expect(Object.values(build.attributes)).toEqual([0, 0, 0, 0, 0, 0]);
    expect(build.lightSpell ?? build.heavySpell ?? build.relic ?? build.fetish ?? build.ring).toBeNull();
    expect(build.gnosis).toBe(7);
    expect(scenario.torment).toBe("vii");
  });
});

describe("tormentKeys", () => {
  it("lists the keys of a Torment's modifiers, without nulls", () => {
    const iv = gameData.torments.find((t) => t.id === "iv")!;
    const expected = iv.modifiers.flatMap((m) => (m.key ? [m.key] : []));
    expect([...tormentKeys(defaultTormentSettings("iv", gameData), gameData)].sort()).toEqual([...expected].sort());
    expect(tormentKeys(defaultTormentSettings("ii", gameData), gameData).size).toBe(0);
  });
  it("returns the chosen modifiers for Alpha", () => {
    const s = { ...defaultTormentSettings("alpha", gameData), alphaModifiers: ["critOnly", "noAmmoDrops"] as const };
    expect(tormentKeys({ ...s, alphaModifiers: [...s.alphaModifiers] }, gameData)).toEqual(new Set(["critOnly", "noAmmoDrops"]));
  });
});

describe("tormentScore", () => {
  const evalFor = (settings: TormentSettings) => {
    const state = toPlannerState({ ...pick, backup: null }, settings, gameData);
    return evaluateBuild(state.build, state.scenario, gameData);
  };
  it("is Main sustained DPS without noAmmoDrops", () => {
    const r = evalFor(defaultTormentSettings("iv", gameData));
    expect(tormentScore(r, tormentKeys(defaultTormentSettings("iv", gameData), gameData))).toBe(r.main!.sustainedDps);
  });
  it("is the geometric mean of DPS and ammo economy with noAmmoDrops (VII and Alpha)", () => {
    for (const s of [
      defaultTormentSettings("vii", gameData),
      { ...defaultTormentSettings("alpha", gameData), alphaModifiers: ["noAmmoDrops" as const, "critOnly" as const, "noStun" as const] },
    ]) {
      const r = evalFor(s);
      const m = r.main!;
      expect(tormentScore(r, tormentKeys(s, gameData))).toBe(Math.sqrt(m.sustainedDps * m.ammoEconomy));
    }
  });
  it("is 0 without a Main or for a non-finite value", () => {
    const r = evalFor(defaultTormentSettings("iv", gameData));
    expect(tormentScore({ ...r, main: null }, new Set())).toBe(0);
    expect(tormentScore({ ...r, main: { ...r.main!, sustainedDps: Infinity } }, new Set())).toBe(0);
    expect(tormentScore({ ...r, main: { ...r.main!, sustainedDps: NaN } }, new Set())).toBe(0);
    expect(tormentScore({ ...r, main: { ...r.main!, sustainedDps: 5, ammoEconomy: -1 } }, new Set(["noAmmoDrops"]))).toBe(0);
  });
});

describe("pickBuild", () => {
  it("builds a pick through pickBuild as toPlannerState did", () => {
    const settings = { ...defaultTormentSettings("iv", gameData), style: "hitAndRun" as const, lockedBeads: ["dash-stamina-bead"] };
    expect(toPlannerState(pick, settings, gameData).build).toEqual(pickBuild(pick, [...settings.lockedBeads], 5, gameData));
  });
});

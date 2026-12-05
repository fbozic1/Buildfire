import { describe, expect, it } from "vitest";
import { DEFAULT_SCENARIO, emptyBuild } from "../../engine";
import type { Mysterium } from "../../engine";
import type { TormentModifierKey } from "../../data/schema";
import {
  currentSlug, initialPlannerState, isInitialState, plannerReducer, withPick,
  type PlannerState, type SlotRef,
} from "./state";
import { MYSTERIUM_LABELS, VARIANT_LABELS, pickerTitle, slotLabel } from "./labels";

const main = (slug: string, mysterium: Mysterium = 0) => ({ slug, mysterium });
const W = (role: "main" | "backup" | "demonic"): SlotRef => ({ kind: "weapon", role });
const bead = (index: number) => ({ kind: "bead" as const, index });
const arc = (index: number) => ({ kind: "arcanum" as const, index });
const pro = (index: number) => ({ kind: "prophecy" as const, index });

describe("initialPlannerState", () => {
  it("returns fresh objects each call", () => {
    const a = initialPlannerState();
    const b = initialPlannerState();
    expect(a).toEqual({ build: emptyBuild(), scenario: DEFAULT_SCENARIO });
    expect(a.scenario).not.toBe(DEFAULT_SCENARIO);
    expect(a.scenario.alphaModifiers).not.toBe(b.scenario.alphaModifiers);
    expect(a.scenario.overrides).not.toBe(b.scenario.overrides);
    expect(a.build.beads).not.toBe(b.build.beads);
  });
});

describe("pick", () => {
  it("keeps the slot's Mysterium for a new weapon", () => {
    const s = withPick(withPick(initialPlannerState(), W("main"), "midas"), W("main"), "cricket");
    const s2 = plannerReducer(s, { type: "setMysterium", slot: "main", mysterium: 2 });
    expect(withPick(s2, W("main"), "hypnosis").build.weapons.main).toEqual(main("hypnosis", 2));
  });
  it("gives an empty Main or Backup slot Mysterium 0 and null empties it", () => {
    const s = withPick(initialPlannerState(), W("backup"), "midas");
    expect(s.build.weapons.backup).toEqual(main("midas", 0));
    expect(withPick(s, W("backup"), null).build.weapons.backup).toBeNull();
  });
  it("handles gear slots with Mysterium", () => {
    let s = withPick(initialPlannerState(), { kind: "gear", slot: "ring" }, "midas");
    s = plannerReducer(s, { type: "setMysterium", slot: "ring", mysterium: 3 });
    s = withPick(s, { kind: "gear", slot: "ring" }, "cricket");
    expect(s.build.ring).toEqual(main("cricket", 3));
    expect(withPick(s, { kind: "gear", slot: "ring" }, null).build.ring).toBeNull();
  });
  it("sets demonic, melee and incense as plain slugs", () => {
    let s = withPick(initialPlannerState(), W("demonic"), "midas");
    s = withPick(s, { kind: "melee" }, "cricket");
    s = withPick(s, { kind: "incense" }, "hypnosis");
    expect([s.build.weapons.demonic, s.build.melee, s.build.incense]).toEqual(["midas", "cricket", "hypnosis"]);
    s = withPick(withPick(withPick(s, W("demonic"), null), { kind: "melee" }, null), { kind: "incense" }, null);
    expect([s.build.weapons.demonic, s.build.melee, s.build.incense]).toEqual([null, null, null]);
  });
  it("adds, replaces and removes beads by index", () => {
    let s = withPick(initialPlannerState(), bead(0), "bead-of-cain");
    s = withPick(s, bead(1), "health-bead-ii");
    s = withPick(s, bead(0), "acute-ailment-bead");
    expect(s.build.beads).toEqual(["acute-ailment-bead", "health-bead-ii"]);
    expect(withPick(s, bead(0), null).build.beads).toEqual(["health-bead-ii"]);
    expect(withPick(s, bead(2), null).build.beads).toEqual(s.build.beads);
  });
  it("ignores an index beyond the end of a list", () => {
    const s = initialPlannerState();
    expect(withPick(s, bead(3), "bead-of-cain")).toBe(s);
    expect(withPick(s, pro(-1), "midas")).toBe(s);
  });
  it("adds arcana with tier 0 and resets the tier on replace", () => {
    let s = withPick(initialPlannerState(), arc(0), "midas");
    s = plannerReducer(s, { type: "setArcanumTier", index: 0, tier: 2 });
    expect(s.build.arcana).toEqual([{ slug: "midas", tier: 2 }]);
    s = withPick(s, arc(0), "cricket");
    expect(s.build.arcana).toEqual([{ slug: "cricket", tier: 0 }]);
    expect(withPick(s, arc(0), null).build.arcana).toEqual([]);
  });
  it("keeps an arcanum, tier included, when it is picked again at its own index", () => {
    let s = withPick(initialPlannerState(), arc(0), "fire-rate-boost");
    s = plannerReducer(s, { type: "setArcanumTier", index: 0, tier: 2 });
    expect(withPick(s, arc(0), "fire-rate-boost")).toBe(s);
    expect(plannerReducer(s, { type: "pick", slot: arc(0), slug: "fire-rate-boost" })).toBe(s);
    expect(withPick(s, arc(0), "accelerant").build.arcana).toEqual([{ slug: "accelerant", tier: 0 }]);
    // Only the arcanum at this very index is kept; one from another index is a different pick here.
    const two = withPick(s, arc(1), "accelerant");
    expect(withPick(two, arc(0), "accelerant").build.arcana[0]).toEqual({ slug: "accelerant", tier: 0 });
  });
  it("adds and removes prophecies", () => {
    let s = withPick(initialPlannerState(), pro(0), "midas");
    s = withPick(s, pro(1), "cricket");
    expect(withPick(s, pro(0), null).build.prophecies).toEqual(["cricket"]);
  });
  it("sets the enemy and switches the target", () => {
    const s = withPick(initialPlannerState(), { kind: "enemy" }, "swordsman");
    expect(s.scenario).toMatchObject({ target: "enemy", enemy: "swordsman" });
    const c = withPick(s, { kind: "enemy" }, null);
    expect(c.scenario).toMatchObject({ target: "crowd", enemy: null });
  });
});

describe("other actions", () => {
  it("swaps Main and Backup with their Mysterium", () => {
    let s = withPick(initialPlannerState(), W("main"), "midas");
    s = plannerReducer(s, { type: "setMysterium", slot: "main", mysterium: 3 });
    s = withPick(s, W("backup"), "cricket");
    s = plannerReducer(s, { type: "swapMainBackup" });
    expect(s.build.weapons.main).toEqual(main("cricket", 0));
    expect(s.build.weapons.backup).toEqual(main("midas", 3));
  });
  it("ignores setMysterium on an empty slot", () => {
    const s = initialPlannerState();
    expect(plannerReducer(s, { type: "setMysterium", slot: "main", mysterium: 2 })).toBe(s);
  });
  it("sets gnosis", () => {
    expect(plannerReducer(initialPlannerState(), { type: "setGnosis", gnosis: 5 }).build.gnosis).toBe(5);
  });
  it("clamps attributes to whole numbers from 0 to 100", () => {
    const set = (value: number) =>
      plannerReducer(initialPlannerState(), { type: "setAttribute", attribute: "Faith", value }).build.attributes.Faith;
    expect([set(-5), set(250), set(12.6), set(Number.NaN)]).toEqual([0, 100, 13, 0]);
  });
  it("rounds arcanum tiers and ignores unknown indexes", () => {
    let s = withPick(initialPlannerState(), arc(0), "midas");
    const tier = (t: number) => plannerReducer(s, { type: "setArcanumTier", index: 0, tier: t }).build.arcana[0]?.tier;
    expect([tier(1.6), tier(-2), tier(Number.NaN), tier(99)]).toEqual([2, 0, 0, 99]);
    expect(plannerReducer(s, { type: "setArcanumTier", index: 4, tier: 1 })).toBe(s);
  });
  it("keeps the enemy for crowd and boss and ignores target enemy without one", () => {
    let s = withPick(initialPlannerState(), { kind: "enemy" }, "swordsman");
    s = plannerReducer(s, { type: "setTarget", target: "boss" });
    expect(s.scenario).toMatchObject({ target: "boss", enemy: "swordsman" });
    expect(plannerReducer(s, { type: "setTarget", target: "enemy" }).scenario.target).toBe("enemy");
    const e = initialPlannerState();
    expect(plannerReducer(e, { type: "setTarget", target: "enemy" })).toBe(e);
    expect(plannerReducer(e, { type: "setTarget", target: "boss" }).scenario.target).toBe("boss");
  });
  it("sets the variant", () => {
    expect(plannerReducer(initialPlannerState(), { type: "setVariant", variant: "elite" }).scenario.variant).toBe("elite");
  });
  it("allows at most three Alpha modifiers and only under Torment Alpha", () => {
    const toggle = (st: PlannerState, key: TormentModifierKey) => plannerReducer(st, { type: "toggleAlphaModifier", key });
    expect(toggle(initialPlannerState(), "critOnly").scenario.alphaModifiers).toEqual([]);
    let s = plannerReducer(initialPlannerState(), { type: "setTorment", torment: "alpha" });
    for (const k of ["critOnly", "healthUp", "noAmmoDrops", "burnPowerUp"] as const) s = toggle(s, k);
    expect(s.scenario.alphaModifiers).toEqual(["critOnly", "healthUp", "noAmmoDrops"]);
    expect(toggle(s, "healthUp").scenario.alphaModifiers).toEqual(["critOnly", "noAmmoDrops"]);
    expect(plannerReducer(s, { type: "setTorment", torment: "iv" }).scenario.alphaModifiers).toEqual([]);
  });
  it("sets distance only to null or a finite number above 0", () => {
    let s = plannerReducer(initialPlannerState(), { type: "setDistance", distance: 12 });
    expect(s.scenario.distance).toBe(12);
    for (const d of [0, -1, Number.NaN, Infinity]) expect(plannerReducer(s, { type: "setDistance", distance: d })).toBe(s);
    expect(plannerReducer(s, { type: "setDistance", distance: null }).scenario.distance).toBeNull();
  });
  it("sets and clears overrides", () => {
    let s = plannerReducer(initialPlannerState(), { type: "setOverride", id: "x", value: 3 });
    expect(s.scenario.overrides).toEqual({ x: 3 });
    expect(plannerReducer(s, { type: "setOverride", id: "x", value: Number.NaN }).scenario.overrides).toEqual({});
    expect(plannerReducer(s, { type: "setOverride", id: "x", value: null }).scenario.overrides).toEqual({});
  });
  it("is the initial state after reset", () => {
    const filled = withPick(initialPlannerState(), W("main"), "midas");
    expect(isInitialState(filled)).toBe(false);
    expect(isInitialState(plannerReducer(filled, { type: "reset" }))).toBe(true);
  });
  it("replaces the whole state on load", () => {
    const loaded = withPick(initialPlannerState(), W("main"), "midas");
    expect(plannerReducer(initialPlannerState(), { type: "load", state: loaded })).toBe(loaded);
  });
  it("never mutates its input", () => {
    let s = withPick(initialPlannerState(), bead(0), "bead-of-cain");
    s = withPick(s, arc(0), "midas");
    const snap = JSON.stringify(s);
    const scenarioSnap = JSON.stringify(DEFAULT_SCENARIO);
    plannerReducer(s, { type: "pick", slot: bead(0), slug: null });
    plannerReducer(s, { type: "pick", slot: arc(0), slug: "cricket" });
    plannerReducer(s, { type: "setOverride", id: "y", value: 1 });
    plannerReducer(s, { type: "setTorment", torment: "alpha" });
    plannerReducer(s, { type: "setAttribute", attribute: "Mind", value: 4 });
    plannerReducer(s, { type: "setArcanumTier", index: 0, tier: 3 });
    expect(JSON.stringify(s)).toBe(snap);
    expect(JSON.stringify(DEFAULT_SCENARIO)).toBe(scenarioSnap);
  });
});

describe("currentSlug", () => {
  it("reads the slug of every slot kind", () => {
    let s = withPick(initialPlannerState(), W("main"), "midas");
    s = withPick(s, { kind: "gear", slot: "relic" }, "cricket");
    s = withPick(s, arc(0), "hypnosis");
    s = withPick(s, bead(0), "bead-of-cain");
    s = withPick(s, { kind: "enemy" }, "swordsman");
    expect(currentSlug(s, W("main"))).toBe("midas");
    expect(currentSlug(s, W("backup"))).toBeNull();
    expect(currentSlug(s, { kind: "gear", slot: "relic" })).toBe("cricket");
    expect(currentSlug(s, arc(0))).toBe("hypnosis");
    expect(currentSlug(s, arc(1))).toBeNull();
    expect(currentSlug(s, bead(0))).toBe("bead-of-cain");
    expect(currentSlug(s, { kind: "enemy" })).toBe("swordsman");
  });
});

describe("labels", () => {
  const slots: SlotRef[] = [
    W("main"), W("backup"), W("demonic"),
    { kind: "gear", slot: "lightSpell" }, { kind: "gear", slot: "heavySpell" }, { kind: "gear", slot: "relic" },
    { kind: "gear", slot: "fetish" }, { kind: "gear", slot: "ring" },
    { kind: "melee" }, { kind: "incense" }, bead(0), arc(0), pro(0), { kind: "enemy" },
  ];
  it("labels every slot", () => {
    expect(slots.map(slotLabel)).toEqual([
      "Main", "Backup", "Demonic", "Light spell", "Heavy spell", "Relic", "Fetish", "Ring",
      "Melee", "Incense", "Rosary", "Arcana", "Prophecies", "Enemy",
    ]);
  });
  it("titles every picker", () => {
    expect(slots.map(pickerTitle)).toEqual([
      "Choose Main weapon", "Choose Backup weapon", "Choose Demonic weapon",
      "Choose light spell", "Choose heavy spell", "Choose relic", "Choose fetish", "Choose ring",
      "Choose melee weapon", "Choose incense", "Choose bead", "Choose arcanum", "Choose prophecy", "Choose enemy",
    ]);
  });
  it("has Mysterium and variant labels", () => {
    expect(MYSTERIUM_LABELS).toEqual(["0", "I", "II", "III"]);
    expect(VARIANT_LABELS).toEqual({ normal: "Normal", elite: "Elite", ascended: "Ascended", eliteAscended: "Elite + Ascended" });
  });
});

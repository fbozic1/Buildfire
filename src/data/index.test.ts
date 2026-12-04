import { describe, expect, it } from "vitest";
import { gameData } from "./index";
import { AssumptionSchema, COLLECTION_KEYS, EffectEntrySchema, TormentModifierSchema } from "./schema";
import { CURRENT_GAME_VERSION } from "./version";

describe("gameData", () => {
  it("is the data of the current game version", () => expect(gameData.meta.gameVersion).toBe(CURRENT_GAME_VERSION));
  it("matches meta counts", () => {
    for (const key of COLLECTION_KEYS) expect(gameData[key].length, key).toBe(gameData.meta.counts[key]);
  });
  it("has unique slugs per collection", () => {
    for (const key of COLLECTION_KEYS) {
      const slugs = gameData[key].map((i) => i.slug);
      expect(new Set(slugs).size, key).toBe(slugs.length);
    }
  });
  it("has Gnosis 0..VII with sane slot counts", () => {
    const g = gameData.gnosis;
    expect(g.map((l) => l.level)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(g[0]!.rosarySlots).toBe(1);
    g.slice(1).forEach((l, i) => expect(l.rosarySlots).toBeGreaterThanOrEqual(g[i]!.rosarySlots));
    expect(g.map((l) => l.prophecySlots)).toEqual([0, 0, 0, 0, 3, 5, 7, 7]);
  });
  it("has all Torments with the right Gnosis and hooks", () => {
    const t = gameData.torments;
    expect(t.map((x) => x.id)).toEqual(["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "alpha"]);
    expect(t.map((x) => x.gnosis)).toEqual([5, 5, 5, 5, 5, 6, 7, 7, 5]);
    expect(t[3]!.modifiers).toContainEqual({ text: "Only Critical Hits inflict damage", hook: "in-math", key: "critOnly" });
    expect(t[8]).toMatchObject({ modifiers: [], randomModifierCount: 3 });
  });
  it("rejects in-math modifiers without a key", () =>
    expect(TormentModifierSchema.safeParse({ text: "x", hook: "in-math", key: null }).success).toBe(false));
});

const SPEC_IDS = ["A-CRIT", "A-BLESSED", "A-STACK", "A-UPTO", "A-RES", "A-T-RANGE", "A-FALLOFF", "A-ROF", "A-RELOAD",
  "A-SHELL", "A-HANDLING", "A-T-POWER", "A-UPTIME", "A-STATUS-IND", "A-CROWD", "A-VARIANT", "A-GNOSIS-HP", "A-T-HEALTH",
  "A-T1-SCOPE", "A-ROSARY-SLOTS", "A-T-DMG", "A-POWERFUL"];

describe("assumption registry", () => {
  const byId = new Map(gameData.assumptions.map((a) => [a.id, a]));
  const v = (id: string) => byId.get(id)?.value;
  it("has unique ids", () => expect(byId.size).toBe(gameData.assumptions.length));
  it("contains every assumption the spec names", () => {
    for (const id of SPEC_IDS) expect(byId.has(id), id).toBe(true);
  });
  it("has the planned defaults", () => {
    expect(["A-WEAKSPOT", "A-BLESSED", "A-CROWD", "A-T-RANGE", "A-T-DMG", "A-T-HEALTH", "A-T-POWER", "A-T1-SCOPE",
      "A-POWERFUL", "A-DECAY-TICK", "A-UPTIME-STUN"].map(v)).toEqual([0.4, 0, 2, 0.5, 0.25, 1.5, 2, 1, 0, 5, 0]);
    expect(["A-UPTIME-HIGH", "A-UPTIME-MEDIUM", "A-UPTIME-LOW", "A-UPTIME-RARE"].map(v)).toEqual([0.75, 0.5, 0.25, 0.1]);
    for (const s of ["BURN", "FREEZE", "SHOCK", "DECAY"])
      expect(byId.get(`A-UPTIME-${s}`)).toMatchObject({ value: null, adjustable: true, range: [0, 1] });
  });
  it("cites a source for every wiki-backed entry", () => {
    for (const a of gameData.assumptions) if (a.status === "wiki") expect(a.source, a.id).toBeDefined();
  });
  it("rejects adjustable entries without a range and defaults outside it", () => {
    const base = { id: "A-X", title: "t", explanation: "e", display: "d", usedIn: "u", rationale: "r", status: "assumed" };
    expect(AssumptionSchema.safeParse({ ...base, value: 1, adjustable: true }).success).toBe(false);
    expect(AssumptionSchema.safeParse({ ...base, value: 2, adjustable: true, range: [0, 1] }).success).toBe(false);
    expect(AssumptionSchema.safeParse({ ...base, value: null, adjustable: true, range: [0, 1] }).success).toBe(true);
  });
});

describe("elements", () => {
  it("holds the wiki constants", () =>
    expect(gameData.elements).toMatchObject({
      burn: { magnitude: 0.25 }, freeze: { damageTaken: 0.5 }, stun: { damageTaken: 1 },
      shock: { bounceFactor: 0.5 }, combos: { decayBurn: 1.5, shockBurnWeapon: 2.3 },
    }));
});

describe("effect entry schema", () => {
  const entry = (over: object) => ({ kind: "bead", slug: "x", math: "in-math", note: "n", effects: [], ...over });
  it("fills defaults", () =>
    expect(EffectEntrySchema.parse(entry({ effects: [{ type: "damage", category: "weapon", value: 0.1 }] })).effects[0])
      .toMatchObject({ uptime: "always", appliesTo: "all", minMysterium: 0, maxMysterium: 3 }));
  it.each([
    ["decay without tick", { effects: [{ type: "status", status: "decay", uptime: "low" }] }],
    ["shock without chain", { effects: [{ type: "status", status: "shock", uptime: "low" }] }],
    ["in-math without effects", {}],
    ["not-in-math with effects", { math: "not-in-math", effects: [{ type: "blessedHits", value: 0.5 }] }],
    ["min above max Mysterium", { effects: [{ type: "blessedHits", value: 0.5, minMysterium: 3, maxMysterium: 1 }] }],
    ["a trigger uptime outside status", { effects: [{ type: "damage", category: "weapon", value: 0.1, uptime: { on: "crit", seconds: 3 } }] }],
  ])("rejects %s", (_name, over) => expect(EffectEntrySchema.safeParse(entry(over)).success).toBe(false));
});

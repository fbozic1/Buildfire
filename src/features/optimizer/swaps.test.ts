import { describe, expect, it } from "vitest";
import { gameData } from "../../data";
import { itemMathStatus } from "../../engine";
import { candidatesFor } from "../planner/candidates";
import { initialPlannerState, plannerReducer, withPick, type GearSlot, type PlannerState, type SlotRef } from "../planner/state";
import { allSwaps, betterSwaps, compareRanked, type Ranked } from "./swaps";
import { stateWith as builtState } from "./testStates";

const MAIN: SlotRef = { kind: "weapon", role: "main" };
const gear = (slot: GearSlot): SlotRef => ({ kind: "gear", slot });
const bead = (index: number): SlotRef => ({ kind: "bead", index });
const GEAR_SLOTS: GearSlot[] = ["lightSpell", "heavySpell", "relic", "fetish", "ring"];

const stateWith = (...picks: [SlotRef, string | null][]): PlannerState =>
  picks.reduce((s, [slot, slug]) => withPick(s, slot, slug), initialPlannerState());
const midas = () => stateWith([MAIN, "midas"]);
const withGnosis = (s: PlannerState, gnosis: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7): PlannerState =>
  plannerReducer(s, { type: "setGnosis", gnosis });

/** Every positive Main-DPS candidate of the positions Decision 12 and O-1 name (no Main weapon), as the picker's own lists give them. */
function expected(s: PlannerState, beadIndexes: number[]) {
  const slots: SlotRef[] = [...GEAR_SLOTS.map(gear), ...beadIndexes.map(bead)];
  return slots.flatMap((slot) =>
    candidatesFor(slot, s, gameData).candidates
      .filter((c) => !c.current && c.delta !== null && c.delta > 1e-9)
      .map((c) => ({ slot, slug: c.slug, delta: c.delta as number })));
}
const slotKey = (slot: SlotRef) => JSON.stringify(slot);

describe("betterSwaps", () => {
  it("returns nothing without a Main weapon", () => {
    expect(betterSwaps(initialPlannerState(), gameData)).toEqual([]);
  });

  it("never suggests the Main weapon (owner decision O-1)", () => {
    for (const w of allSwaps(midas(), gameData)) expect(w.slot.kind).not.toBe("weapon");
    for (const w of betterSwaps(midas(), gameData)) expect(["gear", "bead"]).toContain(w.slot.kind);
  });

  it("gives at most two positive, finite swaps, the first the best of all candidates", () => {
    const s = midas();
    const swaps = betterSwaps(s, gameData);
    expect(swaps.length).toBeGreaterThan(0);
    expect(swaps.length).toBeLessThanOrEqual(2);
    for (const w of swaps) {
      expect(Number.isFinite(w.delta)).toBe(true);
      expect(w.delta).toBeGreaterThan(0);
      expect(w.base).toBe(candidatesFor(MAIN, s, gameData).base);
    }
    const best = Math.max(...expected(s, [0]).map((e) => e.delta));
    expect(swaps[0]?.delta).toBe(best);
    expect(allSwaps(s, gameData).length).toBeGreaterThan(2);
  });

  it("matches the picker's candidates for slot, item and difference", () => {
    const s = midas();
    const all = allSwaps(s, gameData);
    const exp = expected(s, [0]);
    expect(all.length).toBe(exp.length);
    for (const w of all) {
      expect(exp.some((e) => slotKey(e.slot) === slotKey(w.slot) && e.slug === w.to.slug && e.delta === w.delta)).toBe(true);
    }
  });

  it("gives from null for an empty position and the item for a filled one", () => {
    const all = allSwaps(midas(), gameData);
    const lightSwap = all.find((w) => w.slot.kind === "gear" && w.slot.slot === "lightSpell");
    if (lightSwap) expect(lightSwap.from).toBeNull();
    // Fill the ring slot with the weakest ring: a swap there then names it as `from`.
    // Only a ring inside the math can be replaced (plan decision 12).
    const rings = candidatesFor(gear("ring"), midas(), gameData).candidates.filter((c) => itemMathStatus(gameData, "magicalItem", c.slug) !== "not-in-math");
    const weakest = rings[rings.length - 1];
    if (!weakest) throw new Error("no rings");
    const filledState = stateWith([MAIN, "midas"], [gear("ring"), weakest.slug]);
    const filled = allSwaps(filledState, gameData).find((w) => w.slot.kind === "gear" && w.slot.slot === "ring");
    expect(filled?.from).toEqual({ slug: weakest.slug, name: weakest.name });
    expect(all.some((w) => w.from === null)).toBe(true);
  });

  it("never suggests Arcana, Backup or Demonic", () => {
    for (const w of allSwaps(midas(), gameData)) {
      expect(["gear", "bead"]).toContain(w.slot.kind);
    }
  });

  it("never suggests a bead whose requirements the attributes do not meet", () => {
    const s = withGnosis(midas(), 7);
    const all = allSwaps(s, gameData);
    expect(all.some((w) => w.to.slug === "blessed-hits-bead")).toBe(false);
  });

  it("never suggests an unmet bead into an occupied index, even when the swap lets an overflow bead in", () => {
    // Gnosis 0 has one slot: bead-of-cain (no effect) fills it and bead-of-barachiel overflows. Replacing index 0
    // with a bead the engine skips would let the overflow bead in, which raises the Main DPS.
    const s = withGnosis(stateWith([MAIN, "midas"], [bead(0), "bead-of-cain"], [bead(1), "bead-of-barachiel"]), 0);
    const unmet = new Set(gameData.beads.filter((b) => b.requirements.some((r) => s.build.attributes[r.attribute] < r.value)).map((b) => b.slug));
    expect(candidatesFor(bead(0), s, gameData).candidates.some((c) => unmet.has(c.slug) && (c.delta ?? 0) > 1e-9)).toBe(true);
    const suggested = allSwaps(s, gameData).filter((w) => w.slot.kind === "bead");
    expect(suggested.filter((w) => unmet.has(w.to.slug))).toEqual([]);
  });

  it("looks at one rosary index with Gnosis 0 and one bead", () => {
    const s = withGnosis(stateWith([MAIN, "midas"], [bead(0), "bead-of-cain"]), 0);
    const beads = allSwaps(s, gameData).filter((w) => w.slot.kind === "bead");
    expect(beads.length).toBeGreaterThan(0);
    expect(beads.every((w) => w.slot.kind === "bead" && w.slot.index === 0)).toBe(true);
  });

  it("looks at indexes 0, 1 and the empty 2 with Gnosis V and two beads", () => {
    const s = withGnosis(stateWith([MAIN, "midas"], [bead(0), "bead-of-cain"], [bead(1), "ammo-preservation-bead"]), 5);
    const indexes = new Set(allSwaps(s, gameData).flatMap((w) => (w.slot.kind === "bead" ? [w.slot.index] : [])));
    const expectedIdx = new Set(expected(s, [0, 1, 2]).flatMap((e) => (e.slot.kind === "bead" ? [e.slot.index] : [])));
    expect(indexes).toEqual(expectedIdx);
    expect([...indexes].every((i) => i <= 2)).toBe(true);
    expect(indexes.has(2)).toBe(true);
  });

  it("orders by difference, then position, then name", () => {
    const all = allSwaps(withGnosis(midas(), 5), gameData);
    const POS = ["gear", "bead"];
    for (let i = 1; i < all.length; i++) {
      const a = all[i - 1];
      const b = all[i];
      if (!a || !b) throw new Error("missing swap");
      expect(a.delta).toBeGreaterThanOrEqual(b.delta);
      if (a.delta === b.delta) {
        expect(POS.indexOf(a.slot.kind)).toBeLessThanOrEqual(POS.indexOf(b.slot.kind));
      }
    }
  });

  it("is deterministic", () => {
    const s = withGnosis(midas(), 5);
    expect(betterSwaps(s, gameData)).toEqual(betterSwaps(s, gameData));
  });
});

/** The group a swap's row belongs to (owner decision O-2): the slot's label; every rosary position is one group. */
const groupOf = (slot: SlotRef) => (slot.kind === "bead" ? "bead" : slot.kind === "gear" ? slot.slot : slot.kind);

describe("betterSwaps, one swap per slot group (owner decision O-2)", () => {
  // The planner link from the owner: Midas + Cricket + Vulture, Fireballs (Mysterium III), two beads, Faith 15, Gnosis V.
  const linkState = (): PlannerState => {
    let s = stateWith([MAIN, "midas"], [{ kind: "weapon", role: "backup" }, "cricket"], [{ kind: "weapon", role: "demonic" }, "vulture"],
      [gear("lightSpell"), "fireballs"], [bead(0), "bead-of-cain"], [bead(1), "blessed-aim-bead-i"]);
    s = plannerReducer(s, { type: "setMysterium", slot: "lightSpell", mysterium: 3 });
    s = plannerReducer(s, { type: "setAttribute", attribute: "Faith", value: 15 });
    return withGnosis(s, 5);
  };
  /** The best swap of each group by Main difference, groups in descending order of it (ties: the position order). */
  function bestPerGroup(s: PlannerState, beadIndexes: number[]) {
    const best = new Map<string, { slot: SlotRef; slug: string; delta: number; order: number }>();
    [...GEAR_SLOTS.map(gear), ...beadIndexes.map(bead)].forEach((slot, order) => {
      for (const c of candidatesFor(slot, s, gameData).candidates) {
        if (c.current || c.delta === null || !(c.delta > 1e-9) || c.requirements.some((r) => !r.met)) continue;
        const g = groupOf(slot);
        const old = best.get(g);
        if (!old || c.delta > old.delta) best.set(g, { slot, slug: c.slug, delta: c.delta, order });
      }
    });
    return [...best.values()].sort((a, b) => b.delta - a.delta || a.order - b.order);
  }

  it("never returns two swaps of one group", () => {
    for (const s of [midas(), withGnosis(midas(), 5), linkState()]) {
      const groups = betterSwaps(s, gameData, 1000).map((w) => groupOf(w.slot));
      expect(new Set(groups).size).toBe(groups.length);
    }
  });

  it("gives the link build's Heavy spell swap first and the best swap of another group second", () => {
    const s = linkState();
    const swaps = betterSwaps(s, gameData);
    const expectedRows = bestPerGroup(s, [0, 1, 2]).slice(0, 2);
    expect(expectedRows).toHaveLength(2);
    expect(swaps.map((w) => [groupOf(w.slot), w.to.slug, w.delta])).toEqual(expectedRows.map((e) => [groupOf(e.slot), e.slug, e.delta]));
    expect(swaps[0]?.slot).toEqual(gear("heavySpell"));
    // Miasma won while Decay ticked 5 times a second; at the measured 4 it is Iron Cross.
    expect(swaps[0]?.to.slug).toBe("iron-cross");
    expect(groupOf((swaps[1] as { slot: SlotRef }).slot)).not.toBe("heavySpell");
  });

  it("gives one rosary row when the best swaps overall are two rosary positions", () => {
    // Without gear picks every gear slot is empty; find a state where the top two overall swaps are both beads.
    const s = withGnosis(stateWith([MAIN, "midas"], [bead(0), "bead-of-cain"]), 5);
    const all = betterSwaps(s, gameData, 1000);
    expect(all.filter((w) => w.slot.kind === "bead").length).toBeLessThanOrEqual(1);
    const rows = bestPerGroup(s, [0, 1]);
    expect(all.map((w) => w.to.slug)).toEqual(rows.map((r) => r.slug));
  });
});

describe("compareRanked", () => {
  const row = (over: Partial<Ranked>): Ranked => ({
    swap: { slot: MAIN, from: null, to: { slug: "x", name: "B" }, delta: 1, base: 0 },
    deltas: [1, 0, 0], position: 0, ...over,
  });
  const sorted = (rows: Ranked[]) => [...rows].sort(compareRanked).map((r) => r.swap.to.name);
  const named = (name: string, over: Partial<Ranked>) => {
    const r = row(over);
    return { ...r, swap: { ...r.swap, to: { slug: name, name } } };
  };

  it("breaks a Main tie by the larger Backup difference, even against an earlier position", () => {
    expect(sorted([named("low", { deltas: [1, 1, 9], position: 0 }), named("high", { deltas: [1, 2, 0], position: 5 })]))
      .toEqual(["high", "low"]);
  });
  it("then by the larger Demonic difference", () => {
    expect(sorted([named("low", { deltas: [1, 1, 1], position: 0 }), named("high", { deltas: [1, 1, 2], position: 5 })]))
      .toEqual(["high", "low"]);
  });
  it("then by position, then by name", () => {
    expect(sorted([named("late", { position: 6 }), named("early", { position: 1 })])).toEqual(["early", "late"]);
    expect(sorted([named("b", {}), named("a", {})])).toEqual(["a", "b"]);
  });
  it("puts the larger Main difference first", () => {
    expect(sorted([named("small", { deltas: [1, 9, 9] }), named("big", { deltas: [2, 0, 0] })])).toEqual(["big", "small"]);
  });
});

describe("allSwaps, items outside the math", () => {
  it("never suggests replacing an item outside the math", () => {
    const s = builtState({ main: ["midas", 3], gnosis: 5, beads: ["ailment-immunity-bead"], relic: ["biting-tongue", 0], ring: ["ring-of-excreta", 0] });
    const swaps = allSwaps(s, gameData);
    for (const slug of ["ailment-immunity-bead", "biting-tongue", "ring-of-excreta"]) expect(swaps.some((w) => w.from?.slug === slug)).toBe(false);
    expect(swaps.some((w) => w.slot.kind === "bead" && w.from === null)).toBe(true); // the next free rosary slot is still offered
  });
});

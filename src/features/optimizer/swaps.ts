import type { GameData } from "../../data/schema";
import { evaluateBuild } from "../../engine";
import { candidatesFor, metricValues, slotItem } from "../planner/candidates";
import { currentSlug, withPick, type GearSlot, type PlannerState, type SlotRef } from "../planner/state";

// The planner's "Better swaps" (spec 6.10, 7.2): the single-item swaps that raise the Main DPS most. Pure.
// Only spells, items and rosary beads (owner decision O-1): never the Main weapon, Backup, Demonic or Arcana.

export type Swap = {
  slot: SlotRef; from: { slug: string; name: string } | null; to: { slug: string; name: string };
  delta: number; base: number; // Main DPS difference and the Main DPS now
};

/** A swap with what orders it: the Main, Backup and Demonic differences, and its position. */
export type Ranked = { swap: Swap; deltas: readonly [number, number, number]; position: number };

const EPSILON = 1e-9;
const GEAR_SLOTS: readonly GearSlot[] = ["lightSpell", "heavySpell", "relic", "fetish", "ring"];
/** Positions before the rosary: the gear slots; rosary index i is ROSARY_FIRST + i. */
const ROSARY_FIRST = GEAR_SLOTS.length;

const nameOrder = new Intl.Collator("en");

/** Larger Main difference first, then larger Backup, then larger Demonic, then position, then the new item's name. */
export function compareRanked(a: Ranked, b: Ranked): number {
  for (let i = 0; i < 3; i++) {
    const x = a.deltas[i] ?? 0;
    const y = b.deltas[i] ?? 0;
    if (x !== y) return y - x;
  }
  if (a.position !== b.position) return a.position - b.position;
  return nameOrder.compare(a.swap.to.name, b.swap.to.name);
}

/** The positions looked at: the gear slots, and the rosary slots the Gnosis allows (one empty one included). */
function positions(state: PlannerState, data: GameData): { slot: SlotRef; position: number }[] {
  const rosarySlots = data.gnosis.find((g) => g.level === state.build.gnosis)?.rosarySlots ?? 1;
  const beadCount = Math.min(rosarySlots, state.build.beads.length + 1);
  return [
    ...GEAR_SLOTS.map((slot, i): { slot: SlotRef; position: number } => ({ slot: { kind: "gear", slot }, position: i })),
    ...Array.from({ length: beadCount }, (_, index): { slot: SlotRef; position: number } =>
      ({ slot: { kind: "bead", index }, position: ROSARY_FIRST + index })),
  ];
}

const measure = (s: PlannerState, data: GameData) => metricValues(evaluateBuild(s.build, s.scenario, data));

/** The `limit` swaps that raise the Main DPS most; [] without a Main weapon. */
export function betterSwaps(state: PlannerState, data: GameData, limit = 2): Swap[] {
  if (state.build.weapons.main === null) return [];
  const before = measure(state, data);
  const ranked: Ranked[] = [];
  for (const { slot, position } of positions(state, data)) {
    const from = slotItem(slot, state, data);
    const fromSlug = currentSlug(state, slot);
    const list = candidatesFor(slot, state, data);
    for (const c of list.candidates) {
      if (c.current || c.delta === null || !(c.delta > EPSILON)) continue;
      // Spec 6.10: only beads whose requirements the attributes meet. Not left to the engine's skipping, which can
      // still change the Main DPS (it removes the current bead, or lets an overflow bead into the slot).
      if (c.requirements.some((r) => !r.met)) continue;
      // The Backup and Demonic differences only break ties; the picker's list does not return them.
      const after = measure(withPick(state, slot, c.slug), data);
      ranked.push({
        swap: {
          slot, from: from === null || fromSlug === null ? null : { slug: fromSlug, name: from.name },
          to: { slug: c.slug, name: c.name }, delta: c.delta, base: list.base,
        },
        deltas: [c.delta, after[1] - before[1], after[2] - before[2]],
        position,
      });
    }
  }
  return ranked.sort(compareRanked).slice(0, limit).map((r) => r.swap);
}

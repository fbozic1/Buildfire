import { evaluateBuild, itemMathStatus, weaponNote } from "../../engine";
import type { BuildResult, Role } from "../../engine";
import type { Attribute, Element, GameData, MagicalItem, MathStatus, Spell, Weapon } from "../../data/schema";
import { currentSlug, withPick, type GearSlot, type PlannerState, type SlotRef } from "./state";

// The picker's list for one slot (spec §6.10): every item the slot can take, what the picker shows for it, and how
// much the slot's metric would change if it were picked.

export type CandidateRequirement = { attribute: Attribute; value: number; met: boolean };
export type Candidate = {
  slug: string; name: string;
  summary: string;           // first non-empty line of the description
  detail: string | null;     // weapons "Hand Cannon · Medium", spells "Light spell", items "Relic", beads beadType, enemies "Minor · 100 HP"
  note: string | null;       // weaponNote for weapons
  math: MathStatus | null;   // null for enemies
  requirements: CandidateRequirement[]; // beads only
  current: boolean;
  delta: number | null;      // change of the slot's metric; null when the slot has none
};
/** `base` is the slot's metric for the current state, 0 for a slot without a metric. */
export type CandidateList = { metricLabel: string | null; base: number; candidates: Candidate[] };

/** Main and Backup sustained DPS and the Demonic weapon's damage per load, each 0 when its slot is empty. */
export function metricValues(result: BuildResult): [number, number, number] {
  return [result.main?.sustainedDps ?? 0, result.backup?.sustainedDps ?? 0, result.demonic?.ammoEconomy ?? 0];
}

/** A position in `metricValues`. */
type MetricIndex = 0 | 1 | 2;
/** The slot's metric, and the metrics whose differences order its candidates, the slot's own first. */
type Metric = { label: string; index: MetricIndex; order: readonly MetricIndex[] };

const WEAPON_METRICS: Record<Role, Metric> = {
  main: { label: "Main DPS", index: 0, order: [0] },
  backup: { label: "Backup DPS", index: 1, order: [1] },
  demonic: { label: "Damage per load", index: 2, order: [2] },
};
/** Shared slots measure the Main DPS; equal differences go by the Backup, then the Demonic difference. */
const SHARED_METRIC: Metric = { label: "Main DPS", index: 0, order: [0, 1, 2] };

/** null for the slots outside the math: melee, incense, prophecies and the enemy. */
function metricOf(slot: SlotRef): Metric | null {
  switch (slot.kind) {
    case "weapon": return WEAPON_METRICS[slot.role];
    case "gear": case "bead": case "arcanum": return SHARED_METRIC;
    default: return null;
  }
}

/** A candidate before its current mark and its difference. */
type Entry = Omit<Candidate, "current" | "delta">;
type Item = { slug: string; name: string; description: string };

/** The first non-empty line of a description; "" when it has none. */
function summaryOf(description: string): string {
  return description.split("\n").map((line) => line.trim()).find((line) => line !== "") ?? "";
}

function entry(
  item: Item, math: MathStatus | null,
  { detail = null, note = null, requirements = [] }: Partial<Pick<Entry, "detail" | "note" | "requirements">> = {},
): Entry {
  return { slug: item.slug, name: item.name, summary: summaryOf(item.description), detail, note, math, requirements };
}

const GEAR_KINDS = {
  lightSpell: "Light", heavySpell: "Heavy", relic: "Relic", fetish: "Fetish", ring: "Ring",
} as const satisfies Record<GearSlot, Spell["kind"] | MagicalItem["kind"]>;

/**
 * The items at a list's other indexes: an item cannot be picked twice. The slot's own item stays a candidate (the
 * current one).
 */
const atOtherIndexes = (slugs: readonly string[], index: number) => new Set(slugs.filter((_, i) => i !== index));

/** The items the slot offers, in data order. */
function poolOf(slot: SlotRef, state: PlannerState, data: GameData): Entry[] {
  const { build } = state;
  const weapon = (w: Weapon) =>
    entry(w, "in-math", { detail: `${w.weaponType} · ${w.range}`, note: weaponNote(data, w.slug) });
  const outsideMath = (item: Item) => entry(item, "not-in-math");
  switch (slot.kind) {
    case "weapon": {
      if (slot.role === "demonic") return data.weapons.filter((w) => w.range === "Demonic").map(weapon);
      // One weapon cannot sit in both standard slots.
      const other = currentSlug(state, { kind: "weapon", role: slot.role === "main" ? "backup" : "main" });
      return data.weapons.filter((w) => w.range !== "Demonic" && w.slug !== other).map(weapon);
    }
    case "gear": {
      const kind = GEAR_KINDS[slot.slot];
      if (kind === "Light" || kind === "Heavy") {
        return data.spells.filter((s) => s.kind === kind)
          .map((s) => entry(s, itemMathStatus(data, "spell", s.slug), { detail: `${s.kind} spell` }));
      }
      return data.magicalItems.filter((i) => i.kind === kind)
        .map((i) => entry(i, itemMathStatus(data, "magicalItem", i.slug), { detail: i.kind }));
    }
    case "melee": return data.melee.map(outsideMath);
    case "incense": return data.incense.map(outsideMath);
    case "bead": {
      const taken = atOtherIndexes(build.beads, slot.index);
      return data.beads.filter((b) => !taken.has(b.slug)).map((b) => entry(b, itemMathStatus(data, "bead", b.slug), {
        detail: b.beadType,
        // The engine counts a bead only when every requirement is met.
        requirements: b.requirements.map((r) => ({
          attribute: r.attribute, value: r.value, met: build.attributes[r.attribute] >= r.value,
        })),
      }));
    }
    case "arcanum": {
      const taken = atOtherIndexes(build.arcana.map((a) => a.slug), slot.index);
      return data.arcana.filter((a) => !taken.has(a.slug)).map((a) => entry(a, itemMathStatus(data, "arcanum", a.slug)));
    }
    case "prophecy": {
      const taken = atOtherIndexes(build.prophecies, slot.index);
      return data.prophecies.filter((p) => !taken.has(p.slug)).map(outsideMath);
    }
    case "enemy":
      return data.enemies.map((e) => entry(e, null, { detail: `${e.rankLabel} · ${e.health} HP` }));
  }
}

const nameOrder = new Intl.Collator("en");
const byName = (a: { name: string }, b: { name: string }) => nameOrder.compare(a.name, b.name);

/**
 * The picker's list for a slot. Where the slot has a metric, each candidate's difference is the metric with the
 * candidate picked (one engine run each) minus the metric now, and the list goes by difference, largest first. In the
 * shared slots equal differences go by the Backup, then the Demonic difference. Last comes the name.
 */
export function candidatesFor(slot: SlotRef, state: PlannerState, data: GameData): CandidateList {
  const current = currentSlug(state, slot);
  const pool = poolOf(slot, state, data);
  const metric = metricOf(slot);
  if (metric === null) {
    const candidates = pool.map((e): Candidate => ({ ...e, current: e.slug === current, delta: null }));
    return { metricLabel: null, base: 0, candidates: candidates.sort(byName) };
  }
  const measure = (s: PlannerState) => metricValues(evaluateBuild(s.build, s.scenario, data));
  const before = measure(state);
  const rows = pool.map((e) => {
    const after = measure(withPick(state, slot, e.slug));
    const deltas: [number, number, number] = [after[0] - before[0], after[1] - before[1], after[2] - before[2]];
    return { candidate: { ...e, current: e.slug === current, delta: deltas[metric.index] }, deltas };
  });
  rows.sort((a, b) => {
    for (const i of metric.order) if (a.deltas[i] !== b.deltas[i]) return b.deltas[i] - a.deltas[i];
    return byName(a.candidate, b.candidate);
  });
  return { metricLabel: metric.label, base: before[metric.index], candidates: rows.map((r) => r.candidate) };
}

/** The elements of an item: its `elements`, or its single `element`, or none. */
function elementsOf(item: object): readonly Element[] {
  if ("elements" in item && Array.isArray(item.elements)) return item.elements as Element[];
  if ("element" in item && typeof item.element === "string") return [item.element as Element];
  return [];
}

/** The items a slot's pool is made of, by slug: the source of an item's elements. */
function itemsOf(slot: SlotRef, data: GameData): readonly object[] {
  switch (slot.kind) {
    case "weapon": return data.weapons;
    case "gear": return GEAR_KINDS[slot.slot] === "Light" || GEAR_KINDS[slot.slot] === "Heavy" ? data.spells : data.magicalItems;
    case "melee": return data.melee;
    case "incense": return data.incense;
    case "bead": return data.beads;
    case "arcanum": return data.arcana;
    case "prophecy": return data.prophecies;
    case "enemy": return data.enemies;
  }
}

/**
 * What a slot shows for its item: the name and detail the picker shows for it, and its elements. null when the slot
 * is empty. Runs no engine.
 */
export function slotItem(
  slot: SlotRef, state: PlannerState, data: GameData,
): { name: string; detail: string | null; elements: readonly Element[] } | null {
  const slug = currentSlug(state, slot);
  if (slug === null) return null;
  const picked = poolOf(slot, state, data).find((e) => e.slug === slug);
  if (!picked) return null;
  const item = itemsOf(slot, data).find((i) => (i as Item).slug === slug);
  return { name: picked.name, detail: picked.detail, elements: item ? elementsOf(item) : [] };
}

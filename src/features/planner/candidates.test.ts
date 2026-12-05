import { describe, expect, it } from "vitest";
import { gameData } from "../../data";
import type { GameData } from "../../data/schema";
import { evaluateBuild, itemMathStatus, weaponNote } from "../../engine";
import type { ItemKind } from "../../engine";
import { candidatesFor, metricValues, slotItem, type Candidate, type CandidateList } from "./candidates";
import { initialPlannerState, plannerReducer, withPick, type GearSlot, type PlannerState, type SlotRef } from "./state";

const MAIN: SlotRef = { kind: "weapon", role: "main" };
const BACKUP: SlotRef = { kind: "weapon", role: "backup" };
const DEMONIC: SlotRef = { kind: "weapon", role: "demonic" };
const MELEE: SlotRef = { kind: "melee" };
const INCENSE: SlotRef = { kind: "incense" };
const ENEMY: SlotRef = { kind: "enemy" };
const gear = (slot: GearSlot): SlotRef => ({ kind: "gear", slot });
const bead = (index: number): SlotRef => ({ kind: "bead", index });
const arc = (index: number): SlotRef => ({ kind: "arcanum", index });
const pro = (index: number): SlotRef => ({ kind: "prophecy", index });
const GEAR_SLOTS: GearSlot[] = ["lightSpell", "heavySpell", "relic", "fetish", "ring"];
const SLOTS: SlotRef[] = [MAIN, BACKUP, DEMONIC, ...GEAR_SLOTS.map(gear), MELEE, INCENSE, bead(0), arc(0), pro(0), ENEMY];

/** The initial state with these picks, in order. */
const stateWith = (...picks: [SlotRef, string][]): PlannerState =>
  picks.reduce((s, [slot, slug]) => withPick(s, slot, slug), initialPlannerState());
const evaluate = (s: PlannerState) => evaluateBuild(s.build, s.scenario, gameData);
const list = (slot: SlotRef, s: PlannerState, data: GameData = gameData) => candidatesFor(slot, s, data);
const slugsOf = (l: CandidateList) => l.candidates.map((c) => c.slug);
const byName = new Intl.Collator("en").compare;

function candidate(l: CandidateList, slug: string): Candidate {
  const found = l.candidates.find((c) => c.slug === slug);
  if (!found) throw new Error(`${slug} is not a candidate`);
  return found;
}

/** Each candidate with the one before it. */
const pairs = (cs: readonly Candidate[]) => cs.slice(1).map((c, i) => [cs[i] as Candidate, c] as const);

/** The game data with every item list reversed: an order that only the sorting can undo. */
const reversed: GameData = {
  ...gameData,
  weapons: [...gameData.weapons].reverse(),
  beads: [...gameData.beads].reverse(),
  arcana: [...gameData.arcana].reverse(),
  spells: [...gameData.spells].reverse(),
  magicalItems: [...gameData.magicalItems].reverse(),
  melee: [...gameData.melee].reverse(),
  incense: [...gameData.incense].reverse(),
  prophecies: [...gameData.prophecies].reverse(),
  enemies: [...gameData.enemies].reverse(),
};

describe("candidatesFor: the pool of each slot", () => {
  it("offers standard weapons for Main, without the Backup weapon", () => {
    const demonic = new Set(gameData.weapons.filter((w) => w.range === "Demonic").map((w) => w.slug));
    const standard = gameData.weapons.filter((w) => w.range !== "Demonic").map((w) => w.slug).sort();
    const all = slugsOf(list(MAIN, initialPlannerState()));
    expect(all.filter((slug) => demonic.has(slug))).toEqual([]);
    expect(all.sort()).toEqual(standard);
    const offered = slugsOf(list(MAIN, stateWith([BACKUP, "cricket"])));
    expect(offered).not.toContain("cricket");
    expect(offered.sort()).toEqual(standard.filter((slug) => slug !== "cricket"));
    expect(slugsOf(list(BACKUP, stateWith([MAIN, "midas"])))).not.toContain("midas");
  });

  it("offers every other slot the items of its kind", () => {
    const s = initialPlannerState();
    const offered = (slot: SlotRef) => slugsOf(list(slot, s)).sort();
    const slugs = (items: readonly { slug: string }[]) => items.map((i) => i.slug).sort();
    expect(offered(DEMONIC)).toEqual(slugs(gameData.weapons.filter((w) => w.range === "Demonic")));
    expect(offered(gear("lightSpell"))).toEqual(slugs(gameData.spells.filter((x) => x.kind === "Light")));
    expect(offered(gear("heavySpell"))).toEqual(slugs(gameData.spells.filter((x) => x.kind === "Heavy")));
    expect(offered(gear("relic"))).toEqual(slugs(gameData.magicalItems.filter((x) => x.kind === "Relic")));
    expect(offered(gear("fetish"))).toEqual(slugs(gameData.magicalItems.filter((x) => x.kind === "Fetish")));
    expect(offered(gear("ring"))).toEqual(slugs(gameData.magicalItems.filter((x) => x.kind === "Ring")));
    expect(offered(MELEE)).toEqual(slugs(gameData.melee));
    expect(offered(INCENSE)).toEqual(slugs(gameData.incense));
    expect(offered(bead(0))).toEqual(slugs(gameData.beads));
    expect(offered(arc(0))).toEqual(slugs(gameData.arcana));
    expect(offered(pro(0))).toEqual(slugs(gameData.prophecies));
    expect(offered(ENEMY)).toEqual(slugs(gameData.enemies));
  });

  it("leaves out the beads, arcana and prophecies at other indexes", () => {
    const s = stateWith(
      [bead(0), "bead-of-cain"], [bead(1), "health-bead-ii"],
      [arc(0), "accelerant"], [arc(1), "silent-ring"],
      [pro(0), "prophecy-of-air"], [pro(1), "prophecy-of-dead-eyes"],
    );
    const offered = (slot: SlotRef) => slugsOf(list(slot, s)).sort();
    const allBut = (items: readonly { slug: string }[], ...chosen: string[]) =>
      items.map((i) => i.slug).filter((slug) => !chosen.includes(slug)).sort();
    // The item in this slot stays (it is the current one); one at another index cannot be picked twice.
    expect(offered(bead(0))).toEqual(allBut(gameData.beads, "health-bead-ii"));
    expect(offered(arc(0))).toEqual(allBut(gameData.arcana, "silent-ring"));
    expect(offered(pro(0))).toEqual(allBut(gameData.prophecies, "prophecy-of-dead-eyes"));
    // A new place, past the end of the list, takes none of them.
    expect(offered(bead(2))).toEqual(allBut(gameData.beads, "bead-of-cain", "health-bead-ii"));
    expect(offered(arc(2))).toEqual(allBut(gameData.arcana, "accelerant", "silent-ring"));
    expect(offered(pro(2))).toEqual(allBut(gameData.prophecies, "prophecy-of-air", "prophecy-of-dead-eyes"));
  });

  it("keeps the slot's own arcanum and prophecy, marked current", () => {
    const s = stateWith(
      [MAIN, "midas"], [arc(0), "dulled-primary"], [arc(1), "silent-ring"],
      [pro(0), "prophecy-of-air"], [pro(1), "prophecy-of-dead-eyes"],
    );
    const arcana = list(arc(0), s);
    // Picking the arcanum the slot already holds changes nothing, while the other arcana do change the Main DPS.
    expect(candidate(arcana, "dulled-primary")).toMatchObject({ current: true, delta: 0 });
    expect(arcana.candidates.filter((c) => c.delta !== 0).length).toBeGreaterThan(0);
    expect(slugsOf(arcana)).not.toContain("silent-ring");
    const prophecies = list(pro(0), s);
    expect(candidate(prophecies, "prophecy-of-air")).toMatchObject({ current: true, delta: null });
    expect(slugsOf(prophecies)).not.toContain("prophecy-of-dead-eyes");
  });
});

describe("candidatesFor: metric and differences", () => {
  it("names each slot's metric and has none for melee, incense, prophecies and the enemy", () => {
    const s = stateWith([MAIN, "midas"]);
    expect(SLOTS.map((slot) => list(slot, s).metricLabel)).toEqual([
      "Main DPS", "Backup DPS", "Damage per load", "Main DPS", "Main DPS", "Main DPS", "Main DPS", "Main DPS",
      null, null, "Main DPS", "Main DPS", null, null,
    ]);
    for (const slot of [MELEE, INCENSE, pro(0), ENEMY]) {
      const l = list(slot, s);
      expect(l.base).toBe(0);
      expect(l.candidates.filter((c) => c.delta !== null)).toEqual([]);
    }
  });

  it("matches the engine's difference for each candidate", () => {
    const s = stateWith([MAIN, "midas"]);
    const before = evaluate(s).main?.sustainedDps ?? Number.NaN;
    const l = list(bead(0), s);
    expect(l.base).toBe(before);
    const top = l.candidates.slice(0, 3);
    expect(top).toHaveLength(3);
    expect(top.some((c) => c.delta !== 0)).toBe(true);
    for (const c of top) {
      const after = evaluate(withPick(s, bead(0), c.slug)).main?.sustainedDps ?? Number.NaN;
      expect(c.delta).toBeCloseTo(after - before, 9);
    }
  });

  it("measures the Backup by its DPS and the Demonic weapon by its damage per load", () => {
    const s = stateWith([MAIN, "midas"], [BACKUP, "cricket"], [DEMONIC, "vulture"]);
    const before = evaluate(s);
    const backup = list(BACKUP, s);
    expect(backup).toMatchObject({ metricLabel: "Backup DPS", base: before.backup?.sustainedDps });
    for (const c of backup.candidates) {
      const after = evaluate(withPick(s, BACKUP, c.slug)).backup?.sustainedDps ?? Number.NaN;
      expect(c.delta).toBeCloseTo(after - backup.base, 9);
    }
    const demonic = list(DEMONIC, s);
    expect(demonic).toMatchObject({ metricLabel: "Damage per load", base: before.demonic?.ammoEconomy });
    for (const c of demonic.candidates) {
      const after = evaluate(withPick(s, DEMONIC, c.slug)).demonic?.ammoEconomy ?? Number.NaN;
      expect(c.delta).toBeCloseTo(after - demonic.base, 9);
    }
  });

  it("gives the slot's own arcanum no difference at a higher tier", () => {
    const atTier0 = stateWith([MAIN, "hypnosis"], [arc(0), "fire-rate-boost"]);
    const s = plannerReducer(atTier0, { type: "setArcanumTier", index: 0, tier: 2 });
    // The tier changes the Main DPS, so a pick that dropped it back to tier 0 would show a difference.
    expect(evaluate(s).main?.sustainedDps).not.toBe(evaluate(atTier0).main?.sustainedDps);
    expect(candidate(list(arc(0), s), "fire-rate-boost")).toMatchObject({ current: true, delta: 0 });
  });

  it("uses the candidate's own DPS for an empty Main slot", () => {
    const s = initialPlannerState();
    const l = list(MAIN, s);
    expect(l.base).toBe(0);
    expect(l.candidates).toHaveLength(gameData.weapons.filter((w) => w.range !== "Demonic").length);
    for (const c of l.candidates) {
      expect(c.delta).toBeCloseTo(evaluate(withPick(s, MAIN, c.slug)).main?.sustainedDps ?? Number.NaN, 9);
    }
  });

  it("gives finite numbers and nothing undefined for an empty and a full build", () => {
    const first = (items: readonly { slug: string }[]) => items[0]?.slug ?? "";
    const full = stateWith(
      [MAIN, "midas"], [BACKUP, "cricket"], [DEMONIC, "vulture"], [gear("lightSpell"), "fireballs"],
      [gear("ring"), "static-ring"], [MELEE, first(gameData.melee)], [INCENSE, first(gameData.incense)],
      [bead(0), "bead-of-cain"], [arc(0), "silent-secondary"], [pro(0), "prophecy-of-air"], [ENEMY, "husk"],
    );
    for (const s of [initialPlannerState(), full]) {
      for (const slot of SLOTS) {
        const l = list(slot, s);
        expect(l.candidates.length).toBeGreaterThan(0);
        expect(Number.isFinite(l.base)).toBe(true);
        for (const c of l.candidates) {
          expect(Object.values(c)).not.toContain(undefined);
          expect(c.delta === null || Number.isFinite(c.delta)).toBe(true);
        }
      }
    }
  });
});

describe("candidatesFor: order", () => {
  it("sorts by difference, then by name", () => {
    // Only a Main weapon, so every Backup and Demonic difference is 0 and equal Main differences go by name.
    const s = stateWith([MAIN, "midas"]);
    let ties = 0;
    for (const slot of [MAIN, gear("relic"), bead(0), arc(0)]) {
      for (const [a, b] of pairs(list(slot, s, reversed).candidates)) {
        expect(b.delta).toBeLessThanOrEqual(a.delta ?? Number.NaN);
        if (a.delta === b.delta) {
          ties += 1;
          expect(byName(a.name, b.name)).toBeLessThan(0);
        }
      }
    }
    expect(ties).toBeGreaterThan(0);
  });

  it("breaks equal Main differences in shared slots by the Backup, then the Demonic difference", () => {
    const s = stateWith([MAIN, "midas"], [BACKUP, "cricket"], [DEMONIC, "vulture"]);
    const before = metricValues(evaluate(s));
    const differences = (slug: string): [number, number, number] => {
      const after = metricValues(evaluate(withPick(s, arc(0), slug)));
      return [after[0] - before[0], after[1] - before[1], after[2] - before[2]];
    };
    // Silent Ring changes nothing without a ring; Dulled Demonic weakens only the Demonic weapon, Dulled Secondary
    // only the Backup. So their Main differences are equal and only the tie-breaks order them.
    const ring = differences("silent-ring");
    const demonic = differences("dulled-demonic");
    const secondary = differences("dulled-secondary");
    expect(demonic[0]).toBe(ring[0]);
    expect(secondary[0]).toBe(ring[0]);
    expect(demonic[1]).toBe(ring[1]);
    expect(secondary[1]).toBeLessThan(ring[1]);
    expect(demonic[2]).toBeLessThan(ring[2]);
    const expected = ["silent-ring", "dulled-demonic", "dulled-secondary"];
    // By name alone the order would be Dulled Demonic, Dulled Secondary, Silent Ring.
    const nameOf = (slug: string) => gameData.arcana.find((a) => a.slug === slug)?.name ?? "";
    expect([...expected].sort((a, b) => byName(nameOf(a), nameOf(b))))
      .toEqual(["dulled-demonic", "dulled-secondary", "silent-ring"]);
    expect(slugsOf(list(arc(0), s)).filter((slug) => expected.includes(slug))).toEqual(expected);
  });

  it("has no difference for melee and sorts it by name", () => {
    const l = list(MELEE, stateWith([MAIN, "midas"]), reversed);
    expect(l.metricLabel).toBeNull();
    expect(l.candidates.map((c) => c.delta)).toEqual(gameData.melee.map(() => null));
    expect(l.candidates.map((c) => c.name)).toEqual(gameData.melee.map((m) => m.name).sort(byName));
  });

  it("is deterministic", () => {
    const s = stateWith([MAIN, "midas"], [BACKUP, "cricket"], [DEMONIC, "vulture"]);
    for (const slot of SLOTS) {
      const once = slugsOf(list(slot, s));
      expect(once.length).toBeGreaterThan(0);
      expect(slugsOf(list(slot, s))).toEqual(once);
      // The order of the data itself changes nothing.
      expect(slugsOf(list(slot, s, reversed))).toEqual(once);
    }
  });
});

describe("candidatesFor: what each candidate shows", () => {
  it("marks unmet bead requirements", () => {
    const requirements = (witchery: number) => {
      const s = plannerReducer(initialPlannerState(), { type: "setAttribute", attribute: "Witchery", value: witchery });
      return candidate(list(bead(0), s), "acute-ailment-bead").requirements;
    };
    expect(requirements(0)).toEqual([{ attribute: "Witchery", value: 30, met: false }]);
    expect(requirements(29)).toEqual([{ attribute: "Witchery", value: 30, met: false }]);
    expect(requirements(30)).toEqual([{ attribute: "Witchery", value: 30, met: true }]);
  });

  it("shows a weapon's note", () => {
    const l = list(MAIN, initialPlannerState());
    expect(candidate(l, "judgment").note).toMatch(/^Charged shots/);
    expect(candidate(l, "midas").note).toBeNull();
    for (const c of [...l.candidates, ...list(DEMONIC, initialPlannerState()).candidates]) {
      expect(c.note).toBe(weaponNote(gameData, c.slug));
    }
  });

  it("describes enemies by rank and health", () => {
    const husk = gameData.enemies.find((e) => e.slug === "husk");
    if (!husk) throw new Error("husk is not in the data");
    const c = candidate(list(ENEMY, initialPlannerState()), "husk");
    expect(c.detail).toBe(`${husk.rankLabel} · ${husk.health} HP`);
    expect(c).toMatchObject({ summary: "", note: null, math: null, requirements: [], delta: null });
  });

  it("describes each kind of item, with notes for weapons and requirements for beads only", () => {
    const s = initialPlannerState();
    const detail = (slot: SlotRef, slug: string) => candidate(list(slot, s), slug).detail;
    expect(detail(MAIN, "duelist")).toBe("Hand Cannon · Medium");
    expect(detail(DEMONIC, "vulture")).toBe("Crossbow · Demonic");
    expect(detail(gear("lightSpell"), "fireballs")).toBe("Light spell");
    expect(detail(gear("heavySpell"), "cornucopia")).toBe("Heavy spell");
    expect(detail(gear("relic"), "biting-tongue")).toBe("Relic");
    expect(detail(gear("fetish"), "balewort")).toBe("Fetish");
    expect(detail(gear("ring"), "static-ring")).toBe("Ring");
    expect(detail(bead(0), "bead-of-cain")).toBe("Fallen Preyer Bead");
    for (const slot of SLOTS) {
      const cs = list(slot, s).candidates;
      if (["arcanum", "melee", "incense", "prophecy"].includes(slot.kind)) {
        expect(cs.filter((c) => c.detail !== null)).toEqual([]);
      }
      if (slot.kind !== "weapon") expect(cs.filter((c) => c.note !== null)).toEqual([]);
      if (slot.kind !== "bead") expect(cs.filter((c) => c.requirements.length > 0)).toEqual([]);
    }
  });

  it("gives weapons in-math, effect items the engine's status, enemies none and the rest not-in-math", () => {
    const s = initialPlannerState();
    const maths = (slot: SlotRef) => list(slot, s).candidates.map((c) => c.math);
    for (const slot of [MAIN, DEMONIC]) expect(new Set(maths(slot))).toEqual(new Set(["in-math"]));
    const effectSlots: [SlotRef, ItemKind][] = [
      [bead(0), "bead"], [arc(0), "arcanum"], [gear("lightSpell"), "spell"], [gear("heavySpell"), "spell"],
      [gear("relic"), "magicalItem"], [gear("fetish"), "magicalItem"], [gear("ring"), "magicalItem"],
    ];
    for (const [slot, kind] of effectSlots) {
      const cs = list(slot, s).candidates;
      expect(cs.map((c) => c.math)).toEqual(cs.map((c) => itemMathStatus(gameData, kind, c.slug)));
    }
    // The engine gives beads more than one status, so the check above tells them apart.
    expect(new Set(maths(bead(0))).size).toBeGreaterThan(1);
    for (const slot of [MELEE, INCENSE, pro(0)]) expect(new Set(maths(slot))).toEqual(new Set(["not-in-math"]));
    expect(new Set(maths(ENEMY))).toEqual(new Set([null]));
  });

  it("uses the first non-empty line of the description as the summary", () => {
    expect(candidate(list(bead(0), initialPlannerState()), "bead-of-cain").summary)
      .toBe("Damage to powerful enemies: up to +25%");
    const [melee] = gameData.melee;
    if (!melee) throw new Error("no melee weapons in the data");
    const data: GameData = { ...gameData, melee: [{ ...melee, description: "\n   \n  First line.  \nSecond line." }] };
    expect(list(MELEE, initialPlannerState(), data).candidates.map((c) => c.summary)).toEqual(["First line."]);
  });

  it("marks the current item", () => {
    const s = stateWith([MAIN, "midas"], [gear("ring"), "static-ring"], [bead(0), "bead-of-cain"], [ENEMY, "husk"]);
    const current = (slot: SlotRef) => list(slot, s).candidates.filter((c) => c.current).map((c) => c.slug);
    expect(current(MAIN)).toEqual(["midas"]);
    expect(current(gear("ring"))).toEqual(["static-ring"]);
    expect(current(bead(0))).toEqual(["bead-of-cain"]);
    expect(current(ENEMY)).toEqual(["husk"]);
    expect(current(BACKUP)).toEqual([]);
    expect(current(bead(1))).toEqual([]);
  });
});

describe("metricValues", () => {
  it("reads the Main and Backup DPS and the Demonic damage per load, 0 for an empty slot", () => {
    const r = evaluate(stateWith([MAIN, "midas"], [DEMONIC, "vulture"]));
    expect(metricValues(r)).toEqual([r.main?.sustainedDps, 0, r.demonic?.ammoEconomy]);
    const b = evaluate(stateWith([BACKUP, "cricket"]));
    expect(metricValues(b)).toEqual([0, b.backup?.sustainedDps, 0]);
    expect(metricValues(evaluate(initialPlannerState()))).toEqual([0, 0, 0]);
  });
});

describe("slotItem", () => {
  it("is null for an empty slot", () => {
    expect(slotItem(MAIN, initialPlannerState(), gameData)).toBeNull();
  });
  it("gives the name and detail the picker shows, and the item's elements", () => {
    const state = stateWith([MAIN, "midas"]);
    const row = candidate(list(MAIN, state), "midas");
    const weapon = gameData.weapons.find((w) => w.slug === "midas")!;
    expect(slotItem(MAIN, state, gameData)).toEqual({ name: row.name, detail: row.detail, elements: weapon.elements });
  });
  it("reads the single element of a magical item", () => {
    const item = gameData.magicalItems.find((i) => i.kind === "Relic" && i.element !== null)!;
    const state = stateWith([gear("relic"), item.slug]);
    expect(slotItem(gear("relic"), state, gameData)?.elements).toEqual([item.element]);
  });
});

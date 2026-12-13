import { beforeAll, describe, expect, it } from "vitest";
import { gameData } from "../../data";
import { evaluateBuild, itemMathStatus } from "../../engine";
import { metricValues } from "../planner/candidates";
import { initialPlannerState, type PlannerState } from "../planner/state";
import { buildAround, type BuilderProposal } from "./builder";
import { defaultPools } from "./search";
import { DASH_RINGS, STYLE_DISTANCE_M } from "./styles";
import { betterSwaps } from "./swaps";
import { stateWith } from "./testStates";

/** Whether the state's attributes meet every requirement of the bead. */
function requirementsMet(slug: string, s: PlannerState): boolean {
  const bead = gameData.beads.find((b) => b.slug === slug);
  return bead !== undefined && bead.requirements.every((r) => s.build.attributes[r.attribute] >= r.value);
}
/** Main and Backup sustained DPS and the Demonic weapon's damage per load, as the planner measures them. */
const metrics = (s: PlannerState) => metricValues(evaluateBuild(s.build, s.scenario, gameData));
/** Whether `a` is at least `b`: compared in order, the first value that differs by more than 1e-9 is higher in `a`. */
function lexicographicallyAtLeast(a: readonly number[], b: readonly number[]): boolean {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const difference = (a[i] ?? 0) - (b[i] ?? 0);
    if (Math.abs(difference) > 1e-9) return difference > 0;
  }
  return true;
}

describe("buildAround", () => {
  it("gives nothing without a Main weapon", () => expect(buildAround(initialPlannerState(), gameData)).toBeNull());

  it("keeps the weapons the player chose, at their Mysterium", () => {
    const s = stateWith({ main: ["fatum", 1], backup: ["koschei", 2], demonic: "soul-eater", gnosis: 5 });
    expect(buildAround(s, gameData)!.state.build.weapons).toEqual(s.build.weapons);
  }, 30_000);

  it("fills an empty Backup at Mysterium III and an empty Demonic", () => {
    const w = buildAround(stateWith({ main: ["fatum", 3], gnosis: 5 }), gameData)!.state.build.weapons;
    expect(w.backup?.mysterium).toBe(3);
    expect(w.backup?.slug).not.toBe("fatum");
    expect(w.demonic).not.toBeNull();
  }, 30_000);

  it("keeps items outside the math where they are", () => {
    const s = stateWith({
      // Flesh and Witchery 30 meet the bead's requirement, so it holds a slot; without it the engine gives the bead none (4b N-c).
      main: ["oracle", 3], gnosis: 5, beads: ["ailment-immunity-bead"], attributes: { Flesh: 30, Witchery: 30 },
      relic: ["biting-tongue", 0], ring: ["ring-of-excreta", 1],
    });
    const b = buildAround(s, gameData)!.state.build;
    expect(b.beads[0]).toBe("ailment-immunity-bead");
    expect(b.relic).toEqual({ slug: "biting-tongue", mysterium: 0 });
    expect(b.ring).toEqual({ slug: "ring-of-excreta", mysterium: 1 });
    expect(b.beads.length).toBeLessThanOrEqual(gameData.gnosis.find((g) => g.level === 5)!.rosarySlots);
  }, 30_000);

  it("never places a bead whose requirements the attributes do not meet", () => {
    const s = stateWith({ main: ["oracle", 3], gnosis: 5 }); // all attributes 0
    for (const slug of buildAround(s, gameData)!.state.build.beads) expect(requirementsMet(slug, s)).toBe(true);
  }, 30_000);

  it("drops a bead the player holds whose requirements the attributes do not meet", () => {
    const s = stateWith({ main: ["oracle", 3], gnosis: 5, beads: ["blessed-aim-bead-i"] }); // it needs Faith 15; all 0
    expect(requirementsMet("blessed-aim-bead-i", s)).toBe(false);
    const p = buildAround(s, gameData)!;
    for (const slug of p.state.build.beads) expect(requirementsMet(slug, s)).toBe(true);
    // A change is in fact proposed: the current build is not at least as good as the proposal (plan decision 3).
    expect(lexicographicallyAtLeast(metrics(s), metrics(p.state))).toBe(false);
  }, 30_000);

  it("keeps the player's item at its own Mysterium and puts new items at III", () => {
    const s = stateWith({ main: ["oracle", 2], gnosis: 5, heavySpell: ["burning-stake", 0] });
    const b = buildAround(s, gameData)!.state.build;
    expect(b.weapons.main).toEqual({ slug: "oracle", mysterium: 2 });
    if (b.heavySpell?.slug === "burning-stake") expect(b.heavySpell.mysterium).toBe(0);
    else if (b.heavySpell !== null) expect(b.heavySpell.mysterium).toBe(3);
    for (const g of ["lightSpell", "relic", "fetish", "ring"] as const) {
      if (b[g] !== null) expect(b[g]!.mysterium).toBe(3);
    }
  }, 30_000);

  it("is a fixed point: building again changes nothing", () => {
    const first = buildAround(
      stateWith({ main: ["midas", 3], backup: ["cricket", 3], demonic: "vulture", gnosis: 5 }), gameData,
    )!;
    expect(buildAround(first.state, gameData)!.state).toEqual(first.state);
  }, 30_000);

  it("does not let a bead outside the math that has no slot push out the builder's beads (4b N-c)", () => {
    // Gnosis 0 has one rosary slot. The weak bead takes it, so the bead outside the math has none.
    const base = stateWith({ main: ["midas", 3], gnosis: 0 });
    const nonMath = gameData.beads
      .find((b) => itemMathStatus(gameData, "bead", b.slug) === "not-in-math" && requirementsMet(b.slug, base))?.slug;
    if (nonMath === undefined) throw new Error("no bead outside the math that attributes 0 meet");
    const mainWith = (slug: string) => {
      const s = stateWith({ main: ["midas", 3], gnosis: 0, beads: [slug] });
      return metrics(s)[0] ?? 0;
    };
    const usable = gameData.beads
      .filter((b) => itemMathStatus(gameData, "bead", b.slug) !== "not-in-math" && requirementsMet(b.slug, base));
    const weak = usable.reduce((low, b) => (mainWith(b.slug) < mainWith(low.slug) ? b : low)).slug;
    const s = stateWith({ main: ["midas", 3], gnosis: 0, beads: [weak, nonMath] });
    const proposed = buildAround(s, gameData)!.state;
    expect(metrics(proposed)[0]).toBeGreaterThan(metrics(s)[0] ?? 0);
    expect(proposed.build.beads).toHaveLength(2);
    expect(proposed.build.beads.at(-1)).toBe(nonMath);
    expect(proposed.build.beads).not.toContain(weak);
    // The builder's bead holds the one slot, so it is a bead in the math.
    expect(itemMathStatus(gameData, "bead", proposed.build.beads[0] ?? "")).not.toBe("not-in-math");
  }, 30_000);

  it("never offers a weaker build", () => {
    // The owner's example link.
    const s = stateWith({ main: ["midas", 3], backup: ["cricket", 3], demonic: "vulture", lightSpell: ["fireballs", 3],
      beads: ["bead-of-cain", "blessed-aim-bead-i"], attributes: { Faith: 15 }, gnosis: 5 });
    expect(lexicographicallyAtLeast(metrics(buildAround(s, gameData)!.state), metrics(s))).toBe(true);
  }, 30_000);

  it("leaves Better swaps nothing to gain", () => {
    for (const s of [
      stateWith({ main: ["midas", 3], gnosis: 5 }),
      stateWith({ main: ["oracle", 3], gnosis: 5, torment: "iv" }),
      stateWith({ main: ["fatum", 3], gnosis: 3 }),
    ]) {
      expect(betterSwaps(buildAround(s, gameData)!.state, gameData)).toEqual([]);
    }
  }, 30_000);

  it("sets the Prophecies it ranks, none below Gnosis IV", () => {
    const p = buildAround(stateWith({ main: ["fatum", 3], gnosis: 5 }), gameData)!;
    expect(p.state.build.prophecies).toEqual(p.prophecies.map((c) => c.slug));
    expect(buildAround(stateWith({ main: ["fatum", 3], gnosis: 3 }), gameData)!.state.build.prophecies).toEqual([]);
  }, 30_000);

  it("keeps the player's Prophecies below Gnosis IV, where it has no Prophecy slots", () => {
    const s = stateWith({ main: ["fatum", 3], gnosis: 3, prophecies: ["prophecy-of-the-bull", "prophecy-of-fire"] });
    const p = buildAround(s, gameData)!;
    expect(p.state.build.prophecies).toEqual(["prophecy-of-the-bull", "prophecy-of-fire"]);
    expect(p.prophecies).toEqual([]);
  }, 30_000);

  it("keeps the Arcana the player added", () => {
    const s = stateWith({ main: ["fatum", 3], gnosis: 5, arcana: [{ slug: "accelerant", tier: 1 }] });
    expect(buildAround(s, gameData)!.state.build.arcana).toEqual([{ slug: "accelerant", tier: 1 }]);
  }, 30_000);

  it("stays within 6,000 engine calls", () => {
    let calls = 0;
    const evaluate: typeof evaluateBuild = (b, s, d) => { calls++; return evaluateBuild(b, s, d); };
    buildAround(stateWith({ main: ["midas", 3], gnosis: 7 }), gameData, { evaluate });
    expect(calls).toBeGreaterThan(0);
    expect(calls).toBeLessThanOrEqual(6000);
  }, 30_000);

  it("is deterministic", () => {
    const s = stateWith({ main: ["oracle", 3], gnosis: 6 });
    expect(buildAround(s, gameData)).toEqual(buildAround(s, gameData));
  }, 30_000);

  describe("Angelus at Mysterium III, Gnosis V, attributes 0", () => {
    // With the Backup empty, its DPS breaks no tie in the gear search; once filled, it does, and building again here
    // used to add a bead and even raise the Main DPS.
    let first: BuilderProposal;
    beforeAll(() => {
      first = buildAround(stateWith({ main: ["angelus", 3], gnosis: 5 }), gameData)!;
    }, 30_000);

    it("is a fixed point when it fills an empty Backup and Demonic", () => {
      expect(first.state.build.weapons.backup).not.toBeNull();
      expect(first.state.build.weapons.demonic).not.toBeNull();
      expect(buildAround(first.state, gameData)!.state).toEqual(first.state);
    }, 30_000);
  });
});

describe("buildAround with a playstyle", () => {
  const sniperLong = { Blood: 20, Arsenal: 40 };

  it("gives no notes for Any", () => {
    expect(buildAround(stateWith({ main: ["midas", 3], gnosis: 5 }), gameData)!.notes).toEqual([]);
  }, 30_000);

  it("places no style beads for Any", () => {
    expect(buildAround(stateWith({ main: ["oracle", 3], gnosis: 5, attributes: sniperLong }), gameData)!.placedStyleBeads).toEqual([]);
  }, 30_000);

  it("Long range: locks the Main's unwieldy bead and measures at the style's distance", () => {
    const s = stateWith({ main: ["oracle", 3], gnosis: 5, attributes: sniperLong });
    const p = buildAround(s, gameData, { style: "long" })!;
    expect(p.state.build.beads).toContain("long-range-bead");
    expect(p.state.scenario.distance).toBe(STYLE_DISTANCE_M.long);
    expect(p.notes).toEqual([]);
  }, 30_000);

  it("keeps the distance the player set", () => {
    const s = stateWith({ main: ["oracle", 3], gnosis: 5, attributes: sniperLong });
    const withDistance = { ...s, scenario: { ...s.scenario, distance: 30 } };
    const p = buildAround(withDistance, gameData, { style: "long" })!;
    expect(p.state.scenario.distance).toBe(30);
  }, 30_000);

  it("Hit and run: the style's beads come first and a bead with no slot left is named", () => {
    const s = stateWith({
      main: ["oracle", 3], gnosis: 1, beads: ["sprint-bead"], attributes: { Flesh: 20, Blood: 40, Arsenal: 40 },
    });
    expect(gameData.gnosis.find((g) => g.level === 1)!.rosarySlots).toBe(2);
    const p = buildAround(s, gameData, { style: "hitAndRun" })!;
    expect(p.state.build.beads.slice(0, 2)).toEqual(["long-range-bead", "dash-stamina-bead"]);
    expect(p.placedStyleBeads).toEqual(["long-range-bead", "dash-stamina-bead"]);
    expect(p.notes).toContain("No rosary slot left for Sprint Bead.");
    // The player's own bead has no slot, and stays on the list after the builder's beads.
    expect(p.state.build.beads.at(-1)).toBe("sprint-bead");
  }, 30_000);

  it("says which bead's requirements the attributes do not meet, and still proposes a build", () => {
    const p = buildAround(stateWith({ main: ["oracle", 3], gnosis: 5 }), gameData, { style: "long" });
    expect(p).not.toBeNull();
    expect(p!.notes).toContain("Long Range Bead needs Blood 20 and Arsenal 40.");
    expect(p!.state.build.beads).not.toContain("long-range-bead");
    expect(p!.placedStyleBeads).toEqual([]);
  }, 30_000);

  it("counts the requirements as met when the scenario ignores attributes", () => {
    const s = stateWith({ main: ["oracle", 3], gnosis: 5 });
    const p = buildAround({ ...s, scenario: { ...s.scenario, ignoreAttributes: true } }, gameData, { style: "long" })!;
    expect(p.state.build.beads).toContain("long-range-bead");
    expect(p.notes).toEqual([]);
  }, 30_000);

  it("Hit and run: replaces a ring that is not a dash ring with the best dash ring", () => {
    const attributes = { Flesh: 20, Blood: 40, Arsenal: 40 };
    const s = stateWith({ main: ["oracle", 3], gnosis: 5, ring: ["static-ring", 3], attributes });
    expect(DASH_RINGS).not.toContain("static-ring");
    const p = buildAround(s, gameData, { style: "hitAndRun" })!;
    const ring = p.state.build.ring!.slug;
    expect(DASH_RINGS).toContain(ring);
    const scoreWith = (slug: string) => metrics({
      ...p.state, build: { ...p.state.build, ring: { slug, mysterium: p.state.build.ring!.mysterium } },
    });
    for (const other of DASH_RINGS) expect(lexicographicallyAtLeast(scoreWith(ring), scoreWith(other))).toBe(true);
  }, 30_000);

  it("Hit and run: keeps a dash ring the player has", () => {
    const attributes = { Flesh: 20, Blood: 40, Arsenal: 40 };
    const s = stateWith({ main: ["oracle", 3], gnosis: 5, ring: ["ring-of-wings", 1], attributes });
    expect(buildAround(s, gameData, { style: "hitAndRun" })!.state.build.ring).toEqual({ slug: "ring-of-wings", mysterium: 1 });
  }, 30_000);

  it("Hit and run: leaves out a style bead that finds no rosary slot, and says so", () => {
    expect(gameData.gnosis.find((g) => g.level === 0)!.rosarySlots).toBe(1);
    const s = stateWith({ main: ["oracle", 3], gnosis: 0, attributes: { Flesh: 20, Blood: 40, Arsenal: 40 } });
    const p = buildAround(s, gameData, { style: "hitAndRun" })!;
    expect(p.state.build.beads).toContain("long-range-bead");
    expect(p.state.build.beads).not.toContain("dash-stamina-bead");
    expect(p.notes).toContain("No rosary slot left for Dash Stamina Bead.");
    expect(p.placedStyleBeads).toEqual(["long-range-bead"]);
  }, 30_000);

  it("fills an empty Backup only with a weapon that costs no stamina or whose bead the build has", () => {
    // Echo, a Shotgun that costs stamina, has a higher Backup DPS than Hypnosis, which costs none, at full-damage range
    // and at Hit and run's 12 m alike; the Short Range Bead needs Blood 15 and Arsenal 30.
    const pools = { ...defaultPools(gameData), backups: ["echo", "hypnosis"] };
    const s = stateWith({ main: ["midas", 3], gnosis: 5 });
    expect(buildAround(s, gameData, { pools })!.state.build.weapons.backup?.slug).toBe("echo");
    expect(buildAround(s, gameData, { pools, style: "hitAndRun" })!.state.build.weapons.backup?.slug).toBe("hypnosis");
    // With the player's Short Range Bead in the build, Echo may come in, and its bead then counts as placed by the style.
    const withBead = stateWith({ main: ["midas", 3], gnosis: 5, beads: ["short-range-bead"], attributes: { Flesh: 20, Blood: 30, Arsenal: 30 } });
    const p = buildAround(withBead, gameData, { pools, style: "hitAndRun" })!;
    expect(p.state.build.weapons.backup?.slug).toBe("echo");
    expect(p.placedStyleBeads).toEqual(["short-range-bead", "dash-stamina-bead"]);
  }, 60_000);

  it("Hit and run: keeps an in-math dash ring the player has, even one the search would not pick", () => {
    const attributes = { Flesh: 20, Blood: 40, Arsenal: 40 };
    const chosen = buildAround(stateWith({ main: ["oracle", 3], gnosis: 5, attributes }), gameData, { style: "hitAndRun" })!
      .state.build.ring!.slug;
    const own = ["crown-of-fire", "dynamo-ring"].find((slug) => slug !== chosen)!;
    expect(itemMathStatus(gameData, "magicalItem", own)).not.toBe("not-in-math");
    const s = stateWith({ main: ["oracle", 3], gnosis: 5, ring: [own, 1], attributes });
    expect(buildAround(s, gameData, { style: "hitAndRun" })!.state.build.ring).toEqual({ slug: own, mysterium: 1 });
  }, 30_000);
});

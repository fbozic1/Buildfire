import { describe, expect, it } from "vitest";
import { gameData } from "../../../data";
import { evaluateBuild } from "../../../engine";
import { buildAround } from "../../optimizer/builder";
import { rankProphecies } from "../../optimizer/prophecies";
import { stateWith } from "../../optimizer/testStates";
import { metricValues } from "../candidates";
import { DASH, formatDelta, formatDps } from "../format";
import type { PlannerState } from "../state";
import { proposalView } from "./proposalView";

const current = stateWith({ main: ["midas", 3], backup: ["cricket", 3], demonic: "vulture", lightSpell: ["fireballs", 3],
  beads: ["bead-of-cain"], gnosis: 5 });
const proposed = stateWith({ main: ["midas", 3], backup: ["cricket", 3], demonic: "vulture", lightSpell: ["lightning-bolt", 3],
  heavySpell: ["burning-stake", 3], beads: ["acute-ailment-bead"], gnosis: 5 });

function metrics(state: PlannerState): [number, number, number] {
  return metricValues(evaluateBuild(state.build, state.scenario, gameData));
}
const mainDps = (state: PlannerState) => metrics(state)[0];
const rankedForTest = (state: PlannerState) => rankProphecies(state, gameData);

describe("proposalView", () => {
  it("describes a change row by row", () => {
    const view = proposalView(current, { state: proposed, prophecies: [], notes: [] }, gameData);
    const [before, b0, d0] = metrics(current);
    const [after, b1, d1] = metrics(proposed);
    expect(view.kind).toBe("change");
    expect(view.title).toBe("Builder · Midas + Cricket");
    expect(view.summary).toBe(`Main DPS, now ${formatDps(before)} · ${formatDelta(after - before, before)}`);
    expect(view.mainBefore).toBe(before);
    expect(view.mainAfter).toBe(mainDps(proposed));
    expect(view.rows).toEqual([
      { label: "Backup DPS", text: `${formatDps(b0)} → ${formatDps(b1)}` },
      { label: "Demonic", text: `${formatDps(d0)} → ${formatDps(d1)} per load` },
      { label: "Light spell", text: "Fireballs → Lightning Bolt" },
      { label: "Heavy spell", text: "empty → Burning Stake" },
      { label: "Rosary", text: "+ Acute Ailment Bead" },
      { label: "Rosary", text: "− Bead of Cain" },
    ]);
  });
  it("shows the Mysterium when a lower one is replaced", () => {
    const from = stateWith({ main: ["midas", 3], heavySpell: ["burning-stake", 0], gnosis: 5 });
    const to = stateWith({ main: ["midas", 3], heavySpell: ["iron-cross", 3], gnosis: 5 });
    expect(proposalView(from, { state: to, prophecies: [], notes: [] }, gameData).rows)
      .toContainEqual({ label: "Heavy spell", text: "Burning Stake (Mysterium 0) → Iron Cross (Mysterium III)" });
  });
  it("lists the kept items outside the math", () => {
    const s = stateWith({ main: ["midas", 3], beads: ["ailment-immunity-bead"], relic: ["biting-tongue", 0], gnosis: 5 });
    const to = stateWith({ main: ["midas", 3], beads: ["ailment-immunity-bead", "acute-ailment-bead"], relic: ["biting-tongue", 0], gnosis: 5 });
    expect(proposalView(s, { state: to, prophecies: [], notes: [] }, gameData).kept).toBe("Kept: Biting Tongue, Ailment Immunity Bead (not in math).");
  });
  it("is prophecies when only the Prophecies differ", () => {
    const to = { ...current, build: { ...current.build, prophecies: ["prophecy-of-the-bull"] } };
    expect(proposalView(current, { state: to, prophecies: rankedForTest(to), notes: [] }, gameData).kind).toBe("prophecies");
  });
  it("is best below Gnosis IV for gear that is already the best, with the player's two Prophecies", () => {
    // The builder's own build is the best gear for these weapons; the player then adds two Prophecies at Gnosis III.
    const best = buildAround(stateWith({ main: ["midas", 3], backup: ["cricket", 3], demonic: "vulture", gnosis: 3 }), gameData)!.state;
    const s: PlannerState = { ...best, build: { ...best.build, prophecies: ["prophecy-of-the-bull", "prophecy-of-fire"] } };
    expect(proposalView(s, buildAround(s, gameData)!, gameData).kind).toBe("best");
  }, 30_000);
  it("is best when nothing differs, beads compared as a set", () => {
    const ab = stateWith({ main: ["midas", 3], beads: ["acute-ailment-bead", "bead-of-cain"], gnosis: 5 });
    const ba = stateWith({ main: ["midas", 3], beads: ["bead-of-cain", "acute-ailment-bead"], gnosis: 5 });
    expect(proposalView(ab, { state: ba, prophecies: [], notes: [] }, gameData).kind).toBe("best");
  });
  it("titles without a Backup", () => {
    const solo = stateWith({ main: ["midas", 3], gnosis: 5 });
    expect(proposalView(solo, { state: solo, prophecies: [], notes: [] }, gameData).title).toBe("Builder · Midas");
  });
  it("shows a dash for an empty Backup the builder filled", () => {
    const from = stateWith({ main: ["midas", 3], gnosis: 5 });
    const to = stateWith({ main: ["midas", 3], backup: ["cricket", 3], gnosis: 5 });
    const rows = proposalView(from, { state: to, prophecies: [], notes: [] }, gameData).rows;
    expect(rows[0]).toEqual({ label: "Backup", text: "empty → Cricket" });
    expect(rows[1]).toEqual({ label: "Backup DPS", text: `— → ${formatDps(metrics(to)[1])}` });
  });
  it("lists the Prophecies of the proposal, with and without a best Arcanum", () => {
    const to = { ...current, build: { ...current.build, prophecies: ["prophecy-of-the-bull"] } };
    const view = proposalView(current, {
      state: to, notes: [],
      prophecies: [
        { slug: "a", name: "Prophecy A", average: 5, best: { slug: "x", name: "Arcanum X", gain: 9 } },
        { slug: "b", name: "Prophecy B", average: 3, best: null },
      ],
    }, gameData);
    const after = mainDps(to);
    expect(view.rows).toEqual([
      { label: "Prophecy A", text: `${formatDelta(5, after)} on average · best: Arcanum X ${formatDelta(9, after)}` },
      { label: "Prophecy B", text: `${formatDelta(3, after)} on average` },
    ]);
  });
  it("says the Main DPS stays when only the Backup or the Demonic changes (4b N-a)", () => {
    const from = stateWith({ main: ["midas", 3], gnosis: 5 });
    const to = stateWith({ main: ["midas", 3], backup: ["cricket", 3], demonic: "vulture", gnosis: 5 });
    const view = proposalView(from, { state: to, prophecies: [], notes: [] }, gameData);
    expect(view.kind).toBe("change");
    expect(mainDps(to)).toBe(mainDps(from));
    expect(view.summary).toBe(`Main DPS stays at ${formatDps(view.mainAfter)}`);
  });
  it("says under +0.1 % for a Prophecy gain too small to show (4b N-b)", () => {
    const to = { ...current, build: { ...current.build, prophecies: ["prophecy-of-the-bull"] } };
    const after = mainDps(to);
    expect(formatDelta(after * 1e-6, after)).toBe(DASH);
    const view = proposalView(current, {
      state: to, notes: [],
      prophecies: [
        { slug: "a", name: "Prophecy A", average: after * 1e-6, best: { slug: "x", name: "Arcanum X", gain: 9 } },
        { slug: "b", name: "Prophecy B", average: after * 1e-6, best: null },
        { slug: "c", name: "Prophecy C", average: Number.NaN, best: { slug: "x", name: "Arcanum X", gain: 9 } },
      ],
    }, gameData);
    expect(view.rows).toEqual([
      { label: "Prophecy A", text: `under +0.1 % on average · best: Arcanum X ${formatDelta(9, after)}` },
      { label: "Prophecy B", text: "under +0.1 % on average" },
      { label: "Prophecy C", text: `best: Arcanum X ${formatDelta(9, after)}` },
    ]);
  });
  describe("with a playstyle", () => {
    const from = stateWith({ main: ["midas", 3], gnosis: 5 });
    const same = (extra: Partial<PlannerState["scenario"]> = {}): PlannerState => ({ ...from, scenario: { ...from.scenario, ...extra } });
    const view = (to: PlannerState, style: "any" | "hitAndRun", notes: string[] = []) =>
      proposalView(from, { state: to, prophecies: [], notes }, gameData, style);

    it("shows the notes, one row each", () => {
      const note = "Long Range Bead needs Blood 20 and Arsenal 40.";
      expect(view(same({ distance: 25 }), "hitAndRun", [note]).rows).toContainEqual({ label: "Note", text: note });
    });
    it("shows a style line and the stamina of the Main only for a style", () => {
      const oracle = stateWith({ main: ["oracle", 3], gnosis: 5 });
      const styled = proposalView(from, { state: { ...oracle, scenario: { ...oracle.scenario, distance: 12 } }, prophecies: [], notes: [] }, gameData, "hitAndRun").rows;
      expect(styled.find((r) => r.label === "Style")?.text).toMatch(/^Hit and run \u00B7 12\u00A0m/);
      expect(styled.find((r) => r.label === "Main stamina")?.text).toBe("Stamina: 30 per shot, 5 while aiming");
      const plain = view(from, "any").rows;
      expect(plain.some((r) => r.label === "Style" || r.label.endsWith("stamina") || r.label === "Note")).toBe(false);
    });
    it("is a change when the distance differs, with a Distance row (R-T6a)", () => {
      const v = view(same({ distance: 12 }), "hitAndRun");
      expect(v.kind).toBe("change");
      expect(v.rows).toContainEqual({ label: "Distance", text: "full-damage range \u2192 12\u00A0m" });
      const set = proposalView(same({ distance: 7 }), { state: same({ distance: 12 }), prophecies: [], notes: [] }, gameData, "hitAndRun");
      expect(set.rows).toContainEqual({ label: "Distance", text: "7\u00A0m \u2192 12\u00A0m" });
      expect(view(from, "any").kind).toBe("best");
    });
    it("measures the current build in the proposal's scenario (R-T6b)", () => {
      const to = same({ distance: 12 });
      expect(view(to, "hitAndRun").mainBefore).toBe(mainDps(to));
      const own = proposalView(same({ distance: 30 }), { state: same({ distance: 30 }), prophecies: [], notes: [] }, gameData);
      expect(own.mainBefore).toBe(mainDps(same({ distance: 30 })));
    });
    it("keeps only what the proposal keeps (R-T6c)", () => {
      const cur = stateWith({ main: ["midas", 3], beads: ["ailment-immunity-bead"], relic: ["biting-tongue", 0], gnosis: 5 });
      const to = stateWith({ main: ["midas", 3], beads: ["acute-ailment-bead"], relic: ["biting-tongue", 0], gnosis: 5 });
      expect(proposalView(cur, { state: to, prophecies: [], notes: [] }, gameData).kept).toBe("Kept: Biting Tongue (not in math).");
      const swapped = stateWith({ main: ["midas", 3], beads: ["ailment-immunity-bead"], fetish: ["eye-of-the-madwoman", 3], gnosis: 5 });
      expect(proposalView(cur, { state: swapped, prophecies: [], notes: [] }, gameData).kept).toBe("Kept: Ailment Immunity Bead (not in math).");
    });
  });
});

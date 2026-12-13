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
});

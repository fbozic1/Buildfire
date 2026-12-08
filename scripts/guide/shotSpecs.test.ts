import { describe, expect, it } from "vitest";
import { gameData, versionChanges } from "../../src/data";
import { CURRENT_GAME_VERSION } from "../../src/data/version";
import { MARKER_COUNTS, SHOT_IDS } from "../../src/features/guide/manifest";
import { decodeLink, encodeLink } from "../../src/features/planner/link";
import { GUIDE_OLD_VERSION, oldVersionPayload, SHOT_SPECS, startLinkProblems, startState } from "./shotSpecs";

describe("SHOT_SPECS", () => {
  it("covers every shot once, in the page's order", () => {
    expect(SHOT_SPECS.map((s) => s.id)).toEqual([...SHOT_IDS]);
  });
  it("numbers the markers 1..n as the page lists them", () => {
    for (const spec of SHOT_SPECS) {
      expect(spec.markers.map((m) => m.n), spec.id).toEqual(Array.from({ length: MARKER_COUNTS[spec.id] }, (_, i) => i + 1));
    }
  });
  it("captures the bar on a phone only and everything else in both sizes", () => {
    for (const spec of SHOT_SPECS) expect(spec.variants, spec.id).toEqual(spec.id === "bar" ? ["phone"] : ["desktop", "phone"]);
  });
  it("starts from the example build", () => {
    const { build } = startState();
    expect(build.gnosis).toBe(5);
    expect(build.weapons).toEqual({ main: { slug: "midas", mysterium: 3 }, backup: { slug: "cricket", mysterium: 3 }, demonic: "vulture" });
  });
  it("re-stamps a link with the older version and keeps its build", () => {
    const full = encodeLink(startState(), CURRENT_GAME_VERSION);
    const opts = { version: CURRENT_GAME_VERSION, changes: versionChanges };
    const old = decodeLink(oldVersionPayload(full), gameData, opts);
    expect(old.state).toEqual(decodeLink(full, gameData, opts).state);
    expect(old.notes[0]?.text).toContain(`v${GUIDE_OLD_VERSION}`);
  });
  it("the example build opens without notes", () => {
    expect(startLinkProblems(encodeLink(startState(), CURRENT_GAME_VERSION))).toEqual([]);
  });
  it("names a weapon of the example build that the data no longer has", () => {
    const state = startState();
    const weapons = { ...state.build.weapons, backup: { slug: "no-such-weapon", mysterium: 3 as const } };
    const problems = startLinkProblems(encodeLink({ ...state, build: { ...state.build, weapons } }, CURRENT_GAME_VERSION));
    expect(problems.length).toBeGreaterThan(0);
    expect(problems.join(" ")).toContain("no-such-weapon");
  });
});

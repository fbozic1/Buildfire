import { describe, expect, it } from "vitest";
import { gameData } from "../../data";
import { initialPlannerState, withPick } from "../planner/state";
import { buildAround } from "./builder";
import { handleRequest } from "./handle";
import { defaultTormentSettings } from "./model";
import { searchTorment } from "./search";
import { betterSwaps } from "./swaps";
import { stateWith } from "./testStates";

describe("handleRequest", () => {
  it("answers a swaps request with betterSwaps", () => {
    const state = withPick(initialPlannerState(), { kind: "weapon", role: "main" }, "midas");
    const swaps = betterSwaps(state, gameData);
    expect(swaps.length).toBeGreaterThan(0);
    expect(handleRequest({ kind: "swaps", state }, gameData)).toEqual({ kind: "swaps", swaps });
  });

  it("answers a build request with the builder's proposal", () => {
    const s = stateWith({ main: ["midas", 3], gnosis: 5 });
    expect(handleRequest({ kind: "build", state: s, style: "any" }, gameData)).toEqual({ kind: "build", proposal: buildAround(s, gameData) });
  });

  it("passes the playstyle of a build request to the builder", () => {
    const s = stateWith({ main: ["oracle", 3], gnosis: 5, attributes: { Blood: 20, Arsenal: 40 } });
    expect(handleRequest({ kind: "build", state: s, style: "long" }, gameData))
      .toEqual({ kind: "build", proposal: buildAround(s, gameData, { style: "long" }) });
  }, 30_000);

  it("answers a torment request with searchTorment", () => {
    const settings = { ...defaultTormentSettings("iv", gameData), target: "boss" as const };
    const builds = searchTorment(settings, gameData);
    expect(builds).toHaveLength(3);
    expect(handleRequest({ kind: "torment", settings }, gameData)).toEqual({ kind: "torment", builds });
  }, 30_000);
});

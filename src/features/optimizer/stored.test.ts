import { describe, expect, it } from "vitest";
import { evaluateBuild } from "../../engine";
import type { TormentId } from "../../engine";
import { gameData } from "../../data";
import { CURRENT_GAME_VERSION } from "../../data/version";
import { DASH_RINGS, defaultTormentStyle, mainAllowed, styleBeads } from "./styles";
import { defaultTormentSettings, defaultWeakSpot, toPlannerState, tormentKeys, tormentScore } from "./model";
import type { TormentTarget } from "./model";
import { storedTormentBuilds, storedTormentFile } from "./stored";

const TORMENTS: TormentId[] = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii"];
const TARGETS: TormentTarget[] = ["crowd", "boss"];

describe("stored Torment builds", () => {
  it("loads a file that passes the schema", () => {
    expect(Object.keys(storedTormentFile.torments)).toEqual(TORMENTS);
  });

  it("is for the current game version and default weak spot", () => {
    expect(storedTormentFile.gameVersion).toBe(CURRENT_GAME_VERSION);
    expect(storedTormentFile.weakSpot).toBe(defaultWeakSpot(gameData));
  });

  it.each(TORMENTS)("has three builds with different Mains for %s, crowd and boss", (torment) => {
    for (const target of TARGETS) {
      const builds = storedTormentBuilds(torment, target);
      expect(builds).toHaveLength(3);
      expect(new Set(builds?.map((b) => b.pick.main)).size).toBe(3);
    }
  });

  it("is fresh: every score matches a re-evaluation", () => {
    for (const torment of TORMENTS) {
      for (const target of TARGETS) {
        const settings = { ...defaultTormentSettings(torment, gameData), target };
        const keys = tormentKeys(settings, gameData);
        for (const b of storedTormentBuilds(torment, target) ?? []) {
          const state = toPlannerState(b.pick, settings, gameData);
          const fresh = tormentScore(evaluateBuild(state.build, state.scenario, gameData), keys);
          if (Math.abs(fresh - b.score) > 1e-9 * Math.max(1, Math.abs(fresh))) {
            throw new Error("Stored Torment builds are stale: run npm run data:torments");
          }
          expect(b.score).toBeCloseTo(fresh, 9);
        }
      }
    }
  });

  it("follows each Torment's default style", () => {
    for (const torment of TORMENTS) {
      const style = defaultTormentStyle(torment, []);
      for (const target of TARGETS) {
        for (const { pick } of storedTormentBuilds(torment, target) ?? []) {
          expect(mainAllowed(style, pick.main, gameData)).toBe(true);
          expect(pick.beads).toEqual(expect.arrayContaining(styleBeads(style, [pick.main, pick.backup], gameData)));
          if (["iv", "v", "viii"].includes(torment)) expect(pick.beads).toContain("ailment-immunity-bead");
          if (style === "hitAndRun") expect(DASH_RINGS).toContain(pick.ring);
        }
      }
    }
  });

  it("has none for alpha", () => expect(storedTormentBuilds("alpha", "crowd")).toBeNull());
});

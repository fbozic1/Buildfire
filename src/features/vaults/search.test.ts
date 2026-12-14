import { beforeAll, describe, expect, it } from "vitest";
import { gameData } from "../../data";
import { rankProphecies } from "../optimizer/prophecies";
import { defaultPools, type SearchPools } from "../optimizer/search";
import { mainAllowed, styleBeads } from "../optimizer/styles";
import { findVault, vaultEvaluate, vaultScore, vaultState, type VaultBuild } from "./model";
import { searchVault } from "./search";

const MAINS = ["fatum", "midas", "hangfire", "cricket", "oracle", "hailstorm"];
const all = defaultPools(gameData);
const firstTwo = (slugs: readonly string[]) => slugs.slice(0, 2);
/**
 * Narrowed pools, so the tests stay fast: Hit and run allows the first four Mains, Long range the last two; Hit and
 * run's rings come from styleRules anyway.
 */
const pools: SearchPools = {
  ...all,
  mains: MAINS,
  backups: [...MAINS],
  lightSpells: firstTwo(all.lightSpells),
  heavySpells: firstTwo(all.heavySpells),
  relics: firstTwo(all.relics),
  fetishes: firstTwo(all.fetishes),
  rings: firstTwo(all.rings),
  beads: ["dash-stamina-bead", "acute-ailment-bead", "ailment-power-bead-i", "long-range-bead"],
};
const outskirts = findVault("outskirts", gameData)!;
const island = findVault("island-of-the-damned", gameData)!;

describe("searchVault", () => {
  let outskirtsHitAndRun: VaultBuild[] = [];
  let islandHitAndRun: VaultBuild[] = [];
  let outskirtsLong: VaultBuild[] = [];
  beforeAll(() => {
    outskirtsHitAndRun = searchVault(outskirts, "hitAndRun", gameData, { pools });
    islandHitAndRun = searchVault(island, "hitAndRun", gameData, { pools });
    outskirtsLong = searchVault(outskirts, "long", gameData, { pools });
  }, 120_000);

  it("returns three builds with different Mains, best first, scored by the vault", () => {
    expect(outskirtsHitAndRun).toHaveLength(3);
    expect(new Set(outskirtsHitAndRun.map((b) => b.pick.main)).size).toBe(3);
    const scores = outskirtsHitAndRun.map((b) => b.score);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
    expect(scores[2]).toBeGreaterThan(0);
    for (const { pick, score } of outskirtsHitAndRun) {
      const s = vaultState(pick, outskirts, "hitAndRun", gameData);
      expect(score).toBeCloseTo(vaultScore(s.build, s.scenario, outskirts, gameData), 9);
    }
  });

  it("fits the rosary and the Prophecy slots of Gnosis I", () => {
    expect(island.gnosis).toBe(1);
    expect(islandHitAndRun).toHaveLength(3);
    // Psychopomp locks its Short Range Bead besides the Dash Stamina Bead, so the locked beads take both slots.
    const both = searchVault(island, "hitAndRun", gameData, { pools: { ...pools, mains: ["psychopomp"] } });
    expect(both).toHaveLength(1);
    for (const { pick, prophecies } of [...islandHitAndRun, ...both]) {
      const { beads } = vaultState(pick, island, "hitAndRun", gameData).build;
      expect(beads.length).toBeLessThanOrEqual(2);
      expect(beads).toContain("dash-stamina-bead");
      expect(prophecies).toEqual([]);
    }
    expect(both[0]!.pick.beads).toContain("short-range-bead");
  });

  it("ranks up to three Prophecies at Gnosis IV", () => {
    expect(outskirts.gnosis).toBe(4);
    const known = new Set(gameData.prophecies.map((p) => p.slug));
    for (const { pick, prophecies } of outskirtsHitAndRun) {
      expect(prophecies.length).toBeGreaterThan(0);
      expect(prophecies.length).toBeLessThanOrEqual(3);
      for (const slug of prophecies) expect(known.has(slug)).toBe(true);
      const state = vaultState(pick, outskirts, "hitAndRun", gameData);
      expect(prophecies).toEqual(rankProphecies(state, gameData, vaultEvaluate(outskirts)).map((c) => c.slug));
    }
  });

  it("follows the style rules", () => {
    expect(outskirtsLong).toHaveLength(2);
    for (const { pick } of outskirtsLong) {
      expect(mainAllowed("long", pick.main, gameData)).toBe(true);
      for (const bead of styleBeads("long", [pick.main, pick.backup], gameData)) expect(pick.beads).toContain(bead);
    }
  });
});

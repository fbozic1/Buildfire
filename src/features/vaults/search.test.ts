import { beforeAll, describe, expect, it } from "vitest";
import { gameData } from "../../data";
import { rankProphecies } from "../optimizer/prophecies";
import { defaultPools, type SearchPools } from "../optimizer/search";
import { DASH_RINGS, mainAllowed, styleBeads, unwieldyBead } from "../optimizer/styles";
import { findVault, vaultEvaluate, vaultScore, vaultState, type VaultBuild } from "./model";
import { searchVault, unlockedBy, unlockedPools } from "./search";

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
const scarletCoast = findVault("scarlet-coast", gameData)!;
const slugsOf = ({ beads, ...rest }: VaultBuild["pick"]) =>
  [...Object.values(rest), ...beads].filter((slug): slug is string => slug !== null);

describe("unlockedBy", () => {
  it("leaves out the vault's own rewards", () => {
    const velmorne = findVault("velmorne", gameData)!;
    const irongate = findVault("irongate-castle", gameData)!;
    expect(unlockedBy("blessed-fire-bead", velmorne, gameData)).toBe(false);
    expect(unlockedBy("blessed-fire-bead", irongate, gameData)).toBe(true);
  });
});

describe("unlockedPools", () => {
  it("keeps only items unlocked by the vault's Gnosis", () => {
    const unlocked = unlockedPools(all, 1, gameData);
    const every = Object.values(unlocked).flat();
    for (const slug of ["soul-eater", "tempest", "vulture", "midas"]) expect(every).not.toContain(slug);
    for (const slug of ["hangfire", "angelus"]) expect(every).toContain(slug);
    for (const key of Object.keys(all) as (keyof SearchPools)[]) {
      for (const slug of unlocked[key]) expect(all[key]).toContain(slug);
    }
    // A slug with no unlock data stays.
    const unlisted = all.beads.find((slug) => !gameData.unlocks.some((u) => u.slug === slug))!;
    expect(unlocked.beads).toContain(unlisted);
  });
});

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
    // Of the narrowed Hit and run Mains only Hangfire unlocks by Gnosis I.
    expect(islandHitAndRun.map((b) => b.pick.main)).toEqual(["hangfire"]);
    for (const { pick, prophecies } of islandHitAndRun) {
      const { beads } = vaultState(pick, island, "hitAndRun", gameData).build;
      expect(beads.length).toBeLessThanOrEqual(2);
      expect(beads).toContain("dash-stamina-bead");
      expect(prophecies).toEqual([]);
    }
  });

  it("builds Island of the Damned from Gnosis I items only", () => {
    expect(pools.demonics).toEqual(expect.arrayContaining(["soul-eater", "tempest"]));
    // No Demonic and no dash ring of the pools is available at Gnosis I, so the builds have none.
    expect(pools.demonics.filter((slug) => unlockedBy(slug, island, gameData))).toEqual([]);
    expect(DASH_RINGS.filter((slug) => unlockedBy(slug, island, gameData))).toEqual([]);
    expect(islandHitAndRun.length).toBeGreaterThan(0);
    for (const { pick } of islandHitAndRun) {
      for (const slug of slugsOf(pick)) expect(unlockedBy(slug, island, gameData), slug).toBe(true);
      expect(pick.demonic).toBeNull();
      expect(pick.ring).toBeNull();
    }
  });

  it("leaves out a Main whose stamina bead is not unlocked yet", () => {
    expect(unlockedBy("psychopomp", island, gameData)).toBe(true);
    expect(unwieldyBead("psychopomp", gameData)).toBe("short-range-bead");
    expect(unlockedBy("short-range-bead", island, gameData)).toBe(false);
    const withPsychopomp = { ...pools, mains: [...MAINS, "psychopomp"], backups: [...MAINS, "psychopomp"] };
    const hitAndRun = searchVault(island, "hitAndRun", gameData, { pools: withPsychopomp });
    expect(hitAndRun.length).toBeGreaterThan(0);
    expect(hitAndRun.map((b) => b.pick.main)).not.toContain("psychopomp");
    // No Close range Main of these pools fits Gnosis I, so there is no build.
    expect(searchVault(island, "close", gameData, { pools: withPsychopomp })).toEqual([]);
    // Where its bead is unlocked, Psychopomp stays and locks its Short Range Bead besides the Dash Stamina Bead.
    expect(unlockedBy("short-range-bead", scarletCoast, gameData)).toBe(true);
    const coast = searchVault(scarletCoast, "hitAndRun", gameData, { pools: { ...pools, mains: ["psychopomp"] } });
    expect(coast).toHaveLength(1);
    expect(coast[0]!.pick.beads).toEqual(expect.arrayContaining(["short-range-bead", "dash-stamina-bead"]));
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

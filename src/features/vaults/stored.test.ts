import { describe, expect, it } from "vitest";
import { gameData } from "../../data";
import { CURRENT_GAME_VERSION } from "../../data/version";
import { defaultWeakSpot } from "../optimizer/model";
import { rankProphecies } from "../optimizer/prophecies";
import { defaultPools } from "../optimizer/search";
import { DASH_RINGS, TORMENT_STYLES, mainAllowed, styleBeads, unwieldyBead } from "../optimizer/styles";
import { vaultEvaluate, vaultScore, vaultState } from "./model";
import { storedVaultBuilds, storedVaultFile } from "./stored";

const IDS = gameData.vaults.map((v) => v.id);
const gnosisOf = (level: number) => gameData.gnosis.find((g) => g.level === level);
/** Whether an item unlocks above this Gnosis; an item with no unlock data counts as available. */
const lockedAbove = (slug: string, gnosis: number) => (gameData.unlocks.find((u) => u.slug === slug)?.gnosis ?? 0) > gnosis;

describe("stored vault builds", () => {
  it("loads a file that passes the schema, for every vault", () => {
    expect(Object.keys(storedVaultFile.vaults)).toEqual(IDS);
  });

  it("is for the current game version and default weak spot", () => {
    expect(storedVaultFile.gameVersion).toBe(CURRENT_GAME_VERSION);
    expect(storedVaultFile.weakSpot).toBe(defaultWeakSpot(gameData));
  });

  it("has zero to three builds with different Mains for every vault and style", () => {
    for (const vault of gameData.vaults) {
      for (const style of TORMENT_STYLES) {
        const builds = storedVaultBuilds(vault.id, style)!;
        // A Main passes when the style allows it and it is unlocked, and so is its stamina bead if it needs one.
        const passing = defaultPools(gameData).mains.filter((main) => {
          const bead = unwieldyBead(main, gameData);
          return mainAllowed(style, main, gameData) && !lockedAbove(main, vault.gnosis)
            && (bead === null || !lockedAbove(bead, vault.gnosis));
        });
        // So none only when no Main passes.
        expect(builds, `${vault.id} ${style}`).toHaveLength(Math.min(3, passing.length));
        expect(new Set(builds.map((b) => b.pick.main)).size).toBe(builds.length);
      }
    }
  });

  it("uses only items unlocked by each vault's Gnosis", () => {
    for (const vault of gameData.vaults) {
      for (const style of TORMENT_STYLES) {
        for (const { pick: { beads, ...rest } } of storedVaultBuilds(vault.id, style) ?? []) {
          for (const slug of [...Object.values(rest), ...beads]) {
            if (slug !== null) expect(lockedAbove(slug, vault.gnosis), `${vault.id} ${style}: ${slug}`).toBe(false);
          }
        }
      }
    }
  });

  it("is fresh: every score matches a re-evaluation", () => {
    for (const vault of gameData.vaults) {
      for (const style of TORMENT_STYLES) {
        for (const b of storedVaultBuilds(vault.id, style) ?? []) {
          const state = vaultState(b.pick, vault, style, gameData);
          const fresh = vaultScore(state.build, state.scenario, vault, gameData);
          if (Math.abs(fresh - b.score) > 1e-9 * Math.max(1, Math.abs(fresh))) {
            throw new Error("Stored vault builds are stale: run npm run data:vaults");
          }
          expect(b.score).toBeCloseTo(fresh, 9);
        }
      }
    }
  });

  it("keeps the stored Prophecies fresh", () => {
    for (const vault of gameData.vaults) {
      for (const style of TORMENT_STYLES) {
        for (const b of storedVaultBuilds(vault.id, style) ?? []) {
          const state = vaultState(b.pick, vault, style, gameData);
          const fresh = rankProphecies(state, gameData, vaultEvaluate(vault)).map((c) => c.slug);
          if (fresh.length !== b.prophecies.length || fresh.some((slug, i) => slug !== b.prophecies[i])) {
            throw new Error("Stored vault builds are stale: run npm run data:vaults");
          }
          expect(b.prophecies).toEqual(fresh);
        }
      }
    }
  });

  it("fits the vault's Gnosis", () => {
    const bead = new Set(gameData.beads.map((x) => x.slug));
    const prophecy = new Set(gameData.prophecies.map((x) => x.slug));
    for (const vault of gameData.vaults) {
      const slots = gnosisOf(vault.gnosis);
      for (const style of TORMENT_STYLES) {
        for (const b of storedVaultBuilds(vault.id, style) ?? []) {
          const beads = vaultState(b.pick, vault, style, gameData).build.beads;
          expect(beads.length).toBeLessThanOrEqual(slots?.rosarySlots ?? 0);
          expect(b.prophecies.length).toBeLessThanOrEqual(slots?.prophecySlots ?? 0);
          for (const s of beads) expect(bead.has(s)).toBe(true);
          for (const s of b.prophecies) expect(prophecy.has(s)).toBe(true);
        }
      }
    }
  });

  it("follows each style's rules", () => {
    for (const vault of gameData.vaults) {
      // Without a dash ring unlocked by the vault's Gnosis, a Hit and run build has no ring.
      const dashRing = DASH_RINGS.some((slug) => !lockedAbove(slug, vault.gnosis));
      for (const style of TORMENT_STYLES) {
        for (const { pick } of storedVaultBuilds(vault.id, style) ?? []) {
          expect(mainAllowed(style, pick.main, gameData)).toBe(true);
          expect(pick.beads).toEqual(expect.arrayContaining(styleBeads(style, [pick.main, pick.backup], gameData)));
          if (style === "hitAndRun" && dashRing) expect(DASH_RINGS).toContain(pick.ring);
          if (style === "hitAndRun" && !dashRing) expect(pick.ring).toBeNull();
        }
      }
    }
  });

  it("has none for an unknown vault", () => expect(storedVaultBuilds("nowhere", "long")).toBeNull());
});

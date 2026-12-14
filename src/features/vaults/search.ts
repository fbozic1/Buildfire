import type { GameData, Vault } from "../../data/schema";
import { GEAR_SLOTS, defaultPools, searchBuilds, styleRules, type SearchPools, type SearchSpec } from "../optimizer/search";
import { rankProphecies } from "../optimizer/prophecies";
import { unwieldyBead, type TormentStyle } from "../optimizer/styles";
import { vaultEvaluate, vaultScore, vaultState, type VaultBuild } from "./model";

// The Witch Vault build search (design 5.3): the Torment search's three Mains and style rules, with the vault's state
// (its Gnosis, the Crowd target at the style's distance, no Torment) and its score, the mean Main sustained DPS over the
// vault's enemies. Nothing is locked besides the style's rules: vaults advise no beads. Only items unlocked by the
// vault's Gnosis take part (design 10), and none of the vault's own rewards, which a player has only after clearing it.

const unlockOf = (slug: string, data: GameData) => data.unlocks.find((u) => u.slug === slug);

/**
 * Whether an item is available in this vault: it has no unlock data, which counts as available, or it unlocks by the
 * vault's Gnosis and is not one of the vault's own rewards.
 */
export function unlockedBy(slug: string, vault: Vault, data: GameData): boolean {
  const unlock = unlockOf(slug, data);
  return unlock === undefined || (unlock.gnosis <= vault.gnosis && unlock.vault !== vault.id);
}

/** The pools with only the slugs that `keep` accepts. */
function filterPools(pools: SearchPools, keep: (slug: string) => boolean): SearchPools {
  const only = (slugs: readonly string[]) => slugs.filter(keep);
  return {
    mains: only(pools.mains), backups: only(pools.backups), demonics: only(pools.demonics), beads: only(pools.beads),
    lightSpells: only(pools.lightSpells), heavySpells: only(pools.heavySpells),
    relics: only(pools.relics), fetishes: only(pools.fetishes), rings: only(pools.rings),
  };
}

/** The pools without the items that unlock above this Gnosis; items with no unlock data stay. */
export function unlockedPools(pools: SearchPools, gnosis: number, data: GameData): SearchPools {
  return filterPools(pools, (slug) => (unlockOf(slug, data)?.gnosis ?? 0) <= gnosis);
}

/**
 * Up to three builds with different Mains, best first, each with its vault score and its Prophecies, best first. None
 * when no Main suits the style at the vault's Gnosis: a Main whose stamina bead unlocks later, or is the vault's own
 * reward, is left out, since the style's rules lock that bead.
 */
export function searchVault(vault: Vault, style: TormentStyle, data: GameData, options: { pools?: SearchPools } = {}): VaultBuild[] {
  const evaluate = vaultEvaluate(vault);
  // After the style's rules, which put the dash rings in for Hit and run.
  const rules = styleRules(style, options.pools ?? defaultPools(data), data);
  const unlocked = filterPools(rules.pools, (slug) => unlockedBy(slug, vault, data));
  const pools: SearchPools = {
    ...unlocked,
    mains: unlocked.mains.filter((slug) => {
      const bead = unwieldyBead(slug, data);
      return bead === null || unlockedBy(bead, vault, data);
    }),
  };
  const spec: SearchSpec = {
    data,
    evaluate,
    pools,
    stateOf: (pick) => vaultState(pick, vault, style, data),
    scoreOf: (r) => [r.main?.sustainedDps ?? 0],
    locked: rules.locked,
    rosarySlots: data.gnosis.find((g) => g.level === vault.gnosis)?.rosarySlots ?? 1,
    gearSlots: GEAR_SLOTS,
  };
  return searchBuilds(spec, style).map(({ pick }) => {
    const state = vaultState(pick, vault, style, data);
    return {
      pick,
      score: vaultScore(state.build, state.scenario, vault, data),
      prophecies: rankProphecies(state, data, evaluate).map((c) => c.slug),
    };
  });
}

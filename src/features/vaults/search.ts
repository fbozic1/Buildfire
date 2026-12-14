import type { GameData, Vault } from "../../data/schema";
import { GEAR_SLOTS, defaultPools, searchBuilds, styleRules, type SearchPools, type SearchSpec } from "../optimizer/search";
import { rankProphecies } from "../optimizer/prophecies";
import type { TormentStyle } from "../optimizer/styles";
import { vaultEvaluate, vaultScore, vaultState, type VaultBuild } from "./model";

// The Witch Vault build search (design 5.3): the Torment search's three Mains and style rules, with the vault's state
// (its Gnosis, the Crowd target at the style's distance, no Torment) and its score, the mean Main sustained DPS over the
// vault's enemies. Nothing is locked besides the style's rules: vaults advise no beads.

/** Up to three builds with different Mains, best first, each with its vault score and its Prophecies, best first. */
export function searchVault(vault: Vault, style: TormentStyle, data: GameData, options: { pools?: SearchPools } = {}): VaultBuild[] {
  const evaluate = vaultEvaluate(vault);
  const { pools, locked } = styleRules(style, options.pools ?? defaultPools(data), data);
  const spec: SearchSpec = {
    data,
    evaluate,
    pools,
    stateOf: (pick) => vaultState(pick, vault, style, data),
    scoreOf: (r) => [r.main?.sustainedDps ?? 0],
    locked,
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

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gameData } from "../../src/data";
import { CURRENT_GAME_VERSION } from "../../src/data/version";
import { defaultWeakSpot } from "../../src/features/optimizer/model";
import { TORMENT_STYLES } from "../../src/features/optimizer/styles";
import { searchVault } from "../../src/features/vaults/search";
import type { VaultBuild } from "../../src/features/vaults/model";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "../../src/data", CURRENT_GAME_VERSION, "vault-builds.json");

function main(): void {
  const vaults: Record<string, Record<string, VaultBuild[]>> = {};
  for (const vault of gameData.vaults) {
    const entry: Record<string, VaultBuild[]> = {};
    for (const style of TORMENT_STYLES) {
      const t0 = performance.now();
      const builds = searchVault(vault, style, gameData);
      const ms = Math.round(performance.now() - t0);
      console.log(`${vault.id} ${style}: ${builds.length} builds, ${ms} ms`);
      // Fewer than three, or none, when few Mains suit the style at the vault's Gnosis (design 10).
      if (builds.length > 3) throw new Error(`Vault ${vault.id} ${style}: expected at most 3 builds, got ${builds.length}`);
      entry[style] = builds;
    }
    vaults[vault.id] = entry;
  }
  const file = { gameVersion: CURRENT_GAME_VERSION, weakSpot: defaultWeakSpot(gameData), vaults };
  writeFileSync(OUT, JSON.stringify(file, null, 2) + "\n", "utf8");
  console.log(`Wrote ${OUT}`);
}

try {
  main();
} catch (error) {
  console.error(error);
  process.exit(1);
}

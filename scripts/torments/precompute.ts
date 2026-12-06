import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gameData } from "../../src/data";
import { CURRENT_GAME_VERSION } from "../../src/data/version";
import { defaultTormentSettings, defaultWeakSpot } from "../../src/features/optimizer/model";
import type { TormentBuild, TormentTarget } from "../../src/features/optimizer/model";
import { searchTorment } from "../../src/features/optimizer/search";

const TORMENTS = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii"] as const;
const TARGETS: TormentTarget[] = ["crowd", "boss"];
const OUT = join(dirname(fileURLToPath(import.meta.url)), "../../src/data", CURRENT_GAME_VERSION, "torment-builds.json");

function main(): void {
  const torments: Record<string, Record<string, TormentBuild[]>> = {};
  for (const torment of TORMENTS) {
    const entry: Record<string, TormentBuild[]> = {};
    for (const target of TARGETS) {
      const settings = { ...defaultTormentSettings(torment, gameData), target };
      const t0 = performance.now();
      const builds = searchTorment(settings, gameData);
      const ms = Math.round(performance.now() - t0);
      console.log(`${torment.toUpperCase()} ${target}: ${ms} ms`);
      if (builds.length !== 3) throw new Error(`Torment ${torment} ${target}: expected 3 builds, got ${builds.length}`);
      entry[target] = builds;
    }
    torments[torment] = entry;
  }
  const file = { gameVersion: CURRENT_GAME_VERSION, weakSpot: defaultWeakSpot(gameData), torments };
  writeFileSync(OUT, JSON.stringify(file, null, 2) + "\n", "utf8");
  console.log(`Wrote ${OUT}`);
}

try {
  main();
} catch (error) {
  console.error(error);
  process.exit(1);
}

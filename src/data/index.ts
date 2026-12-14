import { z } from "zod";
import { resolveGameRefs } from "./game-refs";
import { GameDataSchema, GameValuesSchema, VersionChangeSchema, type GameData, type VersionChange } from "./schema";
import versionChangeList from "./version-changes.json";
import meta from "./0.9.6/meta.json";
import weapons from "./0.9.6/weapons.json";
import beads from "./0.9.6/beads.json";
import arcana from "./0.9.6/arcana.json";
import spells from "./0.9.6/spells.json";
import magicalItems from "./0.9.6/magical-items.json";
import melee from "./0.9.6/melee.json";
import enemies from "./0.9.6/enemies.json";
import incense from "./0.9.6/incense.json";
import prophecies from "./0.9.6/prophecies.json";
import omens from "./0.9.6/omens.json";
import gnosis from "./0.9.6/curated/gnosis.json";
import torments from "./0.9.6/curated/torments.json";
import vaults from "./0.9.6/curated/vaults.json";
import unlocks from "./0.9.6/curated/unlocks.json";
import assumptions from "./0.9.6/curated/assumptions.json";
import elements from "./0.9.6/curated/elements.json";
import weaponOverrides from "./0.9.6/curated/weapon-overrides.json";
import effects from "./0.9.6/curated/effects.json";
import gameMeta from "./0.9.6/game/meta.json";
import gameWeapons from "./0.9.6/game/weapons.json";
import gameEnemies from "./0.9.6/game/enemies.json";
import gameStats from "./0.9.6/game/stats.json";
import gameStatuses from "./0.9.6/game/statuses.json";
import gameTorments from "./0.9.6/game/torments.json";
import gameValues from "./0.9.6/game/values.json";

const values = GameValuesSchema.parse(gameValues);

export const gameData: GameData = GameDataSchema.parse({
  meta, weapons, beads, arcana, spells, magicalItems, melee, enemies, incense, prophecies, omens, gnosis, torments,
  vaults, unlocks, assumptions, elements, weaponOverrides, effects: resolveGameRefs(effects, values),
  game: {
    meta: gameMeta, weapons: gameWeapons, enemies: gameEnemies, stats: gameStats, statuses: gameStatuses,
    torments: gameTorments, values,
  },
});

/** The items changed in each game version, for links built for an older version. */
export const versionChanges: VersionChange[] = z.array(VersionChangeSchema).parse(versionChangeList);

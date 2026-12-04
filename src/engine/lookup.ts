import type {
  Arcanum, Bead, Enemy, EffectEntry, GameData, GameEnemy, GameWeapon, Incense, MagicalItem, MeleeWeapon, Omen,
  Prophecy, Spell, Torment, Weapon, WeaponOverride,
} from "../data/schema";
import type { TormentId } from "./types";

export type DataIndex = {
  weapons: Map<string, Weapon>;
  beads: Map<string, Bead>;
  arcana: Map<string, Arcanum>;
  spells: Map<string, Spell>;
  magicalItems: Map<string, MagicalItem>;
  melee: Map<string, MeleeWeapon>;
  enemies: Map<string, Enemy>;
  incense: Map<string, Incense>;
  prophecies: Map<string, Prophecy>;
  omens: Map<string, Omen>;
  /** Keyed "<kind>:<slug>". */
  effects: Map<string, EffectEntry>;
  overrides: Map<string, WeaponOverride>;
  torments: Map<TormentId, Torment>;
  /** Numbers read from the game files, by slug. */
  gameWeapons: Map<string, GameWeapon>;
  gameEnemies: Map<string, GameEnemy>;
};

const bySlug = <T extends { slug: string }>(items: readonly T[]) => new Map(items.map((i) => [i.slug, i]));

const cache = new WeakMap<GameData, DataIndex>();

export function indexData(data: GameData): DataIndex {
  const cached = cache.get(data);
  if (cached) return cached;
  const index: DataIndex = {
    weapons: bySlug(data.weapons),
    beads: bySlug(data.beads),
    arcana: bySlug(data.arcana),
    spells: bySlug(data.spells),
    magicalItems: bySlug(data.magicalItems),
    melee: bySlug(data.melee),
    enemies: bySlug(data.enemies),
    incense: bySlug(data.incense),
    prophecies: bySlug(data.prophecies),
    omens: bySlug(data.omens),
    effects: new Map(data.effects.map((e) => [`${e.kind}:${e.slug}`, e])),
    overrides: bySlug(data.weaponOverrides),
    torments: new Map(data.torments.map((t) => [t.id, t])),
    gameWeapons: bySlug(data.game.weapons),
    gameEnemies: bySlug(data.game.enemies),
  };
  cache.set(data, index);
  return index;
}

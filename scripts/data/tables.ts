import type { CollectionKey } from "../../src/data/schema";
import {
  normalizeArcanum, normalizeBead, normalizeEnemy, normalizeIncense, normalizeMagicalItem,
  normalizeMelee, normalizeOmen, normalizeProphecy, normalizeSpell, normalizeWeapon,
} from "./normalize";
import type { CargoRow } from "./types";

export type TableSpec = {
  key: CollectionKey;
  table: string;
  file: string;
  fields: readonly string[];
  normalize: (row: CargoRow) => { slug: string };
};

const PAGE = "_pageName=page";

/** The single source of truth: Cargo table → fields → output file → normalizer. */
export const TABLES: readonly TableSpec[] = [
  {
    key: "weapons", table: "Weapons", file: "weapons.json", normalize: normalizeWeapon,
    fields: [PAGE, "name", "description", "rangeCategory", "type", "element1", "element2", "element3", "fireMode", "damage",
      "criticalDamage", "stunPower", "adsRange", "hipfireRange", "rateOfFire", "reloadSpeed", "stability", "mobility",
      "magSize", "ammoReserves"],
  },
  { key: "beads", table: "Beads", file: "beads.json", normalize: normalizeBead, fields: [PAGE, "name", "type", "description", "requirement"] },
  { key: "arcana", table: "Arcana", file: "arcana.json", normalize: normalizeArcanum, fields: [PAGE, "name", "prophecyTypes", "description", "effects"] },
  {
    key: "spells", table: "Spells", file: "spells.json", normalize: normalizeSpell,
    fields: [PAGE, "name", "description", "type", "element1", "element2", "charges", "recharge"],
  },
  {
    key: "magicalItems", table: "MagicalItems", file: "magical-items.json", normalize: normalizeMagicalItem,
    fields: [PAGE, "name", "description", "type", "element"],
  },
  {
    key: "melee", table: "MeleeWeapons", file: "melee.json", normalize: normalizeMelee,
    fields: [PAGE, "name", "description", "specialAttack", "type", "element", "baseDamage", "chargedDamage", "specialDamage"],
  },
  {
    key: "enemies", table: "Enemy", file: "enemies.json", normalize: normalizeEnemy,
    fields: [PAGE, "name", "description", "rank", "gnosis", "health", "damage", "variants", "physicalResistance", "fireResistance",
      "earthResistance", "waterResistance", "airResistance", "stunResistance", "burnResistance", "decayResistance",
      "freezeResistance", "shockResistance", "staggerResistance", "exhaustThreshold", "stunThreshold"],
  },
  {
    key: "incense", table: "Alchemy", file: "incense.json", normalize: normalizeIncense,
    fields: [PAGE, "name", "description", "type", "ingredient1", "amount1", "ingredient2", "amount2"],
  },
  { key: "prophecies", table: "Prophecies", file: "prophecies.json", normalize: normalizeProphecy, fields: [PAGE, "name", "description", "omenName", "arcanaType"] },
  { key: "omens", table: "Omens", file: "omens.json", normalize: normalizeOmen, fields: [PAGE, "name", "effect"] },
];

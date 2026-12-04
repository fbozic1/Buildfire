import { z } from "zod";
import {
  ArcanumSchema, BeadSchema, MagicalItemSchema, MeleeWeaponSchema, SpellSchema, WeaponSchema,
  type Arcanum, type Bead, type Element, type MagicalItem, type MeleeWeapon, type Range, type Spell, type Weapon,
} from "../../src/data/schema";
import { toSlug } from "../../src/data/slug";
import type { CargoRow } from "./types";
import { parseEffectLine, parseRequirements, parseScalesWith, splitLines, wikitextToPlain } from "./wikitext";

// Shared helpers. Every failure carries the "[<Table>] <name>: " prefix and names the field.

/** A missing field is the same as an empty one. */
export function field(row: CargoRow, key: string): string {
  return row[key] ?? "";
}

function itemName(row: CargoRow): string {
  return field(row, "name") || field(row, "page");
}

function fail(table: string, row: CargoRow, detail: string): never {
  throw new Error(`[${table}] ${itemName(row)}: ${detail}`);
}

export function num(table: string, row: CargoRow, key: string): number {
  const raw = field(row, key);
  const value = raw.trim() === "" ? Number.NaN : Number(raw);
  if (!Number.isFinite(value)) fail(table, row, `field "${key}" is not a number: "${raw}"`);
  return value;
}

/** Like `num`, but an empty field is `null`. */
export function optNum(table: string, row: CargoRow, key: string): number | null {
  return field(row, key).trim() === "" ? null : num(table, row, key);
}

const ELEMENTS: readonly string[] = ["Fire", "Earth", "Water", "Air"];

/** Reads element fields in order; empty ones are skipped, unknown names fail. */
export function elements(table: string, row: CargoRow, ...keys: string[]): Element[] {
  const result: Element[] = [];
  for (const key of keys) {
    const value = field(row, key).trim();
    if (value === "") continue;
    if (!ELEMENTS.includes(value)) fail(table, row, `field "${key}" has an unknown value: "${value}"`);
    result.push(value as Element);
  }
  return result;
}

/** Maps a raw field value through a closed table; anything else fails. */
function mapped<T>(table: string, row: CargoRow, key: string, map: Record<string, T>): T {
  const raw = field(row, key).trim();
  const value = Object.hasOwn(map, raw) ? map[raw] : undefined;
  if (value === undefined) fail(table, row, `field "${key}" has an unknown value: "${raw}"`);
  return value;
}

function parseWith<S extends z.ZodType>(table: string, row: CargoRow, schema: S, value: unknown): z.infer<S> {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  const issues = result.error.issues.map((issue) => `field "${issue.path.join(".")}": ${issue.message}`);
  return fail(table, row, issues.join("; "));
}

/** Runs a normalizer body; failures that do not yet carry the prefix (e.g. from toSlug) get it added. */
function guarded<T>(table: string, row: CargoRow, body: () => T): T {
  try {
    return body();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.startsWith(`[${table}] ${itemName(row)}: `)) throw error;
    return fail(table, row, message);
  }
}

export function wikiUrlFor(page: string): string {
  return "https://witchfire.wiki.gg/wiki/" + encodeURIComponent(page.replaceAll(" ", "_"));
}

function itemBase(row: CargoRow) {
  const name = field(row, "name");
  return {
    slug: toSlug(name),
    name,
    description: wikitextToPlain(field(row, "description")),
    wikiUrl: wikiUrlFor(field(row, "page") || name),
  };
}

function effectLines(lines: string[]) {
  return lines.flatMap((line) => parseEffectLine(line) ?? []);
}

const RANGES: Record<string, Range> = {
  "Close Range Weapon": "Close",
  "Medium Range Weapon": "Medium",
  "Long Range Weapon": "Long",
  "Demonic Weapon": "Demonic",
};

export function normalizeWeapon(row: CargoRow): Weapon {
  const t = "Weapons";
  return guarded(t, row, () => {
    const fireMode = field(row, "fireMode").trim();
    return parseWith(t, row, WeaponSchema, {
      ...itemBase(row),
      weaponType: field(row, "type").trim(),
      range: mapped(t, row, "rangeCategory", RANGES),
      elements: elements(t, row, "element1", "element2", "element3"),
      fireMode: fireMode === "Semi Auto" ? "Semi-Auto" : fireMode,
      damage: num(t, row, "damage"),
      critDamagePct: num(t, row, "criticalDamage"),
      stunPower: field(row, "stunPower").trim() || null,
      stability: field(row, "stability").trim() || null,
      mobility: field(row, "mobility").trim() || null,
      adsRange: optNum(t, row, "adsRange"),
      hipfireRange: optNum(t, row, "hipfireRange"),
      rateOfFire: num(t, row, "rateOfFire"),
      reloadSpeed: num(t, row, "reloadSpeed"),
      magSize: num(t, row, "magSize"),
      ammoReserves: num(t, row, "ammoReserves"),
    });
  });
}

export function normalizeBead(row: CargoRow): Bead {
  const t = "Beads";
  return guarded(t, row, () => {
    const lines = splitLines(field(row, "description"));
    let requirements;
    try {
      requirements = parseRequirements(field(row, "requirement"));
    } catch (error) {
      fail(t, row, `field "requirement": ${error instanceof Error ? error.message : String(error)}`);
    }
    return parseWith(t, row, BeadSchema, {
      ...itemBase(row),
      beadType: field(row, "type").trim(),
      effects: effectLines(lines),
      requirements,
      scalesWith: parseScalesWith(lines),
    });
  });
}

export function normalizeArcanum(row: CargoRow): Arcanum {
  const t = "Arcana";
  return guarded(t, row, () =>
    parseWith(t, row, ArcanumSchema, {
      ...itemBase(row),
      prophecyTypes: field(row, "prophecyTypes").split(",").map((type) => type.trim()).filter((type) => type !== ""),
      effects: effectLines(splitLines(field(row, "effects"))),
      effectsText: wikitextToPlain(field(row, "effects")),
    }));
}

const SPELL_KINDS = { "Light Spell": "Light", "Heavy Spell": "Heavy" } as const;

export function normalizeSpell(row: CargoRow): Spell {
  const t = "Spells";
  return guarded(t, row, () =>
    parseWith(t, row, SpellSchema, {
      ...itemBase(row),
      kind: mapped(t, row, "type", SPELL_KINDS),
      elements: elements(t, row, "element1", "element2"),
      charges: num(t, row, "charges"),
      recharge: num(t, row, "recharge"),
    }));
}

const ITEM_KINDS = { Relic: "Relic", Fetish: "Fetish", Ring: "Ring" } as const;

export function normalizeMagicalItem(row: CargoRow): MagicalItem {
  const t = "MagicalItems";
  return guarded(t, row, () =>
    parseWith(t, row, MagicalItemSchema, {
      ...itemBase(row),
      kind: mapped(t, row, "type", ITEM_KINDS),
      element: elements(t, row, "element")[0] ?? null,
    }));
}

export function normalizeMelee(row: CargoRow): MeleeWeapon {
  const t = "MeleeWeapons";
  return guarded(t, row, () =>
    parseWith(t, row, MeleeWeaponSchema, {
      ...itemBase(row),
      element: elements(t, row, "element")[0] ?? null,
      specialAttack: wikitextToPlain(field(row, "specialAttack")),
      baseDamage: num(t, row, "baseDamage"),
      chargedDamage: num(t, row, "chargedDamage"),
      specialDamage: field(row, "specialDamage").trim(),
    }));
}

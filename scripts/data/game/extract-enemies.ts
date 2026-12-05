import { EnemyTypeSchema, type EnemyType, type GameEnemy, type GameSection } from "../../../src/data/schema";
import { GameDataError, dataTableRow, getPath, readExports, readNumber, refToRelPath, type FExport } from "./fmodel";
import type { EnemyEntry } from "./manifest";

const ENEMY_DATA = "Gameplay/AI/Data/EnemyData.json";
const LORE_TABLE = "Gameplay/Base/Stations/TestingGrounds/DT_CharacterLore.json";
const LORE_ENUM = "Gameplay/Base/Stations/TestingGrounds/E_LoreEnemyType.json";
const ROOT_BLUEPRINT = "BPDimensionAICharacter";

const ELEMENTS = ["physical", "fire", "earth", "water", "air"] as const;

type Row = Record<string, unknown>;

// Every resistance field is required, so a field renamed by a patch stops the run instead of reading as 0.
function factors(row: Row, suffix: "Resistance" | "StatusResistance", ctx: string): GameEnemy["resistances"] {
  const cap = (e: string) => e.charAt(0).toUpperCase() + e.slice(1);
  const out = { global: readNumber(row, suffix, ctx, ENEMY_DATA), physical: 0, fire: 0, earth: 0, water: 0, air: 0 };
  for (const e of ELEMENTS) out[e] = readNumber(row, `${cap(e)}${suffix}`, ctx, ENEMY_DATA);
  return out;
}

// The lore row stores the type as `E_LoreEnemyType::NewEnumeratorN`; the enum asset names N.
function readType(root: string, loreRow: string, ctx: string): EnemyType {
  const row = dataTableRow(readExports(root, LORE_TABLE), loreRow, ctx, LORE_TABLE);
  const field = Object.keys(row).find((k) => k.startsWith("Type_"));
  const raw = field === undefined ? undefined : row[field];
  if (field === undefined || typeof raw !== "string") throw new GameDataError(ctx, LORE_TABLE, `Rows["${loreRow}"].Type_*`, "missing");
  const name = raw.split("::").pop() ?? raw;
  const asset = readExports(root, LORE_ENUM).find((e) => e.Type === "UserDefinedEnum");
  const map = getPath(asset?.Properties, "DisplayNameMap");
  if (!Array.isArray(map)) throw new GameDataError(ctx, LORE_ENUM, "Properties.DisplayNameMap", "missing");
  const entry = map.find((m: unknown) => getPath(m, "Key") === name);
  const display = getPath(entry, "Value.CultureInvariantString");
  const parsed = EnemyTypeSchema.safeParse(display);
  if (!parsed.success) throw new GameDataError(ctx, LORE_ENUM, `DisplayNameMap["${name}"]`, `not an enemy type: ${String(display)}`);
  return parsed.data;
}

function parentPath(exports: FExport[], file: string, ctx: string): string {
  const cls = exports.find((e) => e.Type === "BlueprintGeneratedClass");
  if (!cls?.Super) throw new GameDataError(ctx, file, "Super", "blueprint has no parent class");
  return refToRelPath(cls.Super, ctx);
}

// The nearest blueprint, going up through the parents, that sets the bone-modifier sections.
function findSections(root: string, blueprint: string, ctx: string): unknown[] {
  const seen = new Set<string>();
  let file = blueprint;
  while (!seen.has(file)) {
    seen.add(file);
    const exports = readExports(root, file);
    const component = exports.find((e) => e.Type === "DimensionBoneModifierComponent");
    const sections = component?.Properties?.Sections;
    if (Array.isArray(sections)) return sections;
    if (file.endsWith(`/${ROOT_BLUEPRINT}.json`)) break;
    file = parentPath(exports, file, ctx);
  }
  throw new GameDataError(ctx, blueprint, "BoneModifierComponent.Sections", "no sections in the blueprint or its parents");
}

function toSection(raw: unknown, i: number, file: string, ctx: string): GameSection {
  const at = `Sections[${i}]`;
  const name = getPath(raw, "SectionName");
  if (typeof name !== "string") throw new GameDataError(ctx, file, `${at}.SectionName`, "missing");
  const info = getPath(raw, "CriticalInfo");
  const enabled = getPath(raw, "bHasCriticalInfo") === true;
  // A section with crit info must carry both multipliers; a section with none is not a weak spot (multipliers 1).
  const hasInfo = enabled || info !== undefined;
  const mult = (field: string) => (hasInfo ? readNumber(info, field, ctx, `${file} (${at}.CriticalInfo)`) : 1);
  const base = mult("BaseDamageMultiplier");
  const crit = mult("CriticalDamageMultiplier");
  const hasHp = getPath(raw, "bHasHitPointsInfo") === true;
  const hp = getPath(raw, "HitPointsInfo");
  return {
    name,
    critical: enabled || base !== 1 || crit !== 1 ? { base, crit, isDefault: getPath(info, "bDefaultCriticalSection") === true, enabled } : null,
    hitPoints: hasHp && getPath(hp, "HitPoints") !== undefined ? readNumber(hp, "HitPoints", ctx, `${file} (${at}.HitPointsInfo)`) : 0,
    blocksDamage: hasHp && getPath(hp, "bBlockDamage") === true,
  };
}

function extractOne(root: string, entry: EnemyEntry): GameEnemy {
  const ctx = `enemy ${entry.slug}`;
  const row = dataTableRow(readExports(root, ENEMY_DATA), entry.enemyDataRow, ctx, ENEMY_DATA);
  const sections = findSections(root, entry.blueprint, ctx).map((s, i) => toSection(s, i, entry.blueprint, ctx));
  return {
    slug: entry.slug,
    source: `${ENEMY_DATA}#${entry.enemyDataRow}`,
    blueprint: entry.blueprint,
    type: readType(root, entry.loreRow, ctx),
    health: readNumber(row, "MaxHealth", ctx, ENEMY_DATA),
    resistances: factors(row, "Resistance", ctx),
    statusResistances: factors(row, "StatusResistance", ctx),
    sections,
    ...(entry.note === undefined ? {} : { note: entry.note }),
  };
}

export function extractEnemies(root: string, entries: EnemyEntry[]): GameEnemy[] {
  return entries.map((e) => extractOne(root, e)).sort((a, b) => (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
}

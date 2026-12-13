import type { GameMontage, GameWeapon, GameWeaponTier } from "../../../src/data/schema";
import { GameDataError, dataTableRow, getPath, readExports, readNumber, refToRelPath, type FExport } from "./fmodel";
import type { WeaponEntry } from "./manifest";

const ARCHETYPES = "Gameplay/Weapons/Data/Archetypes.json";
const ANIMATIONS = "Gameplay/Weapons/Data/WeaponAnimations.json";

const FIRING_MODES: Record<string, GameWeapon["firingMode"]> = {
  "EFiringMode::AutoFire": "auto",
  "EFiringMode::SingleShot": "single",
  "EFiringMode::BurstFire": "burst",
};
const DAMAGE_TYPES: Record<string, GameWeaponTier["damageType"]> = {
  "EDamageType::Physical": "Physical",
  "EDamageType::Fire": "Fire",
  "EDamageType::Water": "Water",
  "EDamageType::Air": "Air",
  "EDamageType::Earth": "Earth",
};
const RARITIES: GameWeaponTier["rarity"][] = ["Common", "Rare", "Epic", "Legendary"];

type Row = Record<string, unknown>;

function readEnum<T>(row: Row, field: string, table: Record<string, T>, ctx: string, file: string): T {
  const v = row[field];
  const found = typeof v === "string" ? table[v] : undefined;
  if (found === undefined) throw new GameDataError(ctx, file, field, `unknown value ${String(v)}`);
  return found;
}

function range(row: Row, field: string, ctx: string, scale = 1): { min: number; max: number } {
  return {
    min: readNumber(row, `${field}.Min`, ctx, ARCHETYPES) / scale,
    max: readNumber(row, `${field}.Max`, ctx, ARCHETYPES) / scale,
  };
}

// A clamp with Max 0 has no upper bound.
function clamp(row: Row, field: string, ctx: string, scale = 1): { min: number; max: number | null } {
  const r = range(row, field, ctx, scale);
  return { min: r.min, max: r.max === 0 ? null : r.max };
}

function readMontage(root: string, ref: unknown, ctx: string): GameMontage {
  const rel = refToRelPath(ref, ctx);
  const exports = readExports(root, rel);
  const montage = exports.find((e) => e.Type === "AnimMontage");
  if (!montage) throw new GameDataError(ctx, rel, "AnimMontage", "no montage export");
  const lengthS = readNumber(montage.Properties, "SequenceLength", ctx, rel);
  const notifies = getPath(montage.Properties, "Notifies");
  let sequenceEndS: number | null = null;
  for (const [i, n] of (Array.isArray(notifies) ? notifies : []).entries()) {
    const name = (getPath(n, "Notify.ObjectName") as string | undefined)?.split(":").pop()?.replace(/'$/, "");
    const target = name === undefined ? undefined : exports.find((e: FExport) => e.Name === name);
    const label = target?.Properties?.NotifyName;
    if (label === "ShellSequenceEnd" || label === "BulletSequenceEnd") {
      sequenceEndS = readNumber(n, "LinkValue", ctx, rel + ` (Notifies[${i}])`);
      break;
    }
  }
  return { lengthS, sequenceEndS, source: rel };
}

function montageRef(row: Row, key: string, ctx: string): unknown {
  const custom = Array.isArray(row.CustomMontages) ? row.CustomMontages : [];
  const ref = key === "M_Reload" ? row.M_Reload : getPath(custom.find((c: unknown) => getPath(c, "Key") === key), "Value");
  if (ref === undefined) throw new GameDataError(ctx, ANIMATIONS, key === "M_Reload" ? "M_Reload" : `CustomMontages["${key}"]`, "montage not found");
  return ref;
}

function readTier(attrib: FExport[], entry: WeaponEntry, row: string, rarity: GameWeaponTier["rarity"], ctx: string): GameWeaponTier {
  const r = dataTableRow(attrib, row, ctx, entry.attribFile);
  const f = entry.attribFile;
  return {
    rarity,
    clipSize: readNumber(r, "ClipSize", ctx, f),
    pellets: r.NumberOfPellets === undefined ? 1 : readNumber(r, "NumberOfPellets", ctx, f),
    damageType: readEnum(r, "DefaultPureDamageType", DAMAGE_TYPES, ctx, f),
    indices: {
      damage: readNumber(r, "Damage", ctx, f),
      rateOfFire: readNumber(r, "RateOfFire", ctx, f),
      reload: readNumber(r, "Reload", ctx, f),
      range: readNumber(r, "Range", ctx, f),
    },
    staminaFireCost: readNumber(r, "StaminaFireCost", ctx, f),
    source: `${f}#${row}`,
  };
}

function extractOne(root: string, entry: WeaponEntry): GameWeapon {
  const ctx = `weapon ${entry.slug}`;
  const a = dataTableRow(readExports(root, ARCHETYPES), entry.archetypeRow, ctx, ARCHETYPES);
  const num = (field: string, scale = 1) => readNumber(a, field, ctx, ARCHETYPES) / scale;
  const burstSize = num("BurstSize");

  if (entry.tierRows.length > RARITIES.length) throw new GameDataError(ctx, "(manifest)", "tierRows", "more than four tiers");
  const attrib = readExports(root, entry.attribFile);
  const tiers = entry.tierRows.map((row, i) => readTier(attrib, entry, row, RARITIES[i]!, ctx));

  let shellReload: GameWeapon["shellReload"] = null;
  if (entry.shellReload) {
    const sr = entry.shellReload;
    const animRow = dataTableRow(readExports(root, ANIMATIONS), sr.animationRow, ctx, ANIMATIONS);
    const montage = (key: string) => readMontage(root, montageRef(animRow, key, ctx), ctx);
    shellReload = { oneShell: montage(sr.oneShell), chain: sr.chain.map((s) => ({ montage: montage(s.montage), count: s.count })) };
  }

  return {
    slug: entry.slug,
    source: `Weapons/Data/Archetypes.json#${entry.archetypeRow}`,
    firingMode: readEnum(a, "FiringMode", FIRING_MODES, ctx, ARCHETYPES),
    staminaAimDrain: range(a, "StaminaDrainOnTargeting", ctx),
    damage: range(a, "BaseDamage", ctx),
    timeBetweenShotsMs: range(a, "TimeBetweenShots", ctx),
    reloadTimeMs: range(a, "ReloadTime", ctx),
    baseRangeM: range(a, "BaseRange", ctx, 100),
    falloffRangeM: range(a, "FalloffRange", ctx, 100),
    cutoffRangeM: range(a, "CutoffRange", ctx, 100),
    falloffValue: num("FalloffValue"),
    clamps: {
      damage: clamp(a, "BaseDamageClamp", ctx),
      timeBetweenShotsMs: clamp(a, "TimeBetweenShotsClamp", ctx),
      reloadTimeMs: clamp(a, "ReloadTimeClamp", ctx),
      baseRangeM: clamp(a, "BaseRangeClamp", ctx, 100),
    },
    burst: burstSize > 1 ? { size: burstSize, delayS: num("BurstDelay") } : null,
    autoReloadDelayS: num("AutoReloadDelay"),
    maxAmmo: num("MaxAmmo"),
    csm: num("CriticalSectionMultiplier"),
    cdm: num("CriticalDamageMultiplier"),
    opticsMultiplier: num("OpticsMultiplier"),
    statModifiers: {
      reloadTimeMs: num("WeaponHandlingStat_ReloadTimeModifier"),
      maxAmmo: num("WeaponMaxAmmoStat_MaxAmmoModifier"),
      rangeM: num("WeaponRangeStat_RangeModifier", 100),
    },
    tiers,
    shellReload,
  };
}

export function extractWeapons(root: string, entries: WeaponEntry[]): GameWeapon[] {
  return entries.map((e) => extractOne(root, e)).sort((x, y) => (x.slug < y.slug ? -1 : x.slug > y.slug ? 1 : 0));
}

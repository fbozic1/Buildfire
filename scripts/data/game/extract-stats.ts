import { AttributeSchema, type Attribute, type GameStat, type GameStats, type GameStatuses, type GameTorments, type TormentModifierKey } from "../../../src/data/schema";
import { GameDataError, curveAsset, dataTableRow, exportByName, getPath, readExports, readMap, readNumber, readRefNumber, refToRelPath } from "./fmodel";
import type { FieldRef, GameManifest } from "./manifest";

const ATTRIBUTES: readonly Attribute[] = AttributeSchema.options;

function readCurveRef(root: string, ref: unknown, ctx: string) {
  return curveAsset(readExports(root, refToRelPath(ref, ctx)), ctx);
}

export function extractStats(root: string, m: GameManifest["stats"]): GameStats {
  const table = readExports(root, m.file);
  const readStat = (key: keyof typeof m.rows): GameStat => {
    const row = m.rows[key];
    const ctx = `stats.${key}`;
    const r = dataTableRow(table, row, ctx);
    const rowPath = `Rows["${row}"]`;
    const weights = {} as Record<Attribute, number>;
    for (const a of ATTRIBUTES) weights[a] = readNumber(r, `${a}Weight`, ctx, m.file);
    if (typeof r.bUseNormalizedCurve !== "boolean") throw new GameDataError(ctx, m.file, `${rowPath}.bUseNormalizedCurve`, "expected a boolean");
    return {
      weights,
      curve: readCurveRef(root, r.StatCurve, ctx),
      normalized: r.bUseNormalizedCurve,
      min: readNumber(r, "MinValue", ctx, m.file),
      max: readNumber(r, "MaxValue", ctx, m.file),
      source: `${m.file} ${rowPath}`,
    };
  };
  const chanceHolder = exportByName(readExports(root, m.blessedAimChance.file), m.blessedAimChance.object, "stats.blessedAimChance");
  return {
    blessedAim: readStat("blessedAim"),
    weaponHandling: readStat("weaponHandling"),
    ammoReserves: readStat("ammoReserves"),
    weaponRange: readStat("weaponRange"),
    elementalDuration: readStat("elementalDuration"),
    blessedAimChance: {
      curve: readCurveRef(root, getPath(chanceHolder, m.blessedAimChance.path), "stats.blessedAimChance"),
      source: `${m.blessedAimChance.file} ${m.blessedAimChance.object} ${m.blessedAimChance.path}`,
    },
  };
}

const ELEMENT_KEYS = { burn: "EDamageType::Fire", shock: "EDamageType::Air", freeze: "EDamageType::Water", decay: "EDamageType::Earth" } as const;

const refSource = (r: FieldRef) => `${r.file} ${r.object} ${r.path}`;

export function extractStatuses(root: string, m: GameManifest["statuses"]): GameStatuses {
  const c = m.component;
  const comp = exportByName(readExports(root, c.file), c.object, "statuses");
  const at = (name: string) => (c.path ? `${c.path}.${name}` : name);
  const durations = (name: string) => {
    const map = readMap(comp, at(name), "statuses", c.file);
    const pick = (el: keyof typeof ELEMENT_KEYS) => map[ELEMENT_KEYS[el]] ?? null;
    return { burn: pick("burn"), shock: pick("shock"), freeze: pick("freeze"), decay: pick("decay") };
  };
  return {
    durations: {
      normal: durations("BaseStatusDurations"),
      major: durations("BaseMajorStatusDurations"),
      boss: durations("BaseBossStatusDurations"),
    },
    shock: {
      share: readNumber(comp, at("BaseAirElectrocuteDamageModifier"), "statuses", c.file),
      rangeM: readNumber(comp, at("BaseAirElectrocuteRange"), "statuses", c.file) / 100,
    },
    decay: { damagePerSecond: readNumber(comp, at("BaseEarthDamagePerSecond"), "statuses", c.file) },
    freeze: { damageTakenMultiplier: readRefNumber(root, m.freeze, "statuses.freeze") },
    stun: { damageTakenMultiplier: readRefNumber(root, m.stun, "statuses.stun") },
    sources: {
      durations: `${c.file} ${c.object} BaseStatusDurations, BaseMajorStatusDurations, BaseBossStatusDurations`,
      shock: `${c.file} ${c.object} BaseAirElectrocuteDamageModifier, BaseAirElectrocuteRange`,
      decay: `${c.file} ${c.object} BaseEarthDamagePerSecond`,
      freeze: refSource(m.freeze),
      stun: refSource(m.stun),
    },
  };
}

export function extractTorments(root: string, m: GameManifest["torments"]): GameTorments {
  const ctx = "torments";
  const ex = m.exclusions;
  const holder = exportByName(readExports(root, ex.file), ex.object, ctx);
  const raw = getPath(holder, ex.path);
  if (!Array.isArray(raw)) throw new GameDataError(ctx, ex.file, ex.path, "expected an exclusion map");
  const keyOf = (portrait: unknown): TormentModifierKey | undefined => {
    const n = typeof portrait === "string" ? portrait.slice(portrait.lastIndexOf(".") + 1) : "";
    return m.modifierKeys[n];
  };
  const pairs = new Map<string, [TormentModifierKey, TormentModifierKey]>();
  raw.forEach((e: unknown, i: number) => {
    const entry = typeof e === "object" && e !== null ? (e as Record<string, unknown>) : {};
    const others = getPath(entry, "Value.Array");
    if (!Array.isArray(others)) throw new GameDataError(ctx, ex.file, `${ex.path}[${i}].Value.Array`, "expected an array");
    const a = keyOf(entry.Key);
    for (const o of others) {
      const b = keyOf(o);
      if (!a || !b || a === b) continue;
      const pair: [TormentModifierKey, TormentModifierKey] = a < b ? [a, b] : [b, a];
      pairs.set(pair.join("|"), pair);
    }
  });
  const exclusivePairs = [...pairs.entries()].sort(([x], [y]) => (x < y ? -1 : x > y ? 1 : 0)).map(([, p]) => p);
  return {
    rangedDamageMultiplier: readRefNumber(root, m.rangedDamage, `${ctx}.rangedDamage`),
    healthUpCoefficient: readRefNumber(root, m.healthUp, `${ctx}.healthUp`),
    healthDownCoefficient: readRefNumber(root, m.healthDown, `${ctx}.healthDown`),
    statusPowerAdd: readRefNumber(root, m.statusPower, `${ctx}.statusPower`),
    decayPowerAdd: readRefNumber(root, m.decayPower, `${ctx}.decayPower`),
    rangeRuleM: readRefNumber(root, m.rangeRule, `${ctx}.rangeRule`) / 100,
    exclusivePairs,
    sources: {
      rangedDamage: refSource(m.rangedDamage),
      healthUp: refSource(m.healthUp),
      healthDown: refSource(m.healthDown),
      statusPower: refSource(m.statusPower),
      decayPower: refSource(m.decayPower),
      rangeRule: refSource(m.rangeRule),
      exclusions: refSource(m.exclusions),
    },
  };
}

import type { Clamp, GameCurve, GameValues, GameWeapon, GameWeaponTier, Weapon, WeaponOverride } from "../data/schema";
import { classUptime, type AssumptionTracker } from "./assumptions";
import { evalCurve, fullDamageDistance } from "./curves";
import type { LodgedExplosion } from "./explosion";
import { appliesTo, type ActiveEffect } from "./resolve";
import type { PlayerStats } from "./stats";
import type { Mysterium, Role } from "./types";

export type WeaponStats = {
  damage: number;
  damageCurve: GameCurve | null;
  /** The damage type of a hit (the tier row's DefaultPureDamageType); Physical on wiki numbers. */
  damageType: GameWeaponTier["damageType"];
  rateOfFire: number;
  clipSize: number;
  maxAmmo: number;
  reserves: number;
  /** A full reload, or one shell for shell-reload weapons. */
  reloadSeconds: number;
  autoReloadDelay: number;
  csm: number;
  cdm: number;
  noCrit: boolean;
  pellets: number;
  /** Full-damage range in metres; for a weapon with `damageCurve`, how far the curve keeps its value at 0 m. */
  rangeM: { hip: number; aimed: number };
  /** Linear falloff past the aimed range; null on wiki numbers and for a weapon with `damageCurve`. */
  falloff: { rangeM: number; value: number; cutoffM: number } | null;
  shellReload: GameWeapon["shellReload"];
  refill: { delay: number; minPerSecond: number; maxPerSecond: number; rampSeconds: number; easePower: number } | null;
  burst: { size: number; delayS: number } | null;
  /** Hangfire's slugs explode on reload; null for any weapon without the three values or with no damage at this Mysterium. */
  lodgedExplosion: LodgedExplosion | null;
};

export type WeaponStatsInput = {
  weapon: Weapon;
  game: GameWeapon | undefined;
  override: WeaponOverride | null;
  mysterium: Mysterium;
  role: Role;
  effects: readonly ActiveEffect[];
  stats: PlayerStats;
  values: GameValues;
  track: AssumptionTracker;
};

const finite = (n: number, fallback = 0) => (Number.isFinite(n) ? n : fallback);

/** A rating of 0 is the weaker end of the range; `strongIsLow` marks stats where the low end is the strong one. */
export function valueAt(lo: number, hi: number, index: number, strongIsLow: boolean): number {
  const t = Math.min(100, Math.max(0, finite(index))) / 100;
  return strongIsLow ? hi - (hi - lo) * t : lo + (hi - lo) * t;
}

export function weaponStats(input: WeaponStatsInput): WeaponStats {
  const { weapon, game, override, mysterium, role, effects, stats, values, track } = input;

  const sum = (type: ActiveEffect["effect"]["type"], weight: (e: ActiveEffect) => number = () => 1): number => {
    let total = 0;
    for (const e of effects) {
      if (e.effect.type !== type) continue;
      if ("appliesTo" in e.effect && !appliesTo(e.effect.appliesTo, role, weapon)) continue;
      total += finite(e.value) * weight(e);
    }
    return total;
  };
  const timed = (e: ActiveEffect): number =>
    e.effect.type === "rateOfFire" || e.effect.type === "reloadTime" ? classUptime(e.effect.uptime, track) : 1;
  const factor = (type: ActiveEffect["effect"]["type"], weight?: (e: ActiveEffect) => number) =>
    Math.max(0, 1 + sum(type, weight));
  const noCrit = override?.noCrit ?? false;

  if (!game) {
    const clipSize = Math.max(1, Math.round(weapon.magSize * factor("magSize")));
    const reserves = weapon.ammoReserves * factor("ammoReserves");
    const maxAmmo = (clipSize + reserves) * factor("totalAmmo");
    return {
      damage: override?.damage ?? weapon.damage,
      damageCurve: null,
      damageType: "Physical",
      rateOfFire: weapon.rateOfFire * factor("rateOfFire", timed),
      clipSize,
      maxAmmo,
      reserves: Math.max(0, maxAmmo - clipSize),
      reloadSeconds: weapon.reloadSpeed * factor("reloadTime", timed),
      autoReloadDelay: 0,
      csm: Math.max(0, (weapon.critDamagePct - 100) / 20),
      cdm: 1,
      noCrit,
      pellets: 1,
      rangeM: { hip: weapon.hipfireRange ?? 0, aimed: weapon.adsRange ?? weapon.hipfireRange ?? 0 },
      falloff: null,
      shellReload: null,
      refill: null,
      burst: null,
      lodgedExplosion: null,
    };
  }

  const tier = game.tiers[Math.min(mysterium, game.tiers.length - 1)] ?? game.tiers[0];
  if (!tier) throw new Error(`Weapon ${game.slug} has no tier rows`);
  const idx = tier.indices;

  const pick = (m: { min: number; max: number }, index: number, strongIsLow: boolean): number => {
    if (m.min !== m.max) track.use("A-TIER-INDEX");
    return valueAt(m.min, m.max, index, strongIsLow);
  };
  const clamp = (v: number, c: Clamp): number => {
    const out = Math.min(c.max ?? Infinity, Math.max(c.min, v));
    if (out !== v) track.use("A-CLAMP");
    return out;
  };

  // Rate of fire: the clamp is applied to the time between shots, before the hook multiplier.
  const tbs = clamp(pick(game.timeBetweenShotsMs, idx.rateOfFire, true), game.clamps.timeBetweenShotsMs);
  const r0 = game.burst
    ? game.burst.size / (game.burst.size * (tbs / 1000) + game.burst.delayS)
    : 1000 / tbs;
  const rateOfFire = finite(r0 * factor("rateOfFire", timed));

  // Magazine and ammunition.
  const clipSize = Math.max(1, Math.round(tier.clipSize * factor("magSize")));
  track.use("A-MAXAMMO");
  const maxAmmo = Math.max(0, game.maxAmmo * factor("totalAmmo") + stats.ammoReserves * game.statModifiers.maxAmmo);
  const reserves = Math.max(0, maxAmmo - clipSize) * factor("ammoReserves");

  // Reload.
  if (stats.weaponHandling > 0) track.use("A-HANDLING");
  const reloadMs = (pick(game.reloadTimeMs, idx.reload, true) + stats.weaponHandling * game.statModifiers.reloadTimeMs)
    * factor("reloadTime", timed);
  const reloadSeconds = clamp(reloadMs, game.clamps.reloadTimeMs) / 1000;

  // Damage.
  const num = (key: string): number | null => {
    const v = values[key]?.value;
    return typeof v === "number" ? v : null;
  };
  const curveOf = (key: string): GameCurve | null => {
    const v = values[key]?.value;
    return v !== undefined && typeof v === "object" && !Array.isArray(v) ? v : null;
  };
  /** One entry per Mysterium; missing when the array is shorter than the Mysterium or holds anything but numbers. */
  const byMysterium = (key: string): number | null => {
    const v = values[key]?.value;
    const entry = Array.isArray(v) ? v[mysterium] : undefined;
    return typeof entry === "number" ? entry : null;
  };
  const explosionDamage = byMysterium(`weapon.${game.slug}.explosionDamage`);
  const explosionExtra = byMysterium(`weapon.${game.slug}.extraDamagePerTarget`);
  const slugCurve = curveOf(`weapon.${game.slug}.slugCurve`);
  // The game's tier rows keep Hangfire's hit Physical at every Mysterium; its explosion is Fire from Mysterium III (Fire attack sets in the game files, owner's test H5).
  const lodgedExplosion: LodgedExplosion | null = explosionDamage !== null && explosionDamage > 0 && explosionExtra !== null && slugCurve
    ? { damage: explosionDamage, slugCurve, extraDamagePerTarget: explosionExtra, damageType: mysterium === 3 ? "Fire" : "Physical" }
    : null;
  let damage = clamp(pick(game.damage, idx.damage, false), game.clamps.damage);
  let damageCurve: GameCurve | null = null;
  const rampSeconds = num(`weapon.${game.slug}.rampSeconds`);
  const rampMax = num(`weapon.${game.slug}.rampMaxMultiplier`);
  if (rampSeconds !== null && rampMax !== null) {
    // A-RAMP: the damage grows linearly from ×1 at the first shot to rampMax after rampSeconds; a magazine's average is used.
    track.use("A-RAMP");
    const rampShots = rateOfFire * rampSeconds;
    let total = 0;
    for (let k = 0; k < clipSize; k++) total += 1 + (rampMax - 1) * (rampShots > 0 ? Math.min(1, k / rampShots) : 1);
    damage *= total / clipSize;
  }
  const whisper = curveOf(`weapon.${game.slug}.damageByDistance`);
  if (whisper) {
    damageCurve = whisper;
    damage = evalCurve(whisper, 0);
  }

  // Range: full damage to the hip-fire range (aimed: × OpticsMultiplier), then falloff. A weapon whose damage follows a
  // distance curve (Whisper) deals full damage only as far as the curve keeps it, and the curve replaces the falloff.
  let rangeM: WeaponStats["rangeM"];
  let falloff: WeaponStats["falloff"];
  if (damageCurve) {
    const full = finite(fullDamageDistance(damageCurve));
    rangeM = { hip: full, aimed: full };
    falloff = null;
  } else {
    const hip = clamp(pick(game.baseRangeM, idx.range, false) + stats.weaponRange * game.statModifiers.rangeM, game.clamps.baseRangeM);
    rangeM = { hip: finite(hip), aimed: finite(hip * game.opticsMultiplier) };
    falloff = { rangeM: pick(game.falloffRangeM, idx.range, false), value: game.falloffValue, cutoffM: game.cutoffRangeM.min };
  }

  const refillKey = (name: string) => num(`weapon.${game.slug}.${name}`);
  const refillValues = [refillKey("refillDelay"), refillKey("refillMinPerSecond"), refillKey("refillMaxPerSecond"),
    refillKey("refillRampSeconds"), refillKey("refillEasePower")];
  const [delay, minPerSecond, maxPerSecond, rampSecs, easePower] = refillValues;
  const refill = delay != null && minPerSecond != null && maxPerSecond != null && rampSecs != null && easePower != null
    ? { delay, minPerSecond, maxPerSecond, rampSeconds: rampSecs, easePower }
    : null;

  if (tier.pellets > 1) track.use("A-PELLETS");

  return {
    damage: finite(damage),
    damageCurve,
    damageType: tier.damageType,
    rateOfFire,
    clipSize,
    maxAmmo,
    reserves,
    reloadSeconds: finite(reloadSeconds),
    autoReloadDelay: game.autoReloadDelayS,
    csm: game.csm,
    cdm: game.cdm,
    noCrit,
    pellets: tier.pellets,
    rangeM,
    falloff,
    shellReload: game.shellReload,
    refill,
    burst: game.burst ? { size: game.burst.size, delayS: game.burst.delayS } : null,
    lodgedExplosion,
  };
}

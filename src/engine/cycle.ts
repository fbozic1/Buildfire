import type { Weapon } from "../data/schema";
import { classUptime, type AssumptionTracker } from "./assumptions";
import { appliesTo, type ActiveEffect } from "./resolve";
import type { Role } from "./types";
import type { WeaponStats } from "./weaponStats";

export type CycleResult = {
  rateOfFire: number;
  magSize: number;
  shotsPerMag: number;
  /** Seconds from an empty magazine to the next shot. */
  reloadSeconds: number;
  finalBulletBonus: number;
  totalShots: number;
  magazines: number;
  shellReload: boolean;
};

const finitePositive = (n: number): number => (Number.isFinite(n) && n > 0 ? n : 0);

/**
 * A-SHELL: the reload of a shell weapon is a montage chain. Each repetition of a step that is not the last lasts
 * until the sequence end (or the whole montage); the last step lasts its full length. The sum is scaled by the
 * ratio of the base one-shell montage to the weapon's one-shell reload time.
 */
export function shellReloadSeconds(ws: WeaponStats, clipSize: number): number {
  const shell = ws.shellReload;
  if (!shell) return finitePositive(ws.reloadSeconds);
  const n = Math.max(1, Math.floor(clipSize));
  const rate = ws.reloadSeconds > 0 ? shell.oneShell.lengthS / ws.reloadSeconds : 0;
  if (!(rate > 0)) return 0;
  let total = 0;
  shell.chain.forEach((step, i) => {
    const count = step.count === "one" ? 1 : step.count === "clipMinusTwo" ? Math.max(0, n - 2) : Math.max(0, n - 1);
    const last = i === shell.chain.length - 1;
    total += count * (last ? step.montage.lengthS : step.montage.sequenceEndS ?? step.montage.lengthS);
  });
  return finitePositive(total / rate);
}

/** A-KOSCHEI: time to refill `rounds` rounds from empty at a rate that eases from min to max over the ramp. */
export function refillSeconds(refill: NonNullable<WeaponStats["refill"]>, rounds: number): number {
  const { delay, minPerSecond: lo, maxPerSecond: hi, rampSeconds: ramp, easePower: p } = refill;
  const need = Math.max(0, rounds);
  const rampFilled = lo * ramp + ((hi - lo) * ramp) / (p + 1);
  let t: number;
  if (need > rampFilled) t = hi > 0 ? ramp + (need - rampFilled) / hi : 0;
  else {
    const filled = (x: number) => lo * x + (x <= ramp ? ((hi - lo) * ramp * Math.pow(x / ramp, p + 1)) / (p + 1) : 0);
    let a = 0;
    let b = ramp;
    for (let i = 0; i < 60; i++) {
      const mid = (a + b) / 2;
      if (filled(mid) < need) a = mid;
      else b = mid;
    }
    t = (a + b) / 2;
  }
  return finitePositive(delay + t);
}

export function fireCycle(
  ws: WeaponStats, role: Role, effects: readonly ActiveEffect[], track: AssumptionTracker, weapon?: Weapon,
): CycleResult {
  const sum = (pick: (e: ActiveEffect) => number | null): number => {
    let total = 0;
    for (const e of effects) {
      const v = pick(e);
      if (v !== null) total += v;
    }
    return total;
  };
  // Rate, magazine, reload, reserves and Weapon Handling are already in the weapon stats; only the hooks below apply here.
  const scoped = (e: ActiveEffect): boolean => {
    const eff = e.effect;
    if (!("appliesTo" in eff)) return true;
    return eff.appliesTo === "nonAutomatic" && !weapon ? false : appliesTo(eff.appliesTo, role, weapon as Weapon);
  };

  track.use("A-ROF");
  track.use("A-RELOAD");

  const clipSize = Math.max(1, ws.clipSize);
  const shell = ws.shellReload !== null;
  if (shell) track.use("A-SHELL");
  if (ws.refill) track.use("A-KOSCHEI");
  const baseReload = shell ? shellReloadSeconds(ws, clipSize) : ws.refill ? refillSeconds(ws.refill, clipSize) : ws.reloadSeconds;
  let notFree = 1;
  for (const e of effects) {
    if (e.effect.type === "reloadFree" && scoped(e)) notFree *= 1 - classUptime(e.effect.uptime, track);
  }
  const reloadSeconds = (baseReload + (ws.refill ? 0 : ws.autoReloadDelay)) * notFree;

  const save = Math.max(0, Math.min(0.9, sum((e) => (e.effect.type === "ammoSaveChance" ? e.value : null))));
  const shotsPerMag = clipSize / (1 - save);
  const finalBulletBonus = sum((e) => (e.effect.type === "finalBullet" ? e.value : null));

  return {
    rateOfFire: ws.rateOfFire, magSize: clipSize, shotsPerMag, reloadSeconds, finalBulletBonus,
    totalShots: (clipSize + ws.reserves) / (1 - save), magazines: (clipSize + ws.reserves) / clipSize, shellReload: shell,
  };
}

export const burstHitDps = (eHit: number, c: CycleResult): number => eHit * c.rateOfFire;

export const cycleSeconds = (c: CycleResult): number => c.shotsPerMag / c.rateOfFire + c.reloadSeconds;

export function sustainedShotsPerSecond(c: CycleResult): number {
  return c.rateOfFire <= 0 ? 0 : c.shotsPerMag / cycleSeconds(c);
}

export function sustainedHitDps(eHit: number, c: CycleResult): number {
  return c.rateOfFire <= 0 ? 0 : ((c.shotsPerMag + c.finalBulletBonus) * eHit) / cycleSeconds(c);
}

/** Expected hit damage in one full load of ammo. */
export const ammoEconomy = (eHit: number, c: CycleResult, chainShare: number): number =>
  (c.totalShots + c.finalBulletBonus * c.magazines) * eHit * (1 + chainShare);

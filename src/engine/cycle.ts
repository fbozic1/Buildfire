import type { Weapon } from "../data/schema";
import { classUptime, type AssumptionTracker } from "./assumptions";
import { appliesTo, type ActiveEffect } from "./resolve";
import type { Role } from "./types";

export type CycleResult = {
  rateOfFire: number;
  magSize: number;
  shotsPerMag: number;
  reloadSeconds: number;
  finalBulletBonus: number;
  totalShots: number;
  magazines: number;
  shellReload: boolean;
};

/** Shotguns and lever-action rifles with a slow reload load shell by shell. */
export const isShellReload = (weapon: Weapon): boolean =>
  (weapon.weaponType === "Shotgun" || weapon.weaponType === "Lever Action Rifle") && weapon.reloadSpeed < 1;

export function fireCycle(weapon: Weapon, role: Role, effects: readonly ActiveEffect[], track: AssumptionTracker): CycleResult {
  const sum = (pick: (e: ActiveEffect) => number | null): number => {
    let total = 0;
    for (const e of effects) {
      const v = pick(e);
      if (v !== null) total += v;
    }
    return total;
  };
  const scoped = (e: ActiveEffect): boolean => {
    const eff = e.effect;
    return !("appliesTo" in eff) || appliesTo(eff.appliesTo, role, weapon);
  };
  const timed = (e: ActiveEffect): number => {
    const eff = e.effect;
    return eff.type === "rateOfFire" || eff.type === "reloadTime" || eff.type === "reloadFree" ? classUptime(eff.uptime, track) : 1;
  };
  const of = (type: ActiveEffect["effect"]["type"], weight: (e: ActiveEffect) => number = () => 1) =>
    sum((e) => (e.effect.type === type && scoped(e) ? e.value * weight(e) : null));

  track.use("A-ROF");
  track.use("A-RELOAD");
  track.use("A-HANDLING");

  const rateOfFire = weapon.rateOfFire * Math.max(0, 1 + of("rateOfFire", timed));
  const magSize = Math.max(1, Math.round(weapon.magSize * Math.max(0, 1 + of("magSize"))));

  const shellReload = isShellReload(weapon);
  if (shellReload) track.use("A-SHELL");
  const baseReload = shellReload ? weapon.reloadSpeed * magSize : weapon.reloadSpeed;
  let notFree = 1;
  for (const e of effects) {
    if (e.effect.type === "reloadFree" && scoped(e)) notFree *= 1 - timed(e);
  }
  const reloadSeconds = baseReload * Math.max(0, 1 + of("reloadTime", timed)) * notFree;

  const save = Math.max(0, Math.min(0.9, sum((e) => (e.effect.type === "ammoSaveChance" ? e.value : null))));
  const shotsPerMag = magSize / (1 - save);
  const finalBulletBonus = sum((e) => (e.effect.type === "finalBullet" ? e.value : null));

  const reserves = weapon.ammoReserves * Math.max(0, 1 + of("ammoReserves"));
  const totalAmmo = (magSize + reserves) * Math.max(0, 1 + of("totalAmmo"));

  return {
    rateOfFire, magSize, shotsPerMag, reloadSeconds, finalBulletBonus,
    totalShots: totalAmmo / (1 - save), magazines: totalAmmo / magSize, shellReload,
  };
}

export const burstHitDps = (eHit: number, c: CycleResult): number => eHit * c.rateOfFire;

const cycleSeconds = (c: CycleResult): number => c.shotsPerMag / c.rateOfFire + c.reloadSeconds;

export function sustainedShotsPerSecond(c: CycleResult): number {
  return c.rateOfFire <= 0 ? 0 : c.shotsPerMag / cycleSeconds(c);
}

export function sustainedHitDps(eHit: number, c: CycleResult): number {
  return c.rateOfFire <= 0 ? 0 : ((c.shotsPerMag + c.finalBulletBonus) * eHit) / cycleSeconds(c);
}

/** Expected hit damage in one full load of ammo. */
export const ammoEconomy = (eHit: number, c: CycleResult, chainShare: number): number =>
  (c.totalShots + c.finalBulletBonus * c.magazines) * eHit * (1 + chainShare);

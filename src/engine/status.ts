import type { Elements, GameStatuses, StatusKey, TormentModifierKey } from "../data/schema";
import { classUptime, type AssumptionTracker } from "./assumptions";
import type { ActiveEffect } from "./resolve";
import type { Target } from "./target";

export type StatusLine = { uptime: number; expected: number; strongest: number };
export type StatusState = {
  burn: StatusLine; freeze: StatusLine; shock: StatusLine; decay: StatusLine;
  stunUptime: number; anyUptime: number;
};
export type StatusInput = {
  effects: readonly ActiveEffect[];
  target: Target;
  critChance: number;
  blessedChance: number;
  rateOfFire: number;
  tormentKeys: ReadonlySet<TormentModifierKey>;
  elements: Elements;
  gameStatuses: GameStatuses;
  elementalDuration: number;
  track: AssumptionTracker;
};

// A-UPTIME: coverage model. A status lasting d times its base window covers 1 - (1 - u)^d of the time.
export function coverage(u: number, d: number): number {
  if (u <= 0 || d <= 0) return 0;
  if (u >= 1) return 1;
  return 1 - (1 - u) ** d;
}

// A-UPTIME: a trigger with chance p per shot, lasting `seconds`, is up unless every shot in the window misses.
export function procUptime(p: number, seconds: number, rateOfFire: number): number {
  return 1 - (1 - p) ** (seconds * rateOfFire);
}

// A-STATUS-IND: sources of one status are independent and the strongest active one applies
// (https://witchfire.wiki.gg/wiki/Elements: a stronger Burn overwrites a weaker one).
export function expectedStrongest(
  sources: readonly { value: number; uptime: number }[],
): { expected: number; uptime: number; strongest: number } {
  const sorted = [...sources].sort((a, b) => b.value - a.value);
  let expected = 0;
  let none = 1;
  for (const s of sorted) {
    expected += s.uptime * none * s.value;
    none *= 1 - s.uptime;
  }
  return { expected, uptime: sorted.length === 0 ? 0 : 1 - none, strongest: sorted[0]?.value ?? 0 };
}

const sumOf = (effects: readonly ActiveEffect[], type: ActiveEffect["effect"]["type"]) =>
  effects.reduce((acc, e) => (e.effect.type === type ? acc + e.value : acc), 0);

// https://witchfire.wiki.gg/wiki/Elements: Ailment Power beads add to a shared multiplier.
export const ailmentPower = (effects: readonly ActiveEffect[]): number => 1 + sumOf(effects, "ailmentPower");

const durationSum = (effects: readonly ActiveEffect[], mode: "relative" | "flat" | "separate") =>
  effects.reduce((acc, e) => (e.effect.type === "statusDuration" && e.effect.mode === mode ? acc + e.value : acc), 0);

// A-DURATION: max(0, ED · (1 + Σ relative) + Σ flat) · max(0, 1 + Σ separate), shortened by the target's resistance.
// Elemental Duration (Witchery) scales the relative part; flat effects (Acute Ailment Bead -70 %) add to it.
export const durationFactor = (
  effects: readonly ActiveEffect[], elementalDuration: number, resistance: number | undefined,
): number =>
  Math.max(0, elementalDuration * (1 + durationSum(effects, "relative")) + durationSum(effects, "flat")) *
  Math.max(0, 1 + durationSum(effects, "separate")) *
  Math.max(0, 1 - (resistance ?? 0) / 100);

// A-DURATION: a status lasts a different time on each enemy rank (game.statuses.durations); 1 when a row is unknown.
export function rankDurationRatio(status: StatusKey, row: Target["durationRow"], gameStatuses: GameStatuses): number {
  const at = gameStatuses.durations[row][status];
  const base = gameStatuses.durations.normal[status];
  if (at === null || base === null || !(base > 0)) return 1;
  return at / base;
}

const STATUSES: readonly StatusKey[] = ["burn", "freeze", "shock", "decay"];
const POWER_KEY: Record<StatusKey, TormentModifierKey> = {
  burn: "burnPowerUp", freeze: "freezePowerUp", shock: "shockPowerUp", decay: "decayPowerUp",
};
const UPTIME_ID: Record<StatusKey, string> = {
  burn: "A-UPTIME-BURN", freeze: "A-UPTIME-FREEZE", shock: "A-UPTIME-SHOCK", decay: "A-UPTIME-DECAY",
};

export function computeStatuses(input: StatusInput): StatusState {
  const { effects, target, elements, track } = input;
  const ap = ailmentPower(effects);
  const tickBonus = 1 + sumOf(effects, "decayTick");
  const freezeTaken = input.gameStatuses.freeze.damageTakenMultiplier - 1;
  // Barachiel's weapon status power raises the magnitude of statuses that come from the weapon.
  const weaponPower = effects.some((e) => e.effect.type === "weaponStatusPower")
    ? 1 + effects.reduce((acc, e) => (e.effect.type === "weaponStatusPower" ? acc + e.value * classUptime(e.effect.uptime, track) : acc), 0)
    : 1;
  // Dulled Witchcraft cuts the power of statuses that come from spells.
  const spellPower = effects.some((e) => e.effect.type === "spellStatusPower")
    ? Math.max(0, 1 + effects.reduce((acc, e) => (e.effect.type === "spellStatusPower" ? acc + e.value * classUptime(e.effect.uptime, track) : acc), 0))
    : 1;

  const compute = (s: StatusKey): StatusLine => {
    const own = effects.filter((e) => e.effect.type === "status" && e.effect.status === s);
    const d = rankDurationRatio(s, target.durationRow, input.gameStatuses) *
      durationFactor(effects, input.elementalDuration, target.resistances[s]);
    if (own.length > 0) track.use("A-DURATION");
    const override = track.optional(UPTIME_ID[s]);
    // A-T-POWER: Torments that greatly increase a status' power.
    const power = input.tormentKeys.has(POWER_KEY[s]) && (own.length > 0 || override !== null) ? track.value("A-T-POWER") : 1;
    const beads = (affected: boolean) => (affected ? ap : 1);

    const sources = own.flatMap((e) => {
      const f = e.effect;
      if (f.type !== "status") return [];
      let u0: number;
      if (typeof f.uptime === "string") u0 = classUptime(f.uptime, track);
      else {
        track.use("A-UPTIME");
        u0 = procUptime(f.uptime.on === "crit" ? input.critChance : input.blessedChance, f.uptime.seconds, input.rateOfFire);
      }
      let value: number;
      if (s === "burn") value = (f.magnitude ?? elements.burn.magnitude) * beads(f.affectedByBeads) * power;
      else if (s === "freeze") value = (f.magnitude ?? freezeTaken) * power;
      else if (s === "shock") value = (f.chain ?? 0) * beads(f.affectedByBeads) * power;
      else value = (f.tick ?? 0) * beads(f.affectedByBeads) * power * tickBonus;
      if (e.source.kind === "weapon") value *= weaponPower;
      else if (e.source.kind === "spell") value *= spellPower;
      return [{ value, uptime: coverage(u0, d) }];
    });
    const line = expectedStrongest(sources);
    if (override === null) return line;

    // A-UPTIME: a player override replaces the uptime; the strongest source (or the element default) sets the size.
    let base = line.strongest;
    if (sources.length === 0) {
      if (s === "burn") base = elements.burn.magnitude * ap * power;
      else if (s === "freeze") base = freezeTaken * power;
      else base = 0;
    }
    // An immune target (resistance 100 or more) never has the status, whatever the override says.
    if ((target.resistances[s] ?? 0) >= 100) return { uptime: 0, expected: 0, strongest: base };
    return { uptime: override, expected: override * base, strongest: base };
  };

  const burn = compute("burn");
  const freeze = compute("freeze");
  const shock = compute("shock");
  const decay = compute("decay");
  const stunUptime = input.tormentKeys.has("noStun") ? 0 : track.value("A-UPTIME-STUN");
  const lines = [burn, freeze, shock, decay];
  const anyUptime = 1 - lines.reduce((acc, l) => acc * (1 - l.uptime), 1);
  if (lines.filter((l) => l.uptime > 0).length + (stunUptime > 0 ? 1 : 0) >= 2) track.use("A-STATUS-IND");
  return { burn, freeze, shock, decay, stunUptime, anyUptime };
}

// https://witchfire.wiki.gg/wiki/Elements: Burn raises the damage taken; Shock makes Burn hit harder (x2.3).
// Freeze and Stun are not here: each is its own multiplying PostAdd factor in the hit (hit.ts, A-STACK).
export function hitStatusFactor(s: StatusState, elements: Elements, _gameStatuses: GameStatuses): number {
  return 1 + s.burn.expected * (1 + (elements.combos.shockBurnWeapon - 1) * s.shock.uptime);
}

// https://witchfire.wiki.gg/wiki/Elements#Shock: chains bounce to other targets, each bounce weaker; Air resistance reduces them.
export function chainShare(
  s: StatusState, extraTargets: number, airResistance: number | undefined, elements: Elements,
): number {
  let sum = 0;
  for (let k = 0; k < extraTargets; k++) sum += elements.shock.bounceFactor ** k;
  return s.shock.expected * sum * Math.max(0, 1 - (airResistance ?? 0) / 100);
}

// https://witchfire.wiki.gg/wiki/Elements#Decay_and_Burn: Burn raises Decay damage; Earth resistance reduces it.
// Stun does not boost it: StunDamageBoostModifier blocks Damage.DamageOverTime (plan decision 10).
export function decayTickDamage(
  s: StatusState, elements: Elements, _gameStatuses: GameStatuses, earthResistance: number | undefined,
): number {
  const { decayBurn } = elements.combos;
  return (
    s.decay.expected *
    (1 + (decayBurn - 1) * s.burn.uptime + decayBurn * s.burn.expected) *
    (1 + s.freeze.expected) *
    Math.max(0, 1 - (earthResistance ?? 0) / 100)
  );
}

// A-DECAY-TICK: Decay ticks 4 times per second (measured in game, test G10).
export function decayDps(
  s: StatusState, elements: Elements, gameStatuses: GameStatuses, earthResistance: number | undefined, track: AssumptionTracker,
): number {
  if (!(s.decay.expected > 0)) return 0;
  return decayTickDamage(s, elements, gameStatuses, earthResistance) * track.value("A-DECAY-TICK");
}

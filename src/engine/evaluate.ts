import type { GameData } from "../data/schema";
import { AssumptionTracker } from "./assumptions";
import { DEFAULT_SCENARIO, REFERENCE_ENEMIES, emptyBuild } from "./defaults";
import { ammoEconomy, burstHitDps, cycleSeconds, fireCycle, sustainedHitDps, sustainedShotsPerSecond } from "./cycle";
import { evaluationDistance } from "./distance";
import { explosionPerMagazine, explosionTargetFactor, slugsPerTarget } from "./explosion";
import { blessedAimChance, canCrit, clamp01, critChances, expectedHit } from "./hit";
import { indexData } from "./lookup";
import { isApproximate } from "./mathStatus";
import {
  effectsFor, resolveBuild, resolveTormentKeys, type ActiveEffect, type ResolvedBuild, type ResolvedWeapon,
} from "./resolve";
import { playerStats, type PlayerStats } from "./stats";
import { chainShare, computeStatuses, decayDps } from "./status";
import { bossTarget, crowdTarget, enemyTarget, type Target } from "./target";
import { weaponStats, type WeaponStats } from "./weaponStats";
import { effectiveHealth, timeToKill } from "./ttk";
import type {
  Build, BuildResult, EngineWarning, ResultStatusKey, Role, Scenario, StatusSummary, TtkResult, WeaponResult,
} from "./types";

const RESULT_STATUS_KEYS: readonly ResultStatusKey[] = ["burn", "freeze", "shock", "decay", "stun"];

/** A weapon's numbers in a build: its game-file row at its Mysterium, with the build's hooks and stats. */
function statsOfWeapon(
  data: GameData, rw: ResolvedWeapon, role: Role, effects: readonly ActiveEffect[], stats: PlayerStats, track: AssumptionTracker,
): WeaponStats {
  return weaponStats({
    weapon: rw.weapon, game: indexData(data).gameWeapons.get(rw.weapon.slug), override: rw.override, mysterium: rw.mysterium,
    role, effects, stats, values: data.game.values, track,
  });
}

export function evaluateBuild(build: Build, scenario: Scenario, data: GameData): BuildResult {
  const track = new AssumptionTracker(data.assumptions, scenario.overrides);
  const warnings: EngineWarning[] = [];
  const resolved: ResolvedBuild = resolveBuild(build, scenario, data, track, warnings);
  const keys = resolveTormentKeys(scenario, data, warnings);
  // Every weapon is measured at the same distance: the scenario's, 18 m under Torment IV, or null for its own full-damage range.
  const { rangeRuleM } = data.game.torments;
  const distance = evaluationDistance(scenario.distance, keys, rangeRuleM);
  const index = indexData(data);
  const stats = playerStats(build.attributes, data.game.stats, track);
  const referenceSlugs = REFERENCE_ENEMIES.filter((slug) => index.enemies.has(slug));
  // The chosen enemy's time to kill comes first, then the reference enemies without it.
  const chosenSlug = scenario.target === "enemy" && scenario.enemy !== null && index.enemies.has(scenario.enemy) ? scenario.enemy : null;
  const ttkSlugs = chosenSlug === null ? referenceSlugs : [chosenSlug, ...referenceSlugs.filter((slug) => slug !== chosenSlug)];

  // Targets: Main and Demonic on the chosen one, Backup on the other one.
  // Crowd and Boss are built lazily so their assumptions are listed only when a weapon is measured on them.
  type Lazy = { label: string; get: () => Target };
  const lazy = (label: string, make: () => Target): Lazy => {
    let cached: Target | null = null;
    return { label, get: () => (cached ??= make()) };
  };
  const crowd = lazy("crowd", () => crowdTarget(scenario, track));
  const boss = lazy("boss", bossTarget);
  let enemy: Target | null = null;
  if (scenario.target === "enemy") {
    if (scenario.enemy === null) warnings.push({ code: "unknownItem" });
    else enemy = enemyTarget(scenario.enemy, scenario.variant, data, track, warnings);
  }
  const primary: Lazy = enemy ? { label: enemy.label, get: () => enemy } : scenario.target === "boss" ? boss : crowd;
  const secondary: Lazy = enemy ? primary : primary === crowd ? boss : crowd;

  const disabledResult = (rw: ResolvedWeapon, role: Role, label: string): WeaponResult => {
    const none: StatusSummary = { uptime: 0, magnitude: 0 };
    return {
      slug: rw.weapon.slug, role, target: label, approximate: isApproximate(data, rw.weapon), disabled: true,
      rangeM: { hip: 0, aimed: 0 }, distance,
      hit: { base: 0, critFactor: 0, bonusFactor: 0, resistanceFactor: 0, falloffFactor: 0, rangeFactor: 0, statusFactor: 0, expected: 0 },
      statuses: { burn: { ...none }, freeze: { ...none }, shock: { ...none }, decay: { ...none }, stun: { ...none } },
      burstDps: 0, sustainedDps: 0, chainDps: 0, dotDps: 0, crowdHitDps: 0, explosionDps: 0, ammoEconomy: 0,
      ttk: ttkSlugs.map((enemy) => ({ enemy, variant: "normal" as const, shots: null, seconds: null })),
    };
  };

  const evaluateWeapon = (rw: ResolvedWeapon, role: Role, lazyTarget: Lazy): WeaponResult => {
    if (resolved.disabled.has(role)) return disabledResult(rw, role, lazyTarget.label);
    const target = lazyTarget.get();
    const { weapon } = rw;
    const effects = effectsFor(resolved, role);
    const elements = data.elements;
    const gameStatuses = data.game.statuses;
    const ws = statsOfWeapon(data, rw, role, effects, stats, track);
    if (keys.has("critOnly") && ws.noCrit) warnings.push({ code: "critOnlyNoCrit", slug: weapon.slug });
    // The planner always shows the aimed range, so it is in use whenever the game files give a falloff.
    if (ws.falloff !== null) track.use("A-ADS-RANGE");
    const cycle = fireCycle(ws, role, effects, track, weapon);
    // Under noCrits, or with a weapon that cannot crit, nothing crits, so the crit assumptions are not read.
    const critable = canCrit(keys, ws);
    // A-BLESSED: beads add to the chance after the curve; listed when a bead does (or the player overrides the base).
    if (critable && effects.some((e) => e.effect.type === "blessedAim" && e.value !== 0)) track.use("A-BLESSED");
    const blessedChance = critable ? blessedAimChance(track.optional("A-BLESSED") ?? stats.blessedAimChance, effects) : 0;
    const chances = critable
      ? critChances(clamp01(track.value("A-WEAKSPOT")), blessedChance, keys)
      : { crit: 0, blessed: 0 };
    const measure = (at: Target) => {
      const statuses = computeStatuses({
        effects, target: at, critChance: chances.crit, blessedChance: chances.blessed, rateOfFire: cycle.rateOfFire,
        tormentKeys: keys, elements, gameStatuses, elementalDuration: stats.elementalDuration, track,
      });
      const hit = expectedHit({
        weapon, ws, role, effects, blessedChance, target: at, statuses, tormentKeys: keys, elements, gameStatuses, distance, rangeRuleM, track,
      });
      return { statuses, hit };
    };

    const { statuses, hit } = measure(target);
    const share = chainShare(statuses, target.extraTargets, target.resistances.air, elements);
    if (share > 0 && statuses.burn.uptime > 0) track.use("A-SHOCK-BURN");

    const hitDps = sustainedHitDps(hit.expected, cycle);
    const chainDps = hitDps * share;
    const dotDps = decayDps(statuses, elements, gameStatuses, target.resistances.earth, track);
    const crowdDamage = effects.reduce((acc, e) => (e.effect.type === "crowdHitOnCrit" ? acc + e.effect.damage : acc), 0);
    const crowdPerShot = crowdDamage * target.extraTargets * chances.crit;
    const crowdHitDps = crowdPerShot * sustainedShotsPerSecond(cycle);

    // Hangfire's slug explosions come in the reload: whole slugs, split over the crowd, and they add no time (A-HANGFIRE, A-HANGFIRE-RULES).
    let explosionPerMag = 0;
    if (ws.lodgedExplosion && cycle.rateOfFire > 0) {
      const slugs = Math.floor(cycle.shotsPerMag + 1e-9);
      const targets = target.kind === "crowd" ? 1 + target.extraTargets : 1;
      explosionPerMag = explosionPerMagazine(ws.lodgedExplosion, slugs, targets)
        * explosionTargetFactor(statuses, elements, gameStatuses, target, ws.lodgedExplosion.damageType);
      if (explosionPerMag > 0) {
        track.use("A-HANGFIRE");
        track.use("A-HANGFIRE-RULES");
        if (slugsPerTarget(slugs, targets) > 4) track.use("A-HANGFIRE-TAIL");
      }
    }
    const explosionDps = explosionPerMag > 0 ? explosionPerMag / cycleSeconds(cycle) : 0;

    const ttk: TtkResult[] = ttkSlugs.flatMap((slug) => {
      const at = enemyTarget(slug, scenario.variant, data, track, null);
      if (!at) return [];
      track.use("A-TTK");
      const m = measure(at);
      const health = effectiveHealth(at, effects, keys, track);
      const result = health === null ? { shots: null, seconds: null } : timeToKill(health, m.hit.expected, cycle);
      return [{ enemy: slug, variant: at.variant, ...result }];
    });

    const summary = (line: { uptime: number; strongest: number }): StatusSummary => ({ uptime: line.uptime, magnitude: line.strongest });
    const resultStatuses = Object.fromEntries(RESULT_STATUS_KEYS.map((k) => [k, k === "stun"
      ? { uptime: statuses.stunUptime, magnitude: gameStatuses.stun.damageTakenMultiplier - 1 }
      : summary(statuses[k])])) as Record<ResultStatusKey, StatusSummary>;

    return {
      slug: weapon.slug, role, target: target.label, approximate: isApproximate(data, weapon), disabled: false,
      rangeM: { hip: ws.rangeM.hip, aimed: ws.rangeM.aimed }, distance,
      hit, statuses: resultStatuses,
      burstDps: burstHitDps(hit.expected, cycle) * (1 + share) + dotDps + crowdPerShot * cycle.rateOfFire,
      sustainedDps: hitDps + chainDps + dotDps + crowdHitDps + explosionDps,
      chainDps, dotDps, crowdHitDps, explosionDps,
      ammoEconomy: ammoEconomy(hit.expected, cycle, share) + explosionPerMag * cycle.magazines,
      ttk,
    };
  };

  const run = (role: Role, target: Lazy) => {
    const rw = resolved.weapons[role];
    return rw ? evaluateWeapon(rw, role, target) : null;
  };
  const main = run("main", primary);
  const backup = run("backup", secondary);
  const demonic = run("demonic", primary);
  return { main, backup, demonic, assumptionsUsed: track.list(), warnings, ammoRelevant: keys.has("noAmmoDrops") };
}

/**
 * The neutral setup of the Library: the weapon alone at Mysterium 0 in an empty build (attributes 0), measured in the
 * default scenario (a Crowd, distance null); null for an unknown weapon.
 */
function neutralBuild(data: GameData, slug: string): { build: Build; role: Role } | null {
  const weapon = indexData(data).weapons.get(slug);
  if (!weapon) return null;
  const demonic = weapon.range === "Demonic";
  const weapons: Build["weapons"] = demonic
    ? { main: null, backup: null, demonic: slug }
    : { main: { slug, mysterium: 0 }, backup: null, demonic: null };
  return { build: { ...emptyBuild(), weapons }, role: demonic ? "demonic" : "main" };
}

/** Sustained DPS of one weapon in the neutral setup; null for an unknown weapon. */
export function neutralSustainedDps(data: GameData, weaponSlug: string): number | null {
  const neutral = neutralBuild(data, weaponSlug);
  if (!neutral) return null;
  return evaluateBuild(neutral.build, DEFAULT_SCENARIO, data)[neutral.role]?.sustainedDps ?? null;
}

/** The numbers of one weapon in the neutral setup, the same ones its neutral DPS uses; null for an unknown weapon. */
export function neutralWeaponStats(data: GameData, slug: string): WeaponStats | null {
  const neutral = neutralBuild(data, slug);
  if (!neutral) return null;
  const track = new AssumptionTracker(data.assumptions, DEFAULT_SCENARIO.overrides);
  const resolved = resolveBuild(neutral.build, DEFAULT_SCENARIO, data, track, []);
  const rw = resolved.weapons[neutral.role];
  if (!rw) return null;
  const stats = playerStats(neutral.build.attributes, data.game.stats, track);
  return statsOfWeapon(data, rw, neutral.role, effectsFor(resolved, neutral.role), stats, track);
}

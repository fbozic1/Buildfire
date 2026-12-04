import type { GameData } from "../data/schema";
import { AssumptionTracker } from "./assumptions";
import { DEFAULT_SCENARIO, REFERENCE_ENEMIES, emptyBuild } from "./defaults";
import { ammoEconomy, burstHitDps, fireCycle, sustainedHitDps, sustainedShotsPerSecond } from "./cycle";
import { blessedAimChance, critChances, expectedHit } from "./hit";
import { indexData } from "./lookup";
import { isApproximate } from "./mathStatus";
import { effectsFor, resolveBuild, resolveTormentKeys, type ResolvedBuild, type ResolvedWeapon } from "./resolve";
import { playerStats } from "./stats";
import { chainShare, computeStatuses, decayDps } from "./status";
import { bossTarget, crowdTarget, enemyTarget, type Target } from "./target";
import { weaponStats } from "./weaponStats";
import { effectiveHealth, timeToKill } from "./ttk";
import type {
  Build, BuildResult, EngineWarning, ResultStatusKey, Role, Scenario, StatusSummary, TtkResult, WeaponResult,
} from "./types";

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const RESULT_STATUS_KEYS: readonly ResultStatusKey[] = ["burn", "freeze", "shock", "decay", "stun"];

export function evaluateBuild(build: Build, scenario: Scenario, data: GameData): BuildResult {
  const track = new AssumptionTracker(data.assumptions, scenario.overrides);
  const warnings: EngineWarning[] = [];
  const resolved: ResolvedBuild = resolveBuild(build, scenario, data, track, warnings);
  const keys = resolveTormentKeys(scenario, data, warnings);
  const index = indexData(data);
  const stats = playerStats(build.attributes, data.game.stats, track);
  const referenceSlugs = REFERENCE_ENEMIES.filter((slug) => index.enemies.has(slug));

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
      hit: { base: 0, critFactor: 0, bonusFactor: 0, resistanceFactor: 0, rangeFactor: 0, statusFactor: 0, expected: 0 },
      statuses: { burn: { ...none }, freeze: { ...none }, shock: { ...none }, decay: { ...none }, stun: { ...none } },
      burstDps: 0, sustainedDps: 0, chainDps: 0, dotDps: 0, crowdHitDps: 0, ammoEconomy: 0,
      ttk: referenceSlugs.map((enemy) => ({ enemy, variant: "normal" as const, shots: null, seconds: null })),
    };
  };

  const evaluateWeapon = (rw: ResolvedWeapon, role: Role, lazyTarget: Lazy): WeaponResult => {
    if (resolved.disabled.has(role)) return disabledResult(rw, role, lazyTarget.label);
    const target = lazyTarget.get();
    const { weapon } = rw;
    const effects = effectsFor(resolved, role);
    const elements = data.elements;
    const gameStatuses = data.game.statuses;
    const ws = weaponStats({
      weapon, game: index.gameWeapons.get(weapon.slug), override: rw.override ?? null, mysterium: rw.mysterium, role, effects, stats,
      values: data.game.values, track,
    });
    const cycle = fireCycle(ws, role, effects, track, weapon);
    // Under noCrits, or with a weapon that cannot crit, nothing crits, so the crit assumptions are not read.
    const canCrit = !keys.has("noCrits") && !ws.noCrit;
    // A-BLESSED: beads add to the chance after the curve; listed when a bead does (or the player overrides the base).
    if (canCrit && effects.some((e) => e.effect.type === "blessedAim" && e.value !== 0)) track.use("A-BLESSED");
    const blessedChance = canCrit ? blessedAimChance(track.optional("A-BLESSED") ?? stats.blessedAimChance, effects) : 0;
    const chances = canCrit
      ? critChances(clamp01(track.value("A-WEAKSPOT")), blessedChance, keys)
      : { crit: 0, blessed: 0 };
    const measure = (at: Target) => {
      const statuses = computeStatuses({
        effects, target: at, critChance: chances.crit, blessedChance: chances.blessed, rateOfFire: cycle.rateOfFire,
        tormentKeys: keys, elements, gameStatuses, elementalDuration: stats.elementalDuration, track,
      });
      const hit = expectedHit({ weapon, ws, role, effects, blessedChance, target: at, statuses, tormentKeys: keys, elements, gameStatuses, track });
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

    const ttk: TtkResult[] = referenceSlugs.flatMap((slug) => {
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
      hit, statuses: resultStatuses,
      burstDps: burstHitDps(hit.expected, cycle) * (1 + share) + dotDps + crowdPerShot * cycle.rateOfFire,
      sustainedDps: hitDps + chainDps + dotDps + crowdHitDps,
      chainDps, dotDps, crowdHitDps,
      ammoEconomy: ammoEconomy(hit.expected, cycle, share),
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

/** Sustained DPS of one weapon in the neutral setup (Mysterium 0, empty build, default scenario); null for an unknown weapon. */
export function neutralSustainedDps(data: GameData, weaponSlug: string): number | null {
  const weapon = indexData(data).weapons.get(weaponSlug);
  if (!weapon) return null;
  const demonic = weapon.range === "Demonic";
  const build: Build = {
    ...emptyBuild(),
    weapons: demonic
      ? { main: null, backup: null, demonic: weaponSlug }
      : { main: { slug: weaponSlug, mysterium: 0 }, backup: null, demonic: null },
  };
  return evaluateBuild(build, DEFAULT_SCENARIO, data)[demonic ? "demonic" : "main"]?.sustainedDps ?? null;
}

import { DEFAULT_SCENARIO, evaluateBuild } from "../../engine";
import type { Build, BuildResult, Scenario, Variant, WeaponResult } from "../../engine";
import type { GameData, GameEnemy, Vault, VaultGuardian } from "../../data/schema";
import { pickBuild, type TormentPick } from "../optimizer/model";
import { DASH_STAMINA_BEAD, STYLE_DISTANCE_M, type TormentStyle } from "../optimizer/styles";
import { whySentence } from "../optimizer/why";
import type { PlannerState } from "../planner/state";

export type VaultBuild = { pick: TormentPick; score: number; prophecies: string[] };
export type VaultEnemyResult = { slug: string; main: WeaponResult | null; backup: WeaponResult | null };

export function findVault(id: string, data: GameData): Vault | undefined {
  return data.vaults.find((v) => v.id === id);
}

const copies = new WeakMap<GameData, WeakMap<Vault, GameData>>();

/** data, or a cached copy whose game enemies carry the vault guardians' confirmed resistances. */
export function vaultGameData(vault: Vault, data: GameData): GameData {
  const confirmed = vault.guardians.filter((g) => Object.keys(g.resistances).length > 0);
  if (confirmed.length === 0) return data;
  let byVault = copies.get(data);
  if (!byVault) copies.set(data, (byVault = new WeakMap()));
  const cached = byVault.get(vault);
  if (cached) return cached;
  const enemies: GameEnemy[] = data.game.enemies.map((e) => {
    const g = confirmed.find((c) => c.slug === e.slug);
    return g ? { ...e, resistances: { ...e.resistances, ...g.resistances } } : e;
  });
  const copy: GameData = { ...data, game: { ...data.game, enemies } };
  byVault.set(vault, copy);
  return copy;
}

function gnosisOf(vault: Vault): Build["gnosis"] {
  return Math.min(7, Math.max(0, Math.trunc(vault.gnosis))) as Build["gnosis"];
}

function vaultScenario(style: TormentStyle): Scenario {
  return {
    ...DEFAULT_SCENARIO, target: "crowd", enemy: null, variant: "normal", torment: null, alphaModifiers: [],
    ignoreAttributes: false, overrides: {}, distance: STYLE_DISTANCE_M[style],
  };
}

/** Crowd target at the style's distance, no Torment, the vault's Gnosis: the card's and the planner link's state. */
export function vaultState(pick: TormentPick, vault: Vault, style: TormentStyle, data: GameData): PlannerState {
  const styleLocked = style === "hitAndRun" ? [DASH_STAMINA_BEAD] : [];
  return { build: pickBuild(pick, styleLocked, gnosisOf(vault), data), scenario: vaultScenario(style) };
}

/** Only the Main (Mysterium III), no beads and attributes 0: the baseline for the "why" sentence. */
export function vaultBareState(main: string, vault: Vault, style: TormentStyle, data: GameData): PlannerState {
  const bare: TormentPick = {
    main, backup: null, demonic: null, lightSpell: null, heavySpell: null, relic: null, fetish: null, ring: null, beads: [],
  };
  const { build } = vaultState(bare, vault, "long", data);
  return { build, scenario: vaultScenario(style) };
}

function uniqueEnemies(vault: Vault): Vault["enemies"] {
  const seen = new Set<string>();
  return vault.enemies.filter((e) => !seen.has(e.slug) && seen.add(e.slug));
}

/** The whole result against each of the vault's enemies, each evaluated once. */
function enemyResults(build: Build, scenario: Scenario, vault: Vault, data: GameData): BuildResult[] {
  const gd = vaultGameData(vault, data);
  return uniqueEnemies(vault).map((e) =>
    evaluateBuild(build, { ...scenario, target: "enemy", enemy: e.slug, variant: e.variant }, gd));
}

export function vaultResults(build: Build, scenario: Scenario, vault: Vault, data: GameData): VaultEnemyResult[] {
  const slugs = uniqueEnemies(vault).map((e) => e.slug);
  return enemyResults(build, scenario, vault, data).map((r, i) => ({ slug: slugs[i]!, main: r.main, backup: r.backup }));
}

const mean = (values: readonly number[]) => (values.length === 0 ? 0 : values.reduce((a, b) => a + b, 0) / values.length);
const finite = (n: number) => (Number.isFinite(n) ? n : 0);

/** Mean Main sustained DPS over vaultResults; a non-finite value counts as 0. */
export function vaultScore(build: Build, scenario: Scenario, vault: Vault, data: GameData): number {
  return mean(vaultResults(build, scenario, vault, data).map((r) => finite(r.main?.sustainedDps ?? 0)));
}

/**
 * For the search: the result against the vault's first enemy, with Main and Backup sustainedDps and Demonic ammoEconomy
 * replaced by their means over the vault; a non-finite value counts as 0.
 */
export function vaultEvaluate(vault: Vault): typeof evaluateBuild {
  return (build, scenario, data) => {
    const results = enemyResults(build, scenario, vault, data);
    const base = results[0]!;
    const withMean = (role: "main" | "backup" | "demonic", field: "sustainedDps" | "ammoEconomy"): WeaponResult | null => {
      const w = base[role];
      return w && { ...w, [field]: mean(results.map((r) => finite(r[role]?.[field] ?? 0))) };
    };
    return {
      ...base,
      main: withMean("main", "sustainedDps"), backup: withMean("backup", "sustainedDps"), demonic: withMean("demonic", "ammoEconomy"),
    };
  };
}

/** A-VARIANT: Elite and Ascended each double health, together they quadruple it. */
function variantMultiplier(variant: Variant): number {
  if (variant === "normal") return 1;
  return variant === "eliteAscended" ? 4 : 2;
}

/** health x (healthMultiplier ?? 1) x variant multiplier / dps; null when dps is not above 0 or not finite. */
export function guardianSeconds(guardian: VaultGuardian, dps: number, vault: Vault, data: GameData): number | null {
  if (!Number.isFinite(dps) || dps <= 0) return null;
  const enemy = vaultGameData(vault, data).game.enemies.find((e) => e.slug === guardian.slug);
  if (!enemy) return null;
  const variant = vault.enemies.find((e) => e.slug === guardian.slug)?.variant ?? "normal";
  return (enemy.health * (guardian.healthMultiplier ?? 1) * variantMultiplier(variant)) / dps;
}

/** The WeaponResult of the first entry, with the fields whySentence reads averaged over all. */
export function averageResult(results: readonly WeaponResult[]): WeaponResult {
  const first = results[0]!;
  const avg = (get: (r: WeaponResult) => number) => mean(results.map(get));
  return {
    ...first,
    hit: {
      ...first.hit,
      critFactor: avg((r) => r.hit.critFactor), bonusFactor: avg((r) => r.hit.bonusFactor), rangeFactor: avg((r) => r.hit.rangeFactor),
    },
    sustainedDps: avg((r) => r.sustainedDps), chainDps: avg((r) => r.chainDps), dotDps: avg((r) => r.dotDps),
    crowdHitDps: avg((r) => r.crowdHitDps), explosionDps: avg((r) => r.explosionDps),
  };
}

function mainResults(state: PlannerState, vault: Vault, data: GameData): WeaponResult[] {
  return vaultResults(state.build, state.scenario, vault, data).flatMap((r) => (r.main ? [r.main] : []));
}

export function vaultWhy(pick: TormentPick, vault: Vault, style: TormentStyle, data: GameData): string {
  const main = mainResults(vaultState(pick, vault, style, data), vault, data);
  const bare = mainResults(vaultBareState(pick.main, vault, style, data), vault, data);
  if (main.length === 0 || bare.length === 0) return "Its own damage carries the build.";
  return whySentence(averageResult(main), averageResult(bare), new Set());
}

const ELEMENTS = [["physical", "Physical"], ["fire", "Fire"], ["earth", "Earth"], ["water", "Water"], ["air", "Air"]] as const;
const STATUSES = [["fire", "Burn"], ["earth", "Decay"], ["water", "Freeze"], ["air", "Shock"]] as const;

function list(items: readonly string[], joiner: "and" | "or"): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} ${joiner} ${items[items.length - 1]}`;
}

export function resistanceSentence(vault: Vault, data: GameData): string {
  const enemies = uniqueEnemies(vault).flatMap((e) => data.game.enemies.find((g) => g.slug === e.slug) ?? []);
  const half = enemies.length / 2;
  const resist = ELEMENTS.flatMap(([key, label], order) => {
    const values = enemies.map((e) => e.resistances[key]);
    return values.filter((v) => v > 0).length > half ? [{ label, order, average: mean(values) }] : [];
  }).sort((a, b) => b.average - a.average || a.order - b.order).map((r) => r.label);
  const none = enemies.length === 0 ? [] : ELEMENTS.filter(([key]) => enemies.every((e) => e.resistances[key] <= 0)).map(([, label]) => label);
  const strong = STATUSES.filter(([key]) => enemies.filter((e) => e.statusResistances[key] >= 0.5).length > half).map(([, label]) => label);
  const parts = [
    resist.length > 0 ? `Most enemies here resist ${list(resist, "and")}.` : "",
    none.length > 0 ? `None resist ${list(none, "or")}.` : "",
    strong.length > 0 ? `Most strongly resist ${list(strong, "and")}.` : "",
  ].filter((p) => p !== "");
  return parts.length > 0 ? parts.join(" ") : "No element stands out here.";
}

/** 1500 -> "25:00", 390 -> "6:30". */
export function formatTimer(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

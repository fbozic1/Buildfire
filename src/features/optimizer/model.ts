import { DEFAULT_ATTRIBUTES, DEFAULT_SCENARIO, emptyBuild } from "../../engine";
import type { Build, BuildResult, Mysterium, TormentId } from "../../engine";
import { AttributeSchema } from "../../data/schema";
import type { Attribute, GameData, TormentModifierKey } from "../../data/schema";
import type { PlannerState } from "../planner/state";
import { DEFAULT_LOCKED_TIP_BEADS, STYLE_DISTANCE_M, defaultTormentStyle, type TormentStyle } from "./styles";

export type TormentTarget = "crowd" | "boss";
export type TormentSettings = {
  torment: TormentId;
  alphaModifiers: TormentModifierKey[];
  target: TormentTarget;
  /** 0-1, the A-WEAKSPOT assumption. */
  weakSpot: number;
  style: TormentStyle;
  lockedBeads: string[];
};
export type TormentPick = {
  main: string;
  backup: string | null;
  demonic: string | null;
  lightSpell: string | null;
  heavySpell: string | null;
  relic: string | null;
  fetish: string | null;
  ring: string | null;
  beads: string[];
};
export type TormentBuild = { pick: TormentPick; score: number };

const MYSTERIUM_III: Mysterium = 3;
const WEAK_SPOT_ID = "A-WEAKSPOT";

/** The A-WEAKSPOT value from the assumption registry (0.4). */
export function defaultWeakSpot(data: GameData): number {
  return data.assumptions.find((a) => a.id === WEAK_SPOT_ID)?.value ?? 0;
}

/** The Torment's advised beads that are locked by default, in the data's order. */
function defaultLockedBeads(torment: TormentId, data: GameData): string[] {
  const tips = data.torments.find((t) => t.id === torment)?.tipBeads ?? [];
  return tips.filter((slug) => DEFAULT_LOCKED_TIP_BEADS.includes(slug));
}

export function defaultTormentSettings(torment: TormentId, data: GameData): TormentSettings {
  return {
    torment, alphaModifiers: [], target: "crowd", weakSpot: defaultWeakSpot(data), style: defaultTormentStyle(torment, []),
    lockedBeads: defaultLockedBeads(torment, data),
  };
}

/** Whether the settings are the defaults the stored builds were computed for (the target is free): not Alpha. */
export function isDefaultTormentSettings(settings: TormentSettings, data: GameData): boolean {
  if (settings.torment === "alpha") return false;
  const locked = defaultLockedBeads(settings.torment, data);
  const chosen = new Set(settings.lockedBeads);
  const same = chosen.size === locked.length && locked.every((slug) => chosen.has(slug));
  return settings.style === defaultTormentStyle(settings.torment, settings.alphaModifiers)
    && settings.weakSpot === defaultWeakSpot(data) && same;
}

/** Each attribute is the highest requirement any of the beads has for it; the rest are 0. */
export function requiredAttributes(beads: readonly string[], data: GameData): Record<Attribute, number> {
  const out: Record<Attribute, number> = { ...DEFAULT_ATTRIBUTES };
  for (const slug of beads) {
    const bead = data.beads.find((b) => b.slug === slug);
    if (!bead) continue;
    for (const r of bead.requirements) if (r.value > out[r.attribute]) out[r.attribute] = r.value;
  }
  const ordered = {} as Record<Attribute, number>;
  for (const a of AttributeSchema.options) ordered[a] = out[a];
  return ordered;
}

/** The modifiers in force: the Torment's own, or the chosen ones for Alpha. */
export function tormentKeys(settings: TormentSettings, data: GameData): Set<TormentModifierKey> {
  if (settings.torment === "alpha") return new Set(settings.alphaModifiers);
  const torment = data.torments.find((t) => t.id === settings.torment);
  const keys = new Set<TormentModifierKey>();
  for (const m of torment?.modifiers ?? []) if (m.key !== null) keys.add(m.key);
  return keys;
}

/** Main sustained DPS; with noAmmoDrops, the geometric mean of sustained DPS and ammo economy. 0 if unusable. */
export function tormentScore(result: BuildResult, keys: ReadonlySet<TormentModifierKey>): number {
  const main = result.main;
  if (!main) return 0;
  const score = keys.has("noAmmoDrops") ? Math.sqrt(main.sustainedDps * main.ammoEconomy) : main.sustainedDps;
  return Number.isFinite(score) ? score : 0;
}

function scenarioFor(settings: TormentSettings, data: GameData): PlannerState["scenario"] {
  const overrides: Record<string, number> = {};
  if (settings.weakSpot !== defaultWeakSpot(data)) overrides[WEAK_SPOT_ID] = settings.weakSpot;
  return {
    ...DEFAULT_SCENARIO,
    target: settings.target,
    enemy: null,
    variant: "normal",
    torment: settings.torment,
    alphaModifiers: settings.torment === "alpha" ? [...settings.alphaModifiers] : [],
    ignoreAttributes: false,
    overrides,
    distance: STYLE_DISTANCE_M[settings.style],
  };
}

function gnosisOf(settings: TormentSettings, data: GameData): Build["gnosis"] {
  const g = data.torments.find((t) => t.id === settings.torment)?.gnosis ?? 0;
  return Math.min(7, Math.max(0, Math.trunc(g))) as Build["gnosis"];
}

const m3 = (slug: string | null) => (slug === null ? null : { slug, mysterium: MYSTERIUM_III });

/** The pick as a build: the locked beads first, then the pick's, the attributes they require, everything at Mysterium III. */
export function pickBuild(pick: TormentPick, lockedBeads: readonly string[], gnosis: Build["gnosis"], data: GameData): Build {
  const beads = [...new Set([...lockedBeads, ...pick.beads])];
  return {
    ...emptyBuild(),
    weapons: { main: m3(pick.main), backup: m3(pick.backup), demonic: pick.demonic },
    lightSpell: m3(pick.lightSpell),
    heavySpell: m3(pick.heavySpell),
    relic: m3(pick.relic),
    fetish: m3(pick.fetish),
    ring: m3(pick.ring),
    beads,
    attributes: requiredAttributes(beads, data),
    gnosis,
  };
}

export function toPlannerState(pick: TormentPick, settings: TormentSettings, data: GameData): PlannerState {
  return { build: pickBuild(pick, settings.lockedBeads, gnosisOf(settings, data), data), scenario: scenarioFor(settings, data) };
}

/** Only the Main (Mysterium III), no beads and attributes 0: the baseline for the "why" sentence. */
export function bareState(main: string, settings: TormentSettings, data: GameData): PlannerState {
  const build: Build = {
    ...emptyBuild(),
    weapons: { main: m3(main), backup: null, demonic: null },
    gnosis: gnosisOf(settings, data),
  };
  return { build, scenario: scenarioFor(settings, data) };
}

import { evaluateBuild, isCorruptedArcanum } from "../../engine";
import type { GameData } from "../../data/schema";
import { metricValues } from "../planner/candidates";
import { formatShare } from "../planner/format";
import type { PlannerState } from "../planner/state";

// Ranks the Corrupted Arcana for the planner's build: what the next copy of each would cost in damage.

export type CorruptionTier = "free" | "mild" | "moderate" | "severe";
/** Copies already taken per Corrupted arcanum slug. */
export type TakenCounts = Readonly<Record<string, number>>;
export type CorruptionLosses = { main: number; backup: number; demonic: number };
export type RankedCorruption = {
  slug: string; name: string; tier: CorruptionTier;
  /** null for the arcana with a fixed tier */
  score: number | null; losses: CorruptionLosses | null;
  /** the explanation shown instead of, or after, the losses */
  note: string | null;
  taken: number;
};

export const SCORE_WEIGHTS = { main: 1, backup: 0.5, demonic: 0.25 } as const;
export const TIER_LIMITS = { free: 0.005, mild: 0.05, moderate: 0.15 } as const;
export const TIER_ORDER: readonly CorruptionTier[] = ["free", "mild", "moderate", "severe"];
export const TIER_LABELS: Record<CorruptionTier, string> = { free: "Free", mild: "Mild", moderate: "Moderate", severe: "Severe" };

type Role = "main" | "backup" | "demonic";
/** Arcana whose cost the damage math cannot see. `empty` is the weapon role a Depleted arcanum acts on. */
const FIXED: readonly { slug: string; tier: CorruptionTier; note: string; empty?: Role }[] = [
  { slug: "stamina-halved", tier: "severe", note: "Max Stamina halved: fewer sprints and dashes." },
  { slug: "dulled-stamina", tier: "severe", note: "Stamina comes back four times slower: fewer sprints and dashes." },
  { slug: "no-retreat", tier: "moderate", note: "Hard to back away or dash backwards from melee attacks." },
  { slug: "dulled-healing", tier: "moderate", note: "Healing does a quarter as much." },
  { slug: "stationary-scope", tier: "moderate", note: "You stand still while aiming down sights." },
  { slug: "depleted-primary", tier: "moderate", note: "Half the Main ammo reserves: you run dry sooner.", empty: "main" },
  { slug: "health-halved", tier: "mild", note: "Max Health halved: fine while you keep your distance." },
  { slug: "lifeleech", tier: "mild", note: "Costs half your current Health once." },
  { slug: "potion-loss", tier: "mild", note: "Costs one Healing Elixir once." },
  { slug: "grounded", tier: "mild", note: "No jumping in the air." },
  { slug: "brittle-knuckles", tier: "mild", note: "No melee. Melee is not in the math; the game files call it Numbed Fist." },
  { slug: "depleted-secondary", tier: "mild", note: "Half the Backup ammo reserves.", empty: "backup" },
  { slug: "depleted-demonic", tier: "mild", note: "Half the Demonic ammo reserves.", empty: "demonic" },
];
const EMPTY_NOTE = "No cost: that weapon is empty or already silent.";

type Slot = "lightSpell" | "heavySpell" | "relic" | "fetish" | "ring";
const SPELL_NOTE = "Direct spell damage is not in the math.";
const ITEM_NOTE = "Its other effects are lost too.";
/** Curses that stay at least Mild while one of their slots is filled, because the math cannot see what they cost. */
const MIN_MILD: Record<string, { slots: readonly Slot[]; note: string }> = {
  "silent-light-spell": { slots: ["lightSpell"], note: SPELL_NOTE },
  "silent-heavy-spell": { slots: ["heavySpell"], note: SPELL_NOTE },
  "dulled-witchcraft": { slots: ["lightSpell", "heavySpell"], note: SPELL_NOTE },
  "silent-ring": { slots: ["ring"], note: ITEM_NOTE },
  "silent-relic": { slots: ["relic"], note: ITEM_NOTE },
  "silent-fetish": { slots: ["fetish"], note: ITEM_NOTE },
};

export function corruptedSlugs(data: GameData): string[] {
  return data.arcana.filter((a) => isCorruptedArcanum(data, a.slug)).map((a) => a.slug);
}

/** The state with the taken copies added to the build's arcana; the input is not changed. */
export function withTaken(state: PlannerState, taken: TakenCounts, data: GameData): PlannerState {
  const added = Object.entries(taken).flatMap(([slug, n]) =>
    isCorruptedArcanum(data, slug) && Number.isInteger(n) && n > 0 ? Array.from({ length: n }, () => ({ slug, tier: 0 })) : [],
  );
  return { ...state, build: { ...state.build, arcana: [...state.build.arcana, ...added] } };
}

/** Weapon curses and the role they act on; a zero in that role may only come from stacked copies. */
const CURSE_ROLE: Record<string, Role> = {
  "dulled-primary": "main", "dulled-secondary": "backup", "silent-secondary": "backup",
  "dulled-demonic": "demonic", "silent-demonic": "demonic",
};
const STACK_NOTE = "Assumes repeated copies add up.";

/** Slots that an arcanum in the list already silences. */
function silencedSlots(arcana: readonly { slug: string }[], data: GameData): Set<string> {
  const slots = new Set<string>();
  for (const a of arcana) {
    const entry = data.effects.find((e) => e.kind === "arcanum" && e.slug === a.slug);
    for (const e of entry?.effects ?? []) if (e.type === "disableSlot") slots.add(e.slot);
  }
  return slots;
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

export function rankCorruptions(state: PlannerState, taken: TakenCounts, data: GameData): RankedCorruption[] {
  if (state.build.weapons.main === null) return [];
  const baseState = withTaken(state, taken, data);
  const baseResult = evaluateBuild(baseState.build, baseState.scenario, data);
  const [baseMain, baseBackup, baseDemonic] = metricValues(baseResult);
  const silenced = silencedSlots(baseState.build.arcana, data);
  const baseByRole: Record<Role, number> = { main: baseMain, backup: baseBackup, demonic: baseDemonic };
  const names = new Map(data.arcana.map((a) => [a.slug, a.name]));
  const row = (slug: string, tier: CorruptionTier, score: number | null, losses: CorruptionLosses | null, note: string | null): RankedCorruption =>
    ({ slug, name: names.get(slug) ?? slug, tier, score, losses, note, taken: taken[slug] ?? 0 });

  const fixedSlugs = new Set(FIXED.map((f) => f.slug));
  const computed: RankedCorruption[] = [];
  for (const slug of corruptedSlugs(data)) {
    if (fixedSlugs.has(slug)) continue;
    const candidate = withTaken(baseState, { [slug]: 1 }, data);
    const [main, backup, demonic] = metricValues(evaluateBuild(candidate.build, candidate.scenario, data));
    const loss = (base: number, after: number) => (base > 0 ? clamp01(1 - after / base) : 0);
    const losses = { main: loss(baseMain, main), backup: loss(baseBackup, backup), demonic: loss(baseDemonic, demonic) };
    const score = SCORE_WEIGHTS.main * losses.main + SCORE_WEIGHTS.backup * losses.backup + SCORE_WEIGHTS.demonic * losses.demonic;
    let tier: CorruptionTier =
      score < TIER_LIMITS.free ? "free" : score <= TIER_LIMITS.mild ? "mild" : score <= TIER_LIMITS.moderate ? "moderate" : "severe";
    let note: string | null = null;
    const min = MIN_MILD[slug];
    if (min && min.slots.some((s) => state.build[s] !== null && !silenced.has(s))) {
      if (tier === "free") tier = "mild";
      note = min.note;
    }
    const role = CURSE_ROLE[slug];
    if (role && tier === "free" && baseResult[role] && !baseResult[role]!.disabled && baseByRole[role] === 0) {
      tier = "mild";
      note = STACK_NOTE;
    }
    computed.push(row(slug, tier, score, losses, note));
  }
  // Array.sort is stable, so equal scores keep the order of corruptedSlugs.
  computed.sort((a, b) => a.score! - b.score!);

  const fixed = FIXED.map((f) => {
    const result = f.empty ? baseResult[f.empty] : undefined;
    if (f.empty && (!result || result.disabled)) return row(f.slug, "free", null, null, EMPTY_NOTE);
    return row(f.slug, f.tier, null, null, f.note);
  });

  const rank = (c: RankedCorruption) => TIER_ORDER.indexOf(c.tier);
  return TIER_ORDER.flatMap((_, t) => [...computed.filter((c) => rank(c) === t), ...fixed.filter((c) => rank(c) === t)]);
}

export function costText(c: RankedCorruption): string {
  if (c.losses === null) return c.note ?? "";
  const parts: [number, string][] = [
    [c.losses.main, "Main DPS"],
    [c.losses.backup, "Backup DPS"],
    [c.losses.demonic, "Demonic damage per load"],
  ];
  const shown = parts.filter(([loss]) => loss > TIER_LIMITS.free).map(([loss, label]) => `\u2212${formatShare(loss)} ${label}`);
  const text = shown.length > 0 ? shown.join(" \u00B7 ") : c.note ? `No DPS effect \u00B7 ${c.note}` : "No cost for this build";
  return c.note && shown.length > 0 ? `${text} \u00B7 ${c.note}` : text;
}

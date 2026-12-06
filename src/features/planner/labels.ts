import type { GameData } from "../../data/schema";
import { arcanumTierCount, itemMathNote, type Variant } from "../../engine";
import type { SlotRef } from "./state";

const WEAPON_LABELS = { main: "Main", backup: "Backup", demonic: "Demonic" } as const;
const GEAR_LABELS = {
  lightSpell: "Light spell", heavySpell: "Heavy spell", relic: "Relic", fetish: "Fetish", ring: "Ring",
} as const;

export function slotLabel(slot: SlotRef): string {
  switch (slot.kind) {
    case "weapon": return WEAPON_LABELS[slot.role];
    case "gear": return GEAR_LABELS[slot.slot];
    case "melee": return "Melee";
    case "incense": return "Incense";
    case "bead": return "Rosary";
    case "arcanum": return "Arcana";
    case "prophecy": return "Prophecies";
    case "enemy": return "Enemy";
  }
}

export function pickerTitle(slot: SlotRef): string {
  switch (slot.kind) {
    case "weapon": return `Choose ${WEAPON_LABELS[slot.role]} weapon`;
    case "gear": return `Choose ${GEAR_LABELS[slot.slot].toLowerCase()}`;
    case "melee": return "Choose melee weapon";
    case "incense": return "Choose incense";
    case "bead": return "Choose bead";
    case "arcanum": return "Choose arcanum";
    case "prophecy": return "Choose prophecy";
    case "enemy": return "Choose enemy";
  }
}

export const MYSTERIUM_LABELS = ["0", "I", "II", "III"];

const NUMERALS = ["I", "II", "III", "IV"];

/** The first run of two or more numbers split by "/", with an optional sign before it and a unit after it. */
const TIER_RUN = /([+-]?)(\d+(?:\.\d+)?(?:\s*\/\s*\d+(?:\.\d+)?)+)(?:\s*(%|s\b))?/;

/**
 * The labels of an arcanum's tiers, from its math note: "I · +15 %". The first "a / b / c" run of the note gives the
 * values, its sign and its unit apply to each. A note without such a run, or with a run of another length than the
 * tiers, gives the numerals alone.
 */
export function tierLabelsFromNote(note: string | null, count: number): string[] {
  const numeral = (i: number) => NUMERALS[i] ?? String(i + 1);
  const match = note === null ? null : TIER_RUN.exec(note);
  const values = match?.[2]?.split("/").map((v) => v.trim()) ?? [];
  if (!match || values.length !== count) return Array.from({ length: count }, (_, i) => numeral(i));
  const sign = match[1] ?? "";
  const unit = match[3] ? `\u00A0${match[3]}` : "";
  return values.map((v, i) => `${numeral(i)} \u00B7 ${sign}${v}${unit}`);
}

/** The labels of an arcanum's tier select, one per engine tier. */
export function arcanumTierLabels(data: GameData, slug: string): string[] {
  return tierLabelsFromNote(itemMathNote(data, "arcanum", slug), arcanumTierCount(data, slug));
}

export const VARIANT_LABELS: Record<Variant, string> = {
  normal: "Normal", elite: "Elite", ascended: "Ascended", eliteAscended: "Elite + Ascended",
};

export const HOOK_LABELS = { "in-math": "In math", assumed: "Assumed value", "not-in-math": "Not in math" } as const;

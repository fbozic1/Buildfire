import type { Arcanum, EffectLine } from "../../data/schema";
import type { Variant } from "../../engine";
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

/**
 * The tiers of an arcanum, one per value: its first effect line with several values; null for an arcanum with one
 * tier. The tier select offers them, and a link's tier past the last one is reset.
 */
export function arcanumTiers(arcanum: Arcanum): EffectLine | null {
  return arcanum.effects.find((e) => e.values.length > 1) ?? null;
}

export const VARIANT_LABELS: Record<Variant, string> = {
  normal: "Normal", elite: "Elite", ascended: "Ascended", eliteAscended: "Elite + Ascended",
};

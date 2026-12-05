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

export const VARIANT_LABELS: Record<Variant, string> = {
  normal: "Normal", elite: "Elite", ascended: "Ascended", eliteAscended: "Elite + Ascended",
};

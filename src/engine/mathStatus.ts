import type { GameData, MathStatus, Weapon } from "../data/schema";
import { indexData } from "./lookup";
import type { ItemKind } from "./types";

/** Fire modes the generic cycle model covers exactly. */
export const GENERIC_FIRE_MODES = ["Auto", "Semi-Auto", "Single Shot"] as const;

const EFFECT_KINDS: ReadonlySet<ItemKind> = new Set<ItemKind>(["bead", "arcanum", "spell", "magicalItem"]);

export function itemMathStatus(data: GameData, kind: ItemKind, slug: string): MathStatus {
  if (kind === "weapon") return "in-math";
  if (!EFFECT_KINDS.has(kind)) return "not-in-math";
  return indexData(data).effects.get(`${kind}:${slug}`)?.math ?? "not-in-math";
}

export function itemMathNote(data: GameData, kind: ItemKind, slug: string): string | null {
  return indexData(data).effects.get(`${kind}:${slug}`)?.note ?? null;
}

export function isApproximate(data: GameData, weapon: Weapon): boolean {
  const override = indexData(data).overrides.get(weapon.slug);
  if (override) return override.approximate;
  return !(GENERIC_FIRE_MODES as readonly string[]).includes(weapon.fireMode);
}

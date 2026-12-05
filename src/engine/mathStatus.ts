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

/** A weapon's note from weapon-overrides.json; null when it has none. */
export function weaponNote(data: GameData, slug: string): string | null {
  return indexData(data).overrides.get(slug)?.note ?? null;
}

/** "game" when any effect of the hook takes a value from the game's files. */
export function itemMathSource(data: GameData, kind: ItemKind, slug: string): "game" | "wiki" | null {
  const entry = indexData(data).effects.get(`${kind}:${slug}`);
  if (!entry) return null;
  return entry.effects.some((fx) => fx.gameFields !== undefined) ? "game" : "wiki";
}

export function isApproximate(data: GameData, weapon: Weapon): boolean {
  const override = indexData(data).overrides.get(weapon.slug);
  if (override) return override.approximate;
  return !(GENERIC_FIRE_MODES as readonly string[]).includes(weapon.fireMode);
}

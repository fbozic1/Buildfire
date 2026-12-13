import type { TormentId } from "../../engine";
import { TierSchema } from "../../data/schema";
import type { GameData, TormentModifierKey } from "../../data/schema";
import { formatMeters } from "../planner/format";

export type PlayStyle = "any" | "long" | "close" | "hitAndRun";
export type TormentStyle = Exclude<PlayStyle, "any">;
export const PLAY_STYLES: readonly PlayStyle[] = ["any", "long", "close", "hitAndRun"];
export const TORMENT_STYLES: readonly TormentStyle[] = ["long", "close", "hitAndRun"];
export const STYLE_LABELS: Record<PlayStyle, string> = { any: "Any", long: "Long range", close: "Close range", hitAndRun: "Hit and run" };
/** The A-STYLE-RANGE assumption. */
export const STYLE_DISTANCE_M: Record<TormentStyle, number> = { long: 25, close: 7, hitAndRun: 12 };
export const DASH_RINGS: readonly string[] = ["crown-of-fire", "dynamo-ring", "ring-of-excreta", "ring-of-obedience", "ring-of-thorns", "ring-of-wings", "shadowmist-ring"];
export const DASH_STAMINA_BEAD = "dash-stamina-bead";
export const DEFAULT_LOCKED_TIP_BEADS: readonly string[] = ["ailment-immunity-bead"];

export type WeaponStamina = { perShot: number; aimMin: number; aimMax: number };

/** null when the weapon has no game data or costs no stamina at all. */
export function weaponStamina(slug: string, data: GameData): WeaponStamina | null {
  const weapon = data.game.weapons.find((w) => w.slug === slug);
  const tier = weapon?.tiers.find((t) => t.rarity === "Common");
  if (!weapon || !tier) return null;
  const { staminaAimDrain: aim } = weapon;
  if (tier.staminaFireCost <= 0 && aim.max <= 0) return null;
  return { perShot: tier.staminaFireCost, aimMin: aim.min, aimMax: aim.max };
}

/** "long-range-bead" for a Sniper Rifle, "short-range-bead" for a Shotgun, when the weapon costs stamina; otherwise null. */
export function unwieldyBead(slug: string, data: GameData): string | null {
  if (!weaponStamina(slug, data)) return null;
  const type = data.weapons.find((w) => w.slug === slug)?.weaponType;
  if (type === "Sniper Rifle") return "long-range-bead";
  if (type === "Shotgun") return "short-range-bead";
  return null;
}

/** Whether a Backup may join a build with these beads: it costs no stamina, or its unwieldy bead is already in. */
export function backupAllowed(slug: string, beads: readonly string[], data: GameData): boolean {
  const bead = unwieldyBead(slug, data);
  return bead === null || beads.includes(bead);
}

/** Tier names from lowest to highest. */
const TIERS: readonly string[] = TierSchema.options;

export function mainAllowed(style: PlayStyle, slug: string, data: GameData): boolean {
  const weapon = data.weapons.find((w) => w.slug === slug);
  if (!weapon || weapon.range === "Demonic") return false;
  if (style === "any") return true;
  if (style === "long") return weapon.range === "Long";
  if (style === "close") return weapon.range === "Close";
  return weapon.mobility !== null && TIERS.indexOf(weapon.mobility) >= TIERS.indexOf("medium");
}

export function defaultTormentStyle(torment: TormentId, alphaModifiers: readonly TormentModifierKey[]): TormentStyle {
  if (torment === "i" || torment === "ii" || torment === "iii") return "close";
  if (torment === "alpha") return alphaModifiers.includes("rangeRuleClose") ? "close" : "hitAndRun";
  return "hitAndRun";
}

/** The beads a style requires for these weapons, in priority order: the weapons' unwieldy beads (no repeats), then DASH_STAMINA_BEAD for hitAndRun. [] for any. */
export function styleBeads(style: PlayStyle, weapons: readonly (string | null)[], data: GameData): string[] {
  if (style === "any") return [];
  const beads: string[] = [];
  for (const slug of weapons) {
    const bead = slug ? unwieldyBead(slug, data) : null;
    if (bead && !beads.includes(bead)) beads.push(bead);
  }
  if (style === "hitAndRun") beads.push(DASH_STAMINA_BEAD);
  return beads;
}

function nameOf(slug: string, data: GameData): string {
  return data.beads.find((b) => b.slug === slug)?.name ?? data.magicalItems.find((i) => i.slug === slug)?.name ?? slug;
}

export function staminaLine(slug: string, beads: readonly string[], data: GameData): string | null {
  const stamina = weaponStamina(slug, data);
  if (!stamina) return null;
  const bead = unwieldyBead(slug, data);
  if (bead && beads.includes(bead)) return `No stamina cost (${nameOf(bead, data)})`;
  let line = `Stamina: ${stamina.perShot} per shot`;
  if (stamina.aimMax > 0) {
    const aim = stamina.aimMin === stamina.aimMax ? `${stamina.aimMax}` : `${stamina.aimMin}\u2013${stamina.aimMax}`;
    line += `, ${aim} while aiming`;
  }
  return line;
}

/** null for any. */
export function styleLine(style: PlayStyle, distanceM: number, ring: string | null, required: readonly string[], data: GameData): string | null {
  if (style === "any") return null;
  const parts = [STYLE_LABELS[style], formatMeters(distanceM)];
  if (style === "hitAndRun" && ring) parts.push(nameOf(ring, data));
  for (const slug of required) parts.push(nameOf(slug, data));
  return parts.join(" \u00B7 ");
}

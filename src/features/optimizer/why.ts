import type { TormentModifierKey } from "../../data/schema";
import type { WeaponResult } from "../../engine";
import { formatShare } from "../planner/format";

const THRESHOLD = 0.05;

type Reason = { value: number; text: (p: string) => string };

/**
 * One sentence saying why a Torment build works: compares the chosen build's Main with the bare build
 * (same weapon, Torment and settings, no items, attributes 0).
 */
export function whySentence(main: WeaponResult, bare: WeaponResult, keys: ReadonlySet<TormentModifierKey>): string {
  const reasons: Reason[] = [];
  const add = (value: number, text: (p: string) => string) => {
    if (Number.isFinite(value) && value >= THRESHOLD) reasons.push({ value, text });
  };

  // Order here is the tie order: crit, bonus, chains, dots, crowd, explosions.
  if (bare.hit.critFactor > 0) add(main.hit.critFactor / bare.hit.critFactor - 1, (p) => `crits add +${p} per hit`);
  if (bare.hit.bonusFactor > 0) {
    add(main.hit.bonusFactor / bare.hit.bonusFactor - 1, (p) => `beads and items add +${p} damage`);
  }
  if (main.sustainedDps > 0) {
    add(main.chainDps / main.sustainedDps, (p) => `Shock chains make up ${p} of the DPS`);
    add(main.dotDps / main.sustainedDps, (p) => `damage over time makes up ${p} of the DPS`);
    add(main.crowdHitDps / main.sustainedDps, (p) => `hits on other enemies make up ${p} of the DPS`);
    add(main.explosionDps / main.sustainedDps, (p) => `slug explosions make up ${p} of the DPS`);
  }
  // Array.prototype.sort is stable, so equal values keep the order above.
  reasons.sort((a, b) => b.value - a.value);

  const parts: string[] = [];
  const rangeApplies = (keys.has("rangeRuleFar") || keys.has("rangeRuleClose")) && main.hit.rangeFactor >= 1;
  if (rangeApplies) parts.push("its range avoids the Torment's range penalty");
  for (const r of reasons) {
    if (parts.length >= 2) break;
    parts.push(r.text(formatShare(r.value)));
  }

  if (parts.length === 0) return "Its own damage carries the build.";
  const joined = parts.join("; ");
  return `${joined.charAt(0).toUpperCase()}${joined.slice(1)}.`;
}

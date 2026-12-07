const NAMES: readonly (readonly [RegExp, string])[] = [
  [/^Arm_[LR]$/, "Arm"],
  [/^Skull(_[LR][FB])?$/, "Skull"],
  [/^Wing[LR]B?$/, "Wing"],
  [/^HeadSpore\d+$/, "Head spore"],
  [/^handCrit$/, "Hand"],
  [/^legsCrit$/, "Legs"],
  [/^Crit$/, "Weak spot"],
  [/^Baloon$/, "Balloon"],
  [/^[Hh]ead$/, "Head"],
];

/** Up to 2 decimals, no trailing zeros. */
export const trimNum = (n: number) => String(Number(n.toFixed(2)));

/** A section's plain part name, without side or index (plan decision 10). */
export function sectionBase(raw: string): string {
  for (const [pattern, name] of NAMES) if (pattern.test(raw)) return name;
  const spaced = raw.replace(/_/g, " ").replace(/([a-z\d])([A-Z])/g, "$1 $2").trim().toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/** Weak-spot items; sections with the same base and multiplier merge into one. */
export function weakSpotItems(crits: readonly { name: string; multiplier: number }[]): string[] {
  const groups = new Map<string, { base: string; m: number; n: number }>();
  for (const c of crits) {
    const base = sectionBase(c.name);
    const key = `${base}\u0000${c.multiplier}`;
    const g = groups.get(key);
    if (g) g.n += 1;
    else groups.set(key, { base, m: c.multiplier, n: 1 });
  }
  return [...groups.values()].map((g) => `${g.base}${g.n > 1 ? ` (${g.n} spots)` : ""} ×${trimNum(g.m)}`);
}

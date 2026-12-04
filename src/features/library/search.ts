import type { Element, Weapon } from "../../data/schema";

/** Lowercase, strip diacritics, and collapse every non-alphanumeric run into a single space. */
export function normalizeForSearch(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Every query token must be a substring of the normalized name + description. An empty query matches. */
export function matchesQuery(item: { name: string; description: string }, query: string): boolean {
  const tokens = normalizeForSearch(query).split(" ").filter(Boolean);
  if (tokens.length === 0) return true;
  const haystack = normalizeForSearch(`${item.name} ${item.description}`);
  return tokens.every((t) => haystack.includes(t));
}

export function filterItems<T extends { name: string; description: string }>(
  items: readonly T[],
  query: string,
  predicate?: (item: T) => boolean,
): T[] {
  return items.filter((item) => matchesQuery(item, query) && (predicate ? predicate(item) : true));
}

export function hasElement(item: { elements?: readonly Element[]; element?: Element | null }, el: Element): boolean {
  return item.elements?.includes(el) ?? item.element === el;
}

export type WeaponSortKey = "name" | "damage" | "critDamagePct" | "rateOfFire" | "reloadSpeed" | "magSize" | "ammoReserves" | "dps";

const nameCollator = new Intl.Collator("en");

/** Sorts a copy of `weapons`. The "dps" key reads `dps` by slug (a missing entry counts as 0). */
export function sortWeapons(
  weapons: readonly Weapon[],
  key: WeaponSortKey,
  dir: "asc" | "desc",
  dps: ReadonlyMap<string, number> = new Map(),
  /** Game-file numbers by slug; they replace the wiki numbers when sorting. */
  game: ReadonlyMap<string, Partial<Record<Exclude<WeaponSortKey, "name" | "dps">, number>>> = new Map(),
): Weapon[] {
  const sign = dir === "asc" ? 1 : -1;
  return [...weapons].sort((a, b) => {
    const byKey =
      key === "name"
        ? nameCollator.compare(a.name, b.name)
        : key === "dps"
          ? (dps.get(a.slug) ?? 0) - (dps.get(b.slug) ?? 0)
          : (game.get(a.slug)?.[key] ?? a[key]) - (game.get(b.slug)?.[key] ?? b[key]);
    return byKey !== 0 ? sign * byKey : nameCollator.compare(a.name, b.name);
  });
}

export type LibraryCategoryKey =
  | "weapons"
  | "spells"
  | "beads"
  | "arcana"
  | "items"
  | "melee"
  | "incense"
  | "prophecies"
  | "enemies"
  | "gnosis";

export const LIBRARY_CATEGORIES: readonly { key: LibraryCategoryKey; label: string }[] = [
  { key: "weapons", label: "Weapons" },
  { key: "spells", label: "Spells" },
  { key: "beads", label: "Beads" },
  { key: "arcana", label: "Arcana" },
  { key: "items", label: "Magical Items" },
  { key: "melee", label: "Melee" },
  { key: "incense", label: "Incense" },
  { key: "prophecies", label: "Prophecies" },
  { key: "enemies", label: "Enemies" },
  { key: "gnosis", label: "Gnosis" },
];

export function isLibraryCategory(value: string | undefined): value is LibraryCategoryKey {
  return LIBRARY_CATEGORIES.some((c) => c.key === value);
}

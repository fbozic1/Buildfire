import type { GameData } from "../../data/schema";
import type { EngineWarning } from "../../engine";

/** Slug to display name over every kind of item, built from the data. */
function namesOf(data: GameData): Map<string, string> {
  const names = new Map<string, string>();
  const lists: { slug: string; name: string }[][] = [
    data.weapons, data.beads, data.arcana, data.spells, data.magicalItems, data.melee, data.enemies, data.incense,
    data.prophecies, data.omens,
  ];
  for (const list of lists) for (const item of list) if (!names.has(item.slug)) names.set(item.slug, item.name);
  return names;
}

/** An engine warning as a sentence. Names come from the data; a missing name falls back to the slug. */
export function warningText(warning: EngineWarning, data: GameData): string {
  const slug = warning.slug;
  const name = slug === undefined ? "This item" : (namesOf(data).get(slug) ?? slug);
  switch (warning.code) {
    case "unknownItem":
      return slug === undefined ? "No enemy is chosen, so the Crowd is measured." : `"${slug}" is not in the game data.`;
    case "wrongSlot": return `${name} does not fit its slot.`;
    case "duplicateItem": return `${name} is equipped twice; the second one does not count.`;
    case "tooManyBeads": return `${name} does not fit in the Rosary at this Gnosis level and does not count.`;
    case "beadRequirementsUnmet": {
      const bead = data.beads.find((b) => b.slug === slug);
      const needs = bead ? bead.requirements.map((r) => `${r.attribute} ${r.value}`).join(", ") : "";
      return needs === "" ? `${name} has unmet requirements; it does not count.` : `${name} needs ${needs}; it does not count.`;
    }
    case "tierClamped": return `${name}: that tier does not exist; the nearest one is used.`;
    case "mysteriumClamped": return `${name}: that Mysterium level does not exist; the nearest one is used.`;
    case "variantUnavailable": return `${name} has no such variant; it is measured as normal.`;
    case "tooManyAlphaModifiers": return "Torment Alpha takes 3 modifiers; the extra ones do not count.";
    case "incompatibleAlphaModifiers": return "Two of the chosen Alpha modifiers cancel each other out.";
    case "critOnlyNoCrit": return `${name} cannot crit, so it deals no damage while only critical hits count.`;
  }
}

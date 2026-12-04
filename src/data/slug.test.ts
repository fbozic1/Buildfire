import { expect, it } from "vitest";
import { toSlug } from "./slug";

it.each([
  ["Bead of Cain", "bead-of-cain"], ["All-Seeing Eye", "all-seeing-eye"],
  ["Ailment Power Bead I", "ailment-power-bead-i"], ["Maiden's Hair", "maidens-hair"],
  ["Bonsaire, The Illuminated", "bonsaire-the-illuminated"], ["Zweihänder", "zweihander"],
])("%s -> %s", (name, slug) => expect(toSlug(name)).toBe(slug));
it("throws when nothing is left", () => expect(() => toSlug("—")).toThrow('Cannot slugify "—"'));

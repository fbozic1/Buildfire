import { describe, expect, it } from "vitest";
import type { Weapon } from "../../data/schema";
import { testWeapon } from "../../engine/test-helpers";
import { isLibraryCategory } from "./categories";
import { filterItems, hasElement, matchesQuery, sortWeapons } from "./search";

const eye = { name: "All-Seeing Eye", description: "Bolt action rifle." };
describe("matchesQuery", () => {
  it.each(["all seeing", "ALL-SEEING", "eye all", "", "(", "[", "  bolt  "])("matches %j", (q) => expect(matchesQuery(eye, q)).toBe(true));
  it("fails when a token is missing", () => expect(matchesQuery(eye, "seeing shotgun")).toBe(false));
  it("ignores diacritics", () => expect(matchesQuery({ name: "Zweihander", description: "" }, "zweihänder")).toBe(true));
});
it("filterItems applies query and predicate", () =>
  expect(filterItems([eye, { name: "Echo", description: "Shotgun." }], "", (i) => i.name.startsWith("E")).map((i) => i.name)).toEqual(["Echo"]));
it("hasElement works for lists and single elements", () => {
  expect(hasElement({ elements: ["Fire", "Air"] }, "Air")).toBe(true);
  expect(hasElement({ element: null }, "Fire")).toBe(false);
});
it("sortWeapons sorts without mutating; ties by name", () => {
  const w = (name: string, damage: number) => ({ name, damage }) as Weapon;
  const input = [w("Rotweaver", 8), w("Vulture", 200), w("Hypnosis", 40), w("Amber", 40)];
  expect(sortWeapons(input, "damage", "desc").map((x) => x.name)).toEqual(["Vulture", "Amber", "Hypnosis", "Rotweaver"]);
  expect(input[0]!.name).toBe("Rotweaver");
});
it("sorts weapons by DPS from a map", () => {
  const ws = [testWeapon({ slug: "a", name: "A" }), testWeapon({ slug: "b", name: "B" }), testWeapon({ slug: "c", name: "C" })];
  const dps = new Map([["a", 5], ["b", 9], ["c", 5]]);
  expect(sortWeapons(ws, "dps", "desc", dps).map((w) => w.slug)).toEqual(["b", "a", "c"]);
});
it("isLibraryCategory", () => {
  expect(isLibraryCategory("weapons")).toBe(true);
  expect(isLibraryCategory("foo")).toBe(false);
  expect(isLibraryCategory(undefined)).toBe(false);
});

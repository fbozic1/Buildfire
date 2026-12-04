import { describe, expect, it } from "vitest";
import { gameData } from "./index";
import { COLLECTION_KEYS, TormentModifierSchema } from "./schema";
import { CURRENT_GAME_VERSION } from "./version";

describe("gameData", () => {
  it("is the data of the current game version", () => expect(gameData.meta.gameVersion).toBe(CURRENT_GAME_VERSION));
  it("matches meta counts", () => {
    for (const key of COLLECTION_KEYS) expect(gameData[key].length, key).toBe(gameData.meta.counts[key]);
  });
  it("has unique slugs per collection", () => {
    for (const key of COLLECTION_KEYS) {
      const slugs = gameData[key].map((i) => i.slug);
      expect(new Set(slugs).size, key).toBe(slugs.length);
    }
  });
  it("has Gnosis 0..VII with sane slot counts", () => {
    const g = gameData.gnosis;
    expect(g.map((l) => l.level)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(g[0]!.rosarySlots).toBe(1);
    g.slice(1).forEach((l, i) => expect(l.rosarySlots).toBeGreaterThanOrEqual(g[i]!.rosarySlots));
    expect(g.map((l) => l.prophecySlots)).toEqual([0, 0, 0, 0, 3, 5, 7, 7]);
  });
  it("has all Torments with the right Gnosis and hooks", () => {
    const t = gameData.torments;
    expect(t.map((x) => x.id)).toEqual(["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "alpha"]);
    expect(t.map((x) => x.gnosis)).toEqual([5, 5, 5, 5, 5, 6, 7, 7, 5]);
    expect(t[3]!.modifiers).toContainEqual({ text: "Only Critical Hits inflict damage", hook: "in-math", key: "critOnly" });
    expect(t[8]).toMatchObject({ modifiers: [], randomModifierCount: 3 });
  });
  it("rejects in-math modifiers without a key", () =>
    expect(TormentModifierSchema.safeParse({ text: "x", hook: "in-math", key: null }).success).toBe(false));
});

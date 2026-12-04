import { describe, expect, it } from "vitest";
import { GameRefError, resolveGameRefs } from "./game-refs";
import type { EffectEntryInput, GameValues } from "./schema";

const values = {
  "arcanum.x.damage": { value: [0.1, 0.15, 0.2], source: "f" },
  "arcanum.x.mult": { value: [1.1, 1.15, 1.2], source: "f" },
  "item.z.mult": { value: 1.18, source: "f" },
  "spell.y.shockChain": { value: [0.225, 0.3, 0.375, 0.375], source: "f" },
  "weapon.w.curve": { value: { points: [[0, 1]] }, source: "f" },
} as unknown as GameValues;

const wrap = (fx: object, kind = "spell") => ({ kind, slug: "s", math: "in-math", note: "n", effects: [fx] });
const resolveOne = (fields: object, kind = "spell") =>
  (resolveGameRefs([wrap({ type: "status", status: "shock", uptime: "low", ...fields }, kind)], values) as EffectEntryInput[])[0]!.effects[0];

describe("resolveGameRefs", () => {
  it("replaces refs and records them", () => {
    const [e] = resolveGameRefs([{ kind: "arcanum", slug: "x", math: "in-math", note: "n", effects: [{ type: "damage", category: "weapon", value: { game: "arcanum.x.damage" } }] }], values) as EffectEntryInput[];
    expect(e!.effects[0]).toMatchObject({ value: [0.1, 0.15, 0.2], gameFields: { value: "arcanum.x.damage" } });
  });
  it("picks an index", () =>
    expect(resolveOne({ chain: { game: "spell.y.shockChain", at: 1 } })).toMatchObject({ chain: 0.3, gameFields: { chain: "spell.y.shockChain" } }));
  it("takes the excess over 1 without float noise", () => {
    const [e] = resolveGameRefs([wrap({ type: "damage", category: "weapon", value: { game: "arcanum.x.mult", excess: true } }, "arcanum")], values) as EffectEntryInput[];
    expect(e!.effects[0]).toMatchObject({ value: [0.1, 0.15, 0.2], gameFields: { value: "arcanum.x.mult" } });
    expect(resolveOne({ chain: { game: "arcanum.x.mult", at: 1, excess: true } })).toMatchObject({ chain: 0.15 });
    expect(resolveOne({ chain: { game: "item.z.mult", excess: true } })).toMatchObject({ chain: 0.18 });
  });
  it("records nested paths", () =>
    expect(resolveOne({ chain: { base: { game: "item.z.mult" } } })).toMatchObject({ chain: { base: 1.18 }, gameFields: { "chain.base": "item.z.mult" } }));
  it("keeps entries without refs as the same objects", () => {
    const e = wrap({ type: "blessedHits", value: 0.5 });
    expect(resolveGameRefs([e], values)[0]).toBe(e);
  });
  it.each([
    [{ game: "nope" }, /Unknown game value "nope"/],
    [{ game: "spell.y.shockChain", at: 9 }, /Index 9 out of range for "spell.y.shockChain"/],
    [{ game: "weapon.w.curve" }, /Game value "weapon.w.curve" is not a number/],
    [{ game: "spell.y.shockChain" }, /Game value "spell.y.shockChain" is not a number/],
    [{ game: "weapon.w.curve", excess: true }, /is not a number/],
  ])("throws for %j", (ref, re) => {
    expect(() => resolveOne({ chain: ref })).toThrow(re);
    expect(() => resolveOne({ chain: ref })).toThrow(GameRefError);
  });
});

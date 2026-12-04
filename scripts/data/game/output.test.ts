import { describe, expect, it } from "vitest";
import type { GameFiles, GameWeapon } from "../../../src/data/schema";
import { diffGameFiles, toJson } from "./output";

const base = (): GameFiles => ({
  meta: { gameVersion: "0.0.1", source: "game-files" },
  weapons: [{ slug: "test-gun", damage: { min: 10, max: 20 } } as unknown as GameWeapon],
  enemies: [],
  stats: {} as GameFiles["stats"],
  statuses: {} as GameFiles["statuses"],
  torments: { rangeRuleM: 18 } as GameFiles["torments"],
  values: {},
});

describe("output", () => {
  it("toJson ends with a newline", () => {
    expect(toJson({ a: 1 })).toBe('{\n  "a": 1\n}\n');
  });
  it("reports a first snapshot", () => {
    expect(diffGameFiles(undefined, base())).toEqual(["First game-files snapshot for 0.0.1."]);
  });
  it("returns exactly one arrow line for one changed number", () => {
    const next = base();
    (next.weapons[0] as unknown as { damage: { max: number } }).damage.max = 25;
    const lines = diffGameFiles(base(), next);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toBe("weapons test-gun damage.max 20 → 25");
  });
  it("reports added and removed records", () => {
    const next = base();
    next.weapons.push({ slug: "new-gun" } as unknown as GameWeapon);
    expect(diffGameFiles(base(), next)).toEqual(["+ new-gun"]);
    expect(diffGameFiles(next, base())).toEqual(["- new-gun"]);
  });
});

import { describe, expect, it } from "vitest";
import { GameValuesSchema } from "../../../src/data/schema";
import { extractValues } from "./extract-values";
import { FIXTURE_MANIFEST, FIXTURE_ROOT } from "./fixtures";

describe("extractValues", () => {
  const values = extractValues(FIXTURE_ROOT, FIXTURE_MANIFEST.values, 0.3);

  it("evaluates a curve row at every level", () => {
    const v = values["arcanum.test-arcanum.chance"]!;
    expect(v.value).toEqual([0.1, 0.15, 0.2]);
    expect(v.source).toBe("Gameplay/Data/TestValueCurves.json#Test.Value@1,2,3");
  });

  it("derives the shock chain value from the power and the shock share", () => {
    const v = values["spell.test-spell.chain"]!;
    expect(v.value).toBeCloseTo(0.225, 10);
    expect(v.source).toContain("shock share / 100");
  });

  it("returns one number for a single level", () => {
    const one = [{ ...FIXTURE_MANIFEST.values[0]!, source: { ...(FIXTURE_MANIFEST.values[0]!.source as { kind: "curveRow"; file: string; row: string; levels: number[] }), levels: [2] } }];
    expect(extractValues(FIXTURE_ROOT, one, 0.3)["arcanum.test-arcanum.chance"]!.value).toBe(0.15);
  });

  it("scales a curve asset from centimetres to metres without float noise", () => {
    const v = values["weapon.test-rifle.falloff"]!.value as { keys: { time: number; leaveTangent: number; arriveTangent: number }[] };
    expect(v.keys.map((k) => k.time)).toEqual([0, 5, 11.2]);
    expect(v.keys[0]!.leaveTangent).toBe(2);
    expect(v.keys[1]!.arriveTangent).toBe(2);
    expect(v.keys[2]!.arriveTangent).toBe(-0.57);
  });

  it("orders keys by code point, not by locale", () => {
    const keys = ["arcanum.test-arcanum.chance", "arcanum.test-arcanum.Chance"];
    const out = extractValues(FIXTURE_ROOT, keys.map((key) => ({ ...FIXTURE_MANIFEST.values[0]!, key })), 0.3);
    expect(Object.keys(out)).toEqual(["arcanum.test-arcanum.Chance", "arcanum.test-arcanum.chance"]);
  });

  it("passes the schema with sorted keys", () => {
    expect(GameValuesSchema.safeParse(values).success).toBe(true);
    expect(Object.keys(values)).toEqual([...Object.keys(values)].sort());
  });
});

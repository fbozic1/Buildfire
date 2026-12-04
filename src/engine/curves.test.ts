import { describe, expect, it } from "vitest";
import type { GameCurveKey } from "../data/schema";
import { evalCurve, fullDamageDistance } from "./curves";

const lin = { keys: [{ time: 0, value: 0, interp: "linear", arriveTangent: 0, leaveTangent: 0 }, { time: 10, value: 1, interp: "linear", arriveTangent: 0, leaveTangent: 0 }] } as const;
const key = (time: number, value: number, interp: GameCurveKey["interp"] = "linear", tangent = 0): GameCurveKey =>
  ({ time, value, interp, arriveTangent: tangent, leaveTangent: tangent });

describe("evalCurve", () => {
  it("interpolates linear keys and clamps outside", () => {
    expect(evalCurve(lin, 5)).toBe(0.5); expect(evalCurve(lin, -3)).toBe(0); expect(evalCurve(lin, 99)).toBe(1); expect(evalCurve(lin, NaN)).toBe(0);
  });
  it("holds constant keys", () => expect(evalCurve({ keys: [{ ...lin.keys[0], interp: "constant" }, lin.keys[1]] }, 9.9)).toBe(0));
  it("evaluates cubic keys as UE Bezier", () => {
    const c = { keys: [{ time: 0, value: 0, interp: "cubic", arriveTangent: 0, leaveTangent: 0 }, { time: 1, value: 1, interp: "cubic", arriveTangent: 0, leaveTangent: 0 }] } as const;
    expect(evalCurve(c, 0.5)).toBeCloseTo(0.5, 12); expect(evalCurve(c, 0.25)).toBeCloseTo(0.15625, 12);
  });
  it("sorts keys by time", () => {
    expect(evalCurve({ keys: [lin.keys[1], lin.keys[0]] }, 5)).toBe(0.5);
  });
});

describe("fullDamageDistance", () => {
  it("counts the constant value before the first key", () =>
    expect(fullDamageDistance({ keys: [key(5, 220, "cubic", -13.8), key(11, 50, "cubic", -15.7)] })).toBe(5));
  it("ends at the last key before the value first changes", () =>
    expect(fullDamageDistance({ keys: [key(0, 10), key(3, 10), key(6, 4), key(9, 10)] })).toBe(3));
  it("is 0 when the value changes from 0 m on", () => {
    expect(fullDamageDistance(lin)).toBe(0);
    // 6 at 0 m lies between the keys, so no key holds it.
    expect(fullDamageDistance({ keys: [key(-2, 8), key(2, 4)] })).toBe(0);
  });
  it("sorts keys by time", () => expect(fullDamageDistance({ keys: [key(6, 4), key(3, 10), key(0, 10)] })).toBe(3));
});

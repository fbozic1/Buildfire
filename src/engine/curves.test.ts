import { describe, expect, it } from "vitest";
import { evalCurve } from "./curves";

const lin = { keys: [{ time: 0, value: 0, interp: "linear", arriveTangent: 0, leaveTangent: 0 }, { time: 10, value: 1, interp: "linear", arriveTangent: 0, leaveTangent: 0 }] } as const;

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

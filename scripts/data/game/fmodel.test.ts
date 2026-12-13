import { describe, expect, it } from "vitest";
import { FIXTURE_ROOT } from "./fixtures";
import { GameDataError, classDefaults, curveAsset, curveTableCurve, dataTableRow, exportByName, getPath, readExports, readMap, readNumber, refToRelPath } from "./fmodel";

const T = "TestSection";

describe("fmodel", () => {
  it("reads a DataTable row", () => {
    const ex = readExports(FIXTURE_ROOT, "Gameplay/Player/Data/PlayerStatData.json");
    expect(dataTableRow(ex, "Stat.Main.TestAim", T).MaxValue).toBe(0.8);
    expect(() => dataTableRow(ex, "Nope", T)).toThrow(GameDataError);
  });
  it("reads a CurveTable row with the row interpolation mode", () => {
    const ex = readExports(FIXTURE_ROOT, "Gameplay/Data/TestCurveTable.json");
    expect(curveTableCurve(ex, "Test.Linear", T)).toEqual({
      keys: [
        { time: 1, value: 10, interp: "linear", arriveTangent: 0, leaveTangent: 0 },
        { time: 3, value: 30, interp: "linear", arriveTangent: 0, leaveTangent: 0 },
      ],
    });
    expect(curveTableCurve(ex, "Test.Constant", T).keys[0]?.interp).toBe("constant");
  });
  it("reads a CurveFloat asset and rejects weighted tangents", () => {
    const ok = readExports(FIXTURE_ROOT, "Gameplay/Player/Data/StatCurves/TestCurveA.json");
    expect(curveAsset(ok, T).keys[1]).toEqual({ time: 10, value: 0.5, interp: "cubic", arriveTangent: 0.02, leaveTangent: 0.03 });
    const bad = readExports(FIXTURE_ROOT, "Gameplay/Player/Data/StatCurves/TestCurveWeighted.json");
    expect(() => curveAsset(bad, T)).toThrow(/weighted tangents are not supported/);
  });
  it("reads weighted keys without their weights only when the entry opts in", () => {
    const w = readExports(FIXTURE_ROOT, "Gameplay/Player/Data/StatCurves/TestCurveWeighted.json");
    const key = curveAsset(w, T, { ignoreTangentWeights: true }).keys[1];
    expect(key).toEqual({ time: 10, value: 1, interp: "cubic", arriveTangent: 0.02, leaveTangent: 0.03 });
    expect(Object.keys(key ?? {}).sort()).toEqual(["arriveTangent", "interp", "leaveTangent", "time", "value"]);
    expect(() => curveAsset(w, T)).toThrow(/weighted tangents are not supported/);
  });
  it("finds class defaults and exports by name", () => {
    const ex = readExports(FIXTURE_ROOT, "Gameplay/Elementals/BPTestElemental.json");
    expect(classDefaults(ex, T).BaseAirElectrocuteRange).toBe(1500);
    expect(exportByName(ex, "Default__BPTestElemental_C", T).Type).toBe("BPTestElemental_C");
    expect(() => exportByName(ex, "Missing", T)).toThrow(GameDataError);
  });
  it("walks paths with indexes and quoted keys", () => {
    const o = { Rows: { "Ring.A.B": { Specs: [{ Power: 7 }] } } };
    expect(getPath(o, 'Rows["Ring.A.B"].Specs[0].Power')).toBe(7);
    expect(getPath(o, "Rows.Nope.X")).toBeUndefined();
  });
  it("throws a descriptive error for a missing number", () => {
    expect(() => readNumber({ a: 1 }, "Properties.Missing", "my-slug", "Some/File.json")).toThrow(
      /my-slug: Some\/File\.json → Properties\.Missing/,
    );
    expect(readNumber({ a: { b: [4] } }, "a.b[0]", T)).toBe(4);
  });
  it("reads an FModel map into an object", () => {
    const o = { M: [{ Key: "a", Value: 1 }, { Key: "b", Value: 2 }] };
    expect(readMap(o, "M", T)).toEqual({ a: 1, b: 2 });
    expect(() => readMap({ M: [{ Key: "a", Value: "x" }] }, "M", T)).toThrow(GameDataError);
  });
  it("turns references into relative json paths", () => {
    expect(refToRelPath({ ObjectName: "X", ObjectPath: "Witchfire/Content/Gameplay/A/B.0" }, T)).toBe("Gameplay/A/B.json");
    expect(refToRelPath({ AssetPathName: "/Game/Characters/Foo/Bar.Bar" }, T)).toBe("Characters/Foo/Bar.json");
  });
});

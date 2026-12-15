import { describe, expect, it } from "vitest";
import { anchorPoint, closestMarkers, markerPercent, padBox, unionBox } from "./geometry";

describe("unionBox", () => {
  it("covers every box", () => {
    expect(
      unionBox([
        { x: 10, y: 20, width: 30, height: 40 },
        { x: 50, y: 5, width: 10, height: 10 },
      ]),
    ).toEqual({ x: 10, y: 5, width: 50, height: 55 });
  });
  it("throws for an empty list", () => {
    expect(() => unionBox([])).toThrow();
  });
});

describe("padBox", () => {
  const page = { width: 1366, height: 3000 };
  it("clamps to the top-left of the document", () => {
    expect(padBox({ x: 10, y: 5, width: 50, height: 55 }, 16, page)).toEqual({ x: 0, y: 0, width: 76, height: 76 });
  });
  it("clamps to the right edge of the document", () => {
    expect(padBox({ x: 1300, y: 100, width: 60, height: 20 }, 16, page)).toEqual({ x: 1284, y: 84, width: 82, height: 52 });
  });
  it("takes its own room under the box", () => {
    expect(padBox({ x: 100, y: 100, width: 60, height: 20 }, 16, page, 7)).toEqual({ x: 84, y: 84, width: 92, height: 43 });
  });
});

describe("anchorPoint", () => {
  const box = { x: 100, y: 50, width: 200, height: 40 };
  it("finds each anchor", () => {
    expect(anchorPoint(box, "top-right")).toEqual({ x: 300, y: 50 });
    expect(anchorPoint(box, "right")).toEqual({ x: 300, y: 70 });
    expect(anchorPoint(box, "center")).toEqual({ x: 200, y: 70 });
  });
});

describe("markerPercent", () => {
  const crop = { x: 0, y: 0, width: 400, height: 200 };
  it("expresses the point in percent of the crop", () => {
    expect(markerPercent({ x: 300, y: 50 }, crop)).toEqual({ x: 75, y: 25 });
  });
  it("moves a point nearer than the inset to the inset", () => {
    expect(markerPercent({ x: 399, y: 2 }, crop)).toEqual({ x: 96.5, y: 7 });
  });
  it("throws for a point outside the crop", () => {
    expect(() => markerPercent({ x: 420, y: 50 }, crop)).toThrow(/outside its crop/);
  });
});

describe("the after anchor", () => {
  it("sits 16 px past the right edge, at the vertical centre", () => {
    expect(anchorPoint({ x: 100, y: 50, width: 200, height: 40 }, "after")).toEqual({ x: 316, y: 70 });
  });
});

describe("the before anchor", () => {
  it("sits 16 px before the left edge, at the vertical centre", () => {
    expect(anchorPoint({ x: 100, y: 50, width: 200, height: 40 }, "before")).toEqual({ x: 84, y: 70 });
  });
});

describe("closestMarkers", () => {
  const crop = { width: 400, height: 200 };
  it("is null for fewer than two markers", () => {
    expect(closestMarkers([], crop)).toBeNull();
    expect(closestMarkers([{ n: 1, x: 50, y: 50 }], crop)).toBeNull();
  });
  it("finds the nearest two, measured in px of the crop", () => {
    // In px: 1 at (40, 20), 2 at (80, 50), 3 at (200, 140).
    const markers = [{ n: 1, x: 10, y: 10 }, { n: 2, x: 20, y: 25 }, { n: 3, x: 50, y: 70 }];
    expect(closestMarkers(markers, crop)).toEqual({ a: 1, b: 2, distance: 50 });
  });
});

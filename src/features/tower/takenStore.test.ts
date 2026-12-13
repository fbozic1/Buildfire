import { describe, expect, it } from "vitest";
import { parseTaken } from "./takenStore";

const valid = new Set(["dulled-primary", "silent-ring"]);

describe("parseTaken", () => {
  it("reads only known arcana with whole counts from 1 to 7", () => {
    expect(parseTaken(JSON.stringify({ "dulled-primary": 2.9, "silent-ring": 99, nope: 1, x: -1 }), valid))
      .toEqual({ "dulled-primary": 2, "silent-ring": 7 });
  });

  it("treats broken or missing data as nothing taken", () => {
    for (const raw of [null, "", "{", "[]", "42", JSON.stringify({ "dulled-primary": "2" }), JSON.stringify({ "dulled-primary": 0 })])
      expect(parseTaken(raw, valid)).toEqual({});
  });
});

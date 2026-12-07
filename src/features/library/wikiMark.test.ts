import { describe, expect, it } from "vitest";
import { differsFromWiki } from "./wikiMark";

describe("differsFromWiki", () => {
  it("does not mark a value the wiki only rounded or cut", () => {
    expect(differsFromWiki(4.17, 4.1)).toBe(false);
    expect(differsFromWiki(4.17, 4.2)).toBe(false);
    expect(differsFromWiki(2.25, 2.2)).toBe(false);
    expect(differsFromWiki(38, 38)).toBe(false);
  });
  it("marks a value that really differs", () => {
    expect(differsFromWiki(4.3, 4.1)).toBe(true);
    expect(differsFromWiki(13, 12)).toBe(true);
  });
});

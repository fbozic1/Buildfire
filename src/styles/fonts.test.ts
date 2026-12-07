import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
const faces = () => read("./fonts.css").match(/@font-face\s*{[^}]*}/g) ?? [];

describe("fonts", () => {
  it("keeps the digits out of both IM Fell faces, so every digit is EB Garamond", () => {
    const fell = faces().filter((f) => f.includes('"IM Fell DW Pica'));
    expect(fell).toHaveLength(2);
    for (const f of fell) expect(f).toContain("unicode-range: U+0000-002F, U+003A-FFFF");
  });
  it("loads every font from the installed packages, never from another site", () => {
    expect(faces()).toHaveLength(3);
    for (const f of faces()) expect(f).toMatch(/url\("@fontsource\//);
    expect(read("./fonts.css")).not.toMatch(/https?:/);
  });
  it("gives headings the display font, labels the label font, and Library card titles EB Garamond", () => {
    expect(read("./global.css")).toMatch(/h1,\s*h2,\s*h3,\s*h4\s*{[^}]*font-family:\s*var\(--font-display\)/);
    expect(read("./global.css")).toMatch(/\.label\s*{[^}]*font-family:\s*var\(--font-label\)[^}]*text-transform:\s*none/);
    expect(read("../features/library/LibraryPage.module.css")).toMatch(/\.cardTitle\s*{[^}]*font-family:\s*var\(--font-serif\)/);
  });
});

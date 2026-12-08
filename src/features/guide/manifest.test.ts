import { describe, expect, it } from "vitest";
import { MARKER_COUNTS, SHOT_IDS, parseManifest } from "./manifest";

function variant(id: string, kind: "desktop" | "phone", count: number, order?: number[]) {
  const numbers = order ?? Array.from({ length: count }, (_, i) => i + 1);
  return {
    file: `${id}-${kind}.webp`,
    width: 400,
    height: 300,
    markers: numbers.map((n) => ({ n, x: 10 * n, y: 20 })),
  };
}

function valid(): Record<string, { desktop: unknown; phone: unknown }> {
  const out: Record<string, { desktop: unknown; phone: unknown }> = {};
  for (const id of SHOT_IDS) {
    const count = MARKER_COUNTS[id];
    out[id] = id === "bar"
      ? { desktop: variant("bar", "phone", count), phone: variant("bar", "phone", count) }
      : { desktop: variant(id, "desktop", count), phone: variant(id, "phone", count) };
  }
  return out;
}

describe("parseManifest", () => {
  it("accepts a complete manifest", () => {
    expect(parseManifest(valid()).library.desktop.markers).toHaveLength(MARKER_COUNTS.library);
  });
  it("rejects a manifest missing a shot", () => {
    const m = valid();
    delete m.library;
    expect(() => parseManifest(m)).toThrow();
  });
  it("rejects an extra shot", () => {
    const m = valid();
    m.extra = m.library!;
    expect(() => parseManifest(m)).toThrow();
  });
  it("rejects markers numbered out of order", () => {
    const m = valid();
    m.gnosis = { desktop: variant("gnosis", "desktop", 2, [2, 1]), phone: variant("gnosis", "phone", 2) };
    expect(() => parseManifest(m)).toThrow();
  });
  it("rejects one marker too many", () => {
    const m = valid();
    m.gnosis = { desktop: variant("gnosis", "desktop", 3), phone: variant("gnosis", "phone", 2) };
    expect(() => parseManifest(m)).toThrow();
  });
  it("rejects a bar with different files", () => {
    const m = valid();
    m.bar = { desktop: variant("bar", "desktop", 2), phone: variant("bar", "phone", 2) };
    expect(() => parseManifest(m)).toThrow();
  });
});

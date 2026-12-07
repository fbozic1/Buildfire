import { describe, expect, it } from "vitest";
import { DASH, formatDelta, formatDps, formatMeters, formatSeconds, formatShare } from "./format";

describe("formatDps", () => {
  it("formats by magnitude", () => {
    expect(formatDps(54.94)).toBe("54.9");
    expect(formatDps(412.4)).toBe("412");
    expect(formatDps(0)).toBe("0");
    expect(formatDps(-412.4)).toBe("−412");
  });
  it("shows a value that rounds to 100 as a whole number", () => {
    expect(formatDps(99.96)).toBe("100");
    expect(formatDps(99.94)).toBe("99.9");
    expect(formatDps(-99.96)).toBe("−100");
  });
  it("shows a dash for non-finite numbers", () => {
    expect(formatDps(NaN)).toBe("—");
    expect(formatDps(Infinity)).toBe("—");
  });
});

describe("formatDelta", () => {
  it("shows a percentage against a positive base", () => {
    expect(formatDelta(6.2, 100)).toBe("+6.2 %");
    expect(formatDelta(-12, 100)).toBe("−12 %");
    expect(formatDelta(0.01, 100)).toBe("—");
    expect(formatDelta(-3.14, 100)).toBe("−3.1 %");
  });
  it("shows a change that rounds to 10 % as a whole number, and hides a change too small to show", () => {
    expect(formatDelta(9.96, 100)).toBe("+10 %");
    expect(formatDelta(9.94, 100)).toBe("+9.9 %");
    expect(formatDelta(0.04, 0)).toBe(DASH);
    expect(formatDelta(0.06, 0)).toBe("+0.1");
  });
  it("shows an absolute number without a positive base", () => {
    expect(formatDelta(54.94, 0)).toBe("+54.9");
    expect(formatDelta(-54.94, 0)).toBe("−54.9");
    expect(formatDelta(0.001, 0)).toBe("—");
  });
  it("shows a dash for null and non-finite input", () => {
    expect(formatDelta(null, 100)).toBe("—");
    expect(formatDelta(NaN, 100)).toBe("—");
    expect(formatDelta(Infinity, 0)).toBe("—");
  });
});

describe("other formats", () => {
  it("formats seconds", () => {
    expect(formatSeconds(7.44)).toBe("7.4 s");
    expect(formatSeconds(0)).toBe("0 s");
    expect(formatSeconds(null)).toBe("—");
    expect(formatSeconds(NaN)).toBe("—");
  });
  it("formats meters and shares", () => {
    expect(formatMeters(12.34)).toBe("12.3 m");
    expect(formatShare(0.4)).toBe("40 %");
  });
});

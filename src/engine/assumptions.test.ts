import { describe, expect, it } from "vitest";
import { gameData } from "../data";
import type { UptimeClass } from "../data/schema";
import { classUptime } from "./assumptions";
import { tracker } from "./test-helpers";

// The engine's own sources, without tests and test helpers.
const engineSources = import.meta.glob(["./*.ts", "!./*.test.ts", "!./test-helpers.ts"], {
  query: "?raw", import: "default", eager: true,
});

describe("AssumptionTracker", () => {
  it("returns defaults and records each use once, sorted by id", () => {
    const t = tracker();
    expect(t.value("A-WEAKSPOT")).toBe(0.4);
    expect(t.value("A-CROWD")).toBe(2);
    t.value("A-WEAKSPOT");
    t.use("A-FALLOFF");
    expect(t.list()).toEqual([{ id: "A-CROWD", value: 2 }, { id: "A-FALLOFF", value: null }, { id: "A-WEAKSPOT", value: 0.4 }]);
  });
  it("clamps overrides to the range and ignores bad ones", () => {
    expect(tracker({ "A-WEAKSPOT": 5 }).value("A-WEAKSPOT")).toBe(1);
    expect(tracker({ "A-WEAKSPOT": -1 }).value("A-WEAKSPOT")).toBe(0);
    expect(tracker({ "A-WEAKSPOT": Number.NaN }).value("A-WEAKSPOT")).toBe(0.4);
    expect(tracker({ "A-SHELL": 3 }).optional("A-SHELL")).toBeNull();
  });
  it("reads optional values and records only real ones", () => {
    const t = tracker({ "A-UPTIME-BURN": 0.6 });
    expect([t.optional("A-UPTIME-BURN"), t.optional("A-UPTIME-FREEZE")]).toEqual([0.6, null]);
    expect(t.list()).toEqual([{ id: "A-UPTIME-BURN", value: 0.6 }]);
  });
  it("peeks at values without recording them", () => {
    const t = tracker({ "A-POWERFUL": 1, "A-WEAKSPOT": 5 });
    expect([t.peek("A-POWERFUL"), t.peek("A-WEAKSPOT"), t.peek("A-CROWD"), t.peek("A-STACK")]).toEqual([1, 1, 2, null]);
    expect(t.list()).toEqual([]);
    expect(() => t.peek("A-NOPE")).toThrow();
  });
  it("throws on unknown ids and on value() of a rule", () => {
    expect(() => tracker().value("A-NOPE")).toThrow();
    expect(() => tracker().value("A-STACK")).toThrow();
    expect(() => tracker().optional("A-NOPE")).toThrow();
    expect(() => tracker().use("A-NOPE")).toThrow();
  });
  it("maps uptime classes", () => {
    const t = tracker({ "A-UPTIME-LOW": 0.3 });
    const classes: UptimeClass[] = ["always", "high", "medium", "low", "rare"];
    expect(classes.map((c) => classUptime(c, t))).toEqual([1, 0.75, 0.5, 0.3, 0.1]);
    expect(t.list().map((u) => u.id)).toEqual(["A-UPTIME", "A-UPTIME-HIGH", "A-UPTIME-LOW", "A-UPTIME-MEDIUM", "A-UPTIME-RARE"]);
  });
  it("knows every assumption id the engine names", () => {
    // A renamed id in a new data version fails here instead of throwing at run time for some builds.
    expect(Object.keys(engineSources)).toEqual(expect.arrayContaining(["./evaluate.ts", "./status.ts"]));
    expect(Object.keys(engineSources).filter((path) => path.endsWith(".test.ts") || path.endsWith("test-helpers.ts"))).toEqual([]);
    const named = new Set(Object.values(engineSources).flatMap((text) => text.match(/\bA-[A-Z0-9]+(?:-[A-Z0-9]+)*/g) ?? []));
    expect([...named]).toEqual(expect.arrayContaining(["A-WEAKSPOT", "A-UPTIME-BURN", "A-DECAY-TICK"]));
    const registry = new Set(gameData.assumptions.map((a) => a.id));
    expect([...named].filter((id) => !registry.has(id))).toEqual([]);
  });
});

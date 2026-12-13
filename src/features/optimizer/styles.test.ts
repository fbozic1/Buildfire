import { describe, expect, it } from "vitest";
import { gameData } from "../../data";
import type { GameData, Tier } from "../../data/schema";
import {
  STYLE_DISTANCE_M, backupAllowed, defaultTormentStyle, mainAllowed, staminaLine, styleBeads, styleLine, unwieldyBead, weaponStamina,
} from "./styles";

describe("playstyle rules", () => {
  it("keeps the distances in step with the assumption", () => {
    expect(STYLE_DISTANCE_M).toEqual({ long: 25, close: 7, hitAndRun: 12 });
    expect(gameData.assumptions.find((a) => a.id === "A-STYLE-RANGE")).toMatchObject({ display: "25 / 7 / 12 m", status: "assumed" });
  });
  it("names the bead that removes each unwieldy weapon's stamina cost", () => {
    expect(unwieldyBead("oracle", gameData)).toBe("long-range-bead");
    expect(unwieldyBead("basilisk", gameData)).toBe("long-range-bead");
    expect(unwieldyBead("echo", gameData)).toBe("short-range-bead");
    expect(unwieldyBead("midas", gameData)).toBeNull();
  });
  it("has a bead for every weapon that costs stamina", () => {
    for (const w of gameData.weapons) if (weaponStamina(w.slug, gameData)) expect(unwieldyBead(w.slug, gameData), w.slug).not.toBeNull();
  });
  it("allows Mains by range and mobility", () => {
    expect(mainAllowed("long", "oracle", gameData)).toBe(true);
    expect(mainAllowed("hitAndRun", "oracle", gameData)).toBe(false);
    expect(mainAllowed("hitAndRun", "hangfire", gameData)).toBe(true);
    expect(mainAllowed("close", "echo", gameData)).toBe(true);
    expect(mainAllowed("close", "midas", gameData)).toBe(false);
    expect(mainAllowed("any", "oracle", gameData)).toBe(true);
  });
  it("lets Hit and run take mobility medium or higher, in the schema's order", () => {
    const withMobility = (mobility: Tier | null): GameData => ({
      ...gameData,
      weapons: gameData.weapons.map((w) => (w.slug === "oracle" ? { ...w, mobility } : w)),
    });
    const allowed = (m: Tier | null) => mainAllowed("hitAndRun", "oracle", withMobility(m));
    expect(["medium", "high", "very high"].map((m) => allowed(m as Tier))).toEqual([true, true, true]);
    expect(["very low", "low", "average"].map((m) => allowed(m as Tier))).toEqual([false, false, false]);
    expect(allowed(null)).toBe(false);
  });
  it("gives each Torment its default style", () => {
    expect((["i", "ii", "iii"] as const).map((t) => defaultTormentStyle(t, []))).toEqual(["close", "close", "close"]);
    expect((["iv", "v", "vi", "vii", "viii"] as const).map((t) => defaultTormentStyle(t, []))).toEqual(Array(5).fill("hitAndRun"));
    expect(defaultTormentStyle("alpha", ["rangeRuleClose"])).toBe("close");
    expect(defaultTormentStyle("alpha", ["rangeRuleFar"])).toBe("hitAndRun");
  });
  it("lists the beads a style requires, unwieldy first", () => {
    expect(styleBeads("hitAndRun", ["echo", "oracle"], gameData)).toEqual(["short-range-bead", "long-range-bead", "dash-stamina-bead"]);
    expect(styleBeads("long", ["oracle", "hailstorm"], gameData)).toEqual(["long-range-bead"]);
    expect(styleBeads("any", ["oracle"], gameData)).toEqual([]);
  });
  it("writes the stamina line", () => {
    expect(staminaLine("oracle", [], gameData)).toBe("Stamina: 30 per shot, 5 while aiming");
    expect(staminaLine("basilisk", [], gameData)).toBe("Stamina: 10 per shot, 5\u201310 while aiming");
    expect(staminaLine("echo", [], gameData)).toBe("Stamina: 13 per shot");
    expect(staminaLine("oracle", ["long-range-bead"], gameData)).toBe("No stamina cost (Long Range Bead)");
    expect(staminaLine("midas", [], gameData)).toBeNull();
  });
  it("writes the style line", () => {
    expect(styleLine("hitAndRun", 12, "dynamo-ring", ["dash-stamina-bead"], gameData)).toBe("Hit and run \u00B7 12\u00A0m \u00B7 Dynamo Ring \u00B7 Dash Stamina Bead");
    expect(styleLine("long", 25, "static-ring", ["long-range-bead"], gameData)).toBe("Long range \u00B7 25\u00A0m \u00B7 Long Range Bead");
    expect(styleLine("any", 0, null, [], gameData)).toBeNull();
  });
  it("lets a Backup with a stamina cost in only with its bead", () => {
    expect(backupAllowed("echo", [], gameData)).toBe(false);
    expect(backupAllowed("echo", ["short-range-bead"], gameData)).toBe(true);
    expect(backupAllowed("midas", [], gameData)).toBe(true);
  });
});

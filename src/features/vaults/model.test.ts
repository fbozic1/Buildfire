import { describe, expect, it } from "vitest";
import { evaluateBuild } from "../../engine";
import { gameData } from "../../data";
import type { GameData, Vault } from "../../data/schema";
import type { TormentPick } from "../optimizer/model";
import {
  findVault, formatTimer, guardianSeconds, resistanceSentence, vaultBareState, vaultEvaluate, vaultGameData, vaultResults, vaultScore, vaultState,
} from "./model";

const FATUM: TormentPick = {
  main: "fatum", backup: "midas", demonic: null, lightSpell: null, heavySpell: null, relic: null, fetish: null, ring: null, beads: [],
};
const outskirts = findVault("outskirts", gameData)!;

describe("vaultState", () => {
  it("puts the build at the vault's Gnosis on the Crowd target at the style's distance", () => {
    const { build, scenario } = vaultState(FATUM, outskirts, "hitAndRun", gameData);
    expect(build.gnosis).toBe(4);
    expect(scenario.target).toBe("crowd");
    expect(scenario.torment).toBeNull();
    expect(scenario.distance).toBe(12);
    expect(build.beads[0]).toBe("dash-stamina-bead");
  });
  it("leaves the other styles without locked beads", () => {
    expect(vaultState(FATUM, outskirts, "long", gameData).build.beads).toEqual([]);
    expect(vaultBareState("fatum", outskirts, "close", gameData).scenario.distance).toBe(7);
  });
});

describe("scoring", () => {
  const { build, scenario } = vaultState({ ...FATUM, demonic: "vulture" }, outskirts, "hitAndRun", gameData);
  const perEnemy = (role: "main" | "backup" | "demonic", field: "sustainedDps" | "ammoEconomy") =>
    outskirts.enemies.map((e) =>
      evaluateBuild(build, { ...scenario, target: "enemy", enemy: e.slug, variant: e.variant }, gameData)[role]![field]);
  const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
  it("scores the mean Main DPS over the vault's enemies", () => {
    expect(outskirts.enemies).toHaveLength(16);
    expect(vaultScore(build, scenario, outskirts, gameData)).toBeCloseTo(mean(perEnemy("main", "sustainedDps")), 9);
  });
  it("gives the search the vault means for Main, Backup and Demonic", () => {
    const result = vaultEvaluate(outskirts)(build, scenario, gameData);
    expect(result.main!.sustainedDps).toBeCloseTo(vaultScore(build, scenario, outskirts, gameData), 9);
    expect(result.backup!.sustainedDps).toBeCloseTo(mean(perEnemy("backup", "sustainedDps")), 9);
    const demonic = perEnemy("demonic", "ammoEconomy");
    expect(new Set(demonic).size).toBeGreaterThan(1);
    expect(result.demonic!.ammoEconomy).toBeCloseTo(mean(demonic), 9);
  });
  it("counts an enemy once even when it is also the guardian", () => {
    const fallen = outskirts.enemies.find((e) => e.slug === "fallen-liberator")!;
    const doubled: Vault = { ...outskirts, enemies: [...outskirts.enemies, fallen] };
    expect(doubled.enemies).toHaveLength(17);
    expect(doubled.guardians.map((g) => g.slug)).toContain("fallen-liberator");
    const results = vaultResults(build, scenario, doubled, gameData);
    expect(results).toHaveLength(16);
    expect(new Set(results.map((r) => r.slug)).size).toBe(16);
    expect(vaultScore(build, scenario, doubled, gameData)).toBe(vaultScore(build, scenario, outskirts, gameData));
  });
});

describe("vaultGameData", () => {
  it("leaves the data alone when no guardian resistance is confirmed", () => {
    expect(vaultGameData(outskirts, gameData)).toBe(gameData);
  });
  it("applies a confirmed guardian resistance to a copy, once", () => {
    const fake: Vault = {
      ...outskirts, guardians: [{ slug: "holy-sister", healthMultiplier: null, resistances: { fire: 0.5 } }],
    };
    const before = gameData.game.enemies.find((e) => e.slug === "holy-sister")!.resistances.fire;
    const copy = vaultGameData(fake, gameData);
    expect(copy).not.toBe(gameData);
    expect(copy.game.enemies.find((e) => e.slug === "holy-sister")!.resistances.fire).toBe(0.5);
    expect(gameData.game.enemies.find((e) => e.slug === "holy-sister")!.resistances.fire).toBe(before);
    expect(vaultGameData(fake, gameData)).toBe(copy);
  });
});

describe("guardianSeconds", () => {
  it("times a guardian by its health and the vault's multiplier", () => {
    expect(guardianSeconds({ slug: "fallen-liberator", healthMultiplier: 2, resistances: {} }, 700, outskirts, gameData)).toBe(10);
  });
  it("has no time for a guardian it cannot hurt", () => {
    const g = { slug: "fallen-liberator", healthMultiplier: 2, resistances: {} };
    for (const dps of [0, NaN, Infinity]) expect(guardianSeconds(g, dps, outskirts, gameData)).toBeNull();
  });
});

describe("resistanceSentence", () => {
  const f = (physical: number, fire: number, water: number) => ({
    global: 0, physical, fire, earth: 0, water, air: 0,
  });
  const synthetic = (rows: [number, number, number][]): [GameData, Vault] => {
    const base = gameData.game.enemies[0]!;
    const enemies = rows.map(([physical, fire, water], i) => ({
      ...base, slug: `synthetic-${i}`, resistances: f(physical, fire, 0), statusResistances: f(0, 0, water),
    }));
    const data = { ...gameData, game: { ...gameData.game, enemies } } as GameData;
    const vault: Vault = { ...outskirts, guardians: [], enemies: enemies.map((e) => ({ slug: e.slug, variant: "normal" as const })) };
    return [data, vault];
  };
  it("describes the vault's resistances", () => {
    const [data, vault] = synthetic([[0.3, 0.25, 0.75], [0.3, 0.1, 0.75], [0, 0, 0]]);
    expect(resistanceSentence(vault, data)).toBe(
      "Most enemies here resist Physical and Fire. None resist Earth, Water or Air. Most strongly resist Freeze.",
    );
  });
  it("says when no element stands out", () => {
    const [data, vault] = synthetic([[0, 0, 0], [0, 0, 0]]);
    expect(resistanceSentence(vault, data)).toBe("None resist Physical, Fire, Earth, Water or Air.");
  });
});

describe("formatTimer", () => {
  it("formats the timer", () => {
    expect(formatTimer(1500)).toBe("25:00");
    expect(formatTimer(390)).toBe("6:30");
    expect(formatTimer(480)).toBe("8:00");
  });
});

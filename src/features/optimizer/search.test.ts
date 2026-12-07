import { beforeAll, describe, expect, it } from "vitest";
import { evaluateBuild, itemMathStatus } from "../../engine";
import type { BuildResult, TormentId } from "../../engine";
import { gameData } from "../../data";
import {
  defaultTormentSettings, toPlannerState, tormentKeys, tormentScore,
  type TormentBuild, type TormentPick, type TormentSettings, type TormentTarget,
} from "./model";
import { bestPickFor, defaultPools, searchPick, searchTorment, type SearchPools, type SearchSpec } from "./search";

const data = gameData;
const standard = data.weapons.filter((w) => w.range !== "Demonic").map((w) => w.slug);
const demonic = data.weapons.filter((w) => w.range === "Demonic").map((w) => w.slug);
const sorted = (slugs: readonly string[]) => [...slugs].sort();

/** The engine's result for a pick, through the same planner state the search scores. */
function evaluatePick(pick: TormentPick, settings: TormentSettings): BuildResult {
  const { build, scenario } = toPlannerState(pick, settings, data);
  return evaluateBuild(build, scenario, data);
}
const scoreOf = (pick: TormentPick, settings: TormentSettings) =>
  tormentScore(evaluatePick(pick, settings), tormentKeys(settings, data));

describe("defaultPools", () => {
  const pools = defaultPools(data);
  const inMath = (kind: "bead" | "spell" | "magicalItem", slug: string) => itemMathStatus(data, kind, slug) !== "not-in-math";
  const spells = (kind: "Light" | "Heavy") =>
    data.spells.filter((s) => s.kind === kind && inMath("spell", s.slug)).map((s) => s.slug);
  const items = (kind: "Relic" | "Fetish" | "Ring") =>
    data.magicalItems.filter((m) => m.kind === kind && inMath("magicalItem", m.slug)).map((m) => m.slug);

  it("offers the standard weapons as Main and Backup and the demonic weapons as Demonic", () => {
    expect(standard.length).toBeGreaterThan(0);
    expect(demonic.length).toBeGreaterThan(0);
    expect(sorted(pools.mains)).toEqual(sorted(standard));
    expect(sorted(pools.backups)).toEqual(sorted(standard));
    expect(sorted(pools.demonics)).toEqual(sorted(demonic));
  });

  it("splits the spells and magical items by kind", () => {
    expect(sorted(pools.lightSpells)).toEqual(sorted(spells("Light")));
    expect(sorted(pools.heavySpells)).toEqual(sorted(spells("Heavy")));
    expect(sorted(pools.relics)).toEqual(sorted(items("Relic")));
    expect(sorted(pools.fetishes)).toEqual(sorted(items("Fetish")));
    expect(sorted(pools.rings)).toEqual(sorted(items("Ring")));
    expect(sorted(pools.beads)).toEqual(sorted(data.beads.filter((b) => inMath("bead", b.slug)).map((b) => b.slug)));
    for (const pool of [pools.lightSpells, pools.heavySpells, pools.relics, pools.rings, pools.beads]) {
      expect(pool.length).toBeGreaterThan(0);
    }
  });

  it("leaves out every bead, spell and magical item outside the math", () => {
    for (const slug of pools.beads) expect(itemMathStatus(data, "bead", slug)).not.toBe("not-in-math");
    for (const slug of [...pools.lightSpells, ...pools.heavySpells]) {
      expect(itemMathStatus(data, "spell", slug)).not.toBe("not-in-math");
    }
    for (const slug of [...pools.relics, ...pools.fetishes, ...pools.rings]) {
      expect(itemMathStatus(data, "magicalItem", slug)).not.toBe("not-in-math");
    }
    // The data has items outside the math, so the filter has work to do.
    expect(itemMathStatus(data, "bead", "ailment-immunity-bead")).toBe("not-in-math");
    expect(pools.beads).not.toContain("ailment-immunity-bead");
  });
});

describe("searchTorment", () => {
  const iv = defaultTormentSettings("iv", data);
  let builds: TormentBuild[] = [];
  let calls = 0;
  beforeAll(() => {
    const evaluate: typeof evaluateBuild = (build, scenario, d) => {
      calls += 1;
      return evaluateBuild(build, scenario, d);
    };
    builds = searchTorment(iv, data, { evaluate });
  }, 60_000);

  it("returns three builds with different Mains, best first", () => {
    expect(builds).toHaveLength(3);
    expect(new Set(builds.map((b) => b.pick.main)).size).toBe(3);
    for (const { pick } of builds) expect(standard).toContain(pick.main);
    const scores = builds.map((b) => b.score);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
    expect(scores[2]).toBeGreaterThan(0);
  });

  it("adds a standard Backup other than the Main and a Demonic weapon", () => {
    for (const { pick } of builds) {
      expect(standard).toContain(pick.backup);
      expect(pick.backup).not.toBe(pick.main);
      expect(demonic).toContain(pick.demonic);
    }
  });

  it("meets every bead requirement and fits the rosary", () => {
    for (const { pick } of builds) {
      const result = evaluatePick(pick, iv);
      const codes = result.warnings.map((w) => w.code);
      expect(codes).not.toContain("beadRequirementsUnmet");
      expect(codes).not.toContain("tooManyBeads");
      expect(result.main).not.toBeNull();
      expect(result.backup).not.toBeNull();
      expect(result.demonic).not.toBeNull();
    }
  });

  it("scores the whole build as the engine does", () => {
    for (const { pick, score } of builds) expect(score).toBeCloseTo(scoreOf(pick, iv), 9);
  });

  it("gives the same result every time", () => {
    expect(searchTorment(iv, data)).toEqual(builds);
  }, 60_000);

  it("stays within the engine-call budget", () => {
    expect(calls).toBeGreaterThan(0);
    expect(calls).toBeLessThanOrEqual(30_000);
  });

  it("keeps a locked bead in every pick and meets its requirements", () => {
    const settings: TormentSettings = { ...iv, lockedBeads: ["ailment-immunity-bead"] };
    const locked = searchTorment(settings, data);
    expect(locked).toHaveLength(3);
    for (const { pick, score } of locked) {
      expect(pick.beads).toContain("ailment-immunity-bead");
      const codes = evaluatePick(pick, settings).warnings.map((w) => w.code);
      expect(codes).not.toContain("beadRequirementsUnmet");
      expect(codes).not.toContain("tooManyBeads");
      expect(score).toBeCloseTo(scoreOf(pick, settings), 9);
    }
  }, 60_000);

  it("ranks Torment VII by the geometric mean of the Main's DPS and ammo economy", () => {
    const settings = defaultTormentSettings("vii", data);
    const vii = searchTorment(settings, data);
    expect(vii).toHaveLength(3);
    for (const { pick, score } of vii) {
      const main = evaluatePick(pick, settings).main!;
      expect(score).toBeCloseTo(Math.sqrt(main.sustainedDps * main.ammoEconomy), 9);
    }
    expect(vii.map((b) => b.score)).toEqual(vii.map((b) => b.score).sort((a, b) => b - a));
  }, 60_000);
});

describe("bestPickFor against an exhaustive search (spec §9)", () => {
  const reduced: SearchPools = {
    ...defaultPools(data),
    beads: [
      "bead-of-cain", "blessed-aim-bead-i", "blessed-aim-bead-ii", "ailment-power-bead-i", "elemental-duration-bead-i",
      "acute-ailment-bead", "ammo-reserves-bead-i",
    ],
    lightSpells: ["fireballs", "lightning-bolt"],
    heavySpells: ["burning-stake", "ice-sphere"],
    relics: ["painted-tooth", "parasite"],
    rings: ["dynamo-ring", "static-ring"],
    fetishes: [],
  };

  /** Every subset of up to `max` items, in mask order. */
  function subsets(items: readonly string[], max: number): string[][] {
    const out: string[][] = [];
    for (let mask = 0; mask < 1 << items.length; mask += 1) {
      const subset = items.filter((_, i) => (mask & (1 << i)) !== 0);
      if (subset.length <= max) out.push(subset);
    }
    return out;
  }

  /** The best score over every bead subset (up to 5) and every gear choice (empty or one of the pool), and the count. */
  function exhaustiveBest(main: string, settings: TormentSettings): { best: number; count: number } {
    const keys = tormentKeys(settings, data);
    const options = (pool: readonly string[]) => [null, ...pool];
    let best = -Infinity;
    let count = 0;
    for (const beads of subsets(reduced.beads, 5)) {
      for (const lightSpell of options(reduced.lightSpells)) {
        for (const heavySpell of options(reduced.heavySpells)) {
          for (const relic of options(reduced.relics)) {
            for (const ring of options(reduced.rings)) {
              const pick: TormentPick = {
                main, backup: null, demonic: null, lightSpell, heavySpell, relic, fetish: null, ring, beads,
              };
              best = Math.max(best, tormentScore(evaluatePick(pick, settings), keys));
              count += 1;
            }
          }
        }
      }
    }
    return { best, count };
  }

  const cases: { main: string; torment: TormentId; target: TormentTarget }[] = [
    { main: "midas", torment: "i", target: "crowd" },
    { main: "fatum", torment: "iv", target: "boss" },
    // Here the best build changes a spell and beads together; a greedy fill with one-for-one swaps stops short.
    { main: "midas", torment: "iv", target: "boss" },
    { main: "nemesis", torment: "i", target: "boss" },
  ];

  it.each(cases)("finds the best $main build for Torment $torment against $target", ({ main, torment, target }) => {
    const settings: TormentSettings = { ...defaultTormentSettings(torment, data), target };
    const found = bestPickFor(main, settings, data, { pools: reduced });
    expect(found.pick.main).toBe(main);
    expect(found.pick.backup).toBeNull();
    expect(found.pick.demonic).toBeNull();
    expect(found.score).toBeCloseTo(scoreOf(found.pick, settings), 9);

    const { best, count } = exhaustiveBest(main, settings);
    expect(count).toBe(120 * 81);
    // The reduced pool matters: the best build beats the bare Main.
    const bare: TormentPick = {
      main, backup: null, demonic: null, lightSpell: null, heavySpell: null, relic: null, fetish: null, ring: null, beads: [],
    };
    expect(best).toBeGreaterThan(scoreOf(bare, settings));
    expect(found.score).toBeCloseTo(best, 9);
  }, 120_000);
});

describe("bestPickFor on the full pools", () => {
  // A brute force over the default pools found this build best for each case below: a shock spell, a burn spell and
  // the ailment beads pay off only together, so a greedy fill with one-for-one swaps never reaches it.
  const together: Omit<TormentPick, "main"> = {
    backup: null, demonic: null, lightSpell: "lightning-bolt", heavySpell: "burning-stake", relic: "eye-of-the-madwoman",
    fetish: null, ring: "static-ring",
    beads: ["acute-ailment-bead", "ailment-power-bead-i", "ammo-preservation-bead", "blessed-fire-bead", "elemental-duration-bead-i"],
  };
  const cases: { main: string; torment: TormentId }[] = [
    { main: "fatum", torment: "i" },
    { main: "psychopomp", torment: "i" },
    { main: "fatum", torment: "ii" },
    { main: "psychopomp", torment: "vii" },
  ];

  it.each(cases)("finds a build at least as good as the shock and burn build for $main in Torment $torment", ({ main, torment }) => {
    const settings = defaultTormentSettings(torment, data);
    const found = bestPickFor(main, settings, data);
    expect(evaluatePick({ main, ...together }, settings).warnings).toEqual([]);
    expect(found.score).toBeGreaterThanOrEqual(scoreOf({ main, ...together }, settings) - 1e-9);
  }, 30_000);
});

describe("searchPick", () => {
  const settings: TormentSettings = { ...defaultTormentSettings("iv", gameData), target: "crowd" };
  /** The Torment search's spec for Torment IV against a crowd. */
  const spec: SearchSpec = {
    data: gameData,
    evaluate: evaluateBuild,
    pools: defaultPools(gameData),
    stateOf: (p) => toPlannerState(p, settings, gameData),
    scoreOf: (r) => [tormentScore(r, tormentKeys(settings, gameData))],
    locked: [],
    rosarySlots: 5,
    gearSlots: ["lightSpell", "heavySpell", "relic", "fetish", "ring"],
  };
  const empty = (main: string): TormentPick => ({
    main, backup: null, demonic: null, lightSpell: null, heavySpell: null, relic: null, fetish: null, ring: null, beads: [],
  });

  it("finds on the Torment spec what bestPickFor finds", () => {
    const found = searchPick(spec, empty("oracle"));
    const expected = bestPickFor("oracle", settings, gameData);
    expect(found.pick).toEqual(expected.pick);
    expect(found.score[0]).toBeCloseTo(expected.score, 9);
  }, 30_000);

  it("never changes a gear slot the spec leaves out", () => {
    const found = searchPick({ ...spec, gearSlots: ["lightSpell", "heavySpell", "fetish", "ring"] },
      { ...empty("oracle"), relic: "biting-tongue" });
    expect(found.pick.relic).toBe("biting-tongue");
  }, 30_000);

  it("moves on a tie value when the first values are equal", () => {
    const main = (r: BuildResult) => r.main?.sustainedDps ?? 0;
    expect(searchPick({ ...spec, scoreOf: (r) => [0, main(r)] }, empty("oracle")).pick)
      .toEqual(searchPick({ ...spec, scoreOf: (r) => [main(r)] }, empty("oracle")).pick);
  }, 30_000);

  it("also improves from start, keeping what the pools cannot reach", () => {
    const pools = { ...spec.pools, lightSpells: [] };
    const found = searchPick({ ...spec, pools }, empty("oracle"), { ...empty("oracle"), lightSpell: "lightning-bolt" });
    expect(found.pick.lightSpell).toBe("lightning-bolt");
  }, 30_000);
});

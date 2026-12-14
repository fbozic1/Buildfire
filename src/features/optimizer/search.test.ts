import { beforeAll, describe, expect, it } from "vitest";
import { evaluateBuild, itemMathStatus } from "../../engine";
import type { BuildResult, TormentId } from "../../engine";
import { gameData } from "../../data";
import {
  defaultTormentSettings, toPlannerState, tormentKeys, tormentScore,
  type TormentBuild, type TormentPick, type TormentSettings, type TormentTarget,
} from "./model";
import {
  bestPickFor, defaultPools, searchPick, searchTorment, styleRules, withRingFrom, type Found, type SearchPools, type SearchSpec,
} from "./search";
import { DASH_RINGS, DASH_STAMINA_BEAD, backupAllowed, mainAllowed, unwieldyBead } from "./styles";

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

/** The default Torment IV search (Hit and run), computed once by the first describe and reused below. */
let builds: TormentBuild[] = [];

describe("searchTorment", () => {
  const iv = defaultTormentSettings("iv", data);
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

  it("follows the Hit and run style in the default Torment IV", () => {
    for (const { pick } of builds) {
      expect(mainAllowed("hitAndRun", pick.main, data)).toBe(true);
      expect(pick.beads).toContain("ailment-immunity-bead");
      expect(pick.beads).toContain(DASH_STAMINA_BEAD);
      expect(DASH_RINGS).toContain(pick.ring);
    }
  });

  it("keeps a locked bead in every pick and meets its requirements", () => {
    const settings: TormentSettings = { ...iv, lockedBeads: [...iv.lockedBeads, "bead-of-cain"] };
    const locked = searchTorment(settings, data);
    expect(locked).toHaveLength(3);
    for (const { pick, score } of locked) {
      expect(pick.beads).toContain("ailment-immunity-bead");
      expect(pick.beads).toContain("bead-of-cain");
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

describe("searchTorment by style", () => {
  const longVi: TormentSettings = { ...defaultTormentSettings("vi", data), style: "long" };
  const closeIii = defaultTormentSettings("iii", data);
  let long: TormentBuild[] = [];
  let close: TormentBuild[] = [];
  beforeAll(() => {
    long = searchTorment(longVi, data);
    close = searchTorment(closeIii, data);
  }, 120_000);

  it("gives Long range only Long range Mains, and a costly Sniper Rifle its Long Range Bead", () => {
    expect(long).toHaveLength(3);
    for (const { pick } of long) {
      expect(data.weapons.find((w) => w.slug === pick.main)?.range).toBe("Long");
      if (unwieldyBead(pick.main, data)) expect(pick.beads).toContain("long-range-bead");
    }
  });

  it("gives Close range only Close range Mains, and a Shotgun its Short Range Bead", () => {
    expect(close).toHaveLength(3);
    for (const { pick } of close) {
      expect(data.weapons.find((w) => w.slug === pick.main)?.range).toBe("Close");
      if (unwieldyBead(pick.main, data)) expect(pick.beads).toContain("short-range-bead");
    }
  });

  it("brings a Backup with a stamina cost only together with its bead", () => {
    for (const { pick } of [...builds, ...long, ...close]) {
      const bead = pick.backup ? unwieldyBead(pick.backup, data) : null;
      if (bead) expect(pick.beads).toContain(bead);
      expect(pick.backup !== null && backupAllowed(pick.backup, pick.beads, data)).toBe(true);
    }
  });
});

describe("styleRules", () => {
  const base = defaultPools(data);

  it("applies the style rules through styleRules", () => {
    const hitAndRun = styleRules("hitAndRun", base, data);
    expect(hitAndRun.pools.rings).toEqual([...DASH_RINGS]);
    expect(hitAndRun.locked).toEqual(["dash-stamina-bead"]);
    expect(hitAndRun.pools.mains).toEqual(base.mains.filter((slug) => mainAllowed("hitAndRun", slug, data)));

    const close = styleRules("close", base, data);
    expect(close.pools.rings).toEqual(base.rings);
    expect(close.locked).toEqual([]);
    expect(close.pools.mains).toEqual(base.mains.filter((slug) => mainAllowed("close", slug, data)));
    expect(close.pools.mains.length).toBeLessThan(base.mains.length);
  });
});

describe("withRingFrom", () => {
  const settings = defaultTormentSettings("iv", data);
  const spec: SearchSpec = {
    data,
    evaluate: evaluateBuild,
    pools: defaultPools(data),
    stateOf: (p) => toPlannerState(p, settings, data),
    scoreOf: (r) => [tormentScore(r, tormentKeys(settings, data))],
    locked: [],
    rosarySlots: 5,
    gearSlots: ["lightSpell", "heavySpell", "relic", "fetish", "ring"],
  };
  const pick = (ring: string | null): TormentPick => ({
    main: "midas", backup: null, demonic: null, lightSpell: null, heavySpell: null, relic: null, fetish: null, ring, beads: [],
  });
  const found = (ring: string | null): Found => ({ pick: pick(ring), score: [scoreOf(pick(ring), settings)], assumptions: 0 });
  const rings = ["dynamo-ring", "ring-of-wings"];

  it("keeps a pick whose ring is on the list", () => {
    const own = found("ring-of-wings");
    expect(withRingFrom(spec, own, rings)).toBe(own);
  });

  it.each([null, "static-ring"])("gives a pick with %s the ring from the list that scores most", (ring) => {
    const result = withRingFrom(spec, found(ring), rings);
    expect(rings).toContain(result.pick.ring);
    expect({ ...result.pick, ring: null }).toEqual(pick(null));
    const scores = rings.map((r) => scoreOf(pick(r), settings));
    expect(result.score[0]).toBeCloseTo(Math.max(...scores), 9);
    expect(result.score[0]).toBeCloseTo(scoreOf(result.pick, settings), 9);
  });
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
    // Style rules add no locked bead or ring list for these Mains, so the search and the brute force stay like for like.
    const settings: TormentSettings = { ...defaultTormentSettings(torment, data), target, style: "close", lockedBeads: [] };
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
  /**
   * The Torment spec for a Close range search with no locks and no Main's bead, so the comparison with the brute force
   * holds: Psychopomp would otherwise lock its Short Range Bead, which the brute force did not.
   */
  const specFor = (settings: TormentSettings): SearchSpec => ({
    data,
    evaluate: evaluateBuild,
    pools: defaultPools(data),
    stateOf: (p) => toPlannerState(p, settings, data),
    scoreOf: (r) => [tormentScore(r, tormentKeys(settings, data))],
    locked: [],
    rosarySlots: data.gnosis.find((g) => g.level === toPlannerState(emptyPickOf(""), settings, data).build.gnosis)?.rosarySlots ?? 1,
    gearSlots: ["lightSpell", "heavySpell", "relic", "fetish", "ring"],
  });
  const emptyPickOf = (main: string): TormentPick => ({
    main, backup: null, demonic: null, lightSpell: null, heavySpell: null, relic: null, fetish: null, ring: null, beads: [],
  });
  const cases: { main: string; torment: TormentId }[] = [
    { main: "fatum", torment: "i" },
    { main: "psychopomp", torment: "i" },
    { main: "fatum", torment: "ii" },
    { main: "psychopomp", torment: "vii" },
  ];

  it.each(cases)("finds a build at least as good as the shock and burn build for $main in Torment $torment", ({ main, torment }) => {
    const settings: TormentSettings = { ...defaultTormentSettings(torment, data), style: "close", lockedBeads: [] };
    const found = searchPick(specFor(settings), emptyPickOf(main));
    expect(evaluatePick({ main, ...together }, settings).warnings).toEqual([]);
    expect(found.score[0]).toBeGreaterThanOrEqual(scoreOf({ main, ...together }, settings) - 1e-9);
  }, 30_000);
});

describe("searchPick", () => {
  const settings: TormentSettings = { ...defaultTormentSettings("iv", gameData), target: "crowd", style: "close", lockedBeads: [] };
  /** The Torment search's spec for Torment IV against a crowd, Close range, with no locks. */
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
    // bestPickFor locks the Oracle's Long Range Bead first, as the Torment spec does.
    const found = searchPick({ ...spec, locked: ["long-range-bead"] }, empty("oracle"));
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
    // Long range: in Torment IV the Oracle's hits count only from 18 m on, so the start's light spell has something to add.
    const long: TormentSettings = { ...settings, style: "long" };
    const longSpec: SearchSpec = {
      ...spec, stateOf: (p) => toPlannerState(p, long, gameData), scoreOf: (r) => [tormentScore(r, tormentKeys(long, gameData))],
    };
    const pools = { ...spec.pools, lightSpells: [] };
    const found = searchPick({ ...longSpec, pools }, empty("oracle"), { ...empty("oracle"), lightSpell: "lightning-bolt" });
    expect(found.pick.lightSpell).toBe("lightning-bolt");
  }, 30_000);
});

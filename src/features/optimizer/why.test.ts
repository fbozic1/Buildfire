import { describe, expect, it } from "vitest";
import type { WeaponResult } from "../../engine";
import type { TormentModifierKey } from "../../data/schema";
import { whySentence } from "./why";

const P = "\u00a0%";
const NONE: ReadonlySet<TormentModifierKey> = new Set();
const RANGE: ReadonlySet<TormentModifierKey> = new Set<TormentModifierKey>(["rangeRuleFar"]);

type Over = {
  critFactor?: number;
  bonusFactor?: number;
  rangeFactor?: number;
  chainDps?: number;
  dotDps?: number;
  crowdHitDps?: number;
  explosionDps?: number;
};

function result(o: Over = {}): WeaponResult {
  const status = { uptime: 0, magnitude: 0 };
  return {
    slug: "w",
    role: "main",
    target: "crowd",
    approximate: false,
    disabled: false,
    rangeM: { hip: 10, aimed: 10 },
    distance: null,
    hit: {
      base: 10,
      critFactor: o.critFactor ?? 1,
      bonusFactor: o.bonusFactor ?? 1,
      resistanceFactor: 1,
      falloffFactor: 1,
      rangeFactor: o.rangeFactor ?? 1,
      statusFactor: 1,
      expected: 10,
    },
    statuses: { burn: status, freeze: status, shock: status, decay: status, stun: status },
    burstDps: 100,
    sustainedDps: 100,
    chainDps: o.chainDps ?? 0,
    dotDps: o.dotDps ?? 0,
    crowdHitDps: o.crowdHitDps ?? 0, explosionDps: o.explosionDps ?? 0,
    ammoEconomy: 0,
    ttk: [],
  };
}

describe("whySentence", () => {
  it("puts range first, then the next reason", () => {
    expect(whySentence(result({ critFactor: 1.34 }), result(), RANGE)).toBe(
      `Its range avoids the Torment's range penalty; crits add +34${P} per hit.`,
    );
  });

  it("joins bonus and chains", () => {
    expect(whySentence(result({ bonusFactor: 1.45, chainDps: 22 }), result(), NONE)).toBe(
      `Beads and items add +45${P} damage; Shock chains make up 22${P} of the DPS.`,
    );
  });

  it("names the slug explosions as a reason", () => {
    expect(whySentence(result({ explosionDps: 30 }), result(), NONE)).toBe(`Slug explosions make up 30${P} of the DPS.`);
  });

  it("falls back when every reason is under 5 %", () => {
    expect(whySentence(result({ critFactor: 1.04, dotDps: 4 }), result(), NONE)).toBe(
      "Its own damage carries the build.",
    );
  });

  it("skips range when the factor is below 1", () => {
    expect(whySentence(result({ rangeFactor: 0.5 }), result(), RANGE)).not.toMatch(/range/i);
  });

  it("skips crit and shows no NaN when the bare crit factor is 0", () => {
    const s = whySentence(result({ critFactor: 1.5 }), result({ critFactor: 0 }), NONE);
    expect(s).not.toMatch(/crit/);
    expect(s).not.toMatch(/NaN|undefined|Infinity/);
  });

  it("orders ties crit before bonus", () => {
    expect(whySentence(result({ critFactor: 1.2, bonusFactor: 1.2 }), result(), NONE)).toBe(
      `Crits add +20${P} per hit; beads and items add +20${P} damage.`,
    );
  });

  it("keeps only two reasons, the largest first after range", () => {
    const s = whySentence(result({ critFactor: 1.1, bonusFactor: 1.3, chainDps: 20, dotDps: 15 }), result(), NONE);
    expect(s).toBe(`Beads and items add +30${P} damage; Shock chains make up 20${P} of the DPS.`);
    expect(s.split("; ")).toHaveLength(2);
  });
});

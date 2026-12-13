import { describe, expect, it } from "vitest";
import { gameData } from "../data";
import type { GameCurve } from "../data/schema";
import type { StatusState } from "./status";
import { bossTarget } from "./target";
import { explosionPerMagazine, explosionTargetFactor, slugFactor, slugsPerTarget, type LodgedExplosion } from "./explosion";

const curve = gameData.game.values["weapon.hangfire.slugCurve"]!.value as GameCurve;
const m1: LodgedExplosion = { damage: 30, slugCurve: curve, extraDamagePerTarget: 0, damageType: "Physical" };
const m2: LodgedExplosion = { ...m1, extraDamagePerTarget: 0.25 };

describe("slug explosion", () => {
  it("reads the curve at k for the first two slugs and half a step later after that", () => {
    const f = [0, 1, 2, 3, 4, 5].map((k) => slugFactor(curve, k));
    [1, 1, 0.6, 0.4, 0.3, 0.3].forEach((want, i) => expect(f[i]).toBeCloseTo(want, 9));
  });
  it("sums the explosions of one magazine", () => {
    expect(explosionPerMagazine(m1, 6, 1)).toBeCloseTo(108, 9);
    expect(explosionPerMagazine(m1, 6, 3)).toBeCloseTo(180, 9);
  });
  it("adds damage for every other target holding a slug", () => {
    expect(explosionPerMagazine(m2, 6, 3)).toBeCloseTo(270, 9);
    expect(explosionPerMagazine(m2, 6, 2)).toBeCloseTo(195, 9);
    expect(explosionPerMagazine(m2, 6, 1)).toBeCloseTo(108, 9);
  });
  it("splits slugs unevenly: 8 over 3 targets is 3, 3 and 2, and 5 over 2 is 3 and 2", () => {
    expect(explosionPerMagazine(m1, 8, 3)).toBeCloseTo(216, 9);
    expect(explosionPerMagazine(m2, 8, 3)).toBeCloseTo(324, 9);
    expect(explosionPerMagazine(m1, 5, 2)).toBeCloseTo(138, 9);
    expect(slugsPerTarget(8, 3)).toBe(3);
    expect(slugsPerTarget(6, 10)).toBe(1);
  });
  it("never uses more targets than slugs", () => expect(explosionPerMagazine(m2, 6, 10)).toBeCloseTo(405, 9));
  it("is zero without slugs or targets", () => {
    expect(explosionPerMagazine(m1, 0, 3)).toBe(0);
    expect(explosionPerMagazine(m1, 6, 0)).toBe(0);
  });
  it("finds the most slugs one target gets", () => {
    expect(slugsPerTarget(6, 1)).toBe(6);
    expect(slugsPerTarget(6, 3)).toBe(2);
    expect(slugsPerTarget(6, 4)).toBe(2);
    expect(slugsPerTarget(0, 3)).toBe(0);
  });
});

describe("explosionTargetFactor", () => {
  const line = { uptime: 0, expected: 0, strongest: 0 };
  const none: StatusState = { burn: line, freeze: line, shock: line, decay: line, stunUptime: 0, anyUptime: 0 };
  const factor = (statuses: StatusState, resistances: Record<string, number>, type: "Physical" | "Fire") =>
    explosionTargetFactor(statuses, gameData.elements, gameData.game.statuses, { ...bossTarget(), resistances }, type);
  it("is 1 without statuses or resistance", () => expect(factor(none, {}, "Physical")).toBe(1));
  it("multiplies by Freeze", () => expect(factor({ ...none, freeze: { ...line, expected: 0.5 } }, {}, "Physical")).toBeCloseTo(1.5, 9));
  it("raises with Burn, and more with Shock on top", () => {
    const burn = { ...line, expected: 0.4 };
    expect(factor({ ...none, burn }, {}, "Physical")).toBeCloseTo(1.4, 9);
    const shock = { ...line, uptime: 1 };
    expect(factor({ ...none, burn, shock }, {}, "Physical")).toBeCloseTo(1 + 0.4 * gameData.elements.combos.shockBurnWeapon, 9);
  });
  it("raises with Stun by the game's damage-taken multiplier", () => {
    const want = 1 + 0.5 * (gameData.game.statuses.stun.damageTakenMultiplier - 1);
    expect(factor({ ...none, stunUptime: 0.5 }, {}, "Physical")).toBeCloseTo(want, 9);
  });
  it("multiplies Freeze, Burn and Stun together", () => {
    const state = { ...none, freeze: { ...line, expected: 0.5 }, burn: { ...line, expected: 0.4 }, stunUptime: 0.5 };
    const stun = 1 + 0.5 * (gameData.game.statuses.stun.damageTakenMultiplier - 1);
    expect(factor(state, {}, "Physical")).toBeCloseTo(1.5 * stun * 1.4, 9);
  });
  it("takes the resistance of the explosion's damage type", () => {
    expect(factor(none, { fire: 50 }, "Fire")).toBeCloseTo(0.5, 9);
    expect(factor(none, { fire: 50 }, "Physical")).toBe(1);
  });
});


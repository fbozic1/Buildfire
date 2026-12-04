import { gameData } from "../data";
import { EffectSchema, type EffectInput, type Weapon } from "../data/schema";
import { AssumptionTracker } from "./assumptions";
import { emptyBuild, DEFAULT_SCENARIO } from "./defaults";
import type { ActiveEffect } from "./resolve";
import type { StatusState } from "./status";
import type { Build, Role, Scenario } from "./types";

export function testWeapon(over: Partial<Weapon> = {}): Weapon {
  return {
    slug: "test-gun", name: "Test Gun", description: "", wikiUrl: "https://witchfire.wiki.gg/wiki/Test_Gun",
    weaponType: "Auto Rifle", range: "Medium", elements: [], fireMode: "Auto", damage: 10, critDamagePct: 150,
    stunPower: null, stability: null, mobility: null, adsRange: 20, hipfireRange: 15, rateOfFire: 10,
    reloadSpeed: 2, magSize: 20, ammoReserves: 100,
    ...over,
  };
}

export const buildWith = (over: Partial<Build>): Build => ({ ...emptyBuild(), ...over });

export const scenarioWith = (over: Partial<Scenario>): Scenario => ({ ...DEFAULT_SCENARIO, ...over });

export function activeEffect(effect: EffectInput, scope: "shared" | Role = "shared"): ActiveEffect {
  const parsed = EffectSchema.parse(effect);
  return { effect: parsed, value: "value" in parsed && typeof parsed.value === "number" ? parsed.value : 0, source: { kind: "bead", slug: "test" }, scope };
}

export const tracker = (overrides: Readonly<Record<string, number>> = {}) => new AssumptionTracker(gameData.assumptions, overrides);

const noLine = { uptime: 0, expected: 0, strongest: 0 };
export const noStatuses = (): StatusState => ({
  burn: { ...noLine }, freeze: { ...noLine }, shock: { ...noLine }, decay: { ...noLine }, stunUptime: 0, anyUptime: 0,
});

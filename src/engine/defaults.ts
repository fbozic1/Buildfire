import type { Attribute } from "../data/schema";
import type { Build, Scenario } from "./types";

export const DEFAULT_ATTRIBUTES: Readonly<Record<Attribute, number>> = {
  Flesh: 0, Blood: 0, Mind: 0, Witchery: 0, Arsenal: 0, Faith: 0,
};

export function emptyBuild(): Build {
  return {
    weapons: { main: null, backup: null, demonic: null },
    lightSpell: null, heavySpell: null, relic: null, fetish: null, ring: null,
    melee: null, incense: null,
    beads: [],
    attributes: { ...DEFAULT_ATTRIBUTES },
    gnosis: 0,
    prophecies: [],
    arcana: [],
  };
}

export const DEFAULT_SCENARIO: Scenario = {
  target: "crowd", enemy: null, variant: "normal", torment: null, alphaModifiers: [], ignoreAttributes: false, overrides: {},
  distance: null,
};

export const REFERENCE_ENEMIES = ["swordsman", "grenadier", "galley-slave"] as const;

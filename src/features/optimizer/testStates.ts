import type { Attribute } from "../../data/schema";
import type { ArcanumPick, GnosisLevelNumber, ItemPick, Mysterium, TormentId } from "../../engine";
import { initialPlannerState, type PlannerState } from "../planner/state";

// Test-only: planner states for the optimizer's and the planner's tests. Production code never imports this file.

type Item = readonly [slug: string, mysterium: Mysterium];
export type StateOptions = {
  main?: Item; backup?: Item; demonic?: string;
  lightSpell?: Item; heavySpell?: Item; relic?: Item; fetish?: Item; ring?: Item;
  beads?: string[]; gnosis?: GnosisLevelNumber; attributes?: Partial<Record<Attribute, number>>;
  arcana?: ArcanumPick[]; prophecies?: string[]; torment?: TormentId;
};

const pickOf = (item: Item | undefined): ItemPick | null => (item ? { slug: item[0], mysterium: item[1] } : null);

/** initialPlannerState() with these parts set; everything else as the planner starts. */
export function stateWith(options: StateOptions): PlannerState {
  const { build, scenario } = initialPlannerState();
  return {
    build: {
      ...build,
      weapons: { main: pickOf(options.main), backup: pickOf(options.backup), demonic: options.demonic ?? null },
      lightSpell: pickOf(options.lightSpell),
      heavySpell: pickOf(options.heavySpell),
      relic: pickOf(options.relic),
      fetish: pickOf(options.fetish),
      ring: pickOf(options.ring),
      beads: [...(options.beads ?? build.beads)],
      gnosis: options.gnosis ?? build.gnosis,
      attributes: { ...build.attributes, ...options.attributes },
      arcana: (options.arcana ?? build.arcana).map((a) => ({ ...a })),
      prophecies: [...(options.prophecies ?? build.prophecies)],
    },
    scenario: options.torment === undefined ? scenario : { ...scenario, torment: options.torment },
  };
}

import { DEFAULT_SCENARIO, emptyBuild } from "../../engine";
import type {
  Build, GnosisLevelNumber, Mysterium, Role, Scenario, TargetKind, TormentId, Variant,
} from "../../engine";
import type { Attribute, TormentModifierKey } from "../../data/schema";

export type PlannerState = { build: Build; scenario: Scenario };
export const ATTRIBUTE_MAX = 100;
export const MAX_ALPHA_MODIFIERS = 3;

export type GearSlot = "lightSpell" | "heavySpell" | "relic" | "fetish" | "ring";
export type SlotRef =
  | { kind: "weapon"; role: Role }
  | { kind: "gear"; slot: GearSlot }
  | { kind: "melee" }
  | { kind: "incense" }
  | { kind: "bead"; index: number }
  | { kind: "arcanum"; index: number }
  | { kind: "prophecy"; index: number }
  | { kind: "enemy" };

export type PlannerAction =
  | { type: "pick"; slot: SlotRef; slug: string | null }
  | { type: "setMysterium"; slot: "main" | "backup" | GearSlot; mysterium: Mysterium }
  | { type: "swapMainBackup" }
  | { type: "setGnosis"; gnosis: GnosisLevelNumber }
  | { type: "setAttribute"; attribute: Attribute; value: number }
  | { type: "setArcanumTier"; index: number; tier: number }
  | { type: "setTarget"; target: TargetKind }
  | { type: "setVariant"; variant: Variant }
  | { type: "setTorment"; torment: TormentId | null }
  | { type: "toggleAlphaModifier"; key: TormentModifierKey }
  | { type: "setDistance"; distance: number | null }
  | { type: "setOverride"; id: string; value: number | null }
  | { type: "reset" }
  | { type: "load"; state: PlannerState };

export function initialPlannerState(): PlannerState {
  return {
    build: emptyBuild(),
    scenario: {
      ...DEFAULT_SCENARIO,
      alphaModifiers: [...DEFAULT_SCENARIO.alphaModifiers],
      overrides: { ...DEFAULT_SCENARIO.overrides },
    },
  };
}

function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  const rb = b as Record<string, unknown>;
  const ra = a as Record<string, unknown>;
  return ka.every((k) => k in rb && deepEqual(ra[k], rb[k]));
}

export function isInitialState(state: PlannerState): boolean {
  return deepEqual(state, initialPlannerState());
}

export function currentSlug(state: PlannerState, slot: SlotRef): string | null {
  const { build } = state;
  switch (slot.kind) {
    case "weapon":
      return slot.role === "demonic" ? build.weapons.demonic : (build.weapons[slot.role]?.slug ?? null);
    case "gear": return build[slot.slot]?.slug ?? null;
    case "melee": return build.melee;
    case "incense": return build.incense;
    case "bead": return build.beads[slot.index] ?? null;
    case "arcanum": return build.arcana[slot.index]?.slug ?? null;
    case "prophecy": return build.prophecies[slot.index] ?? null;
    case "enemy": return state.scenario.enemy;
  }
}

function withBuild(state: PlannerState, patch: Partial<Build>): PlannerState {
  return { ...state, build: { ...state.build, ...patch } };
}

function withScenario(state: PlannerState, patch: Partial<Scenario>): PlannerState {
  return { ...state, scenario: { ...state.scenario, ...patch } };
}

/** Replace, append or remove the element at index. Returns null when nothing changes. */
function editList<T>(list: readonly T[], index: number, value: T | null): T[] | null {
  if (!Number.isInteger(index) || index < 0 || index > list.length) return null;
  if (index === list.length) return value === null ? null : [...list, value];
  if (value === null) return list.filter((_, i) => i !== index);
  return list.map((item, i) => (i === index ? value : item));
}

function withPickImpl(state: PlannerState, slot: SlotRef, slug: string | null): PlannerState {
  const { build } = state;
  switch (slot.kind) {
    case "weapon": {
      if (slot.role === "demonic") return withBuild(state, { weapons: { ...build.weapons, demonic: slug } });
      const prev = build.weapons[slot.role];
      return withBuild(state, {
        weapons: { ...build.weapons, [slot.role]: slug === null ? null : { slug, mysterium: prev?.mysterium ?? 0 } },
      });
    }
    case "gear": {
      const prev = build[slot.slot];
      return withBuild(state, { [slot.slot]: slug === null ? null : { slug, mysterium: prev?.mysterium ?? 0 } });
    }
    case "melee": return withBuild(state, { melee: slug });
    case "incense": return withBuild(state, { incense: slug });
    case "bead": {
      const beads = editList(build.beads, slot.index, slug);
      return beads ? withBuild(state, { beads }) : state;
    }
    case "prophecy": {
      const prophecies = editList(build.prophecies, slot.index, slug);
      return prophecies ? withBuild(state, { prophecies }) : state;
    }
    case "arcanum": {
      // The arcanum already at this index stays as it is, tier included; any other arcanum starts at tier 0.
      if (slug !== null && build.arcana[slot.index]?.slug === slug) return state;
      const arcana = editList(build.arcana, slot.index, slug === null ? null : { slug, tier: 0 });
      return arcana ? withBuild(state, { arcana }) : state;
    }
    case "enemy":
      return withScenario(state, slug === null ? { target: "crowd", enemy: null } : { target: "enemy", enemy: slug });
  }
}

export function withPick(state: PlannerState, slot: SlotRef, slug: string | null): PlannerState {
  return plannerReducer(state, { type: "pick", slot, slug });
}

export function plannerReducer(state: PlannerState, action: PlannerAction): PlannerState {
  const { build, scenario } = state;
  switch (action.type) {
    case "pick": return withPickImpl(state, action.slot, action.slug);
    case "setMysterium": {
      if (action.slot === "main" || action.slot === "backup") {
        const prev = build.weapons[action.slot];
        if (!prev) return state;
        return withBuild(state, {
          weapons: { ...build.weapons, [action.slot]: { ...prev, mysterium: action.mysterium } },
        });
      }
      const prev = build[action.slot];
      if (!prev) return state;
      return withBuild(state, { [action.slot]: { ...prev, mysterium: action.mysterium } });
    }
    case "swapMainBackup":
      return withBuild(state, { weapons: { ...build.weapons, main: build.weapons.backup, backup: build.weapons.main } });
    case "setGnosis": return withBuild(state, { gnosis: action.gnosis });
    case "setAttribute": {
      const value = Number.isFinite(action.value)
        ? Math.min(ATTRIBUTE_MAX, Math.max(0, Math.round(action.value)))
        : 0;
      return withBuild(state, { attributes: { ...build.attributes, [action.attribute]: value } });
    }
    case "setArcanumTier": {
      const current = build.arcana[action.index];
      if (!Number.isInteger(action.index) || !current) return state;
      const tier = Number.isFinite(action.tier) ? Math.max(0, Math.round(action.tier)) : 0;
      return withBuild(state, {
        arcana: build.arcana.map((a, i) => (i === action.index ? { ...a, tier } : a)),
      });
    }
    case "setTarget":
      if (action.target === "enemy" && scenario.enemy === null) return state;
      return withScenario(state, { target: action.target });
    case "setVariant": return withScenario(state, { variant: action.variant });
    case "setTorment":
      return withScenario(state, {
        torment: action.torment,
        alphaModifiers: action.torment === "alpha" ? scenario.alphaModifiers : [],
      });
    case "toggleAlphaModifier": {
      if (scenario.torment !== "alpha") return state;
      if (scenario.alphaModifiers.includes(action.key)) {
        return withScenario(state, { alphaModifiers: scenario.alphaModifiers.filter((k) => k !== action.key) });
      }
      if (scenario.alphaModifiers.length >= MAX_ALPHA_MODIFIERS) return state;
      return withScenario(state, { alphaModifiers: [...scenario.alphaModifiers, action.key] });
    }
    case "setDistance":
      if (action.distance !== null && !(Number.isFinite(action.distance) && action.distance > 0)) return state;
      return withScenario(state, { distance: action.distance });
    case "setOverride": {
      const overrides = { ...scenario.overrides };
      if (action.value === null || !Number.isFinite(action.value)) delete overrides[action.id];
      else overrides[action.id] = action.value;
      return withScenario(state, { overrides });
    }
    case "reset": return initialPlannerState();
    case "load": return action.state;
  }
}

import type { Attribute, Torment, TormentModifierKey } from "../data/schema";

// Build picks.

export type Mysterium = 0 | 1 | 2 | 3;
export type GnosisLevelNumber = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type WeaponPick = { slug: string; mysterium: Mysterium };
/** Spells and magical items. */
export type ItemPick = { slug: string; mysterium: Mysterium };
/** Tier 0 is the lowest tier. */
export type ArcanumPick = { slug: string; tier: number };

export type Build = {
  weapons: { main: WeaponPick | null; backup: WeaponPick | null; demonic: string | null };
  lightSpell: ItemPick | null;
  heavySpell: ItemPick | null;
  relic: ItemPick | null;
  fetish: ItemPick | null;
  ring: ItemPick | null;
  melee: string | null;
  incense: string | null;
  beads: string[];
  attributes: Record<Attribute, number>;
  gnosis: GnosisLevelNumber;
  prophecies: string[];
  arcana: ArcanumPick[];
};

// Scenario.

export type TargetKind = "crowd" | "boss" | "enemy";
export type Variant = "normal" | "elite" | "ascended" | "eliteAscended";
export type TormentId = Torment["id"];

export type Scenario = {
  target: TargetKind;
  enemy: string | null;
  variant: Variant;
  torment: TormentId | null;
  alphaModifiers: TormentModifierKey[];
  ignoreAttributes: boolean;
  overrides: Readonly<Record<string, number>>;
  /** One distance in metres for every weapon; null measures each weapon within its own full-damage range. */
  distance: number | null;
};

// Results.

export type Role = "main" | "backup" | "demonic";
export type ResultStatusKey = "burn" | "freeze" | "shock" | "decay" | "stun";
export type StatusSummary = { uptime: number; magnitude: number };

export type HitBreakdown = {
  /** D: the weapon's damage, or Whisper's damage at the distance from its curve. */
  base: number;
  critFactor: number;
  bonusFactor: number;
  resistanceFactor: number;
  /** Damage falloff at the distance (A-FALLOFF); 1 for Whisper, whose curve already gives its damage. */
  falloffFactor: number;
  /** The 18 m rule of Torments III and IV (A-T-RANGE). */
  rangeFactor: number;
  statusFactor: number;
  expected: number;
};

export type TtkResult = { enemy: string; variant: Variant; shots: number | null; seconds: number | null };

export type WeaponResult = {
  slug: string;
  role: Role;
  /** "crowd", "boss" or an enemy slug. */
  target: string;
  approximate: boolean;
  disabled: boolean;
  /**
   * Full-damage range in metres, hip fire and aimed, with the build's Weapon Range stat. For Whisper, whose damage
   * follows a distance curve, it is how far the curve keeps its full damage, aimed or not.
   */
  rangeM: { hip: number; aimed: number };
  /** The distance the weapon was measured at; null is within its full-damage range. */
  distance: number | null;
  hit: HitBreakdown;
  statuses: Record<ResultStatusKey, StatusSummary>;
  burstDps: number;
  sustainedDps: number;
  chainDps: number;
  dotDps: number;
  crowdHitDps: number;
  /** Hangfire's slug explosions per second over the whole cycle (they come in the reload); in sustained DPS and ammo, not in burst. */
  explosionDps: number;
  ammoEconomy: number;
  ttk: TtkResult[];
};

// Warnings and the build result.

export type WarningCode =
  | "unknownItem" | "wrongSlot" | "duplicateItem" | "tooManyBeads" | "beadRequirementsUnmet"
  | "tierClamped" | "mysteriumClamped" | "variantUnavailable" | "tooManyAlphaModifiers" | "incompatibleAlphaModifiers" | "critOnlyNoCrit";
export type EngineWarning = { code: WarningCode; slug?: string };

export type AssumptionUse = { id: string; value: number | null };

export type BuildResult = {
  main: WeaponResult | null;
  backup: WeaponResult | null;
  demonic: WeaponResult | null;
  assumptionsUsed: AssumptionUse[];
  warnings: EngineWarning[];
  ammoRelevant: boolean;
};

export type ItemKind =
  | "weapon" | "bead" | "arcanum" | "spell" | "magicalItem" | "melee" | "incense" | "prophecy" | "omen";

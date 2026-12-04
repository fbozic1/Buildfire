import { z } from "zod";

// Base schemas. Later tasks append further schemas below; these types are the single source of data types.

export const ElementSchema = z.enum(["Fire", "Earth", "Water", "Air"]);
export type Element = z.infer<typeof ElementSchema>;

export const AttributeSchema = z.enum(["Flesh", "Blood", "Mind", "Witchery", "Arsenal", "Faith"]);
export type Attribute = z.infer<typeof AttributeSchema>;

export const SlugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

export const RequirementSchema = z.object({
  attribute: AttributeSchema,
  value: z.number().int().positive(),
});
export type Requirement = z.infer<typeof RequirementSchema>;

export const EffectUnitSchema = z.enum(["%", "s", "m", "HP", "x", ""]);

export const EffectLineSchema = z.object({
  label: z.string().min(1),
  upTo: z.boolean(),
  values: z.array(z.number()).min(1),
  unit: EffectUnitSchema,
});
export type EffectLine = z.infer<typeof EffectLineSchema>;

// Loadout items (weapons, beads, arcana, spells, magical items, melee weapons).

export const ItemBaseShape = {
  slug: SlugSchema,
  name: z.string().min(1),
  description: z.string(),
  wikiUrl: z.string().url(),
};

export const RangeSchema = z.enum(["Close", "Medium", "Long", "Demonic"]);
export type Range = z.infer<typeof RangeSchema>;

export const TierSchema = z.enum(["very low", "low", "average", "medium", "high", "very high"]);
export type Tier = z.infer<typeof TierSchema>;

export const WeaponSchema = z.object({
  ...ItemBaseShape,
  weaponType: z.string(),
  range: RangeSchema,
  elements: z.array(ElementSchema),
  fireMode: z.string(),
  damage: z.number().positive(),
  critDamagePct: z.number().min(100),
  stunPower: TierSchema.nullable(),
  stability: TierSchema.nullable(),
  mobility: TierSchema.nullable(),
  adsRange: z.number().min(0).nullable(),
  hipfireRange: z.number().min(0).nullable(),
  rateOfFire: z.number().positive(),
  reloadSpeed: z.number().min(0),
  magSize: z.number().int().positive(),
  ammoReserves: z.number().int().min(0),
});
export type Weapon = z.infer<typeof WeaponSchema>;

export const BeadSchema = z.object({
  ...ItemBaseShape,
  beadType: z.string(),
  effects: z.array(EffectLineSchema),
  requirements: z.array(RequirementSchema),
  scalesWith: AttributeSchema.nullable(),
});
export type Bead = z.infer<typeof BeadSchema>;

export const ArcanumSchema = z.object({
  ...ItemBaseShape,
  prophecyTypes: z.array(z.string()),
  effects: z.array(EffectLineSchema),
  effectsText: z.string(),
});
export type Arcanum = z.infer<typeof ArcanumSchema>;

export const SpellSchema = z.object({
  ...ItemBaseShape,
  kind: z.enum(["Light", "Heavy"]),
  elements: z.array(ElementSchema),
  charges: z.number().int().positive(),
  recharge: z.number().min(0),
});
export type Spell = z.infer<typeof SpellSchema>;

export const MagicalItemSchema = z.object({
  ...ItemBaseShape,
  kind: z.enum(["Relic", "Fetish", "Ring"]),
  element: ElementSchema.nullable(),
});
export type MagicalItem = z.infer<typeof MagicalItemSchema>;

export const MeleeWeaponSchema = z.object({
  ...ItemBaseShape,
  element: ElementSchema.nullable(),
  specialAttack: z.string(),
  baseDamage: z.number().positive(),
  chargedDamage: z.number().positive(),
  specialDamage: z.string(),
});
export type MeleeWeapon = z.infer<typeof MeleeWeaponSchema>;

// World data (enemies, incense, prophecies, omens).

export const RankSchema = z.enum(["Minor", "Major", "Faithful", "Familiar", "Other"]);
export type Rank = z.infer<typeof RankSchema>;

export const ResistancesSchema = z.object({
  physical: z.number().optional(),
  fire: z.number().optional(),
  earth: z.number().optional(),
  water: z.number().optional(),
  air: z.number().optional(),
  stun: z.number().optional(),
  burn: z.number().optional(),
  decay: z.number().optional(),
  freeze: z.number().optional(),
  shock: z.number().optional(),
  stagger: z.number().optional(),
});
export type Resistances = z.infer<typeof ResistancesSchema>;

export const EnemySchema = z.object({
  ...ItemBaseShape,
  rank: RankSchema,
  rankLabel: z.string(),
  gnosis: z.number().int().min(0).max(7),
  health: z.number().positive(),
  damage: z.string(),
  variants: z.array(z.enum(["Elite", "Ascended"])),
  resistances: ResistancesSchema,
  exhaustThreshold: z.string(),
  stunThreshold: z.number().nullable(),
});
export type Enemy = z.infer<typeof EnemySchema>;

export const IncenseSchema = z.object({
  ...ItemBaseShape,
  ingredients: z.array(z.object({
    name: z.string().min(1),
    amount: z.number().int().positive().nullable(),
  })),
});
export type Incense = z.infer<typeof IncenseSchema>;

export const ProphecySchema = z.object({
  ...ItemBaseShape,
  omen: z.string().min(1),
  arcanaType: z.string(),
});
export type Prophecy = z.infer<typeof ProphecySchema>;

/** `description` holds the omen's effect. */
export const OmenSchema = z.object({ ...ItemBaseShape });
export type Omen = z.infer<typeof OmenSchema>;

// Data snapshot metadata and collection keys.

export const COLLECTION_KEYS = [
  "weapons", "beads", "arcana", "spells", "magicalItems", "melee", "enemies", "incense", "prophecies", "omens",
] as const;
export type CollectionKey = (typeof COLLECTION_KEYS)[number];

export const DataMetaSchema = z.object({
  gameVersion: z.string().regex(/^\d+\.\d+\.\d+$/),
  source: z.literal("wiki"),
  wikiBase: z.url(),
  fetchedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  counts: z.record(z.string(), z.number().int().nonnegative()),
});
export type DataMeta = z.infer<typeof DataMetaSchema>;

// Curated data (Gnosis levels and Torments) and the full game-data bundle.

export const GnosisLevelSchema = z.object({
  level: z.number().int().min(0).max(7),
  numeral: z.enum(["0", "I", "II", "III", "IV", "V", "VI", "VII"]),
  rosarySlots: z.number().int().min(1).max(5),
  prophecySlots: z.number().int().min(0).max(7),
  unlocks: z.array(z.string().min(1)),
  notes: z.string().optional(),
});
export type GnosisLevel = z.infer<typeof GnosisLevelSchema>;

export const TormentModifierKeySchema = z.enum([
  "rangedDamageUp", "rangeRuleClose", "rangeRuleFar", "critOnly", "noCrits", "noStun", "noAmmoDrops",
  "healthUp", "healthDown", "freezePowerUp", "decayPowerUp", "burnPowerUp", "shockPowerUp",
]);
export type TormentModifierKey = z.infer<typeof TormentModifierKeySchema>;

export const TormentModifierSchema = z
  .object({
    text: z.string().min(1),
    hook: z.enum(["in-math", "assumed", "not-in-math"]),
    key: TormentModifierKeySchema.nullable(),
  })
  .refine((m) => (m.key === null) === (m.hook === "not-in-math"), {
    message: "key must be null exactly when hook is not-in-math",
  });
export type TormentModifier = z.infer<typeof TormentModifierSchema>;

export const TormentSchema = z.object({
  id: z.enum(["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "alpha"]),
  name: z.string().min(1),
  gnosis: z.number().int().min(5).max(7),
  regions: z.array(z.string().min(1)).min(1),
  firstReward: z.string().min(1).nullable(),
  modifiers: z.array(TormentModifierSchema),
  randomModifierCount: z.number().int().min(0),
  tips: z.array(z.string().min(1)),
});
export type Torment = z.infer<typeof TormentSchema>;

export const GameDataSchema = z.object({
  meta: DataMetaSchema,
  weapons: z.array(WeaponSchema),
  beads: z.array(BeadSchema),
  arcana: z.array(ArcanumSchema),
  spells: z.array(SpellSchema),
  magicalItems: z.array(MagicalItemSchema),
  melee: z.array(MeleeWeaponSchema),
  enemies: z.array(EnemySchema),
  incense: z.array(IncenseSchema),
  prophecies: z.array(ProphecySchema),
  omens: z.array(OmenSchema),
  gnosis: z.array(GnosisLevelSchema).length(8),
  torments: z.array(TormentSchema).length(9),
});
export type GameData = z.infer<typeof GameDataSchema>;

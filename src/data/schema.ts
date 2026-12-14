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

// Curated data (Gnosis levels, Torments, Witch Vaults and item unlocks) and the full game-data bundle.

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
  tipBeads: z.array(SlugSchema),
});
export type Torment = z.infer<typeof TormentSchema>;

export const VaultEnemySchema = z.object({ slug: SlugSchema, variant: z.enum(["normal", "elite", "ascended", "eliteAscended"]) });
export const VaultGuardianSchema = z.object({
  slug: SlugSchema,
  /** The vault's MaxHealth multiplier for this guardian; null when the game files do not tie one to it. */
  healthMultiplier: z.number().positive().nullable(),
  /** Final resistances (0-1) the vault gives this guardian, replacing the game enemy's; {} when none is confirmed. */
  resistances: z.object({ physical: z.number(), fire: z.number(), earth: z.number(), water: z.number(), air: z.number() }).partial().strict(),
});
export const VaultSchema = z.object({
  id: SlugSchema, name: z.string().min(1), gnosis: z.number().int().min(1).max(7),
  timerSeconds: z.number().int().positive(), defaultStyle: z.enum(["long", "close", "hitAndRun"]),
  guardians: z.array(VaultGuardianSchema), enemies: z.array(VaultEnemySchema).min(1), notes: z.array(z.string().min(1)),
  sources: z.object({ wiki: z.url(), gameFiles: z.string().min(1).nullable() }),
});
export type Vault = z.infer<typeof VaultSchema>;
export type VaultGuardian = z.infer<typeof VaultGuardianSchema>;
export type VaultEnemy = z.infer<typeof VaultEnemySchema>;

/** The Gnosis at which an item unlocks. Items not listed have no unlock data and count as available. */
export const UnlockSchema = z.object({
  slug: SlugSchema,
  gnosis: z.number().int().min(0).max(7),
  /** Where the level comes from, e.g. "wiki: Gnosis", "wiki: Weapons", "wiki: Soul Eater (Marshland) + region", "owner". */
  source: z.string().min(1),
  /** The id of the Witch Vault (as in `vaults`) whose reward the item is: locked in that vault, whatever the Gnosis. */
  vault: SlugSchema.optional(),
});
export type Unlock = z.infer<typeof UnlockSchema>;

// Curated engine data: assumption registry, element constants, weapon overrides and effect entries.

export const AssumptionSchema = z
  .object({
    id: z.string().regex(/^A-[A-Z0-9]+(?:-[A-Z0-9]+)*$/),
    title: z.string().min(1),
    explanation: z.string().min(1),
    value: z.number().nullable(),
    display: z.string().min(1),
    adjustable: z.boolean(),
    range: z.tuple([z.number(), z.number()]).optional(),
    status: z.enum(["wiki", "assumed", "measured", "game-files"]),
    usedIn: z.string().min(1),
    rationale: z.string().min(1),
    source: z.url().optional(),
  })
  .superRefine((a, ctx) => {
    if (a.adjustable && !a.range) ctx.addIssue({ code: "custom", message: "adjustable assumptions need a range" });
    if (!a.range) return;
    if (a.range[0] > a.range[1]) ctx.addIssue({ code: "custom", message: "range must be ordered [min, max]" });
    else if (a.value !== null && (a.value < a.range[0] || a.value > a.range[1]))
      ctx.addIssue({ code: "custom", message: "value must lie inside range" });
  });
export type Assumption = z.infer<typeof AssumptionSchema>;

export const ElementsSchema = z.object({
  burn: z.object({ magnitude: z.number().positive(), source: z.url() }),
  shock: z.object({ bounceFactor: z.number().positive().max(1), source: z.url() }),
  combos: z.object({ decayBurn: z.number().positive(), shockBurnWeapon: z.number().positive(), source: z.url() }),
});
export type Elements = z.infer<typeof ElementsSchema>;

export const WeaponOverrideSchema = z.object({
  slug: SlugSchema,
  damage: z.number().positive().optional(),
  noCrit: z.boolean().optional(),
  approximate: z.boolean(),
  note: z.string().min(1),
  source: z.url(),
});
export type WeaponOverride = z.infer<typeof WeaponOverrideSchema>;

export const StatusKeySchema = z.enum(["burn", "freeze", "shock", "decay"]);
export type StatusKey = z.infer<typeof StatusKeySchema>;

export const UptimeClassSchema = z.enum(["always", "high", "medium", "low", "rare"]);
export type UptimeClass = z.infer<typeof UptimeClassSchema>;

export const UptimeSchema = z.union([
  UptimeClassSchema,
  z.object({ on: z.enum(["crit", "blessed"]), seconds: z.number().positive() }),
]);
export type Uptime = z.infer<typeof UptimeSchema>;

// Damage pools and stages of the game (spec 6.4): the weapon's BaseDamage from the base value (summed) and from the
// current value (each multiplies), WeaponPower, crit, PreAdd (powerful), PostAdd (nonCrit, eliteAscended, elemental)
// and the elemental bonuses against burning and frozen enemies.
export const DamageCategorySchema = z.enum([
  "baseDamage", "baseDamageCurrent", "weaponPower", "crit", "nonCrit", "powerful", "eliteAscended", "burning", "frozen", "elemental",
]);
export type DamageCategory = z.infer<typeof DamageCategorySchema>;

export const AppliesToSchema = z.enum(["all", "standard", "main", "backup", "demonic", "nonAutomatic"]);
export type AppliesTo = z.infer<typeof AppliesToSchema>;

export const ScaledValueSchema = z.object({
  attribute: AttributeSchema,
  base: z.number(),
  perPoint: z.number(),
  max: z.number(),
});
export type ScaledValue = z.infer<typeof ScaledValueSchema>;

export const EffectValueSchema = z.union([z.number(), z.array(z.number()).min(1), ScaledValueSchema]);
export type EffectValue = z.infer<typeof EffectValueSchema>;

const mysteriumShape = {
  minMysterium: z.number().int().min(0).max(3).default(0),
  maxMysterium: z.number().int().min(0).max(3).default(3),
  line: z.string().min(1).optional(),
  gameFields: z.record(z.string(), z.string()).optional(),
};
const appliesTo = AppliesToSchema.default("all");
const uptimeClass = UptimeClassSchema.default("always");

export const EffectSchema = z.discriminatedUnion("type", [
  z.object({
    ...mysteriumShape, type: z.literal("damage"), category: DamageCategorySchema, value: EffectValueSchema,
    uptime: uptimeClass, appliesTo,
  }),
  z.object({ ...mysteriumShape, type: z.literal("blessedAim"), value: EffectValueSchema }),
  z.object({ ...mysteriumShape, type: z.literal("blessedHits"), value: EffectValueSchema }),
  z.object({ ...mysteriumShape, type: z.literal("critOnStatus"), status: StatusKeySchema }),
  z.object({
    ...mysteriumShape, type: z.literal("status"), status: StatusKeySchema, uptime: UptimeSchema,
    magnitude: z.number().positive().optional(), tick: z.number().positive().optional(),
    chain: z.number().positive().optional(), affectedByBeads: z.boolean().default(true),
  }),
  z.object({ ...mysteriumShape, type: z.literal("ailmentPower"), value: EffectValueSchema }),
  z.object({
    ...mysteriumShape, type: z.literal("statusDuration"), value: EffectValueSchema,
    mode: z.enum(["relative", "flat", "separate"]).default("relative"),
  }),
  z.object({ ...mysteriumShape, type: z.literal("weaponStatusPower"), value: EffectValueSchema, uptime: uptimeClass }),
  z.object({ ...mysteriumShape, type: z.literal("spellStatusPower"), value: EffectValueSchema, uptime: uptimeClass }),
  z.object({ ...mysteriumShape, type: z.literal("decayTick"), value: EffectValueSchema }),
  z.object({ ...mysteriumShape, type: z.literal("rateOfFire"), value: EffectValueSchema, uptime: uptimeClass, appliesTo }),
  z.object({ ...mysteriumShape, type: z.literal("reloadTime"), value: EffectValueSchema, uptime: uptimeClass, appliesTo }),
  z.object({ ...mysteriumShape, type: z.literal("reloadFree"), uptime: UptimeClassSchema, appliesTo }),
  z.object({ ...mysteriumShape, type: z.literal("magSize"), value: EffectValueSchema, appliesTo }),
  z.object({ ...mysteriumShape, type: z.literal("ammoReserves"), value: EffectValueSchema, appliesTo }),
  z.object({ ...mysteriumShape, type: z.literal("totalAmmo"), value: EffectValueSchema, appliesTo }),
  z.object({ ...mysteriumShape, type: z.literal("ammoSaveChance"), value: EffectValueSchema }),
  z.object({ ...mysteriumShape, type: z.literal("finalBullet"), value: EffectValueSchema }),
  z.object({ ...mysteriumShape, type: z.literal("crowdHitOnCrit"), damage: z.number().positive() }),
  z.object({ ...mysteriumShape, type: z.literal("enemyHealth"), value: EffectValueSchema }),
  z.object({
    ...mysteriumShape, type: z.literal("disableSlot"),
    slot: z.enum(["main", "backup", "demonic", "lightSpell", "heavySpell", "relic", "fetish", "ring"]),
  }),
]);
export type Effect = z.infer<typeof EffectSchema>;
export type EffectInput = z.input<typeof EffectSchema>;

export const EffectKindSchema = z.enum(["bead", "arcanum", "spell", "magicalItem", "weapon"]);
export type EffectKind = z.infer<typeof EffectKindSchema>;

export const MathStatusSchema = z.enum(["in-math", "partial", "not-in-math"]);
export type MathStatus = z.infer<typeof MathStatusSchema>;

export const EffectEntrySchema = z
  .object({
    kind: EffectKindSchema,
    slug: SlugSchema,
    math: MathStatusSchema,
    note: z.string().min(1),
    effects: z.array(EffectSchema),
  })
  .superRefine((entry, ctx) => {
    if ((entry.math === "not-in-math") !== (entry.effects.length === 0))
      ctx.addIssue({ code: "custom", message: "math is not-in-math exactly when there are no effects" });
    entry.effects.forEach((e, i) => {
      const at = (message: string) => ctx.addIssue({ code: "custom", message, path: ["effects", i] });
      if (e.type === "status" && e.status === "decay" && e.tick === undefined) at("decay needs a tick");
      if (e.type === "status" && e.status === "shock" && e.chain === undefined) at("shock needs a chain");
      if (e.minMysterium > e.maxMysterium) at("minMysterium must not exceed maxMysterium");
    });
  });
export type EffectEntry = z.infer<typeof EffectEntrySchema>;
export type EffectEntryInput = z.input<typeof EffectEntrySchema>;

// Numbers read from the game files (FModel export), produced by scripts/ and consumed by the engine.

export const GameCurveKeySchema = z.object({
  time: z.number(),
  value: z.number(),
  interp: z.enum(["linear", "constant", "cubic"]),
  arriveTangent: z.number(),
  leaveTangent: z.number(),
});
export type GameCurveKey = z.infer<typeof GameCurveKeySchema>;

export const GameCurveSchema = z.object({ keys: z.array(GameCurveKeySchema).min(1) });
export type GameCurve = z.infer<typeof GameCurveSchema>;

export const MinMaxSchema = z.object({ min: z.number(), max: z.number() });
export type MinMax = z.infer<typeof MinMaxSchema>;

/** `max: null` means there is no upper bound. */
export const ClampSchema = z.object({ min: z.number(), max: z.number().nullable() });
export type Clamp = z.infer<typeof ClampSchema>;

export const GameMontageSchema = z.object({
  lengthS: z.number().positive(),
  sequenceEndS: z.number().positive().nullable(),
  source: z.string(),
});
export type GameMontage = z.infer<typeof GameMontageSchema>;

export const ShellStepCountSchema = z.enum(["one", "clipMinusTwo", "clipMinusOne"]);
export type ShellStepCount = z.infer<typeof ShellStepCountSchema>;

const percentIndex = z.number().min(0).max(100);

export const GameWeaponTierSchema = z.object({
  rarity: z.enum(["Common", "Rare", "Epic", "Legendary"]),
  clipSize: z.number().int().positive(),
  pellets: z.number().int().positive(),
  damageType: z.enum(["Physical", "Fire", "Water", "Air", "Earth"]),
  indices: z.object({
    damage: percentIndex,
    rateOfFire: percentIndex,
    reload: percentIndex,
    range: percentIndex,
  }),
  staminaFireCost: z.number().min(0),
  source: z.string(),
});
export type GameWeaponTier = z.infer<typeof GameWeaponTierSchema>;

export const GameWeaponSchema = z.object({
  slug: SlugSchema,
  source: z.string(),
  firingMode: z.enum(["auto", "single", "burst"]),
  staminaAimDrain: MinMaxSchema,
  damage: MinMaxSchema,
  timeBetweenShotsMs: MinMaxSchema,
  reloadTimeMs: MinMaxSchema,
  baseRangeM: MinMaxSchema,
  falloffRangeM: MinMaxSchema,
  cutoffRangeM: MinMaxSchema,
  falloffValue: z.number().min(0).max(1),
  clamps: z.object({
    damage: ClampSchema,
    timeBetweenShotsMs: ClampSchema,
    reloadTimeMs: ClampSchema,
    baseRangeM: ClampSchema,
  }),
  burst: z.object({ size: z.number().min(2), delayS: z.number().min(0) }).nullable(),
  autoReloadDelayS: z.number().min(0),
  maxAmmo: z.number(),
  csm: z.number().min(0),
  cdm: z.number().positive(),
  opticsMultiplier: z.number().positive(),
  statModifiers: z.object({ reloadTimeMs: z.number(), maxAmmo: z.number(), rangeM: z.number() }),
  tiers: z.array(GameWeaponTierSchema).min(1).max(4),
  shellReload: z
    .object({
      oneShell: GameMontageSchema,
      chain: z.array(z.object({ montage: GameMontageSchema, count: ShellStepCountSchema })).min(1),
    })
    .nullable(),
});
export type GameWeapon = z.infer<typeof GameWeaponSchema>;

export const EnemyTypeSchema = z.enum(["Minor", "Major", "Miniboss", "Boss", "Whispered"]);
export type EnemyType = z.infer<typeof EnemyTypeSchema>;

export const GameSectionSchema = z.object({
  name: z.string(),
  critical: z
    .object({ base: z.number(), crit: z.number(), isDefault: z.boolean(), enabled: z.boolean() })
    .nullable(),
  hitPoints: z.number().min(0),
  blocksDamage: z.boolean(),
});
export type GameSection = z.infer<typeof GameSectionSchema>;

const damageFactors = z.object({
  global: z.number(),
  physical: z.number(),
  fire: z.number(),
  earth: z.number(),
  water: z.number(),
  air: z.number(),
});

export const GameEnemySchema = z.object({
  slug: SlugSchema,
  source: z.string(),
  blueprint: z.string(),
  type: EnemyTypeSchema,
  health: z.number().positive(),
  resistances: damageFactors,
  statusResistances: damageFactors,
  sections: z.array(GameSectionSchema),
  note: z.string().optional(),
});
export type GameEnemy = z.infer<typeof GameEnemySchema>;

export const GameStatSchema = z.object({
  weights: z.record(AttributeSchema, z.number()),
  curve: GameCurveSchema,
  normalized: z.boolean(),
  min: z.number(),
  max: z.number(),
  source: z.string(),
});
export type GameStat = z.infer<typeof GameStatSchema>;

export const GameStatsSchema = z.object({
  blessedAim: GameStatSchema,
  weaponHandling: GameStatSchema,
  ammoReserves: GameStatSchema,
  weaponRange: GameStatSchema,
  elementalDuration: GameStatSchema,
  blessedAimChance: z.object({ curve: GameCurveSchema, source: z.string() }),
});
export type GameStats = z.infer<typeof GameStatsSchema>;

const nullableDuration = z.number().positive().nullable();
export const GameDurationsSchema = z.object({
  burn: nullableDuration,
  shock: nullableDuration,
  freeze: nullableDuration,
  decay: nullableDuration,
});
export type GameDurations = z.infer<typeof GameDurationsSchema>;

export const GameStatusesSchema = z.object({
  durations: z.object({ normal: GameDurationsSchema, major: GameDurationsSchema, boss: GameDurationsSchema }),
  shock: z.object({ share: z.number(), rangeM: z.number() }),
  decay: z.object({ damagePerSecond: z.number() }),
  freeze: z.object({ damageTakenMultiplier: z.number() }),
  stun: z.object({ damageTakenMultiplier: z.number() }),
  sources: z.record(z.string(), z.string()),
});
export type GameStatuses = z.infer<typeof GameStatusesSchema>;

export const GameTormentsSchema = z.object({
  rangedDamageMultiplier: z.number(),
  healthUpCoefficient: z.number(),
  healthDownCoefficient: z.number(),
  statusPowerAdd: z.number(),
  decayPowerAdd: z.number(),
  rangeRuleM: z.number(),
  exclusivePairs: z.array(z.tuple([TormentModifierKeySchema, TormentModifierKeySchema])),
  sources: z.record(z.string(), z.string()),
});
export type GameTorments = z.infer<typeof GameTormentsSchema>;

export const GameValueSchema = z.object({
  value: z.union([z.number(), z.array(z.number()).min(1), GameCurveSchema]),
  source: z.string(),
});
export type GameValue = z.infer<typeof GameValueSchema>;

export const GameValuesSchema = z.record(
  z.string().regex(/^(arcanum|bead|spell|item|weapon)\.[a-z0-9-]+\.[a-zA-Z0-9]+$/),
  GameValueSchema,
);
export type GameValues = z.infer<typeof GameValuesSchema>;

export const GameMetaSchema = z.object({
  gameVersion: z.string().regex(/^\d+\.\d+\.\d+$/),
  source: z.literal("game-files"),
});
export type GameMeta = z.infer<typeof GameMetaSchema>;

export const GameFilesSchema = z.object({
  meta: GameMetaSchema,
  weapons: z.array(GameWeaponSchema),
  enemies: z.array(GameEnemySchema),
  stats: GameStatsSchema,
  statuses: GameStatusesSchema,
  torments: GameTormentsSchema,
  values: GameValuesSchema,
});
export type GameFiles = z.infer<typeof GameFilesSchema>;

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
  vaults: z.array(VaultSchema).length(5),
  unlocks: z.array(UnlockSchema),
  assumptions: z.array(AssumptionSchema),
  elements: ElementsSchema,
  weaponOverrides: z.array(WeaponOverrideSchema),
  effects: z.array(EffectEntrySchema),
  game: GameFilesSchema,
});
export type GameData = z.infer<typeof GameDataSchema>;

// Items whose numbers changed in a game version (curated), named by the planner for links built for an older version.

export const VersionChangeSchema = z.object({ version: z.string().regex(/^\d+\.\d+\.\d+$/), changed: z.array(SlugSchema) });
export type VersionChange = z.infer<typeof VersionChangeSchema>;

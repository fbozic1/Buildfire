import type { EnemyEntry, FieldRef, GameManifest, ValueEntry, WeaponEntry } from "./manifest";

// Game-file manifest for Witchfire 0.9.6. Paths are relative to the export's Content folder; every row, file and
// field was checked in the 0.9.6 FModel export. Evidence (.superpowers/game-data/0.9.6/): weapons-extracted.json
// `sources`, enemies-extracted.json `enemyDataRow` and `blueprints[0].file`, stats-extracted.json `arcana`, `beads`
// and `statuses`, and the weapons, weapon-timing, enemies and stats reports.

const ref = (file: string, object: string, path: string): FieldRef => ({ file, object, path });

// ---------- Weapons ----------

type ShellReload = NonNullable<WeaponEntry["shellReload"]>;

const TIERS = ["Common", "Rare", "Epic", "Legendary"];

// Tier rows are `<archetype row>.<rarity>` in the weapon type's attrib table. Demonic weapons have only a Common row.
function weapon(slug: string, archetypeRow: string, attrib: string, opts: { demonic?: boolean; shellReload?: ShellReload } = {}): WeaponEntry {
  return {
    slug,
    archetypeRow,
    attribFile: `Gameplay/Weapons/Data/${attrib}.json`,
    tierRows: (opts.demonic ? ["Common"] : TIERS).map((tier) => `${archetypeRow}.${tier}`),
    ...(opts.shellReload ? { shellReload: opts.shellReload } : {}),
  };
}

// Reload from an empty magazine, one shell at a time. Montage keys are those of the weapon's WeaponAnimations.json
// row (weapon-timing-report §3.3): M_Reload is the one-shell montage.
const shotgunShells = (animationRow: string): ShellReload => ({
  animationRow,
  oneShell: "M_Reload",
  chain: [
    { montage: "ReloadStartEmptyClip", count: "one" },
    { montage: "M_Reload", count: "clipMinusTwo" },
    { montage: "ReloadEmptyClipOneShell", count: "one" },
  ],
});

const NEMESIS_BULLETS: ShellReload = {
  animationRow: "LeverActionRifle.Light",
  oneShell: "M_Reload",
  chain: [
    { montage: "ReloadStart", count: "one" },
    { montage: "M_Reload", count: "clipMinusOne" },
    { montage: "ReloadLastBullet_Lever", count: "one" },
  ],
};

const WEAPONS: WeaponEntry[] = [
  weapon("all-seeing-eye", "BoltActionRifle.Light", "BoltActionRiflesAttribData"),
  weapon("angelus", "AutoRifle.Heavy", "AutoRiflesAttribData"),
  weapon("basilisk", "SniperRifle.Light", "SniperRiflesAttribData"),
  weapon("corpse-eater", "HandCannon.Used", "HandCannonsAttribData"),
  weapon("cricket", "MachinePistol.Light", "MachinePistolsAttribData"),
  weapon("duelist", "HandCannon.Light", "HandCannonsAttribData"),
  weapon("echo", "Shotgun.Medium", "ShotgunsAttribData", { shellReload: shotgunShells("Shotgun.Medium") }),
  weapon("falling-star", "GrenadeLauncher.Medium", "GrenadeLaunchersAttribData", { demonic: true }),
  weapon("fatum", "MachinePistol.Heavy", "MachinePistolsAttribData"),
  weapon("frostbite", "BoltActionRifle.Medium", "BoltActionRiflesAttribData"),
  weapon("hailstorm", "SniperRifle.Medium", "SniperRiflesAttribData"),
  weapon("hangfire", "HandCannon.Heavy", "HandCannonsAttribData"),
  weapon("heart-eater", "HandCannon.Shiny", "HandCannonsAttribData"),
  weapon("hunger", "HandCannon.Medium", "HandCannonsAttribData"),
  weapon("hypnosis", "BoltActionRifle.Heavy", "BoltActionRiflesAttribData"),
  weapon("judgment", "Shotgun.Heavy", "ShotgunsAttribData", { shellReload: shotgunShells("Shotgun.Heavy") }),
  weapon("koschei", "AutoRifle.Bone", "AutoRiflesAttribData"),
  weapon("martyr", "StakeGun.Light", "StakeGunsAttribData"),
  weapon("midas", "AutoRifle.Light", "AutoRiflesAttribData"),
  weapon("nemesis", "LeverActionRifle.Light", "LeverActionRiflesAttribData", { shellReload: NEMESIS_BULLETS }),
  weapon("oracle", "SniperRifle.Heavy", "SniperRiflesAttribData"),
  weapon("psychopomp", "Shotgun.Light", "ShotgunsAttribData", { shellReload: shotgunShells("Shotgun.Light") }),
  weapon("ricochet", "AutoRifle.Medium", "AutoRiflesAttribData"),
  weapon("rotweaver", "MachinePistol.Medium", "MachinePistolsAttribData"),
  weapon("soul-eater", "HandCannon.Junk", "HandCannonsAttribData", { demonic: true }),
  weapon("striga", "StakeGun.Medium", "StakeGunsAttribData"),
  weapon("tempest", "RayGun.Medium", "RayGunsAttribData", { demonic: true }),
  weapon("tribunal", "Shotgun.Triple", "ShotgunsAttribData"),
  weapon("vulture", "Crossbow.Medium", "CrossbowsAttribData", { demonic: true }),
  weapon("whisper", "StunGun.Medium", "StunGunsAttribData", { demonic: true }),
];

// ---------- Enemies ----------

const SPRIGGAN_NOTE = "Mapped by interpretation: HP 100, Minor, Gnosis 0 preset (enemies-report §1.1).";

// DT_CharacterLore uses the EnemyData row names, so the lore row is the EnemyData row.
const enemy = (slug: string, row: string, blueprint: string, note?: string): EnemyEntry => ({
  slug,
  enemyDataRow: row,
  blueprint,
  loreRow: row,
  ...(note === undefined ? {} : { note }),
});

const ENEMIES: EnemyEntry[] = [
  enemy("anointer", "FlamethrowerMiniboss", "Characters/Humans/Flamethrower_miniboss/BP_FlamethrowerMiniboss.json"),
  enemy("arcabusier", "Arquebusier", "Characters/Humans/musketeer/BP_MusketeerIsland.json"),
  enemy("assassin", "Soldier", "Characters/Humans/Bandit/BP_Bandit.json"),
  enemy("astral-musketeer", "CosmicMusketeer", "Characters/Humans/musketeer/BP_CosmicMusketeer.json"),
  enemy("astral-revenant", "CosmicZombie", "Characters/Humans/Zombies/BP_CosmicZombie.json"),
  enemy("attercop", "SpiderBig", "Characters/SpiderBig/BP_SpiderBig.json"),
  enemy("axeman", "Axeman", "Characters/Humans/Swordsman/BP_Axeman.json"),
  enemy("bladesman", "Bladesman", "Characters/Humans/Dual_Swordsman/BP_Bladesman.json"),
  enemy("bloater", "Bloater", "Characters/Humans/Bloater/BP_Bloater.json"),
  enemy("blunderbusser", "Heavy", "Characters/Humans/heavy/BP_HeavyShield.json"),
  enemy("bonsaire-the-illuminated", "Robinson", "Characters/Humans/Madman/BP_Robinson.json"),
  enemy("buckler-swordsman", "SwordsmanShield", "Characters/Humans/Swordsman/BP_Swordsman_Shield.json"),
  enemy("carrier", "Gasman", "Characters/Humans/GasMan/BP_Gasman.json"),
  enemy("cleric", "Cleric", "Characters/Humans/Cleric/BP_Cleric.json"),
  enemy("concelebrant", "Toad", "Characters/Toad/BP_Toad.json"),
  enemy("crossbowman", "Crossbowman", "Characters/Humans/crossbowman/BP_Crossbowman.json"),
  enemy("cultist", "HuskPrime", "Characters/Humans/Husk/BP_Cultist.json"),
  enemy("cultist-archer", "HuskArcherPrime", "Characters/Humans/Husk/BP_Cultist_Archer.json"),
  enemy("devotee", "SisterVillage", "Characters/Bishop/BishopVillage/BP_SisterVillage.json"),
  enemy("dimacher", "Knight", "Characters/Humans/Knight/BP_Knight.json"),
  enemy("drowned-captain", "Sniper", "Characters/Humans/musketeer/BP_Musketeer_Child_Miniboss.json"),
  enemy("executioner", "Executioner", "Characters/Humans/Executioner/BP_Executioner.json"),
  enemy("fallen-liberator", "GrenadierMiniBoss", "Characters/Humans/grenadier/BP_Grenadier_Miniboss.json"),
  enemy("galley-slave", "Ogre", "Characters/Ogre/BP_Ogre.json"),
  enemy("gravedigger", "Gravedigger", "Characters/Humans/Gravedigger/BP_Gravedigger.json"),
  enemy("grenadier", "Grenadier", "Characters/Humans/grenadier/BP_Grenadier.json"),
  enemy("halberdier", "Halberdier", "Characters/Humans/Halberdman/BP_Halberdman.json"),
  enemy("handgunner", "HeavyGun", "Characters/Humans/heavy/BP_HeavyGun.json"),
  enemy("high-executioner", "ExecutionerMiniboss", "Characters/Humans/Executioner/BP_Executioner_Miniboss.json"),
  enemy("hollow-wretch", "WitchfireWretch", "Characters/Humans/Swordsman/BP_Grunt_Island.json"),
  enemy("holy-sister", "Sister", "Characters/Bishop/BishopVillage/BP_Sister.json"),
  enemy("husk", "Husk", "Characters/Humans/Husk/BP_Husk.json"),
  enemy("husk-archer", "HuskArcher", "Characters/Humans/Husk/BP_Husk_Archer.json"),
  enemy("lament", "Fetus", "Characters/Fetus/BP_Fetus.json"),
  enemy("maceman", "Maceman", "Characters/Humans/Swordsman/BP_Maceman.json"),
  enemy("madman", "Madman", "Characters/Humans/Madman/BP_Madman.json"),
  enemy("marrowfly", "Insectoid", "Characters/Insectoid/BP_Insectoid.json"),
  enemy("master-sentinel", "BigSentinel", "Characters/Sentinel/BP_BigSentinel.json"),
  enemy("mercenary", "OldBandit", "Characters/Humans/Bandit/BanditVillage/BP_BanditVillage.json"),
  enemy("monk", "Monk", "Characters/Humans/Monk/BP_Monk.json"),
  enemy("musketeer", "Musketeer", "Characters/Humans/musketeer/BP_Musketeer.json"),
  enemy("phantom", "Phantom", "Characters/Humans/Swordsman/BP_Ghost.json"),
  enemy("prophet-of-the-whispering-god", "Clergyman", "Characters/Humans/Cleric/BP_Clergyman.json"),
  enemy("revenant", "Zombie", "Characters/Humans/Zombies/BP_Zombie.json"),
  enemy("screecher", "Larva", "Characters/Bishop/BishopLarva/BP_Larva.json"),
  enemy("sentinel", "SentinelSkull", "Characters/Sentinel/BP_Sentinel.json"),
  enemy("sepulcher", "GravediggerMiniboss", "Characters/Humans/Gravedigger/BP_Gravedigger_Miniboss.json"),
  enemy("shieldbearer", "SwordsmanElite", "Characters/Humans/Swordsman/BP_Swordsman_HeavyShield.json"),
  enemy("spinner", "SpiderSmall", "Characters/SpiderSmall/BP_SpiderSmall.json"),
  enemy("spore-father", "ShroomBig", "Characters/Humans/Shroom/BP_ShroomBig.json"),
  enemy("spore-head", "Shroom", "Characters/Humans/Shroom/BP_Shroom.json"),
  enemy("spriggan", "MiniLarva", "Characters/Bishop/BishopLarva/BP_MiniLarva.json", SPRIGGAN_NOTE),
  enemy("stag-head", "Leshy", "Characters/Humans/Leshen/BP_Leshy.json"),
  enemy("stone-golem", "Golem", "Characters/Humans/Knight/BP_Knight_OldBear.json"),
  enemy("swordsman", "Swordsman", "Characters/Humans/Swordsman/BP_Swordsman.json"),
  enemy("thrall", "Goon", "Characters/Humans/Bandit/BanditIsland/BP_Bandit_Island.json"),
  enemy("townswoman", "Townswoman", "Characters/Humans/Townswoman/BP_Townswoman.json"),
  enemy("warden", "Warden", "Characters/Humans/Warden/BP_Warden.json"),
  enemy("warrior-priest", "Necromancer", "Characters/Humans/Necromancer/BP_Necromancer.json"),
  enemy("watch-commander", "CrossbowmanMiniboss", "Characters/Humans/crossbowman/BP_Crossbowman_Miniboss.json"),
  enemy("widow", "Spiderwoman", "Characters/Spiderwoman/BP_Spiderwoman.json"),
  enemy("wretch", "Grunt", "Characters/Humans/Swordsman/BP_Grunt.json"),
];

// ---------- Values ----------

const BOOSTERS = "Gameplay/Events/Boosters/BoostersAbilityData.json";
const BEADS = "Gameplay/Rosary/BeadAbilityData.json";
const BARACHIEL = "Gameplay/Rosary/Effects/BeadEffect_FallenPreyer_Munitions_DamageBoost.json";
const KOSCHEI = "Gameplay/Weapons/Perks/InherentWeaponPerks/AutoRifle/Bone/Perk_AR_Bone.json";
const TEMPEST = "Gameplay/Weapons/Perks/InherentWeaponPerks/RayGun/Perk_RG.json";
const magnitude = (i: number) => `Properties.Modifiers[${i}].ModifierMagnitude.ScalableFloatMagnitude.Value`;

const curveRow = (key: string, file: string, row: string, levels: number[]): ValueEntry => ({ key, source: { kind: "curveRow", file, row, levels } });
const field = (key: string, file: string, object: string, path: string): ValueEntry => ({ key, source: { kind: "field", ref: ref(file, object, path) } });

// Arcana: the BoostersAbilityData row at levels 1–3. The key ends in the type of the arcanum's hook in effects.json.
const arcanum = (slug: string, hookType: string, row: string) => curveRow(`arcanum.${slug}.${hookType}`, BOOSTERS, row, [1, 2, 3]);

const ARCANA: ValueEntry[] = [
  arcanum("accelerant", "damage", "Booster.Spell.FIRESPELL_01.DamageBonus"),
  arcanum("anti-element", "damage", "Booster.Weapon.WPN_31.WeaponDamage"),
  arcanum("blindfire", "damage", "Booster.Weapon.WPN_30.NonCriticalWeaponDamage"),
  arcanum("chaos-flame", "damage", "Booster.Spell.FIRESPELL_02.ChancePerBullet"),
  arcanum("cleansing-fire", "damage", "Booster.Weapon.WPN_33.WeaponDamage"),
  arcanum("deadeye", "damage", "Booster.Weapon.WPN_29.CriticalWeaponDamage"),
  arcanum("elemental-fire-rate", "rateOfFire", "Booster.Weapon.WPN_08.RPM"),
  arcanum("elemental-firepower", "damage", "Booster.Weapon.WPN_07.WeaponDamage"),
  arcanum("empty-of-magic", "damage", "Booster.Weapon.WPN_04.WeaponDamage"),
  arcanum("fast-reload", "reloadTime", "Booster.Weapon.WPN_19.Reload"),
  arcanum("fertilizer", "damage", "Booster.Spell.EARTHSPELL_08.WeaponDamage"),
  arcanum("final-bullet", "finalBullet", "Booster.Weapon.WPN_34.FinalBulletDamage"),
  arcanum("fire-rate-boost", "rateOfFire", "Booster.Weapon.WPN_26.RPM"),
  arcanum("firepower-boost", "damage", "Booster.Weapon.WPN_32.WeaponDamage"),
  arcanum("full-health-firepower", "damage", "Booster.Weapon.WPN_35.WeaponDamage"),
  arcanum("full-of-magic", "damage", "Booster.Weapon.WPN_03.WeaponDamagePerChargedSpell"),
  arcanum("health-sacrifice", "damage", "Booster.Weapon.WPN_02.WeaponDamage"),
  arcanum("ignition", "reloadTime", "Booster.Spell.FIRESPELL_10.Reload"),
  arcanum("large-magazine", "magSize", "Booster.Weapon.WPN_23.MagazineSize"),
  arcanum("lasting-element", "statusDuration", "Booster.Spell.SPELL_02.BonusDuration"),
  arcanum("necrosis", "decayTick", "Booster.Spell.EARTHSPELL_01.TickDamage"),
  arcanum("pagophobia", "damage", "Booster.Spell.WATERSPELL_01.WeaponDamageToFrozenEnemies"),
  arcanum("power-drain", "damage", "Booster.Varia.STAMINA_04.DamageBoost"),
  arcanum("pyrolysis", "damage", "Booster.Spell.FIRESPELL_07.DamageBonus"),
  arcanum("range-sacrifice", "damage", "Booster.Weapon.WPN_01.WeaponDamage"),
  arcanum("reload-slide", "damage", "Booster.Weapon.WPN_11.WeaponDamage"),
  arcanum("revenge", "damage", "Booster.Weapon.WPN_10.WeaponDamage"),
];

// Beads (stats-report §6): the BeadAbilityData row the bead's effect reads, at the bead's Tier (coefficient 1), or the
// effect's or ability's own number where it reads no row.
const BEAD_VALUES: ValueEntry[] = [
  curveRow("bead.acute-ailment-bead.ailmentPower", BEADS, "Bead.Spell.04.AilmentPowerModifier", [1]),
  curveRow("bead.acute-ailment-bead.statusDuration", BEADS, "Bead.Spell.04.AilmentDurationModifier", [1]),
  curveRow("bead.ailment-power-bead-i.ailmentPower", BEADS, "Bead.Spell.02.AilmentPower", [1]),
  field("bead.ammo-preservation-bead.ammoSaveChance", "Gameplay/Rosary/Abilities/BeadAbility_Weapon_04.json", "Default__BeadAbility_Weapon_04_C", "Properties.ChanceToTrigger"),
  curveRow("bead.ammo-reserves-bead-i.totalAmmo", BEADS, "Bead.Stat.11.AmmoReservers", [1]),
  field("bead.bead-of-barachiel.weaponPower", BARACHIEL, "Default__BeadEffect_FallenPreyer_Munitions_DamageBoost_C", magnitude(0)),
  field("bead.bead-of-barachiel.weaponStatusPower", BARACHIEL, "Default__BeadEffect_FallenPreyer_Munitions_DamageBoost_C", magnitude(1)),
  curveRow("bead.blessed-aim-bead-i.blessedAim", BEADS, "Bead.Stat.14.BlessedAim", [1]),
  curveRow("bead.blessed-aim-bead-ii.blessedAim", BEADS, "Bead.Stat.14.BlessedAim", [2]),
  field("bead.blessed-hits-bead.blessedHits", "Gameplay/Rosary/Effects/BeadEffect_Weapon_05.json", "Default__BeadEffect_Weapon_05_C", magnitude(0)),
  curveRow("bead.elemental-duration-bead-i.statusDuration", BEADS, "Bead.Stat.09.ElementalDuration", [1]),
];

// Shock chain = Air status Power × shock share / 100, the only derived value in the game files.
const SHOCK_CHAINS: ValueEntry[] = [
  {
    ...field("item.dynamo-ring.shockChain", "Gameplay/Inventory/ItemAttackSets.json", "ItemAttackSets",
      'Rows["Ring.AIR_02.LightningStrike"].AttackSpecs[0].DamageTypeSpecs[0].DamageValueData.StatusDamages[1].Power'),
    transform: "shockChainFromPower",
  },
  {
    ...curveRow("spell.stormball.shockChain", "Gameplay/Player/Abilities/LightSpellAbilityData.json", "Spell.Light.AIR_02.Power", [1, 2, 3, 4]),
    transform: "shockChainFromPower",
  },
];

const WEAPON_VALUES: ValueEntry[] = [
  curveRow("weapon.hangfire.explosionDamage", "Gameplay/Weapons/Perks/PerkAbilityData.json", "Perk.HC.Heavy.ExplosionDamage", [0, 1, 2, 3]),
  curveRow("weapon.hangfire.extraDamagePerTarget", "Gameplay/Weapons/Perks/PerkAbilityData.json", "Perk.HC.Heavy.ExtraDamagePerBullet", [0, 1, 2, 3]),
  // Key 0 is weighted (cubic, 1.0 to 1.0, tangents about 0): the weights only bend the flat 0-1 segment, which the engine reads only at its ends.
  { key: "weapon.hangfire.slugCurve", source: { kind: "curveAsset", file: "Gameplay/Weapons/Perks/InherentWeaponPerks/HandCannon/Heavy/HC_Heavy_PureDamagePerBulletScalingCurve.json", ignoreTangentWeights: true } },
  field("weapon.koschei.refillDelay", KOSCHEI, "Default__Perk_AR_Bone_C", "Properties.AutoReloadDelayAfterShot"),
  field("weapon.koschei.refillEasePower", KOSCHEI, "Default__Perk_AR_Bone_C", "Properties.AutoReloadEaseInPower"),
  curveRow("weapon.koschei.refillMaxPerSecond", "Gameplay/Weapons/Perks/PerkAbilityData.json", "Perk.AR.Bone.AmmoRefilledPerSecond", [0]),
  field("weapon.koschei.refillMinPerSecond", KOSCHEI, "Default__Perk_AR_Bone_C", "Properties.AutoReloadMinAmmoRefilledPerSecond"),
  field("weapon.koschei.refillRampSeconds", KOSCHEI, "Default__Perk_AR_Bone_C", "Properties.AutoReloadRampUpTime"),
  field("weapon.tempest.rampMaxMultiplier", TEMPEST, "Default__Perk_RG_C", "Properties.DamageRampupMaxMultiplier"),
  field("weapon.tempest.rampSeconds", TEMPEST, "Default__Perk_RG_C", "Properties.DamageRampupDuration"),
  { key: "weapon.whisper.damageByDistance", source: { kind: "curveAsset", file: "Gameplay/Weapons/WeaponsBP/StungGunDamage.json", xScale: 0.01 } },
];

// ---------- Stats, statuses and Torments ----------

const T = "Gameplay/Torments";
const COEFFICIENT = "Properties.Modifiers[0].ModifierMagnitude.AttributeBasedMagnitude.Coefficient.Value";

export const MANIFEST_0_9_6: GameManifest = {
  gameVersion: "0.9.6",
  weapons: WEAPONS,
  enemies: ENEMIES,
  gaps: [],
  stats: {
    file: "Gameplay/Player/Data/PlayerStatData.json",
    rows: {
      blessedAim: "Stat.Main.BlessedAim",
      weaponHandling: "Stat.Main.WeaponHandling",
      ammoReserves: "Stat.Main.AmmoReserves",
      weaponRange: "Stat.Main.WeaponRange",
      elementalDuration: "Stat.Main.ElementalDuration",
    },
    blessedAimChance: ref("Gameplay/Player/BPDimensionPlayerCharacter.json", "RandomComponent", "Properties.BlessedAimChanceCurve"),
  },
  statuses: {
    component: ref("Gameplay/Elementals/BPDimensionElementalComponent.json", "Default__BPDimensionElementalComponent_C", "Properties"),
    freeze: ref("Gameplay/Player/Abilities/DamageModifiers/FrozenDamageBoostModifier.json", "Default__FrozenDamageBoostModifier_C", "Properties.MultiplicationModifier"),
    stun: ref("Gameplay/Player/Abilities/DamageModifiers/StunDamageBoostModifier.json", "Default__StunDamageBoostModifier_C", "Properties.MultiplicationModifier"),
  },
  torments: {
    rangedDamage: ref(`${T}/Abilities/TormentAbility_10.json`, "Default__TormentAbility_10_C", "Properties.DamageMultiplier"),
    healthUp: ref(`${T}/Effects/TormentEffect_11.json`, "Default__TormentEffect_11_C", COEFFICIENT),
    healthDown: ref(`${T}/Effects/TormentEffect_12.json`, "Default__TormentEffect_12_C", COEFFICIENT),
    statusPower: ref(`${T}/Abilities/TormentAbility_Base_01_04.json`, "Default__TormentAbility_Base_01_04_C", "Properties.StatusDamagePowerAdditiveModifier"),
    decayPower: ref(`${T}/Abilities/TormentAbility_04.json`, "Default__TormentAbility_04_C", "Properties.StatusDamagePowerAdditiveModifier"),
    rangeRule: ref(`${T}/Abilities/TormentAbility_23.json`, "Default__TormentAbility_23_C", "Properties.MaxRange"),
    exclusions: ref(`${T}/BP_DimensionTormentManager.json`, "Default__BP_DimensionTormentManager_C", "Properties.RandomPortraitExclusionMap"),
    // Witch portrait NN carries Torment modifier NN (CollectibleItemDataDetails ExtraDataHandle).
    modifierKeys: {
      "01": "burnPowerUp",
      "02": "freezePowerUp",
      "03": "shockPowerUp",
      "04": "decayPowerUp",
      "10": "rangedDamageUp",
      "11": "healthUp",
      "12": "healthDown",
      "16": "noStun",
      "19": "noAmmoDrops",
      "20": "critOnly",
      "21": "noCrits",
      "22": "rangeRuleFar",
      "23": "rangeRuleClose",
    },
  },
  values: [...ARCANA, ...BEAD_VALUES, ...SHOCK_CHAINS, ...WEAPON_VALUES],
};

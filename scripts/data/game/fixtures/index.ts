import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { GameManifest } from "../manifest";

export const FIXTURE_ROOT = join(dirname(fileURLToPath(import.meta.url)), "Content");

const P = "Gameplay/Torments";
const W = "Gameplay/Weapons/Data";
const ref = (file: string, object: string, path: string) => ({ file, object, path });

export const FIXTURE_MANIFEST: GameManifest = {
  gameVersion: "0.0.1",
  weapons: [
    {
      slug: "test-rifle",
      archetypeRow: "Test.Rifle",
      attribFile: `${W}/TestAttribData.json`,
      tierRows: ["TestRifle.Common", "TestRifle.Rare", "TestRifle.Epic", "TestRifle.Legendary"],
    },
    {
      slug: "test-shotgun",
      archetypeRow: "Test.Shotgun",
      attribFile: `${W}/TestAttribData.json`,
      tierRows: ["TestShotgun.Common", "TestShotgun.Rare", "TestShotgun.Epic", "TestShotgun.Legendary"],
      shellReload: {
        animationRow: "Test.Shotgun",
        oneShell: "ReloadOneShell",
        chain: [
          { montage: "M_Reload", count: "one" },
          { montage: "ReloadOneShell", count: "clipMinusTwo" },
          { montage: "ReloadLast", count: "one" },
        ],
      },
    },
  ],
  enemies: [
    {
      slug: "test-husk",
      enemyDataRow: "TestHusk",
      blueprint: "Characters/Test/BP_TestHusk.json",
      loreRow: "TestHusk",
    },
  ],
  gaps: [],
  values: [
    {
      key: "arcanum.test-arcanum.chance",
      source: { kind: "curveRow", file: "Gameplay/Data/TestValueCurves.json", row: "Test.Value", levels: [1, 2, 3] },
    },
    {
      key: "spell.test-spell.chain",
      source: { kind: "field", ref: ref("Gameplay/Values/TestSpell.json", "Default__BP_TestSpell_C", "Properties.Power") },
      transform: "shockChainFromPower",
    },
    {
      key: "weapon.test-rifle.falloff",
      source: { kind: "curveAsset", file: "Gameplay/Values/TestWhisperCurve.json", xScale: 0.01 },
    },
  ],
  stats: {
    file: "Gameplay/Player/Data/PlayerStatData.json",
    rows: {
      blessedAim: "Stat.Main.TestAim",
      weaponHandling: "Stat.Main.TestHandling",
      ammoReserves: "Stat.Main.TestAmmo",
      weaponRange: "Stat.Main.TestRange",
      elementalDuration: "Stat.Main.TestDuration",
    },
    blessedAimChance: ref("Gameplay/Player/BPTestPlayer.json", "RandomComponent", "Properties.BlessedAimChanceCurve"),
  },
  statuses: {
    component: ref("Gameplay/Elementals/BPTestElemental.json", "Default__BPTestElemental_C", "Properties"),
    freeze: ref("Gameplay/Player/Abilities/DamageModifiers/TestFreezeModifier.json", "Default__TestFreezeModifier_C", "Properties.MultiplicationModifier"),
    stun: ref("Gameplay/Player/Abilities/DamageModifiers/TestStunModifier.json", "Default__TestStunModifier_C", "Properties.MultiplicationModifier"),
  },
  torments: {
    rangedDamage: ref(`${P}/Abilities/TestTormentAbility_01.json`, "Default__TestTormentAbility_01_C", "Properties.DamageMultiplier"),
    healthUp: ref(`${P}/Effects/TestTormentEffect_02.json`, "Default__TestTormentEffect_02_C", "Properties.Modifiers[0].Magnitude"),
    healthDown: ref(`${P}/Effects/TestTormentEffect_03.json`, "Default__TestTormentEffect_03_C", "Properties.Modifiers[0].Magnitude"),
    statusPower: ref(`${P}/Abilities/TestTormentAbility_04.json`, "Default__TestTormentAbility_04_C", "Properties.StatusDamagePowerAdditiveModifier"),
    decayPower: ref(`${P}/Abilities/TestTormentAbility_05.json`, "Default__TestTormentAbility_05_C", "Properties.StatusDamagePowerAdditiveModifier"),
    rangeRule: ref(`${P}/Abilities/TestTormentAbility_06.json`, "Default__TestTormentAbility_06_C", "Properties.MinRange"),
    exclusions: ref(`${P}/BP_TestTormentManager.json`, "Default__BP_TestTormentManager_C", "Properties.RandomPortraitExclusionMap"),
    modifierKeys: { "11": "healthUp", "12": "healthDown", "20": "critOnly", "21": "noCrits" },
  },
};

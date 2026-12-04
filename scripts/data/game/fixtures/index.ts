import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { GameManifest } from "../manifest";

export const FIXTURE_ROOT = join(dirname(fileURLToPath(import.meta.url)), "Content");

const P = "Gameplay/Torments";
const ref = (file: string, object: string, path: string) => ({ file, object, path });

export const FIXTURE_MANIFEST: GameManifest = {
  gameVersion: "0.0.1",
  weapons: [],
  enemies: [],
  gaps: [],
  values: [],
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

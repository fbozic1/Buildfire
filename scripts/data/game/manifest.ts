import type { ShellStepCount, TormentModifierKey } from "../../../src/data/schema";

// Where a number lives in the export: file relative to Content, export name, path from that export.
export type FieldRef = { file: string; object: string; path: string };

export type WeaponEntry = {
  slug: string;
  archetypeRow: string;
  attribFile: string;
  tierRows: string[];
  shellReload?: { animationRow: string; oneShell: string; chain: { montage: string; count: ShellStepCount }[] };
};

export type EnemyEntry = { slug: string; enemyDataRow: string; blueprint: string; loreRow: string; note?: string };

export type ValueSource =
  | { kind: "curveRow"; file: string; row: string; levels: number[] }
  | { kind: "field"; ref: FieldRef }
  | { kind: "curveAsset"; file: string; xScale?: number; ignoreTangentWeights?: boolean };

export type ValueEntry = { key: string; source: ValueSource; transform?: "shockChainFromPower" };

export type GameManifest = {
  gameVersion: string;
  weapons: WeaponEntry[];
  enemies: EnemyEntry[];
  gaps: { kind: "weapon" | "enemy"; slug: string; reason: string }[];
  stats: {
    file: string;
    rows: Record<"blessedAim" | "weaponHandling" | "ammoReserves" | "weaponRange" | "elementalDuration", string>;
    blessedAimChance: FieldRef;
  };
  statuses: { component: FieldRef; freeze: FieldRef; stun: FieldRef };
  torments: {
    rangedDamage: FieldRef;
    healthUp: FieldRef;
    healthDown: FieldRef;
    statusPower: FieldRef;
    decayPower: FieldRef;
    rangeRule: FieldRef;
    exclusions: FieldRef;
    modifierKeys: Record<string, TormentModifierKey>;
  };
  values: ValueEntry[];
};

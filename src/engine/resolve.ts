import type {
  AppliesTo, Effect, EffectEntry, EffectKind, GameData, TormentModifierKey, Weapon, WeaponOverride,
} from "../data/schema";
import type { AssumptionTracker } from "./assumptions";
import { indexData } from "./lookup";
import type { Build, EngineWarning, ItemPick, Mysterium, Role, Scenario } from "./types";

export type ActiveEffect = {
  effect: Effect;
  value: number;
  source: { kind: EffectKind; slug: string };
  scope: "shared" | Role;
};

export type ResolvedWeapon = { weapon: Weapon; mysterium: Mysterium; override: WeaponOverride | null };

export type ResolvedBuild = {
  weapons: Record<Role, ResolvedWeapon | null>;
  disabled: ReadonlySet<Role>;
  effects: ActiveEffect[];
};

type Slot = Extract<Effect, { type: "disableSlot" }>["slot"];
type Tagged = ActiveEffect & { slot: Slot | null };

const finite = (n: number) => (Number.isFinite(n) ? n : 0);

function scalarValue(
  effect: Effect, tier: number, attributes: Build["attributes"], scenario: Scenario, track: AssumptionTracker,
): number {
  if (!("value" in effect)) return 0;
  const v = effect.value;
  if (typeof v === "number") return v;
  if (Array.isArray(v)) return v[Math.min(tier, v.length - 1)] ?? v[v.length - 1] ?? 0;
  if (scenario.ignoreAttributes) {
    track.use("A-UPTO");
    return v.max;
  }
  // A non-finite or negative attribute counts as 0.
  const attr = Math.max(0, finite(attributes[v.attribute]));
  return Math.min(v.max, v.base + v.perPoint * attr);
}

/**
 * The number of tiers of an arcanum: the length of the longest value list among its curated effects, at least 1. The
 * tier select and the link's tier check offer these tiers, and resolveBuild clamps a tier to them.
 */
export function arcanumTierCount(data: GameData, slug: string): number {
  const lengths = (indexData(data).effects.get(`arcanum:${slug}`)?.effects ?? [])
    .map((e) => ("value" in e && Array.isArray(e.value) ? e.value.length : 0));
  return Math.max(1, ...lengths);
}

/** A Corrupted arcanum may be taken more than once (the Wailing Tower repeats them); each copy counts. */
export function isCorruptedArcanum(data: GameData, slug: string): boolean {
  return indexData(data).arcana.get(slug)?.prophecyTypes.includes("Corrupted") ?? false;
}

export function resolveBuild(
  build: Build, scenario: Scenario, data: GameData, track: AssumptionTracker, warnings: EngineWarning[],
): ResolvedBuild {
  const index = indexData(data);
  const tagged: Tagged[] = [];
  const warn = (code: EngineWarning["code"], slug?: string) => warnings.push(slug === undefined ? { code } : { code, slug });
  // A Mysterium outside the integers 0–3 (from an old or edited link) is clamped into that range, NaN as 0.
  const mysteriumOf = (slug: string, mysterium: number): Mysterium => {
    const floored = Math.floor(mysterium);
    const clamped = (Number.isNaN(floored) ? 0 : Math.min(3, Math.max(0, floored))) as Mysterium;
    if (clamped !== mysterium) warn("mysteriumClamped", slug);
    return clamped;
  };

  const addEntry = (
    kind: EffectKind, slug: string, mysterium: number, tier: number, scope: "shared" | Role, slot: Slot | null,
  ) => {
    const entry: EffectEntry | undefined = index.effects.get(`${kind}:${slug}`);
    if (!entry) return;
    for (const effect of entry.effects) {
      if (mysterium < effect.minMysterium || mysterium > effect.maxMysterium) continue;
      tagged.push({
        effect, value: scalarValue(effect, tier, build.attributes, scenario, track), source: { kind, slug }, scope, slot,
      });
    }
  };

  // Weapons.
  const weapons: Record<Role, ResolvedWeapon | null> = { main: null, backup: null, demonic: null };
  const pickWeapon = (role: Role, slug: string, mysterium: Mysterium) => {
    const weapon = index.weapons.get(slug);
    if (!weapon) return warn("unknownItem", slug);
    if ((weapon.range === "Demonic") !== (role === "demonic")) return warn("wrongSlot", slug);
    if (role === "backup" && weapons.main?.weapon.slug === slug) return warn("duplicateItem", slug);
    const m = mysteriumOf(slug, mysterium);
    weapons[role] = { weapon, mysterium: m, override: index.overrides.get(slug) ?? null };
    addEntry("weapon", slug, m, 0, role, role);
  };
  if (build.weapons.main) pickWeapon("main", build.weapons.main.slug, build.weapons.main.mysterium);
  if (build.weapons.backup) pickWeapon("backup", build.weapons.backup.slug, build.weapons.backup.mysterium);
  if (build.weapons.demonic) pickWeapon("demonic", build.weapons.demonic, 0);

  // Spells and magical items.
  const pickSpell = (slot: "lightSpell" | "heavySpell", pick: ItemPick | null, kind: "Light" | "Heavy") => {
    if (!pick) return;
    const spell = index.spells.get(pick.slug);
    if (!spell) return warn("unknownItem", pick.slug);
    if (spell.kind !== kind) return warn("wrongSlot", pick.slug);
    addEntry("spell", pick.slug, mysteriumOf(pick.slug, pick.mysterium), 0, "shared", slot);
  };
  const pickItem = (slot: "relic" | "fetish" | "ring", pick: ItemPick | null, kind: "Relic" | "Fetish" | "Ring") => {
    if (!pick) return;
    const item = index.magicalItems.get(pick.slug);
    if (!item) return warn("unknownItem", pick.slug);
    if (item.kind !== kind) return warn("wrongSlot", pick.slug);
    addEntry("magicalItem", pick.slug, mysteriumOf(pick.slug, pick.mysterium), 0, "shared", slot);
  };
  pickSpell("lightSpell", build.lightSpell, "Light");
  pickSpell("heavySpell", build.heavySpell, "Heavy");
  pickItem("relic", build.relic, "Relic");
  pickItem("fetish", build.fetish, "Fetish");
  pickItem("ring", build.ring, "Ring");

  // Beads.
  if (build.beads.length > 0) track.use("A-ROSARY-SLOTS");
  const slots = data.gnosis.find((g) => g.level === build.gnosis)?.rosarySlots ?? 1;
  const seenBeads = new Set<string>();
  const validBeads: string[] = [];
  for (const slug of build.beads) {
    const bead = index.beads.get(slug);
    if (!bead) { warn("unknownItem", slug); continue; }
    if (seenBeads.has(slug)) { warn("duplicateItem", slug); continue; }
    seenBeads.add(slug);
    if (!scenario.ignoreAttributes && bead.requirements.some((r) => finite(build.attributes[r.attribute]) < r.value)) {
      warn("beadRequirementsUnmet", slug);
      continue;
    }
    validBeads.push(slug);
  }
  validBeads.forEach((slug, i) => {
    if (i < slots) addEntry("bead", slug, 0, 0, "shared", null);
    else warn("tooManyBeads", slug);
  });

  // Arcana.
  const seenArcana = new Set<string>();
  for (const pick of build.arcana) {
    if (!index.arcana.has(pick.slug)) { warn("unknownItem", pick.slug); continue; }
    if (isCorruptedArcanum(data, pick.slug)) {
      if (seenArcana.has(pick.slug)) track.use("A-CORRUPT-STACK");
    } else if (seenArcana.has(pick.slug)) { warn("duplicateItem", pick.slug); continue; }
    seenArcana.add(pick.slug);
    let tier = pick.tier;
    const count = arcanumTierCount(data, pick.slug);
    const clamped = Number.isNaN(tier) ? 0 : Math.min(count - 1, Math.max(0, Math.floor(tier)));
    if (clamped !== tier) warn("tierClamped", pick.slug);
    tier = clamped;
    addEntry("arcanum", pick.slug, 0, tier, "shared", null);
  }

  // Silenced slots.
  const silenced = new Set<Slot>();
  for (const t of tagged) if (t.effect.type === "disableSlot") silenced.add(t.effect.slot);
  const disabled = new Set<Role>();
  for (const role of ["main", "backup", "demonic"] as const) if (silenced.has(role)) disabled.add(role);
  const effects: ActiveEffect[] = tagged
    .filter((t) => t.slot === null || t.scope !== "shared" || !silenced.has(t.slot))
    .map(({ slot: _slot, ...active }) => active);

  return { weapons, disabled, effects };
}

export function effectsFor(resolved: ResolvedBuild, role: Role): ActiveEffect[] {
  return resolved.effects.filter((e) => e.scope === "shared" || e.scope === role);
}

export function appliesTo(rule: AppliesTo, role: Role, weapon: Weapon): boolean {
  switch (rule) {
    case "all": return true;
    case "standard": return role !== "demonic";
    case "nonAutomatic": return !weapon.fireMode.startsWith("Auto");
    default: return rule === role;
  }
}

export function resolveTormentKeys(scenario: Scenario, data: GameData, warnings: EngineWarning[]): Set<TormentModifierKey> {
  if (scenario.torment === null) return new Set();
  if (scenario.torment === "alpha") {
    if (scenario.alphaModifiers.length > 3) warnings.push({ code: "tooManyAlphaModifiers" });
    const keys = new Set(scenario.alphaModifiers.slice(0, 3));
    // The game never deals both modifiers of an exclusive pair; the pick is still measured as chosen.
    if (data.game.torments.exclusivePairs.some(([a, b]) => keys.has(a) && keys.has(b))) {
      warnings.push({ code: "incompatibleAlphaModifiers" });
    }
    return keys;
  }
  const torment = indexData(data).torments.get(scenario.torment);
  const keys = new Set<TormentModifierKey>();
  for (const m of torment?.modifiers ?? []) if (m.key !== null) keys.add(m.key);
  return keys;
}

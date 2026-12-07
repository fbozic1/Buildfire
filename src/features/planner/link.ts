import LZString from "lz-string";
import { z } from "zod";
import { arcanumTierCount, DEFAULT_ATTRIBUTES, emptyBuild, maxDistanceM } from "../../engine";
import type { ArcanumPick, Build, ItemPick, Scenario, TormentId, WeaponPick } from "../../engine";
import {
  AttributeSchema, COLLECTION_KEYS, SlugSchema, TormentModifierKeySchema,
  type Attribute, type GameData, type TormentModifierKey, type VersionChange,
} from "../../data/schema";
import { slotLabel } from "./labels";
import {
  ATTRIBUTE_MAX, MAX_ALPHA_MODIFIERS, initialPlannerState, type GearSlot, type PlannerState, type SlotRef,
} from "./state";

// The share link `#/b/<payload>` (spec §7.5). The payload is the v1 JSON, compressed with lz-string:
//   { "v": 1, "game": "0.9.6",
//     "build": { "main": [slug, Mysterium] | null, "backup", "demonic": slug | null, "lightSpell", "heavySpell",
//                "relic", "fetish", "ring", "melee", "incense", "beads": [slug], "attributes": [Flesh … Faith],
//                "gnosis", "prophecies": [slug], "arcana": [[slug, tier]] },
//     "scenario": { "target", "enemy", "variant", "torment", "alpha": [key], "distance", "overrides": { id: value } } }
// decodeLink checks each field on its own: an invalid value goes back to its default with a note, and it never throws.

/** The link format encodeLink writes and decodeLink reads. */
export const LINK_FORMAT = 1;

export type LinkNote = { kind: "unreadable" | "version" | "reset" | "missing"; text: string };

const GEAR_SLOTS = ["lightSpell", "heavySpell", "relic", "fetish", "ring"] as const satisfies readonly GearSlot[];

// Encoding.

const pickJson = (pick: WeaponPick | ItemPick | null) => (pick === null ? null : [pick.slug, pick.mysterium]);

/** The payload of a state: the v1 JSON with its keys always in the same order (assumption ids sorted), compressed. */
export function encodeLink(state: PlannerState, gameVersion: string): string {
  const { build: b, scenario: s } = state;
  return LZString.compressToEncodedURIComponent(JSON.stringify({
    v: LINK_FORMAT,
    game: gameVersion,
    build: {
      main: pickJson(b.weapons.main), backup: pickJson(b.weapons.backup), demonic: b.weapons.demonic,
      lightSpell: pickJson(b.lightSpell), heavySpell: pickJson(b.heavySpell),
      relic: pickJson(b.relic), fetish: pickJson(b.fetish), ring: pickJson(b.ring),
      melee: b.melee, incense: b.incense,
      beads: b.beads,
      attributes: AttributeSchema.options.map((a) => b.attributes[a]),
      gnosis: b.gnosis,
      prophecies: b.prophecies,
      arcana: b.arcana.map((a) => [a.slug, a.tier]),
    },
    scenario: {
      target: s.target, enemy: s.enemy, variant: s.variant, torment: s.torment,
      alpha: s.alphaModifiers, distance: s.distance,
      overrides: Object.fromEntries(Object.keys(s.overrides).sort().map((id) => [id, s.overrides[id]])),
    },
  }));
}

// Decoding. The link schema: one zod schema per field.

/** At most 16 characters: a longer version is invalid and never quoted in a note. */
const GameVersionSchema = z.string().max(16).regex(/^\d+\.\d+\.\d+$/);
/** A slug in a slot: the data's slug form, at most 64 characters. A note quotes no other slot string. */
const LinkSlugSchema = SlugSchema.max(64);
/** [slug, Mysterium] in Main, Backup and the spell and item slots; [slug, tier] in Arcana. */
const PairSchema = z.tuple([LinkSlugSchema, z.unknown()]);
const MysteriumSchema = z.literal([0, 1, 2, 3]);
const GnosisSchema = z.literal([0, 1, 2, 3, 4, 5, 6, 7]);
const AttributesSchema = z.array(z.unknown()).length(AttributeSchema.options.length);
const AttributeValueSchema = z.number().int().min(0).max(ATTRIBUTE_MAX);
/** No upper bound here: each arcanum has its own number of tiers, which LinkReader.arcanum checks. */
const TierSchema = z.number().int().min(0);
const TargetSchema = z.enum(["crowd", "boss", "enemy"]);
const VariantSchema = z.enum(["normal", "elite", "ascended", "eliteAscended"]);

/** The kind of item a slot takes; Main and Backup take standard weapons. */
type Pool = "standard" | "demonic" | GearSlot | "melee" | "incense" | "bead" | "prophecy" | "arcanum" | "enemy";

function poolOf(slot: SlotRef): Pool {
  switch (slot.kind) {
    case "weapon": return slot.role === "demonic" ? "demonic" : "standard";
    case "gear": return slot.slot;
    default: return slot.kind;
  }
}

type LinkIndex = {
  /** Item names by slug, for each kind of slot. */
  names: Record<Pool, ReadonlyMap<string, string>>;
  /** Every slug of the game data: a slug a slot does not take but the data has belongs in another slot. */
  known: ReadonlySet<string>;
  torments: ReadonlyMap<string, TormentId>;
  /** The number of tiers of each arcanum, as the engine counts them. */
  tiers: ReadonlyMap<string, number>;
  /** The adjustable assumptions, each with the schema of its values: a number in its range. */
  assumptions: ReadonlyMap<string, { id: string; value: z.ZodNumber }>;
  /** Every id of the assumption registry: a note quotes no other key. */
  assumptionIds: ReadonlySet<string>;
  maxBeads: number;
  maxProphecies: number;
  distance: z.ZodNullable<z.ZodNumber>;
};

const nameMap = (items: readonly { slug: string; name: string }[]) => new Map(items.map((i) => [i.slug, i.name]));
const indexes = new WeakMap<GameData, LinkIndex>();

/** Every lookup goes through a Map or Set: a hand-edited link can name keys such as "__proto__" or "constructor". */
function indexOf(data: GameData): LinkIndex {
  const cached = indexes.get(data);
  if (cached) return cached;
  const spells = (kind: string) => nameMap(data.spells.filter((s) => s.kind === kind));
  const items = (kind: string) => nameMap(data.magicalItems.filter((i) => i.kind === kind));
  const index: LinkIndex = {
    names: {
      standard: nameMap(data.weapons.filter((w) => w.range !== "Demonic")),
      demonic: nameMap(data.weapons.filter((w) => w.range === "Demonic")),
      lightSpell: spells("Light"), heavySpell: spells("Heavy"),
      relic: items("Relic"), fetish: items("Fetish"), ring: items("Ring"),
      melee: nameMap(data.melee), incense: nameMap(data.incense), bead: nameMap(data.beads),
      prophecy: nameMap(data.prophecies), arcanum: nameMap(data.arcana), enemy: nameMap(data.enemies),
    },
    known: new Set(COLLECTION_KEYS.flatMap((key) => data[key].map((i) => i.slug))),
    torments: new Map(data.torments.map((t) => [t.id, t.id])),
    tiers: new Map(data.arcana.map((a) => [a.slug, arcanumTierCount(data, a.slug)])),
    assumptions: new Map(data.assumptions.flatMap((a) =>
      a.adjustable && a.range ? [[a.id, { id: a.id, value: z.number().min(a.range[0]).max(a.range[1]) }] as const] : [])),
    assumptionIds: new Set(data.assumptions.map((a) => a.id)),
    maxBeads: Math.max(0, ...data.gnosis.map((g) => g.rosarySlots)),
    maxProphecies: Math.max(0, ...data.gnosis.map((g) => g.prophecySlots)),
    distance: z.number().min(1).max(maxDistanceM(data)).nullable(),
  };
  indexes.set(data, index);
  return index;
}

type Fields = { readonly [key: string]: unknown };
const isFields = (x: unknown): x is Fields => typeof x === "object" && x !== null && !Array.isArray(x);
/** A field of parsed JSON: undefined when absent (JSON has no undefined), never an inherited property. */
const fieldOf = (fields: Fields, key: string): unknown => (Object.hasOwn(fields, key) ? fields[key] : undefined);

const slugOnly = (element: unknown) => {
  const slug = LinkSlugSchema.safeParse(element);
  return slug.success ? ([slug.data, null] as const) : null;
};
const pairOf = (element: unknown) => {
  const pair = PairSchema.safeParse(element);
  return pair.success ? pair.data : null;
};

const MAIN: SlotRef = { kind: "weapon", role: "main" };
const BACKUP: SlotRef = { kind: "weapon", role: "backup" };
const DEMONIC: SlotRef = { kind: "weapon", role: "demonic" };
const ROSARY: SlotRef = { kind: "bead", index: 0 };
const PROPHECIES: SlotRef = { kind: "prophecy", index: 0 };
const ARCANA: SlotRef = { kind: "arcanum", index: 0 };
const ENEMY: SlotRef = { kind: "enemy" };

/** Reads the fields of one link and collects their notes in field order. */
class LinkReader {
  readonly notes: LinkNote[] = [];

  constructor(private readonly ix: LinkIndex) {}

  /** "<label> had an invalid value and was reset to <to>."; a plural label has invalid values and were reset. */
  private reset(label: string, to: string, plural = false): void {
    this.notes.push({
      kind: "reset",
      text: plural
        ? `${label} had invalid values and were reset to ${to}.`
        : `${label} had an invalid value and was reset to ${to}.`,
    });
  }

  /** A present value the schema takes; otherwise the fallback, with a note. An absent value is the fallback. */
  value<T>(raw: unknown, schema: z.ZodType<T>, fallback: T, label: string, to: string): T {
    if (raw === undefined) return fallback;
    const parsed = schema.safeParse(raw);
    if (parsed.success) return parsed.data;
    this.reset(label, to);
    return fallback;
  }

  /**
   * The slug if the slot takes it; otherwise null, with a note telling an item that is gone from one of another slot.
   * The slug has passed LinkSlugSchema, so the note may quote it.
   */
  private item(slot: SlotRef, slug: string): string | null {
    if (this.ix.names[poolOf(slot)].has(slug)) return slug;
    const label = slotLabel(slot);
    this.notes.push(this.ix.known.has(slug)
      ? { kind: "reset", text: `${label}: "${slug}" does not fit this slot, so the slot is empty.` }
      : { kind: "missing", text: `${label}: "${slug}" is no longer in the game data, so the slot is empty.` });
    return null;
  }

  /** Demonic, Melee, Incense and Enemy: a slug or null. */
  private slug(slot: SlotRef, raw: unknown): string | null {
    if (raw === undefined || raw === null) return null;
    const slug = LinkSlugSchema.safeParse(raw);
    if (slug.success) return this.item(slot, slug.data);
    this.reset(slotLabel(slot), "empty");
    return null;
  }

  /** Main, Backup and the spell and item slots: [slug, Mysterium] or null. */
  private pick(slot: SlotRef, raw: unknown): ItemPick | null {
    if (raw === undefined || raw === null) return null;
    const pair = PairSchema.safeParse(raw);
    if (!pair.success) {
      this.reset(slotLabel(slot), "empty");
      return null;
    }
    const [slug, mysterium] = pair.data;
    if (this.item(slot, slug) === null) return null;
    return { slug, mysterium: this.value(mysterium, MysteriumSchema, 0, `${slotLabel(slot)} Mysterium`, "0") };
  }

  /**
   * Backup: a pick as `pick` reads it, but it cannot hold the Main weapon. Such a Backup is emptied with one note,
   * before its Mysterium is read, so an invalid Mysterium adds no second note.
   */
  private backup(main: ItemPick | null, raw: unknown): ItemPick | null {
    const pair = PairSchema.safeParse(raw);
    if (main === null || !pair.success || pair.data[0] !== main.slug) return this.pick(BACKUP, raw);
    const name = this.ix.names.standard.get(main.slug) ?? main.slug;
    this.notes.push({ kind: "reset", text: `Backup: ${name} is already the Main weapon, so the slot was emptied.` });
    return null;
  }

  /**
   * An arcanum and its tier. A tier that is not one of the arcanum's engine tiers (below 0, not a whole number, past
   * the last one or not a number) goes back to the lowest, with one wording for all of them.
   */
  private arcanum(slug: string, raw: unknown): ArcanumPick {
    const tier = TierSchema.safeParse(raw);
    if (tier.success && tier.data < (this.ix.tiers.get(slug) ?? 1)) return { slug, tier: tier.data };
    const name = this.ix.names.arcanum.get(slug) ?? slug;
    this.notes.push({ kind: "reset", text: `Arcana: ${name} had an invalid tier and was reset to the lowest tier.` });
    return { slug, tier: 0 };
  }

  /**
   * Rosary, Prophecies and Arcana. Elements that are not picks, repeats and those past `max` are dropped and counted
   * in one note; an item that is gone or belongs to another slot gets its own note.
   */
  private list<T>(
    slot: SlotRef, raw: unknown, max: number,
    split: (element: unknown) => readonly [string, unknown] | null, keep: (slug: string, rest: unknown) => T,
  ): T[] {
    if (raw === undefined) return [];
    if (!Array.isArray(raw)) {
      // "Rosary" is one thing; "Prophecies" and "Arcana" are plural.
      this.reset(slotLabel(slot), "empty", slot.kind !== "bead");
      return [];
    }
    const kept: T[] = [];
    const seen = new Set<string>();
    let dropped = 0;
    for (const element of raw as unknown[]) {
      const pair = split(element);
      if (pair === null || seen.has(pair[0]) || kept.length >= max) {
        dropped += 1;
        continue;
      }
      seen.add(pair[0]);
      if (this.item(slot, pair[0]) !== null) kept.push(keep(pair[0], pair[1]));
    }
    const label = slotLabel(slot);
    if (dropped > 0) {
      this.notes.push({
        kind: "reset",
        text: dropped === 1
          ? `${label}: 1 extra or repeated item was removed.`
          : `${label}: ${dropped} extra or repeated items were removed.`,
      });
    }
    return kept;
  }

  /** Six whole numbers from 0 to 100, Flesh to Faith. */
  private attributes(raw: unknown): Record<Attribute, number> {
    const attributes: Record<Attribute, number> = { ...DEFAULT_ATTRIBUTES };
    if (raw === undefined) return attributes;
    const values = AttributesSchema.safeParse(raw);
    if (!values.success) {
      this.reset("Attributes", "0", true);
      return attributes;
    }
    AttributeSchema.options.forEach((name, i) => {
      attributes[name] = this.value(values.data[i], AttributeValueSchema, 0, name, "0");
    });
    return attributes;
  }

  build(raw: unknown): Build {
    const build = emptyBuild();
    if (raw === undefined) return build;
    if (!isFields(raw)) {
      this.reset("Build", "empty");
      return build;
    }
    const field = (key: string) => fieldOf(raw, key);
    const main = this.pick(MAIN, field("main"));
    build.weapons = {
      main,
      backup: this.backup(main, field("backup")),
      demonic: this.slug(DEMONIC, field("demonic")),
    };
    for (const slot of GEAR_SLOTS) build[slot] = this.pick({ kind: "gear", slot }, field(slot));
    build.melee = this.slug({ kind: "melee" }, field("melee"));
    build.incense = this.slug({ kind: "incense" }, field("incense"));
    build.beads = this.list(ROSARY, field("beads"), this.ix.maxBeads, slugOnly, (slug) => slug);
    build.attributes = this.attributes(field("attributes"));
    build.gnosis = this.value(field("gnosis"), GnosisSchema, 0, "Gnosis", "0");
    build.prophecies = this.list(PROPHECIES, field("prophecies"), this.ix.maxProphecies, slugOnly, (slug) => slug);
    build.arcana = this.list(ARCANA, field("arcana"), Infinity, pairOf, (slug, tier) => this.arcanum(slug, tier));
    return build;
  }

  scenario(raw: unknown): Scenario {
    const scenario = initialPlannerState().scenario;
    if (raw === undefined) return scenario;
    if (!isFields(raw)) {
      this.reset("Scenario", "the defaults");
      return scenario;
    }
    const field = (key: string) => fieldOf(raw, key);
    let target = this.value(field("target"), TargetSchema, "crowd", "Target", "Crowd");
    let enemy: string | null = null;
    const rawEnemy = field("enemy");
    if (target === "enemy") {
      if (rawEnemy === undefined || rawEnemy === null) this.reset("Target", "Crowd");
      else enemy = this.slug(ENEMY, rawEnemy);
      if (enemy === null) target = "crowd";
    } else if (typeof rawEnemy === "string" && this.ix.names.enemy.has(rawEnemy)) {
      // Crowd and Boss remember the chosen enemy. Any other value changes no number, so it goes without a note.
      enemy = rawEnemy;
    }
    const variant = this.value(field("variant"), VariantSchema, "normal", "Variant", "Normal");
    const torment = this.torment(field("torment"));
    return {
      ...scenario, target, enemy, variant, torment,
      alphaModifiers: this.alpha(field("alpha"), torment),
      distance: this.value(field("distance"), this.ix.distance, null, "Distance", "each weapon's own range"),
      overrides: this.overrides(field("overrides")),
    };
  }

  private torment(raw: unknown): TormentId | null {
    if (raw === undefined || raw === null) return null;
    const id = typeof raw === "string" ? this.ix.torments.get(raw) : undefined;
    if (id !== undefined) return id;
    this.reset("Torment", "None");
    return null;
  }

  /** At most three distinct modifier keys, and only under Torment Alpha; the rest is counted in one note. */
  private alpha(raw: unknown, torment: TormentId | null): TormentModifierKey[] {
    if (raw === undefined) return [];
    if (!Array.isArray(raw)) {
      this.reset("Alpha modifiers", "empty", true);
      return [];
    }
    const keys: TormentModifierKey[] = [];
    for (const element of raw as unknown[]) {
      const key = TormentModifierKeySchema.safeParse(element);
      if (torment === "alpha" && key.success && !keys.includes(key.data) && keys.length < MAX_ALPHA_MODIFIERS) {
        keys.push(key.data);
      }
    }
    const dropped = raw.length - keys.length;
    if (dropped > 0) {
      this.notes.push({
        kind: "reset",
        text: dropped === 1
          ? "Alpha modifiers: 1 was not valid and was removed."
          : `Alpha modifiers: ${dropped} were not valid and were removed.`,
      });
    }
    return keys;
  }

  /**
   * Values of adjustable assumptions inside their ranges. Only registry ids become keys. A note names a registry id; a
   * key outside the registry is never quoted, only counted in one note.
   */
  private overrides(raw: unknown): Record<string, number> {
    const overrides: Record<string, number> = {};
    if (raw === undefined) return overrides;
    if (!isFields(raw)) {
      this.reset("Assumptions", "the defaults", true);
      return overrides;
    }
    let unknown = 0;
    for (const key of Object.keys(raw).sort()) {
      const assumption = this.ix.assumptions.get(key);
      const value = assumption?.value.safeParse(raw[key]);
      if (assumption && value?.success) overrides[assumption.id] = value.data;
      else if (this.ix.assumptionIds.has(key)) this.reset(`Assumption ${key}`, "its default");
      else unknown += 1;
    }
    if (unknown > 0) {
      this.notes.push({
        kind: "reset",
        text: unknown === 1
          ? "Assumptions: 1 unknown entry was removed."
          : `Assumptions: ${unknown} unknown entries were removed.`,
      });
    }
    return overrides;
  }
}

/** Compares x.y.z versions part by part as numbers ("0.9.6" is before "0.10.0"): negative, 0 or positive. */
export function compareVersions(a: string, b: string): number {
  const pa = a.split(".");
  const pb = b.split(".");
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    // A missing or non-numeric part counts as 0.
    const x = Number(pa[i] ?? 0) || 0;
    const y = Number(pb[i] ?? 0) || 0;
    if (x !== y) return x < y ? -1 : 1;
  }
  return 0;
}

/** The build's items in slot order, each with the kind of slot it sits in. */
function itemsOf(build: Build): [Pool, string][] {
  const slots: [Pool, string | null | undefined][] = [
    ["standard", build.weapons.main?.slug], ["standard", build.weapons.backup?.slug], ["demonic", build.weapons.demonic],
    ...GEAR_SLOTS.map((slot): [Pool, string | undefined] => [slot, build[slot]?.slug]),
    ["melee", build.melee], ["incense", build.incense],
    ...build.beads.map((slug): [Pool, string] => ["bead", slug]),
    ...build.prophecies.map((slug): [Pool, string] => ["prophecy", slug]),
    ...build.arcana.map((a): [Pool, string] => ["arcanum", a.slug]),
  ];
  return slots.filter((s): s is [Pool, string] => typeof s[1] === "string");
}

type DecodeOptions = { version: string; changes: readonly VersionChange[] };

/**
 * "Built for game v<x>. …": the items of this build changed in a version after <x> up to the current one, named once
 * each in slot order; without any, that the numbers now use the current data.
 */
function versionNote(game: string, build: Build, ix: LinkIndex, opts: DecodeOptions): LinkNote {
  const changed = new Set(opts.changes
    .filter((c) => compareVersions(c.version, game) > 0 && compareVersions(c.version, opts.version) <= 0)
    .flatMap((c) => c.changed));
  const names = new Map<string, string>();
  for (const [pool, slug] of itemsOf(build)) {
    if (changed.has(slug)) names.set(`${pool}:${slug}`, ix.names[pool].get(slug) ?? slug);
  }
  const n = names.size;
  const text = n === 0
    ? `Built for game v${game}. Numbers now use game v${opts.version} data.`
    : `Built for game v${game}. ${n} ${n === 1 ? "item" : "items"} changed since: ${[...names.values()].join(", ")}.`;
  return { kind: "version", text };
}

const UNREADABLE = "This link could not be read. The planner starts with an empty build.";
/** The longest payload a link may have. A full build takes under 1,000 characters. */
const MAX_PAYLOAD = 4096;
/** The longest JSON text a payload may hold: lz-string can expand a short payload into a huge text. */
const MAX_TEXT = 65536;

/** The link object of a v1 payload, or null when the payload cannot be read or is too long. */
function readPayload(payload: string): Fields | null {
  if (payload.length > MAX_PAYLOAD) return null;
  try {
    // lz-string gives null or garbage for a damaged payload and can even throw, so both steps stay in the try.
    const text: string | null = LZString.decompressFromEncodedURIComponent(payload);
    if (text === null || text.length > MAX_TEXT) return null;
    // The reviver reads -0 as 0, so a hand-written -0 never shows as "-0".
    const json: unknown = JSON.parse(text, (_key, value: unknown) => (value === 0 ? 0 : value));
    return isFields(json) && fieldOf(json, "v") === LINK_FORMAT ? json : null;
  } catch {
    return null;
  }
}

/**
 * The state a payload holds and the notes for the link banner, in field order: the game version first, then the build
 * and the scenario. An unreadable payload gives the initial state and one note. Otherwise each invalid field goes back
 * to its default with a note and the other fields are kept. Never throws.
 */
export function decodeLink(
  payload: string, data: GameData, opts: DecodeOptions,
): { state: PlannerState; notes: LinkNote[] } {
  const link = readPayload(payload);
  if (link === null) return { state: initialPlannerState(), notes: [{ kind: "unreadable", text: UNREADABLE }] };
  const ix = indexOf(data);
  const reader = new LinkReader(ix);
  const game = reader.value(fieldOf(link, "game"), GameVersionSchema, opts.version, "Game version", opts.version);
  const state: PlannerState = {
    build: reader.build(fieldOf(link, "build")),
    scenario: reader.scenario(fieldOf(link, "scenario")),
  };
  const notes = compareVersions(game, opts.version) === 0
    ? reader.notes
    : [versionNote(game, state.build, ix, opts), ...reader.notes];
  return { state, notes };
}

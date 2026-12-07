import LZString from "lz-string";
import { describe, expect, it } from "vitest";
import { gameData } from "../../data";
import type { VersionChange } from "../../data/schema";
import { CURRENT_GAME_VERSION } from "../../data/version";
import { arcanumTierCount, maxDistanceM } from "../../engine";
import { compareVersions, decodeLink, encodeLink, type LinkNote } from "./link";
import { initialPlannerState, type PlannerState } from "./state";

type Json = Record<string, unknown>;

const OPTS = { version: CURRENT_GAME_VERSION, changes: [] as VersionChange[] };
const pack = (json: unknown) => LZString.compressToEncodedURIComponent(JSON.stringify(json));
const decode = (json: unknown) => decodeLink(pack(json), gameData, OPTS);
const reset = (text: string): LinkNote => ({ kind: "reset", text });
const missing = (text: string): LinkNote => ({ kind: "missing", text });
const UNREADABLE: LinkNote = {
  kind: "unreadable", text: "This link could not be read. The planner starts with an empty build.",
};

/** The plan's example link: every field valid. */
const example = () => ({
  v: 1,
  game: CURRENT_GAME_VERSION,
  build: {
    main: ["hypnosis", 2], backup: ["cricket", 3], demonic: "vulture",
    lightSpell: ["fireballs", 0], heavySpell: null, relic: null, fetish: null, ring: null,
    melee: null, incense: null,
    beads: ["bead-of-cain"],
    attributes: [25, 20, 10, 30, 30, 40],
    gnosis: 5,
    prophecies: [],
    arcana: [["accelerant", 1]],
  } as Json,
  scenario: {
    target: "enemy", enemy: "husk", variant: "elite", torment: null,
    alpha: [], distance: null, overrides: { "A-WEAKSPOT": 0.5 },
  } as Json,
});
const withBuild = (patch: Json) => {
  const link = example();
  return { ...link, build: { ...link.build, ...patch } };
};
const withScenario = (patch: Json) => {
  const link = example();
  return { ...link, scenario: { ...link.scenario, ...patch } };
};

/** The state the example link holds. */
const exampleState = (): PlannerState => {
  const { build, scenario } = initialPlannerState();
  return {
    build: {
      ...build,
      weapons: { main: { slug: "hypnosis", mysterium: 2 }, backup: { slug: "cricket", mysterium: 3 }, demonic: "vulture" },
      lightSpell: { slug: "fireballs", mysterium: 0 },
      beads: ["bead-of-cain"],
      attributes: { Flesh: 25, Blood: 20, Mind: 10, Witchery: 30, Arsenal: 30, Faith: 40 },
      gnosis: 5,
      arcana: [{ slug: "accelerant", tier: 1 }],
    },
    scenario: { ...scenario, target: "enemy", enemy: "husk", variant: "elite", overrides: { "A-WEAKSPOT": 0.5 } },
  };
};

/** Every slot filled, five beads, an Elite target under Torment Alpha, a distance and two assumptions. */
const fullState = (): PlannerState => ({
  build: {
    weapons: { main: { slug: "hypnosis", mysterium: 2 }, backup: { slug: "cricket", mysterium: 3 }, demonic: "vulture" },
    lightSpell: { slug: "fireballs", mysterium: 1 },
    heavySpell: { slug: "burning-stake", mysterium: 2 },
    relic: { slug: "biting-tongue", mysterium: 0 },
    fetish: { slug: "belladonna", mysterium: 3 },
    ring: { slug: "dynamo-ring", mysterium: 1 },
    melee: "katar",
    incense: "potency-incense",
    beads: ["bead-of-cain", "health-bead-ii", "acute-ailment-bead", "adrenaline-bead", "bead-of-barachiel"],
    attributes: { Flesh: 25, Blood: 20, Mind: 10, Witchery: 30, Arsenal: 30, Faith: 40 },
    gnosis: 6,
    prophecies: ["prophecy-of-fire"],
    arcana: [{ slug: "accelerant", tier: 1 }],
  },
  scenario: {
    target: "enemy", enemy: "husk", variant: "elite", torment: "alpha",
    alphaModifiers: ["critOnly", "healthUp", "burnPowerUp"], ignoreAttributes: false,
    overrides: { "A-WEAKSPOT": 0.5, "A-CROWD": 3 }, distance: 25,
  },
});

describe("encodeLink", () => {
  it("round-trips a full state", () => {
    const state = fullState();
    expect(decodeLink(encodeLink(state, CURRENT_GAME_VERSION), gameData, OPTS)).toEqual({ state, notes: [] });
  });

  it("writes the plan's v1 JSON, keys in a fixed order", () => {
    const json = LZString.decompressFromEncodedURIComponent(encodeLink(exampleState(), CURRENT_GAME_VERSION));
    expect(json).toBe(JSON.stringify(example()));
  });

  it("uses only URL-safe characters", () => {
    expect(encodeLink(fullState(), CURRENT_GAME_VERSION)).toMatch(/^[A-Za-z0-9+$-]*$/);
  });

  it("gives the same payload for the same state", () => {
    const a = fullState();
    const b = fullState();
    b.scenario = { ...b.scenario, overrides: { "A-CROWD": 3, "A-WEAKSPOT": 0.5 } };
    expect(Object.keys(b.scenario.overrides)).toEqual(Object.keys(a.scenario.overrides).reverse());
    expect(encodeLink(b, CURRENT_GAME_VERSION)).toBe(encodeLink(a, CURRENT_GAME_VERSION));
  });
});

const PROPHECIES = [
  "prophecy-of-air", "prophecy-of-dead-eyes", "prophecy-of-destruction", "prophecy-of-earth", "prophecy-of-fire",
  "prophecy-of-firearms", "prophecy-of-gunpowder", "prophecy-of-health",
];
const MAX_DISTANCE = maxDistanceM(gameData);

type FieldCase = { name: string; link: unknown; fix: (s: PlannerState) => void; notes: LinkNote[] };

/** One case for each row of the plan's field table (some rows have two). */
const FIELD_CASES: FieldCase[] = [
  {
    name: "game version not x.y.z", link: { ...example(), game: "0.9" }, fix: () => {},
    notes: [reset(`Game version had an invalid value and was reset to ${CURRENT_GAME_VERSION}.`)],
  },
  {
    name: "item no longer in the game data", link: withBuild({ lightSpell: ["old-spell", 2] }),
    fix: (s) => { s.build.lightSpell = null; },
    notes: [missing('Light spell: "old-spell" is no longer in the game data, so the slot is empty.')],
  },
  {
    name: "item of another slot", link: withBuild({ lightSpell: ["burning-stake", 0] }),
    fix: (s) => { s.build.lightSpell = null; },
    notes: [reset('Light spell: "burning-stake" does not fit this slot, so the slot is empty.')],
  },
  {
    name: "lists: extra and repeated prophecies",
    link: withBuild({ prophecies: [PROPHECIES[0], PROPHECIES[1], PROPHECIES[0], ...PROPHECIES.slice(2)] }),
    fix: (s) => { s.build.prophecies = PROPHECIES.slice(0, 7); },
    notes: [reset("Prophecies: 2 extra or repeated items were removed.")],
  },
  {
    name: "lists: a repeated arcanum", link: withBuild({ arcana: [["accelerant", 1], ["accelerant", 2], ["anti-element", 0]] }),
    fix: (s) => { s.build.arcana = [{ slug: "accelerant", tier: 1 }, { slug: "anti-element", tier: 0 }]; },
    notes: [reset("Arcana: 1 extra or repeated item was removed.")],
  },
  {
    name: "Mysterium above 3", link: withBuild({ backup: ["cricket", 4] }),
    fix: (s) => { s.build.weapons.backup = { slug: "cricket", mysterium: 0 }; },
    notes: [reset("Backup Mysterium had an invalid value and was reset to 0.")],
  },
  {
    name: "Mysterium not a whole number", link: withBuild({ lightSpell: ["fireballs", 1.5] }),
    fix: (s) => { s.build.lightSpell = { slug: "fireballs", mysterium: 0 }; },
    notes: [reset("Light spell Mysterium had an invalid value and was reset to 0.")],
  },
  {
    name: "attributes: invalid values", link: withBuild({ attributes: [25, -1, 10, 30.5, 30, "40"] }),
    fix: (s) => { s.build.attributes = { ...s.build.attributes, Blood: 0, Witchery: 0, Faith: 0 }; },
    notes: [
      reset("Blood had an invalid value and was reset to 0."),
      reset("Witchery had an invalid value and was reset to 0."),
      reset("Faith had an invalid value and was reset to 0."),
    ],
  },
  {
    name: "attributes: not six values", link: withBuild({ attributes: [25, 20, 10] }),
    fix: (s) => { s.build.attributes = initialPlannerState().build.attributes; },
    notes: [reset("Attributes had invalid values and were reset to 0.")],
  },
  {
    name: "Gnosis above VII", link: withBuild({ gnosis: 9 }), fix: (s) => { s.build.gnosis = 0; },
    notes: [reset("Gnosis had an invalid value and was reset to 0.")],
  },
  {
    name: "arcanum tier below 0", link: withBuild({ arcana: [["accelerant", -1]] }),
    fix: (s) => { s.build.arcana = [{ slug: "accelerant", tier: 0 }]; },
    notes: [reset("Arcana: Accelerant had an invalid tier and was reset to the lowest tier.")],
  },
  {
    name: "unknown target", link: withScenario({ target: "everyone" }),
    fix: (s) => { s.scenario = { ...s.scenario, target: "crowd" }; },
    notes: [reset("Target had an invalid value and was reset to Crowd.")],
  },
  {
    name: "enemy no longer in the data with target enemy", link: withScenario({ enemy: "old-enemy" }),
    fix: (s) => { s.scenario = { ...s.scenario, target: "crowd", enemy: null }; },
    notes: [missing('Enemy: "old-enemy" is no longer in the game data, so the slot is empty.')],
  },
  {
    name: "enemy no longer in the data with another target", link: withScenario({ target: "boss", enemy: "old-enemy" }),
    fix: (s) => { s.scenario = { ...s.scenario, target: "boss", enemy: null }; },
    notes: [],
  },
  {
    name: "unknown variant", link: withScenario({ variant: "legendary" }),
    fix: (s) => { s.scenario = { ...s.scenario, variant: "normal" }; },
    notes: [reset("Variant had an invalid value and was reset to Normal.")],
  },
  {
    name: "unknown Torment", link: withScenario({ torment: "ix" }), fix: () => {},
    notes: [reset("Torment had an invalid value and was reset to None.")],
  },
  {
    name: "Alpha modifiers: unknown, repeated and a fourth",
    link: withScenario({ torment: "alpha", alpha: ["critOnly", "flying", "healthUp", "critOnly", "burnPowerUp", "noStun"] }),
    fix: (s) => { s.scenario = { ...s.scenario, torment: "alpha", alphaModifiers: ["critOnly", "healthUp", "burnPowerUp"] }; },
    notes: [reset("Alpha modifiers: 3 were not valid and were removed.")],
  },
  {
    name: "Alpha modifiers without Torment Alpha", link: withScenario({ torment: "iv", alpha: ["critOnly"] }),
    fix: (s) => { s.scenario = { ...s.scenario, torment: "iv" }; },
    notes: [reset("Alpha modifiers: 1 was not valid and was removed.")],
  },
  {
    name: "distance below 1 m", link: withScenario({ distance: 0 }), fix: () => {},
    notes: [reset("Distance had an invalid value and was reset to each weapon's own range.")],
  },
  {
    name: "distance past the farthest", link: withScenario({ distance: MAX_DISTANCE + 1 }), fix: () => {},
    notes: [reset("Distance had an invalid value and was reset to each weapon's own range.")],
  },
  {
    name: "assumptions: unknown, fixed, out of range or not a number",
    link: withScenario({ overrides: { "A-WEAKSPOT": 2, "A-CROWD": 3, "A-CRIT": 1, "A-NOPE": 0.5, "A-T-DMG": "0.5" } }),
    fix: (s) => { s.scenario = { ...s.scenario, overrides: { "A-CROWD": 3 } }; },
    notes: [
      reset("Assumption A-CRIT had an invalid value and was reset to its default."),
      reset("Assumption A-T-DMG had an invalid value and was reset to its default."),
      reset("Assumption A-WEAKSPOT had an invalid value and was reset to its default."),
      reset("Assumptions: 1 unknown entry was removed."),
    ],
  },
];

/** The controller's rules for fields of the wrong shape, absent fields and list elements that are not picks. */
const SHAPE_CASES: FieldCase[] = [
  {
    name: "a weapon slot that is not a [slug, Mysterium] pair", link: withBuild({ main: "hypnosis" }),
    fix: (s) => { s.build.weapons.main = null; },
    notes: [reset("Main had an invalid value and was reset to empty.")],
  },
  {
    name: "a plain slot that is not a slug", link: withBuild({ demonic: ["vulture", 0] }),
    fix: (s) => { s.build.weapons.demonic = null; },
    notes: [reset("Demonic had an invalid value and was reset to empty.")],
  },
  {
    name: "a list that is not an array", link: withBuild({ beads: "bead-of-cain" }),
    fix: (s) => { s.build.beads = []; },
    notes: [reset("Rosary had an invalid value and was reset to empty.")],
  },
  {
    name: "list elements that are not picks", link: withBuild({ arcana: [["accelerant", 1], "anti-element", ["battery"], 5] }),
    fix: () => {},
    notes: [reset("Arcana: 3 extra or repeated items were removed.")],
  },
  {
    name: "a build that is not an object", link: { ...example(), build: [] },
    fix: (s) => { s.build = initialPlannerState().build; },
    notes: [reset("Build had an invalid value and was reset to empty.")],
  },
  {
    name: "a scenario that is not an object", link: { ...example(), scenario: "enemy" },
    fix: (s) => { s.scenario = initialPlannerState().scenario; },
    notes: [reset("Scenario had an invalid value and was reset to the defaults.")],
  },
  {
    name: "prophecies that are not an array", link: withBuild({ prophecies: "prophecy-of-fire" }),
    fix: () => {},
    notes: [reset("Prophecies had invalid values and were reset to empty.")],
  },
  {
    name: "arcana that are not an array", link: withBuild({ arcana: { accelerant: 1 } }),
    fix: (s) => { s.build.arcana = []; },
    notes: [reset("Arcana had invalid values and were reset to empty.")],
  },
  {
    name: "Alpha modifiers that are not an array", link: withScenario({ torment: "alpha", alpha: "critOnly" }),
    fix: (s) => { s.scenario = { ...s.scenario, torment: "alpha" }; },
    notes: [reset("Alpha modifiers had invalid values and were reset to empty.")],
  },
  {
    name: "assumptions that are not an object", link: withScenario({ overrides: [] }),
    fix: (s) => { s.scenario = { ...s.scenario, overrides: {} }; },
    notes: [reset("Assumptions had invalid values and were reset to the defaults.")],
  },
  {
    name: "an enemy that is not a slug", link: withScenario({ enemy: 5 }),
    fix: (s) => { s.scenario = { ...s.scenario, target: "crowd", enemy: null }; },
    notes: [reset("Enemy had an invalid value and was reset to empty.")],
  },
  {
    name: "target enemy without an enemy", link: withScenario({ enemy: null }),
    fix: (s) => { s.scenario = { ...s.scenario, target: "crowd", enemy: null }; },
    notes: [reset("Target had an invalid value and was reset to Crowd.")],
  },
  {
    name: "an absent field", link: (() => { const link = withBuild({}); delete link.build.gnosis; return link; })(),
    fix: (s) => { s.build.gnosis = 0; },
    notes: [],
  },
  {
    name: "a link with only its format", link: { v: 1 },
    fix: (s) => { Object.assign(s, initialPlannerState()); },
    notes: [],
  },
];

type SlotCase = {
  label: string; link: (slug: string) => unknown; read: (s: PlannerState) => unknown; empty: unknown; other: string;
};

/** Every slot, with the slot's emptied value and an item that belongs to another slot. */
const SLOT_CASES: SlotCase[] = [
  { label: "Main", link: (x) => withBuild({ main: [x, 1] }), read: (s) => s.build.weapons.main, empty: null, other: "vulture" },
  { label: "Backup", link: (x) => withBuild({ backup: [x, 1] }), read: (s) => s.build.weapons.backup, empty: null, other: "whisper" },
  { label: "Demonic", link: (x) => withBuild({ demonic: x }), read: (s) => s.build.weapons.demonic, empty: null, other: "midas" },
  {
    label: "Light spell", link: (x) => withBuild({ lightSpell: [x, 1] }), read: (s) => s.build.lightSpell, empty: null,
    other: "burning-stake",
  },
  {
    label: "Heavy spell", link: (x) => withBuild({ heavySpell: [x, 1] }), read: (s) => s.build.heavySpell, empty: null,
    other: "fireballs",
  },
  { label: "Relic", link: (x) => withBuild({ relic: [x, 1] }), read: (s) => s.build.relic, empty: null, other: "belladonna" },
  { label: "Fetish", link: (x) => withBuild({ fetish: [x, 1] }), read: (s) => s.build.fetish, empty: null, other: "dynamo-ring" },
  { label: "Ring", link: (x) => withBuild({ ring: [x, 1] }), read: (s) => s.build.ring, empty: null, other: "biting-tongue" },
  { label: "Melee", link: (x) => withBuild({ melee: x }), read: (s) => s.build.melee, empty: null, other: "midas" },
  { label: "Incense", link: (x) => withBuild({ incense: x }), read: (s) => s.build.incense, empty: null, other: "katar" },
  { label: "Rosary", link: (x) => withBuild({ beads: [x] }), read: (s) => s.build.beads, empty: [], other: "accelerant" },
  {
    label: "Prophecies", link: (x) => withBuild({ prophecies: [x] }), read: (s) => s.build.prophecies, empty: [],
    other: "bead-of-cain",
  },
  { label: "Arcana", link: (x) => withBuild({ arcana: [[x, 1]] }), read: (s) => s.build.arcana, empty: [], other: "prophecy-of-fire" },
  {
    label: "Enemy", link: (x) => withScenario({ enemy: x }), read: (s) => [s.scenario.target, s.scenario.enemy],
    empty: ["crowd", null], other: "midas",
  },
];

describe("decodeLink", () => {
  it("reads the plan's example link", () => {
    expect(decode(example())).toEqual({ state: exampleState(), notes: [] });
  });

  it("drops extra and repeated beads", () => {
    const beads = [
      "bead-of-cain", "health-bead-ii", "bead-of-cain", "acute-ailment-bead", "adrenaline-bead", "bead-of-barachiel",
      "bead-of-elias",
    ];
    const { state, notes } = decode(withBuild({ beads }));
    expect(state.build.beads).toEqual(
      ["bead-of-cain", "health-bead-ii", "acute-ailment-bead", "adrenaline-bead", "bead-of-barachiel"],
    );
    expect(notes).toEqual([reset("Rosary: 2 extra or repeated items were removed.")]);
  });

  it.each(FIELD_CASES)("resets each invalid field: $name", ({ link, fix, notes }) => {
    const state = exampleState();
    fix(state);
    expect(decode(link)).toEqual({ state, notes });
  });

  it.each(SHAPE_CASES)("handles $name", ({ link, fix, notes }) => {
    const state = exampleState();
    fix(state);
    expect(decode(link)).toEqual({ state, notes });
  });

  it("empties a slot whose item no longer exists", () => {
    const { state, notes } = decode(withBuild({ main: ["old-gun", 0] }));
    expect(state.build.weapons.main).toBeNull();
    expect(notes).toEqual([missing('Main: "old-gun" is no longer in the game data, so the slot is empty.')]);
  });

  it("empties a slot given the wrong kind of item", () => {
    const { state, notes } = decode(withBuild({ main: ["vulture", 0] }));
    expect(state.build.weapons.main).toBeNull();
    expect(notes).toEqual([reset('Main: "vulture" does not fit this slot, so the slot is empty.')]);
  });

  it.each(SLOT_CASES)("empties $label when its item is gone or belongs to another slot", ({ label, link, read, empty, other }) => {
    const gone = decode(link("old-item"));
    expect(read(gone.state)).toEqual(empty);
    expect(gone.notes).toEqual([missing(`${label}: "old-item" is no longer in the game data, so the slot is empty.`)]);
    const wrong = decode(link(other));
    expect(read(wrong.state)).toEqual(empty);
    expect(wrong.notes).toEqual([reset(`${label}: "${other}" does not fit this slot, so the slot is empty.`)]);
  });

  it.each([
    ["lowest", { main: ["hypnosis", 0], attributes: [0, 0, 0, 0, 0, 0], gnosis: 0, arcana: [["accelerant", 0]] },
      { distance: 1, overrides: { "A-WEAKSPOT": 0 } }],
    ["highest", { main: ["hypnosis", 3], attributes: [100, 100, 100, 100, 100, 100], gnosis: 7, arcana: [["accelerant", 2]] },
      { distance: MAX_DISTANCE, overrides: { "A-WEAKSPOT": 1 } }],
  ])("keeps the %s value of each range", (_edge, build, scenario) => {
    const link = { ...withBuild(build), scenario: { ...example().scenario, ...scenario } };
    const { state, notes } = decode(link);
    expect(notes).toEqual([]);
    expect(JSON.parse(LZString.decompressFromEncodedURIComponent(encodeLink(state, CURRENT_GAME_VERSION)))).toEqual(link);
  });

  it("empties Backup when it holds the Main weapon", () => {
    const { state, notes } = decode(withBuild({ main: ["midas", 0], backup: ["midas", 2] }));
    expect(state.build.weapons).toEqual({ main: { slug: "midas", mysterium: 0 }, backup: null, demonic: "vulture" });
    expect(notes).toEqual([reset("Backup: Midas is already the Main weapon, so the slot was emptied.")]);
  });

  it("gives one note for a Backup equal to the Main with an invalid Mysterium", () => {
    const note = reset("Backup: Midas is already the Main weapon, so the slot was emptied.");
    for (const mysterium of [9, -1, 1.5, "III"]) {
      const { state, notes } = decode(withBuild({ main: ["midas", 0], backup: ["midas", mysterium] }));
      expect(state.build.weapons.backup, String(mysterium)).toBeNull();
      expect(notes, String(mysterium)).toEqual([note]);
    }
  });

  it("resets an arcanum tier above the arcanum's engine tiers to the lowest tier", () => {
    // Accelerant has three tiers (0 to 2); Anti-Element has three too; Bonus Witchfire has one.
    const last = decode(withBuild({ arcana: [["accelerant", 2], ["anti-element", 2]] }));
    expect(last.state.build.arcana).toEqual([{ slug: "accelerant", tier: 2 }, { slug: "anti-element", tier: 2 }]);
    expect(last.notes).toEqual([]);
    const { state, notes } = decode(withBuild({ arcana: [["accelerant", 3], ["bonus-witchfire", 1]] }));
    expect(state.build.arcana).toEqual([{ slug: "accelerant", tier: 0 }, { slug: "bonus-witchfire", tier: 0 }]);
    expect(notes).toEqual([
      reset("Arcana: Accelerant had an invalid tier and was reset to the lowest tier."),
      reset("Arcana: Bonus Witchfire had an invalid tier and was reset to the lowest tier."),
    ]);
  });

  it("words every invalid arcanum tier the same way", () => {
    const note = reset("Arcana: Accelerant had an invalid tier and was reset to the lowest tier.");
    // Below 0, not a whole number, and the first tier past the arcanum's engine tiers.
    for (const tier of [-1, 1.5, arcanumTierCount(gameData, "accelerant")]) {
      const { state, notes } = decode(withBuild({ arcana: [["accelerant", tier]] }));
      expect(state.build.arcana, String(tier)).toEqual([{ slug: "accelerant", tier: 0 }]);
      expect(notes, String(tier)).toEqual([note]);
    }
  });

  it("resets a game version longer than 16 characters without quoting it", () => {
    const long = `1.2.${"3".repeat(20)}`;
    const { notes } = decode({ ...example(), game: long });
    expect(notes).toEqual([reset(`Game version had an invalid value and was reset to ${CURRENT_GAME_VERSION}.`)]);
    expect(JSON.stringify(notes)).not.toContain(long);
  });

  it("reads -0 as 0", () => {
    const text = JSON.stringify(example()).replace('"gnosis":5', '"gnosis":-0');
    const { state, notes } = decodeLink(LZString.compressToEncodedURIComponent(text), gameData, OPTS);
    expect(notes).toEqual([]);
    expect(Object.is(state.build.gnosis, 0)).toBe(true);
  });

  it("reads nothing from an unreadable link", () => {
    const cut = encodeLink(fullState(), CURRENT_GAME_VERSION).slice(0, -5);
    for (const payload of ["", "%%%", "not-a-link", pack({ v: 2 }), pack([]), pack("text"), cut]) {
      expect(decodeLink(payload, gameData, OPTS), payload).toEqual({ state: initialPlannerState(), notes: [UNREADABLE] });
    }
  });

  it("never throws", () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-$%\"";
    let seed = 1;
    const next = () => (seed = (1664525 * seed + 1013904223) % 2 ** 32);
    for (let i = 0; i < 200; i++) {
      let payload = "";
      for (let n = next() % 81; n > 0; n--) payload += chars.charAt(next() % chars.length);
      expect(() => decodeLink(payload, gameData, OPTS), payload).not.toThrow();
    }
  });

  it("reads any JSON value in any field into a state that its own link gives back unchanged", () => {
    const values = [
      "null", "true", "-0", "-1", "1.5", "1e999", '""', '"constructor"', '"__proto__"', "[]", '[null, 1, "x"]',
      '[["accelerant", "x"], [1, 2]]', "{}", '{"__proto__": {"v": 1}, "constructor": 1}',
    ];
    const fields = [
      ["game"], ["build"], ["scenario"],
      ...Object.keys(example().build).map((key) => ["build", key]),
      ...Object.keys(example().scenario).map((key) => ["scenario", key]),
    ];
    for (const [outer = "", inner] of fields) {
      for (const value of values) {
        const link: Json = example();
        if (inner === undefined) link[outer] = "§";
        else (link[outer] as Json)[inner] = "§";
        const text = JSON.stringify(link).replace('"§"', value);
        const where = `${outer}.${inner ?? ""} = ${value}`;
        const { state, notes } = decodeLink(LZString.compressToEncodedURIComponent(text), gameData, OPTS);
        expect(notes.map((n) => n.kind), where).not.toContain("unreadable");
        expect(decodeLink(encodeLink(state, CURRENT_GAME_VERSION), gameData, OPTS), where).toEqual({ state, notes: [] });
      }
    }
  });
});

describe("crafted links", () => {
  /** The example link's payload made `length` characters long: lz-string ignores what follows its end mark. */
  const padded = (length: number) => {
    const payload = pack(example());
    return payload + "A".repeat(length - payload.length);
  };
  /** The example link with an unknown field that pads its JSON text to `length` characters. */
  const textOf = (length: number) => {
    const base = JSON.stringify({ ...example(), pad: "" }).length;
    return JSON.stringify({ ...example(), pad: "x".repeat(length - base) });
  };

  it("reads a payload of 4,096 characters and not one of 4,097", () => {
    expect(decodeLink(padded(4096), gameData, OPTS)).toEqual({ state: exampleState(), notes: [] });
    expect(padded(4097)).toHaveLength(4097);
    expect(decodeLink(padded(4097), gameData, OPTS)).toEqual({ state: initialPlannerState(), notes: [UNREADABLE] });
  });

  it("does not read a short payload whose JSON text is over 65,536 characters", () => {
    expect(textOf(65536)).toHaveLength(65536);
    expect(decodeLink(LZString.compressToEncodedURIComponent(textOf(65536)), gameData, OPTS))
      .toEqual({ state: exampleState(), notes: [] });
    const payload = LZString.compressToEncodedURIComponent(textOf(65537));
    expect(payload.length).toBeLessThan(4096);
    expect(decodeLink(payload, gameData, OPTS)).toEqual({ state: initialPlannerState(), notes: [UNREADABLE] });
  });

  it.each(SLOT_CASES)("never quotes a string in $label that is not a slug of at most 64 characters", ({ label, link, read, empty }) => {
    // A list drops an element that is not a pick; any other slot is reset.
    const note = Array.isArray(empty) && empty.length === 0
      ? reset(`${label}: 1 extra or repeated item was removed.`)
      : reset(`${label} had an invalid value and was reset to empty.`);
    for (const text of ["a".repeat(65), "<b>hi</b>"]) {
      const { state, notes } = decode(link(text));
      expect(read(state), text).toEqual(empty);
      expect(notes, text).toEqual([note]);
    }
  });

  it("quotes a slug of 64 characters", () => {
    const slug = "a".repeat(64);
    expect(decode(withBuild({ main: [slug, 0] })).notes)
      .toEqual([missing(`Main: "${slug}" is no longer in the game data, so the slot is empty.`)]);
  });

  it("counts unknown assumptions in one note without their keys", () => {
    const keys = ["<i>x</i>", "A-NOPE", "zzz"];
    const { state, notes } = decode(withScenario({ overrides: { "A-WEAKSPOT": 0.5, [keys[0]!]: 1, [keys[1]!]: 0.5, [keys[2]!]: 2 } }));
    expect(state.scenario.overrides).toEqual({ "A-WEAKSPOT": 0.5 });
    expect(notes).toEqual([reset("Assumptions: 3 unknown entries were removed.")]);
    for (const key of keys) expect(notes[0]?.text).not.toContain(key);
  });
});

describe("links built for another game version", () => {
  const changes: VersionChange[] = [{ version: "0.9.6", changed: ["echo", "midas"] }];
  const opts = { version: "0.9.6", changes };
  const old = (build: Json) => pack({ ...withBuild(build), game: "0.9.5" });
  const version = (text: string): LinkNote => ({ kind: "version", text });

  it("names items changed since an older version", () => {
    expect(decodeLink(old({ main: ["midas", 0] }), gameData, opts).notes)
      .toEqual([version("Built for game v0.9.5. 1 item changed since: Midas.")]);
    expect(decodeLink(old({}), gameData, opts).notes)
      .toEqual([version("Built for game v0.9.5. Numbers now use game v0.9.6 data.")]);
  });

  it("names each changed item once, in slot order", () => {
    expect(decodeLink(old({ main: ["midas", 0], backup: ["echo", 1] }), gameData, opts).notes)
      .toEqual([version("Built for game v0.9.5. 2 items changed since: Midas, Echo.")]);
    expect(decodeLink(old({ main: ["midas", 0], backup: ["midas", 1] }), gameData, opts).notes)
      .toEqual([
        version("Built for game v0.9.5. 1 item changed since: Midas."),
        reset("Backup: Midas is already the Main weapon, so the slot was emptied."),
      ]);
  });

  it("counts only the changes after the link's version up to the current one", () => {
    const outside = [{ version: "0.9.5", changed: ["midas"] }, { version: "0.9.7", changed: ["midas"] }];
    expect(decodeLink(old({ main: ["midas", 0] }), gameData, { version: "0.9.6", changes: outside }).notes)
      .toEqual([version("Built for game v0.9.5. Numbers now use game v0.9.6 data.")]);
    expect(decodeLink(pack({ ...example(), game: "0.9.7" }), gameData, opts).notes)
      .toEqual([version("Built for game v0.9.7. Numbers now use game v0.9.6 data.")]);
  });

  it("puts the version note before the field notes", () => {
    expect(decodeLink(pack({ ...withBuild({ main: ["midas", 0], gnosis: 9 }), game: "0.9.5" }), gameData, opts).notes)
      .toEqual([
        version("Built for game v0.9.5. 1 item changed since: Midas."),
        reset("Gnosis had an invalid value and was reset to 0."),
      ]);
  });
});

describe("compareVersions", () => {
  it("compares each part as a number", () => {
    expect(compareVersions("0.9.6", "0.10.0")).toBeLessThan(0);
    expect(compareVersions("0.10.0", "0.9.6")).toBeGreaterThan(0);
    expect(compareVersions("1.0.0", "1.0.0")).toBe(0);
  });
});

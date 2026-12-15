import { gameData, versionChanges } from "../../src/data";
import { CURRENT_GAME_VERSION } from "../../src/data/version";
import { emptyBuild, type Build, type WeaponPick } from "../../src/engine";
import type { ShotId } from "../../src/features/guide/manifest";
import { decodeLink, encodeLink } from "../../src/features/planner/link";
import { initialPlannerState, type PlannerState } from "../../src/features/planner/state";
import type { Anchor } from "./geometry";
import { assertOlderVersion } from "./safety";

/** The game version the `share` shot's link claims to be made for: older than CURRENT_GAME_VERSION. */
export const GUIDE_OLD_VERSION = "0.9.5";

/** The example build (plan decision 3): Midas and Cricket at Mysterium III, Vulture, Gnosis V; the rest empty. */
export function startState(): PlannerState {
  return {
    ...initialPlannerState(),
    build: {
      ...emptyBuild(),
      gnosis: 5,
      weapons: { main: { slug: "midas", mysterium: 3 }, backup: { slug: "cricket", mysterium: 3 }, demonic: "vulture" },
    },
  };
}

const weaponsText = (w: Build["weapons"]) =>
  `Main ${w.main?.slug ?? "empty"}, Backup ${w.backup?.slug ?? "empty"}, Demonic ${w.demonic ?? "empty"}`;

/**
 * Why the example build's link does not open as the example (design §6.8), one message each: every note decodeLink
 * gives, such as a weapon that is gone or renamed in the data, and the weapons it opens when they are not the example's.
 * Empty when all is well. The script stops on any message, and the test of this file fails after such a data refresh.
 */
export function startLinkProblems(payload: string): string[] {
  const { state, notes } = decodeLink(payload, gameData, { version: CURRENT_GAME_VERSION, changes: versionChanges });
  const problems = notes.map((note) => note.text);
  const want = startState().build.weapons;
  const got = state.build.weapons;
  const same = (a: WeaponPick | null, b: WeaponPick | null) => a?.slug === b?.slug && a?.mysterium === b?.mysterium;
  if (!same(got.main, want.main) || !same(got.backup, want.backup) || got.demonic !== want.demonic) {
    problems.push(`The weapons open as ${weaponsText(got)}, not as ${weaponsText(want)}.`);
  }
  return problems;
}

/** The same build in a link made for GUIDE_OLD_VERSION, so the planner shows its notes for an older link. */
export function oldVersionPayload(fullPayload: string): string {
  assertOlderVersion(GUIDE_OLD_VERSION, CURRENT_GAME_VERSION);
  const { state } = decodeLink(fullPayload, gameData, { version: CURRENT_GAME_VERSION, changes: versionChanges });
  return encodeLink(state, GUIDE_OLD_VERSION);
}

/** A click on the first element a CSS selector finds, or on the first enabled button whose text is exactly `clickButton`. */
export type Action = { click: string } | { clickButton: string };

export type MarkerSpot = { target: string; anchor: Anchor; measure?: "text" };

export type ShotSpec = {
  id: ShotId;
  variants: readonly ("desktop" | "phone")[];
  /**
   * The page the shot starts from: the example build, the build the builder makes of it, that build in an older link,
   * or another route of the app.
   */
  state: "start" | "full" | "old" | { route: string };
  actions: readonly Action[];
  /** The crop is the union of the first element each selector finds. */
  crop: readonly string[];
  /** CSS px under the crop, when the usual ones would show a strip of the next element. */
  padBottom?: number;
  /**
   * Each number sits on the anchor of the first element its selector finds. With `measure: "text"` the anchor is on that
   * element's text, measured with a DOM Range, for an element much wider than its text. `phone` is another spot for the
   * phone's image, where the layout leaves no room at the first one.
   */
  markers: readonly (MarkerSpot & { n: number; phone?: MarkerSpot })[];
  desktopViewport: { width: number; height: number };
};

const DESKTOP = { width: 1366, height: 768 };
const DESKTOP_TALL = { width: 1366, height: 1400 };
/** Under the 1100 px where the Tower's groups go into two columns: a crop of two columns would cut the right one. */
const DESKTOP_ONE_COLUMN = { width: 960, height: 768 };
const BOTH = ["desktop", "phone"] as const;

const BUILDER_BUTTON = "Build the rest around these weapons";

const GNOSIS = 'section[aria-labelledby="planner-gnosis"]';
const FIREARMS = 'section[aria-labelledby="planner-firearms"]';
const ATTRIBUTES = 'section[aria-labelledby="planner-attributes"]';
const TORMENT = 'section[aria-labelledby="planner-torment"]';
const RESULTS = "#planner-results";
const SWAPS = 'section[aria-label="Better swaps"]';
const BUILDER_PANEL = 'section[aria-labelledby="builder-title"]';
/** The proposal's Apply and Cancel are the two buttons of its last block. */
export const BUILDER_APPLY = `${BUILDER_PANEL} > div:last-child > button:first-child`;
const BUILDER_CANCEL = `${BUILDER_PANEL} > div:last-child > button:last-child`;
export const MOBILE_BAR = '[data-testid="mobile-dps-bar"]';
const PICKER = '[role="dialog"]';
/** The link banner: the live region has `display: contents`, its child div is the visible box (ruling R-P1). */
const BANNER = 'div[role="status"] > div';
const SETTINGS = 'section[aria-label="Settings"]';
/** The playstyles, in the builder's start, a Torment's settings and a vault. */
const STYLES = '[role="radiogroup"][aria-label="Style"]';
const FIRST_CARD = 'ol[aria-label="Best builds"] > li:first-child';
/** The Tower's line about the planner's build: the only paragraph with a link to the planner. */
const TOWER_BUILD = 'p:has(> a[href="#/planner"])';
const TOWER_RESET = `${TOWER_BUILD} + div > button`;
const TOWER_GROUP = 'section[aria-labelledby^="tower-tier-"]';
const TABLE = '[role="region"] table';

export const SHOT_SPECS: readonly ShotSpec[] = [
  {
    id: "gnosis",
    variants: BOTH,
    state: "full",
    actions: [],
    crop: [GNOSIS],
    markers: [
      // After the last level, VII: the end of the row of levels, also where the row wraps on a phone. A spot on the chosen
      // button's corner is under number 2, which follows the note, and one on its right edge also touches the next level.
      { n: 1, target: `${GNOSIS} > div:has(> button[aria-pressed]) > button:last-of-type`, anchor: "after" },
      { n: 2, target: `${GNOSIS} > p`, anchor: "after", measure: "text" },
    ],
    desktopViewport: DESKTOP,
  },
  {
    id: "weapons",
    variants: BOTH,
    state: "start",
    actions: [],
    crop: [FIREARMS, "#builder-note"],
    markers: [
      { n: 1, target: `${FIREARMS} button[aria-label^="Main:"]`, anchor: "top-right" },
      { n: 2, target: `${FIREARMS} button[aria-label^="Backup:"]`, anchor: "top-right" },
      { n: 3, target: `${FIREARMS} button[aria-label^="Demonic:"]`, anchor: "top-right" },
      // The Main's Mysterium select comes first: it follows the Main slot.
      { n: 4, target: `${FIREARMS} select`, anchor: "after" },
      // After the last playstyle: the row of playstyles is as wide as the section, so its own edge is the section's.
      { n: 5, target: `${FIREARMS} ${STYLES} > label:last-child`, anchor: "after" },
      { n: 6, target: `${FIREARMS} button[aria-describedby="builder-note"]`, anchor: "right" },
    ],
    desktopViewport: DESKTOP,
  },
  {
    id: "picker",
    variants: BOTH,
    state: "start",
    actions: [{ click: 'button[aria-label="Add bead"]' }],
    crop: [PICKER],
    markers: [
      { n: 1, target: `${PICKER} input[type="search"]`, anchor: "right" },
      // A row's button holds its name block and, when it has one, the delta: the only span with an id among its children.
      // Its last child is the visible change, e.g. "+7.0 %"; the delta's own box is wider than that text.
      { n: 2, target: `${PICKER} li > button > span[id] > span:last-child`, anchor: "before" },
      // In a row's description (a span with an id), the requirements are the span whose children hold a span each; the
      // number follows the last of them.
      { n: 3, target: `${PICKER} li span[id] > span:has(> span > span) > span:last-child`, anchor: "after" },
    ],
    desktopViewport: DESKTOP,
  },
  {
    id: "attributes",
    variants: BOTH,
    state: "full",
    actions: [],
    crop: [ATTRIBUTES, TORMENT],
    markers: [
      { n: 1, target: `${ATTRIBUTES} input[type="number"]`, anchor: "top-right" },
      { n: 2, target: `${ATTRIBUTES} > p`, anchor: "after", measure: "text" },
      { n: 3, target: 'select[aria-label="Torment"]', anchor: "after" },
    ],
    desktopViewport: DESKTOP,
  },
  {
    id: "results",
    variants: BOTH,
    state: "full",
    actions: [],
    crop: [`${RESULTS} [role="group"][aria-label="Target"]`, `${RESULTS} ul[aria-label="Time to kill"]`],
    markers: [
      { n: 1, target: `${RESULTS} [role="group"][aria-label="Target"]`, anchor: "top-right" },
      // The distance fieldset's first label is the radio "Each weapon at its full-damage range".
      { n: 2, target: `${RESULTS} fieldset > label:first-of-type`, anchor: "after", measure: "text" },
      // The "%" after the field ends at the column's edge, so the number goes before the field.
      { n: 3, target: `${RESULTS} input[aria-label="Weak spot hits (%)"]`, anchor: "before" },
      { n: 4, target: `${RESULTS} section[aria-label="Main weapon"]`, anchor: "top-right" },
      { n: 5, target: `${RESULTS} section[aria-label="Backup weapon"]`, anchor: "top-right" },
      // The Time to kill block, like the weapons' blocks: the list's own corner is on its first row's numbers.
      { n: 6, target: `${RESULTS} section:has(> ul[aria-label="Time to kill"])`, anchor: "top-right" },
    ],
    desktopViewport: DESKTOP_TALL,
  },
  {
    id: "bar",
    variants: ["phone"],
    state: "full",
    actions: [],
    crop: [MOBILE_BAR],
    markers: [
      { n: 1, target: `${MOBILE_BAR} .num`, anchor: "after", measure: "text" },
      // The button ends at the bar's padding: no room after it.
      { n: 2, target: `${MOBILE_BAR} > button`, anchor: "top-right" },
    ],
    desktopViewport: DESKTOP,
  },
  {
    id: "swaps",
    variants: BOTH,
    state: "start",
    actions: [],
    crop: [SWAPS],
    markers: [
      // The first row's change, "+N %": Apply follows it 12 px later, so the number goes before it.
      { n: 1, target: `${SWAPS} li:first-child > .num`, anchor: "before" },
      { n: 2, target: `${SWAPS} li:first-child button`, anchor: "top-right" },
    ],
    desktopViewport: DESKTOP_TALL,
  },
  {
    id: "builder",
    variants: BOTH,
    state: "start",
    actions: [{ clickButton: BUILDER_BUTTON }],
    crop: [BUILDER_PANEL],
    markers: [
      // After the caption beside the new Main DPS, which says how much it adds.
      { n: 1, target: `${BUILDER_PANEL} p.num + p`, anchor: "after" },
      // The first slot it changes, "Light spell: empty → Lightning Bolt". Rows 1 and 2 are the Backup DPS and Demonic
      // results, not slots: the index holds for the example build, so check it when the example or the builder changes.
      { n: 2, target: `${BUILDER_PANEL} dl > div:nth-child(3) > dd`, anchor: "after", measure: "text" },
      // Before Apply and after Cancel, so neither number sits between the two buttons.
      { n: 3, target: BUILDER_APPLY, anchor: "before" },
      { n: 4, target: BUILDER_CANCEL, anchor: "after", measure: "text" },
    ],
    desktopViewport: DESKTOP_TALL,
  },
  {
    id: "share",
    variants: BOTH,
    state: "old",
    actions: [],
    crop: ["header", BANNER],
    markers: [
      // Copy link is the header's only button.
      { n: 1, target: "header button", anchor: "after" },
      { n: 2, target: `${BANNER} h2`, anchor: "after", measure: "text" },
      { n: 3, target: `${BANNER} > button`, anchor: "after" },
    ],
    desktopViewport: DESKTOP,
  },
  {
    id: "torments",
    variants: BOTH,
    state: { route: "/torments/i" },
    actions: [],
    crop: [SETTINGS, FIRST_CARD],
    markers: [
      { n: 1, target: `${SETTINGS} [role="group"][aria-label="Target"]`, anchor: "top-right" },
      { n: 2, target: `${SETTINGS} ${STYLES}`, anchor: "top-right" },
      { n: 3, target: FIRST_CARD, anchor: "top-right" },
      { n: 4, target: `${FIRST_CARD} > a`, anchor: "after" },
    ],
    desktopViewport: DESKTOP,
  },
  {
    id: "vaults",
    variants: BOTH,
    state: { route: "/vaults/outskirts" },
    actions: [],
    crop: ["main h1", FIRST_CARD],
    markers: [
      { n: 1, target: "main h1 + p", anchor: "after", measure: "text" },
      { n: 2, target: `${STYLES} > label:last-child`, anchor: "after" },
      { n: 3, target: `${FIRST_CARD} > p.num`, anchor: "after", measure: "text" },
      { n: 4, target: `${FIRST_CARD} > a`, anchor: "after" },
    ],
    desktopViewport: DESKTOP,
  },
  {
    id: "tower",
    variants: BOTH,
    state: "full",
    // Through the header's link: a fresh load of #/tower has no build in the planner. New expedition first, since the
    // browser keeps what an earlier variant took.
    actions: [
      { click: 'nav[aria-label="Main"] a[href="#/tower"]' },
      { clickButton: "New expedition" },
      { clickButton: "Take" },
    ],
    crop: ["main h1", TOWER_RESET, `${TOWER_GROUP}:nth-of-type(2)`],
    // The next group's title starts 8 px under the second group.
    padBottom: 7,
    markers: [
      { n: 1, target: TOWER_BUILD, anchor: "after", measure: "text" },
      { n: 2, target: `${TOWER_GROUP} > h2`, anchor: "after", measure: "text" },
      { n: 3, target: `${TOWER_GROUP} li:first-child button[aria-label^="Take "]`, anchor: "top-right" },
      // On a phone the button's corner is under the build's weapons, so the number goes after the count beside it.
      { n: 4, target: TOWER_RESET, anchor: "top-right", phone: { target: `${TOWER_RESET} + span`, anchor: "after" } },
    ],
    desktopViewport: DESKTOP_ONE_COLUMN,
  },
  {
    id: "library",
    variants: BOTH,
    state: { route: "/library/weapons" },
    actions: [],
    // The header row and the sixth row: the union holds the five rows between them.
    crop: ['nav[aria-label="Library categories"]', 'input[aria-label="Search"]', `${TABLE} thead`, `${TABLE} tbody > tr:nth-child(6)`],
    markers: [
      // After the category strip as a whole (its tabs' boxes), at its middle: on a tab's corner it would read as that tab.
      { n: 1, target: 'nav[aria-label="Library categories"]', anchor: "after", measure: "text" },
      { n: 2, target: 'input[aria-label="Search"]', anchor: "top-right" },
      { n: 3, target: `${TABLE} thead th:has(button)`, anchor: "top-right" },
      // The first row's name cell, at the corner where the row starts: after the name, the number would cover the
      // description under it.
      { n: 4, target: `${TABLE} tbody > tr:first-child > td:first-child`, anchor: "top-right" },
    ],
    desktopViewport: DESKTOP,
  },
];

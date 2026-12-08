import { gameData, versionChanges } from "../../src/data";
import { CURRENT_GAME_VERSION } from "../../src/data/version";
import { emptyBuild } from "../../src/engine";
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

/** The same build in a link made for GUIDE_OLD_VERSION, so the planner shows its notes for an older link. */
export function oldVersionPayload(fullPayload: string): string {
  assertOlderVersion(GUIDE_OLD_VERSION, CURRENT_GAME_VERSION);
  const { state } = decodeLink(fullPayload, gameData, { version: CURRENT_GAME_VERSION, changes: versionChanges });
  return encodeLink(state, GUIDE_OLD_VERSION);
}

/** A click on the first element a CSS selector finds, or on the first enabled button whose text is exactly `clickButton`. */
export type Action = { click: string } | { clickButton: string };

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
  /** Each number sits on the anchor of the first element its selector finds. */
  markers: readonly { n: number; target: string; anchor: Anchor }[];
  desktopViewport: { width: number; height: number };
};

const DESKTOP = { width: 1366, height: 768 };
const DESKTOP_TALL = { width: 1366, height: 1400 };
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
const FIRST_CARD = 'ol[aria-label="Best builds"] > li:first-child';
const TABLE = '[role="region"] table';

export const SHOT_SPECS: readonly ShotSpec[] = [
  {
    id: "gnosis",
    variants: BOTH,
    state: "full",
    actions: [],
    crop: [GNOSIS],
    markers: [
      { n: 1, target: `${GNOSIS} button[aria-pressed="true"]`, anchor: "top-right" },
      { n: 2, target: `${GNOSIS} > p`, anchor: "right" },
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
      { n: 4, target: `${FIREARMS} select`, anchor: "right" },
      { n: 5, target: `${FIREARMS} button[aria-describedby="builder-note"]`, anchor: "right" },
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
      { n: 2, target: `${PICKER} li > button > span[id]`, anchor: "right" },
      // In a row's description (a span with an id), the requirements are the span whose children hold a span each.
      { n: 3, target: `${PICKER} li span[id] > span:has(> span > span)`, anchor: "right" },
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
      { n: 1, target: `${ATTRIBUTES} input[type="number"]`, anchor: "right" },
      { n: 2, target: `${ATTRIBUTES} > p`, anchor: "right" },
      { n: 3, target: 'select[aria-label="Torment"]', anchor: "right" },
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
      { n: 2, target: `${RESULTS} fieldset > label:first-of-type`, anchor: "right" },
      { n: 3, target: `${RESULTS} input[aria-label="Weak spot hits (%)"]`, anchor: "right" },
      { n: 4, target: `${RESULTS} section[aria-label="Main weapon"]`, anchor: "top-right" },
      { n: 5, target: `${RESULTS} section[aria-label="Backup weapon"]`, anchor: "top-right" },
      { n: 6, target: `${RESULTS} ul[aria-label="Time to kill"]`, anchor: "top-right" },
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
      { n: 1, target: `${MOBILE_BAR} .num`, anchor: "right" },
      { n: 2, target: `${MOBILE_BAR} > button`, anchor: "right" },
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
      { n: 1, target: `${SWAPS} li`, anchor: "top-right" },
      { n: 2, target: `${SWAPS} li button`, anchor: "right" },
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
      { n: 1, target: `${BUILDER_PANEL} p.num`, anchor: "right" },
      { n: 2, target: `${BUILDER_PANEL} dl > div`, anchor: "right" },
      { n: 3, target: BUILDER_APPLY, anchor: "right" },
      { n: 4, target: BUILDER_CANCEL, anchor: "right" },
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
      { n: 1, target: "header button", anchor: "right" },
      { n: 2, target: `${BANNER} h2`, anchor: "top-right" },
      { n: 3, target: `${BANNER} > button`, anchor: "right" },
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
      { n: 2, target: FIRST_CARD, anchor: "top-right" },
      { n: 3, target: `${FIRST_CARD} > a`, anchor: "right" },
    ],
    desktopViewport: DESKTOP,
  },
  {
    id: "library",
    variants: BOTH,
    state: { route: "/library/weapons" },
    actions: [],
    // The header row and the sixth row: the union holds the five rows between them.
    crop: ['nav[aria-label="Library categories"]', 'input[aria-label="Search"]', `${TABLE} thead`, `${TABLE} tbody > tr:nth-child(6)`],
    markers: [
      { n: 1, target: 'nav[aria-label="Library categories"]', anchor: "top-right" },
      { n: 2, target: 'input[aria-label="Search"]', anchor: "right" },
      { n: 3, target: `${TABLE} thead th:has(button)`, anchor: "top-right" },
      { n: 4, target: `${TABLE} tbody > tr:first-child > td:first-child > a`, anchor: "right" },
    ],
    desktopViewport: DESKTOP,
  },
];

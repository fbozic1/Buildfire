import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppRoutes } from "../../app/AppRoutes";
import { gameData, versionChanges } from "../../data";
import { CURRENT_GAME_VERSION } from "../../data/version";
import { AttributeSchema, type TormentModifierKey } from "../../data/schema";
import { evaluateBuild } from "../../engine";
import { createInlineClient } from "../optimizer/client";
import {
  bareState, defaultTormentSettings, tormentKeys, toPlannerState, type TormentBuild, type TormentSettings,
} from "../optimizer/model";
import type { OptimizerRequest, OptimizerResult } from "../optimizer/handle";
import { createQueuedClient, type OptimizerClient } from "../optimizer/queue";
import { prophecyShortName, rankProphecies, withProphecies } from "../optimizer/prophecies";
import { storedTormentBuilds } from "../optimizer/stored";
import { whySentence } from "../optimizer/why";
import { formatDps } from "../planner/format";
import { decodeLink, encodeLink } from "../planner/link";

function Probe() {
  return <output data-testid="path">{useLocation().pathname}</output>;
}
const renderAt = (path: string, client: OptimizerClient = createInlineClient(gameData)) =>
  render(<MemoryRouter initialEntries={[path]}><AppRoutes optimizerClient={client} /><Probe /></MemoryRouter>);

/** A client whose requests never answer, so the page stays computing. */
const pendingClient = (): OptimizerClient => ({ request: () => new Promise(() => {}), dispose: () => {} });
const rejectingClient = (): OptimizerClient => ({ request: () => Promise.reject(new Error("boom")), dispose: () => {} });

const evaluate = (state: ReturnType<typeof toPlannerState>) => evaluateBuild(state.build, state.scenario, gameData);
/** The state a card links to: the build plus the Prophecies ranked for it (design 6.10). */
const linked = (state: ReturnType<typeof toPlannerState>) => withProphecies(state, rankProphecies(state, gameData));
const settingsFor = (id: "iv" | "vii" | "alpha", patch: Partial<TormentSettings> = {}): TormentSettings =>
  ({ ...defaultTormentSettings(id, gameData), ...patch });
const cardsOf = () => within(screen.getByRole("list", { name: "Best builds" })).getAllByRole("listitem");
const hrefOf = (card: HTMLElement) =>
  within(card).getByRole("link", { name: /^Open in planner, build #\d$/ }).getAttribute("href")!;
const decode = (href: string) => decodeLink(href.slice("/b/".length), gameData, { version: CURRENT_GAME_VERSION, changes: versionChanges });
const squash = (text: string) => text.replace(/\s+/g, " ");
const tormentLink = (id: string) => within(screen.getByRole("navigation", { name: "Torments" }))
  .getAllByRole("link").find((l) => l.getAttribute("href") === `/torments/${id}`)!;
/** The real inline client behind a gate: requests wait until `open()`, so a test can see "Computing…" first. */
const gatedInline = () => {
  let open!: () => void;
  const gate = new Promise<void>((resolve) => { open = resolve; });
  const inline = createInlineClient(gameData);
  const client: OptimizerClient = { request: (r) => gate.then(() => inline.request(r)), dispose: () => inline.dispose() };
  return { client, open };
};
type Answer = Extract<OptimizerResult, { kind: "torment" }>;
/** A client whose every request waits for the test to answer it by hand, in any order. */
const manualClient = () => {
  const asked: { settings: TormentSettings; answer: (r: Answer | null) => void }[] = [];
  const client: OptimizerClient = {
    request: (request) => new Promise((resolve) => {
      if (request.kind !== "torment") throw new Error("only torment requests expected");
      asked.push({ settings: request.settings, answer: resolve as (r: Answer | null) => void });
    }),
    dispose: () => {},
  };
  return { client, asked };
};
const answerOf = (builds: TormentBuild[]): Answer => ({ kind: "torment", builds });
const LIVE = { timeout: 15000 };
const lockIv = () => screen.getByRole("checkbox", { name: "Lock Ailment Immunity Bead (from tips)" });
/** The text of the first modifier with the key, as the Alpha picker shows it. */
const modifierText = (key: TormentModifierKey) => {
  for (const t of gameData.torments) {
    const m = t.modifiers.find((x) => x.key === key);
    if (m) return m.text;
  }
  return key;
};
/** Fake timers, and a userEvent that advances them; the weak spot waits 250 ms of them. */
const userWithFakeTimers = () => {
  vi.useFakeTimers();
  // Testing Library ends each userEvent call on a setTimeout(0) that it advances only for Jest's fake timers.
  vi.stubGlobal("jest", { advanceTimersByTime: (ms: number) => vi.advanceTimersByTime(ms) });
  return userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
};

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("best-build cards", () => {
  it("shows the stored builds of Torment IV in order, with numbers from evaluateBuild and no computing", () => {
    renderAt("/torments/iv");
    expect(screen.getByRole("heading", { level: 2, name: "Best builds for Torment IV" })).toBeInTheDocument();
    expect(screen.getByText(
      "Computed with Mysterium III, the attributes each build's beads need, and every item. " +
      "In the planner, Better swaps keeps the attributes as they are and looks at Main DPS alone, so it may still suggest a change.",
    )).toBeInTheDocument();
    expect(screen.queryByText(/Computing/)).not.toBeInTheDocument();
    const stored = storedTormentBuilds("iv", "crowd")!;
    const cards = cardsOf();
    expect(cards).toHaveLength(3);
    const settings = settingsFor("iv");
    cards.forEach((card, i) => {
      const pick = stored[i]!.pick;
      const state = toPlannerState(pick, settings, gameData);
      const main = evaluate(state).main!;
      expect(card).toHaveTextContent(`#${i + 1}`);
      expect(within(card).getByText(formatDps(main.sustainedDps))).toBeInTheDocument();
      expect(within(card).getByText("Main DPS")).toBeInTheDocument();
      expect(within(card).queryByText("Damage per full ammo")).not.toBeInTheDocument();
      const bare = evaluate(bareState(pick.main, settings, gameData)).main!;
      expect(within(card).getByText(squash(whySentence(main, bare, tormentKeys(settings, gameData))))).toBeInTheDocument();
      const attrs = AttributeSchema.options
        .filter((a) => state.build.attributes[a] > 0).map((a) => `${a} ${state.build.attributes[a]}`);
      expect(within(card).getByText(attrs.length > 0 ? `Needs ${attrs.join(" · ")}` : "No attribute requirements"))
        .toBeInTheDocument();
      const names = [pick.main, pick.backup, pick.demonic].filter((s): s is string => s !== null)
        .map((s) => gameData.weapons.find((w) => w.slug === s)!.name);
      expect(within(card).getByText(names.join(" · "))).toBeInTheDocument();
    });
  });

  it("opens each card in the planner with the same state and the same Main number", async () => {
    const user = userEvent.setup();
    renderAt("/torments/iv");
    const settings = settingsFor("iv");
    const pick = storedTormentBuilds("iv", "crowd")![0]!.pick;
    const { state, notes } = decode(hrefOf(cardsOf()[0]!));
    expect(notes).toEqual([]);
    expect(state).toEqual(linked(toPlannerState(pick, settings, gameData)));
    await user.click(within(cardsOf()[0]!).getByRole("link", { name: "Open in planner, build #1" }));
    expect(screen.getByTestId("path").textContent).toMatch(/^\/b\//);
    const results = screen.getByRole("complementary", { name: "Results" });
    const dps = formatDps(evaluate(toPlannerState(pick, settings, gameData)).main!.sustainedDps);
    expect(within(results).getAllByText(dps).length).toBeGreaterThan(0);
  });

  it("shows each card's Prophecies, ranked for its build", () => {
    renderAt("/torments/iv");
    const stored = storedTormentBuilds("iv", "crowd")!;
    const settings = settingsFor("iv");
    let withLine = 0;
    cardsOf().forEach((card, i) => {
      const state = toPlannerState(stored[i]!.pick, settings, gameData);
      const choices = rankProphecies(state, gameData);
      if (choices.length === 0) {
        expect(card).not.toHaveTextContent("Prophecies:");
        return;
      }
      withLine += 1;
      expect(within(card).getByText(`Prophecies: ${choices.map((c) => prophecyShortName(c.name)).join(" · ")}`))
        .toBeInTheDocument();
    });
    expect(withLine).toBeGreaterThan(0);
  });

  it("opens the planner with the card's Prophecies", () => {
    renderAt("/torments/iv");
    const stored = storedTormentBuilds("iv", "crowd")!;
    const settings = settingsFor("iv");
    cardsOf().forEach((card, i) => {
      const expected = rankProphecies(toPlannerState(stored[i]!.pick, settings, gameData), gameData).map((c) => c.slug);
      expect(expected.length).toBeGreaterThan(0);
      expect(decode(hrefOf(card)).state.build.prophecies).toEqual(expected);
    });
  });

  it("shows the stored Boss builds when Boss is chosen, without computing", async () => {
    const user = userEvent.setup();
    renderAt("/torments/iv");
    await user.click(screen.getByRole("button", { name: "Boss" }));
    expect(screen.getByRole("button", { name: "Boss" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Crowd" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByText(/Computing/)).not.toBeInTheDocument();
    const stored = storedTormentBuilds("iv", "boss")!;
    const settings = settingsFor("iv", { target: "boss" });
    cardsOf().forEach((card, i) => {
      expect(decode(hrefOf(card)).state).toEqual(linked(toPlannerState(stored[i]!.pick, settings, gameData)));
    });
  });

  it("has the Ailment Immunity Bead locked by default: three cards that all have it and its attributes, then computing live when unlocked", async () => {
    const user = userEvent.setup();
    const { client, open } = gatedInline();
    renderAt("/torments/iv", client);
    expect(lockIv()).toBeChecked();
    expect(screen.queryByText("Computing the best builds…")).not.toBeInTheDocument();
    const cards = cardsOf();
    expect(cards).toHaveLength(3);
    for (const card of cards) {
      const { state } = decode(hrefOf(card));
      expect(state.build.beads).toContain("ailment-immunity-bead");
      expect(state.build.attributes.Flesh).toBeGreaterThanOrEqual(30);
      expect(state.build.attributes.Witchery).toBeGreaterThanOrEqual(30);
      expect(card).toHaveTextContent(/Needs .*Flesh 30/);
      expect(card).toHaveTextContent(/Witchery 30/);
    }
    await user.click(lockIv());
    expect(screen.getByText("Computing the best builds…")).toHaveAttribute("role", "status");
    expect(screen.queryByRole("list", { name: "Best builds" })).not.toBeInTheDocument();
    open();
    await waitFor(() => expect(screen.getByRole("list", { name: "Best builds" })).toBeInTheDocument(), LIVE);
    expect(cardsOf()).toHaveLength(3);
    await user.click(lockIv());
    expect(screen.queryByText("Computing the best builds…")).not.toBeInTheDocument();
    const pickState = decode(hrefOf(cardsOf()[0]!)).state;
    const dps = formatDps(evaluate(pickState).main!.sustainedDps);
    await user.click(within(cardsOf()[0]!).getByRole("link", { name: "Open in planner, build #1" }));
    const results = screen.getByRole("complementary", { name: "Results" });
    expect(within(results).getAllByText(dps).length).toBeGreaterThan(0);
    expect(screen.queryByRole("region", { name: "Warnings" })).not.toBeInTheDocument();
  }, 60000);

  it("types a weak spot key by key into the links", async () => {
    const user = userEvent.setup();
    renderAt("/torments/iv");
    const field = screen.getByRole("spinbutton", { name: "Weak spot hits (%)" });
    expect(field).toHaveValue(40);
    await user.clear(field);
    await user.type(field, "60");
    await waitFor(() => {
      expect(screen.getByRole("list", { name: "Best builds" })).toBeInTheDocument();
      expect(decode(hrefOf(cardsOf()[0]!)).state.scenario.overrides).toEqual({ "A-WEAKSPOT": 0.6 });
    }, LIVE);
  }, 60000);

  it("keeps the stored builds when a fractional weak spot rounds to the default", async () => {
    const user = userEvent.setup();
    renderAt("/torments/iv");
    const field = screen.getByRole("spinbutton", { name: "Weak spot hits (%)" });
    await user.clear(field);
    await user.type(field, "40.4");
    await user.tab();
    expect(field).toHaveValue(40);
    expect(screen.queryByText(/Computing/)).not.toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Best builds" })).toBeInTheDocument();
    expect(decode(hrefOf(cardsOf()[0]!)).state.scenario.overrides).toEqual({});
  });

  it("keeps one status region on the page before, during and after computing", async () => {
    const user = userEvent.setup();
    const { client, asked } = manualClient();
    renderAt("/torments/iv", client);
    const statusRegion = () => document.querySelector("section p[role='status']");
    const region = statusRegion()!;
    expect(region).toBeInTheDocument();
    expect(region).toBeEmptyDOMElement();
    await user.click(lockIv());
    expect(region).toHaveTextContent("Computing the best builds…");
    asked[0]!.answer(answerOf(storedTormentBuilds("iv", "crowd")!));
    await waitFor(() => expect(screen.getByRole("list", { name: "Best builds" })).toBeInTheDocument());
    expect(region).toBeEmptyDOMElement();
    expect(statusRegion()).toBe(region);
  });

  it("shows the answer to the newest settings, never an older one, whatever order the answers come in", async () => {
    const user = userWithFakeTimers();
    const { client, asked } = manualClient();
    renderAt("/torments/iv", client);
    const crowd = storedTormentBuilds("iv", "crowd")!;
    const boss = storedTormentBuilds("iv", "boss")!;
    const other = storedTormentBuilds("vii", "crowd")!;
    const cardsMatch = (builds: TormentBuild[], settings: TormentSettings) => {
      const cards = cardsOf();
      expect(cards).toHaveLength(3);
      cards.forEach((card, i) => {
        expect(hrefOf(card)).toBe(`/b/${encodeLink(linked(toPlannerState(builds[i]!.pick, settings, gameData)), CURRENT_GAME_VERSION)}`);
      });
    };
    const noCards = () => {
      expect(screen.getByText("Computing the best builds…")).toHaveAttribute("role", "status");
      expect(screen.queryByRole("list", { name: "Best builds" })).not.toBeInTheDocument();
    };

    // 1. Unlock the bead (it starts locked) and answer: cards A.
    await user.click(lockIv());
    expect(asked).toHaveLength(1);
    noCards();
    asked[0]!.answer(answerOf(crowd));
    await waitFor(() => cardsMatch(crowd, asked[0]!.settings));
    const unlocked = asked[0]!.settings;

    // 2. A new weak spot: while it waits and while it is pending, no cards (not even A).
    const field = screen.getByRole("spinbutton", { name: "Weak spot hits (%)" });
    await user.clear(field);
    await user.type(field, "55");
    noCards();
    act(() => { vi.advanceTimersByTime(250); });
    expect(asked.at(-1)!.settings.weakSpot).toBe(0.55);
    noCards();

    // 3. Another weak spot while 0.55 is still pending; answer the newest first, then the older ones.
    await user.clear(field);
    await user.type(field, "70");
    act(() => { vi.advanceTimersByTime(250); });
    expect(asked.map((a) => a.settings.weakSpot)).toEqual([unlocked.weakSpot, 0.55, 0.7]);
    const newest = asked.at(-1)!;
    expect(newest.settings).toEqual({ ...unlocked, weakSpot: 0.7 });
    noCards();
    newest.answer(answerOf(boss));
    await waitFor(() => cardsMatch(boss, newest.settings));
    for (const old of asked.filter((a) => a !== newest)) old.answer(answerOf(old.settings.weakSpot === 0.55 ? other : crowd));
    // Let the older answers settle; the cards must stay those of the newest settings.
    await act(async () => { await vi.advanceTimersByTimeAsync(20); });
    cardsMatch(boss, newest.settings);
    for (const card of cardsOf()) {
      expect(decode(hrefOf(card)).state.scenario.overrides).toEqual({ "A-WEAKSPOT": 0.7 });
    }
  });

  it("shows the style line and the stamina lines on a card", async () => {
    const user = userEvent.setup();
    const { client, asked } = manualClient();
    renderAt("/torments/iv", client);
    await user.click(screen.getByRole("radio", { name: "Long range" }));
    expect(asked.at(-1)!.settings.style).toBe("long");
    const pick = {
      main: "oracle", backup: "echo", demonic: null, lightSpell: null, heavySpell: null, relic: null, fetish: null,
      ring: null, beads: ["long-range-bead"],
    };
    asked.at(-1)!.answer(answerOf([{ pick, score: 1 }]));
    await waitFor(() => expect(cardsOf()).toHaveLength(1));
    const card = cardsOf()[0]!;
    // The line names the beads the style requires for both weapons, whether or not this hand-made build holds them all.
    expect(within(card).getByText(squash("Long range \u00B7 25\u00A0m \u00B7 Long Range Bead \u00B7 Short Range Bead"))).toBeInTheDocument();
    expect(within(card).getByText("No stamina cost (Long Range Bead)")).toBeInTheDocument();
    expect(within(card).getByText("Stamina: 13 per shot")).toBeInTheDocument();
  });

  it("asks 250 ms after the last weak-spot keystroke and shows Computing meanwhile, never the old cards", async () => {
    const user = userWithFakeTimers();
    const { client, asked } = manualClient();
    renderAt("/torments/iv", client);
    // The stored cards of the default weak spot, shown without asking.
    expect(cardsOf()).toHaveLength(3);
    const field = screen.getByRole("spinbutton", { name: "Weak spot hits (%)" });
    const before = asked.length;
    await user.clear(field);
    await user.type(field, "5");
    await user.type(field, "5");
    expect(asked.length).toBe(before);
    expect(screen.getByText("Computing the best builds…")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Open in planner/ })).toBeNull();
    act(() => { vi.advanceTimersByTime(250); });
    expect(asked.length).toBe(before + 1);
    expect(asked.at(-1)!.settings).toMatchObject({ torment: "iv", weakSpot: 0.55 });
  });

  it("keeps asking for three Alpha modifiers while a typed weak spot waits", async () => {
    const user = userWithFakeTimers();
    renderAt("/torments/alpha", pendingClient());
    const field = screen.getByRole("spinbutton", { name: "Weak spot hits (%)" });
    await user.clear(field);
    await user.type(field, "55");
    expect(screen.getByText("Choose 3 modifiers to compute the best builds.")).toBeInTheDocument();
    expect(screen.queryByText("Computing the best builds…")).not.toBeInTheDocument();
  });

  it("asks once for the same three Alpha modifiers chosen in another order", async () => {
    const user = userEvent.setup();
    // The page's requests, and the searches the queue behind them runs.
    const asked: OptimizerRequest[] = [];
    const runs: ((result: OptimizerResult) => void)[] = [];
    const queued = createQueuedClient(() => new Promise<OptimizerResult>((resolve) => { runs.push(resolve); }));
    const client: OptimizerClient = {
      request: (request, signal) => {
        asked.push(request);
        return queued.request(request, signal);
      },
      dispose: () => queued.dispose(),
    };
    renderAt("/torments/alpha", client);
    const box = (key: TormentModifierKey) => screen.getByRole("checkbox", { name: modifierText(key) });
    const [a, b, c] = ["noAmmoDrops", "rangedDamageUp", "healthUp"] as const;
    for (const key of [a, b, c]) await user.click(box(key));
    // Clear them, then choose them again in another order while the first search runs.
    for (const key of [a, b, c]) await user.click(box(key));
    for (const key of [c, a, b]) await user.click(box(key));
    expect(asked).toHaveLength(2);
    expect(asked[1]).toEqual(asked[0]);
    // The second request gets the running search's answer: one search for both.
    runs[0]!(answerOf(storedTormentBuilds("vii", "crowd")!));
    await waitFor(() => expect(screen.getByRole("list", { name: "Best builds" })).toBeInTheDocument());
    expect(runs).toHaveLength(1);
  });

  it("shows no cards while newer settings compute", async () => {
    const user = userEvent.setup();
    renderAt("/torments/iv", pendingClient());
    await user.click(lockIv());
    expect(screen.getByText("Computing the best builds…")).toHaveAttribute("role", "status");
    expect(screen.queryByRole("list", { name: "Best builds" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Boss" }));
    expect(screen.getByText("Computing the best builds…")).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Best builds" })).not.toBeInTheDocument();
  });

  it("shows the ranking note and both numbers on every card of Torment VII", () => {
    renderAt("/torments/vii");
    expect(screen.getByText("Ranked by Main DPS and damage per full ammo together.")).toBeInTheDocument();
    const cards = cardsOf();
    expect(cards).toHaveLength(3);
    const stored = storedTormentBuilds("vii", "crowd")!;
    cards.forEach((card, i) => {
      const main = evaluate(toPlannerState(stored[i]!.pick, settingsFor("vii"), gameData)).main!;
      expect(within(card).getByText("Damage per full ammo")).toBeInTheDocument();
      expect(within(card).getByText(formatDps(main.ammoEconomy))).toBeInTheDocument();
    });
  });

  it("asks for three Alpha modifiers, then ranks like Torment VII for noAmmoDrops", async () => {
    const user = userEvent.setup();
    const { client, open } = gatedInline();
    renderAt("/torments/alpha", client);
    expect(screen.getByText("Choose 3 modifiers to compute the best builds.")).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Best builds" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: modifierText("noAmmoDrops") }));
    await user.click(screen.getByRole("checkbox", { name: modifierText("rangedDamageUp") }));
    expect(screen.getByText("Choose 3 modifiers to compute the best builds.")).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: modifierText("healthUp") }));
    expect(screen.queryByText("Choose 3 modifiers to compute the best builds.")).not.toBeInTheDocument();
    expect(screen.getByText("Computing the best builds…")).toHaveAttribute("role", "status");
    open();
    await waitFor(() => expect(screen.getByRole("list", { name: "Best builds" })).toBeInTheDocument(), LIVE);
    expect(screen.getByText("Ranked by Main DPS and damage per full ammo together.")).toBeInTheDocument();
    const cards = cardsOf();
    expect(cards).toHaveLength(3);
    for (const card of cards) expect(within(card).getByText("Damage per full ammo")).toBeInTheDocument();
  }, 60000);

  it("scores three Alpha modifiers alike in any order, so the page may send them sorted", () => {
    const pick = storedTormentBuilds("iv", "crowd")![0]!.pick;
    const resultFor = (alphaModifiers: TormentModifierKey[]) =>
      evaluate(toPlannerState(pick, settingsFor("alpha", { alphaModifiers }), gameData));
    const [a, b, c] = ["noAmmoDrops", "rangedDamageUp", "healthUp"] as const;
    const first = resultFor([a, b, c]);
    // The modifiers change the result, so the comparison means something.
    expect(first).not.toEqual(resultFor([]));
    for (const order of [[a, c, b], [b, a, c], [b, c, a], [c, a, b], [c, b, a]]) {
      expect(resultFor(order)).toEqual(first);
    }
  });

  it("says so when the best builds could not be computed", async () => {
    const user = userEvent.setup();
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    renderAt("/torments/iv", rejectingClient());
    await user.click(lockIv());
    expect(await screen.findByText("The best builds could not be computed.")).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Best builds" })).not.toBeInTheDocument();
    expect(spy).toHaveBeenCalled();
  });

  it("shows the cards after Try again", async () => {
    const user = userEvent.setup();
    vi.spyOn(console, "error").mockImplementation(() => {});
    const inline = createInlineClient(gameData);
    let asked = 0;
    const client: OptimizerClient = {
      request: (request) => (++asked === 1 ? Promise.reject(new Error("boom")) : inline.request(request)),
      dispose: () => inline.dispose(),
    };
    renderAt("/torments/iv", client);
    await user.click(lockIv());
    expect(await screen.findByRole("alert")).toHaveTextContent("The best builds could not be computed.");
    await user.click(screen.getByRole("button", { name: "Try again" }));
    // Try again leaves the page as the builds are computed again: focus goes to the section's title.
    expect(screen.getByRole("heading", { level: 2, name: /^Best builds for/ })).toHaveFocus();
    await waitFor(() => expect(screen.getByRole("list", { name: "Best builds" })).toBeInTheDocument(), LIVE);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(asked).toBe(2);
  }, 60000);

  it("keeps the target and the weak spot when the Torment changes, and returns the locks to the Torment's defaults", async () => {
    const user = userEvent.setup();
    renderAt("/torments/iv", pendingClient());
    await user.click(screen.getByRole("button", { name: "Boss" }));
    const field = screen.getByRole("spinbutton", { name: "Weak spot hits (%)" });
    await user.clear(field);
    await user.type(field, "70");
    expect(lockIv()).toBeChecked();
    await user.click(lockIv());
    expect(lockIv()).not.toBeChecked();
    await user.click(tormentLink("vii"));
    expect(screen.getByRole("button", { name: "Boss" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("spinbutton", { name: "Weak spot hits (%)" })).toHaveValue(70);
    expect(screen.queryByRole("checkbox", { name: "Lock Ailment Immunity Bead (from tips)" })).not.toBeInTheDocument();
    for (const name of ["Ammo Preservation Bead", "Ammo Reserves Bead I"]) {
      expect(screen.getByRole("checkbox", { name: `Lock ${name} (from tips)` })).not.toBeChecked();
    }
    await user.click(tormentLink("iv"));
    expect(lockIv()).toBeChecked();
  });
});

import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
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
  bareState, defaultTormentSettings, tormentKeys, toPlannerState, type TormentSettings,
} from "../optimizer/model";
import type { OptimizerClient } from "../optimizer/queue";
import { storedTormentBuilds } from "../optimizer/stored";
import { whySentence } from "../optimizer/why";
import { formatDps } from "../planner/format";
import { decodeLink } from "../planner/link";

function Probe() {
  return <output data-testid="path">{useLocation().pathname}</output>;
}
const renderAt = (path: string, client: OptimizerClient = createInlineClient(gameData)) =>
  render(<MemoryRouter initialEntries={[path]}><AppRoutes optimizerClient={client} /><Probe /></MemoryRouter>);

/** A client whose requests never answer, so the page stays computing. */
const pendingClient = (): OptimizerClient => ({ request: () => new Promise(() => {}), dispose: () => {} });
const rejectingClient = (): OptimizerClient => ({ request: () => Promise.reject(new Error("boom")), dispose: () => {} });

const evaluate = (state: ReturnType<typeof toPlannerState>) => evaluateBuild(state.build, state.scenario, gameData);
const settingsFor = (id: "iv" | "vii" | "alpha", patch: Partial<TormentSettings> = {}): TormentSettings =>
  ({ ...defaultTormentSettings(id, gameData), ...patch });
const cardsOf = () => within(screen.getByRole("list", { name: "Best builds" })).getAllByRole("listitem");
const hrefOf = (card: HTMLElement) =>
  within(card).getByRole("link", { name: /Open build #\d in the planner/ }).getAttribute("href")!;
const decode = (href: string) => decodeLink(href.slice("/b/".length), gameData, { version: CURRENT_GAME_VERSION, changes: versionChanges });
const squash = (text: string) => text.replace(/\s+/g, " ");
const tormentLink = (id: string) => within(screen.getByRole("navigation", { name: "Torments" }))
  .getAllByRole("link").find((l) => l.getAttribute("href") === `/torments/${id}`)!;
const LIVE = { timeout: 15000 };
const lockIv = () => screen.getByRole("checkbox", { name: "Lock Ailment Immunity Bead (from tips)" });

afterEach(() => vi.restoreAllMocks());

describe("best-build cards", () => {
  it("shows the stored builds of Torment IV in order, with numbers from evaluateBuild and no computing", () => {
    renderAt("/torments/iv");
    expect(screen.getByRole("heading", { level: 2, name: "Best builds for Torment IV" })).toBeInTheDocument();
    expect(screen.getByText("Computed with Mysterium III, the attributes each build's beads need, and every item."))
      .toBeInTheDocument();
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
    expect(state).toEqual(toPlannerState(pick, settings, gameData));
    await user.click(within(cardsOf()[0]!).getByRole("link", { name: "Open build #1 in the planner" }));
    expect(screen.getByTestId("path").textContent).toMatch(/^\/b\//);
    const results = screen.getByRole("complementary", { name: "Results" });
    const dps = formatDps(evaluate(toPlannerState(pick, settings, gameData)).main!.sustainedDps);
    expect(within(results).getAllByText(dps).length).toBeGreaterThan(0);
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
      expect(decode(hrefOf(card)).state).toEqual(toPlannerState(stored[i]!.pick, settings, gameData));
    });
  });

  it("locks the Ailment Immunity Bead: computing first, then three cards that all have it and its attributes", async () => {
    const user = userEvent.setup();
    renderAt("/torments/iv");
    fireEvent.click(lockIv());
    expect(screen.getByText("Computing the best builds…")).toHaveAttribute("role", "status");
    expect(screen.queryByRole("list", { name: "Best builds" })).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("list", { name: "Best builds" })).toBeInTheDocument(), LIVE);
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
    const pickState = decode(hrefOf(cards[0]!)).state;
    const dps = formatDps(evaluate(pickState).main!.sustainedDps);
    await user.click(within(cards[0]!).getByRole("link", { name: "Open build #1 in the planner" }));
    const results = screen.getByRole("complementary", { name: "Results" });
    expect(within(results).getAllByText(dps).length).toBeGreaterThan(0);
    expect(screen.queryByRole("region", { name: "Warnings" })).not.toBeInTheDocument();
  }, 60000);

  it("types a weak spot key by key into the links, and two quick changes end with the latest one", async () => {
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
    await user.clear(field);
    await user.type(field, "55");
    await user.clear(field);
    await user.type(field, "70");
    await waitFor(() => {
      expect(screen.queryByText(/Computing/)).not.toBeInTheDocument();
      expect(cardsOf()).toHaveLength(3);
    }, LIVE);
    for (const card of cardsOf()) {
      expect(decode(hrefOf(card)).state.scenario.overrides).toEqual({ "A-WEAKSPOT": 0.7 });
    }
  }, 60000);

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
    renderAt("/torments/alpha");
    expect(screen.getByText("Choose 3 modifiers to compute the best builds.")).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Best builds" })).not.toBeInTheDocument();
    const textOf = (key: TormentModifierKey) => {
      for (const t of gameData.torments) {
        const m = t.modifiers.find((x) => x.key === key);
        if (m) return m.text;
      }
      return key;
    };
    await user.click(screen.getByRole("checkbox", { name: textOf("noAmmoDrops") }));
    await user.click(screen.getByRole("checkbox", { name: textOf("rangedDamageUp") }));
    expect(screen.getByText("Choose 3 modifiers to compute the best builds.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: textOf("healthUp") }));
    expect(screen.queryByText("Choose 3 modifiers to compute the best builds.")).not.toBeInTheDocument();
    expect(screen.getByText("Computing the best builds…")).toHaveAttribute("role", "status");
    await waitFor(() => expect(screen.getByRole("list", { name: "Best builds" })).toBeInTheDocument(), LIVE);
    expect(screen.getByText("Ranked by Main DPS and damage per full ammo together.")).toBeInTheDocument();
    const cards = cardsOf();
    expect(cards).toHaveLength(3);
    for (const card of cards) expect(within(card).getByText("Damage per full ammo")).toBeInTheDocument();
  }, 60000);

  it("says so when the best builds could not be computed", async () => {
    const user = userEvent.setup();
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    renderAt("/torments/iv", rejectingClient());
    await user.click(lockIv());
    expect(await screen.findByText("The best builds could not be computed.")).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Best builds" })).not.toBeInTheDocument();
    expect(spy).toHaveBeenCalled();
  });

  it("keeps the target and the weak spot when the Torment changes, and clears the locked beads", async () => {
    const user = userEvent.setup();
    renderAt("/torments/iv", pendingClient());
    await user.click(screen.getByRole("button", { name: "Boss" }));
    const field = screen.getByRole("spinbutton", { name: "Weak spot hits (%)" });
    await user.clear(field);
    await user.type(field, "70");
    await user.click(lockIv());
    expect(lockIv()).toBeChecked();
    await user.click(tormentLink("vii"));
    expect(screen.getByRole("button", { name: "Boss" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("spinbutton", { name: "Weak spot hits (%)" })).toHaveValue(70);
    expect(screen.queryByRole("checkbox", { name: "Lock Ailment Immunity Bead (from tips)" })).not.toBeInTheDocument();
    for (const name of ["Ammo Preservation Bead", "Ammo Reserves Bead I"]) {
      expect(screen.getByRole("checkbox", { name: `Lock ${name} (from tips)` })).not.toBeChecked();
    }
    await user.click(tormentLink("iv"));
    expect(lockIv()).not.toBeChecked();
  });
});

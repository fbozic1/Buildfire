import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HashRouter, MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppRoutes } from "../../../app/AppRoutes";
import { gameData, versionChanges } from "../../../data";
import { CURRENT_GAME_VERSION } from "../../../data/version";
import { buildAround, type BuilderProposal } from "../../optimizer/builder";
import { createInlineClient } from "../../optimizer/client";
import type { OptimizerRequest, OptimizerResult } from "../../optimizer/handle";
import type { OptimizerClient } from "../../optimizer/queue";
import { stateWith } from "../../optimizer/testStates";
import { formatDps } from "../format";
import { decodeLink, encodeLink } from "../link";
import type { PlannerState } from "../state";
import { OptimizerProvider } from "../../optimizer/OptimizerContext";
import { PlannerProvider, usePlanner } from "../PlannerContext";
import type { PlannerAction } from "../state";
import { BuilderButton } from "./BuilderButton";
import { BuilderProvider } from "./BuilderContext";
import { BuilderPanel } from "./BuilderPanel";
import { proposalView } from "./proposalView";

const BUILD = { name: "Build the rest around these weapons" };
const OPTS = { version: CURRENT_GAME_VERSION, changes: versionChanges };

/** The owner's example (plan task 3): Midas + Cricket, Gnosis V, so the builder has Prophecy slots to fill. */
const ownersState = stateWith({
  main: ["midas", 3], backup: ["cricket", 3], demonic: "vulture", lightSpell: ["fireballs", 3],
  beads: ["bead-of-cain", "blessed-aim-bead-i"], attributes: { Faith: 15 }, gnosis: 5,
});
const ownersLink = `/b/${encodeLink(ownersState, CURRENT_GAME_VERSION)}`;

type Build = Extract<OptimizerRequest, { kind: "build" }>;
/** A client whose every "build" request waits for the test to answer or reject it by hand, in any order. */
const manualClient = () => {
  const requests: Build[] = [];
  const settle: { resolve: (r: OptimizerResult | null) => void; reject: (e: Error) => void }[] = [];
  const client: OptimizerClient = {
    request: (request) => new Promise((resolve, reject) => {
      if (request.kind !== "build") return resolve(null);
      requests.push(request);
      settle.push({ resolve, reject });
    }),
    dispose: () => {},
  };
  return {
    client,
    requests,
    resolve: (i: number, result: OptimizerResult | null) => act(async () => { settle[i]?.resolve(result); }),
    reject: (i: number) => act(async () => { settle[i]?.reject(new Error("boom")); }),
  };
};
const aProposalFor = (request: Build): BuilderProposal => {
  const proposal = buildAround(request.state, gameData, { style: request.style });
  if (proposal === null) throw new Error("no proposal");
  return proposal;
};
const answer = (proposal: BuilderProposal): OptimizerResult => ({ kind: "build", proposal });

const renderPlanner = (path: string, client: OptimizerClient = createInlineClient(gameData)) =>
  render(<MemoryRouter initialEntries={[path]}><AppRoutes optimizerClient={client} /></MemoryRouter>);
const panel = () => screen.queryByRole("region", { name: /^Builder/ });
const results = () => screen.getByRole("complementary", { name: "Results" });

afterEach(() => vi.restoreAllMocks());

describe("the builder in the planner", () => {
  it("disables the button without a Main weapon and says why", () => {
    renderPlanner("/planner");
    const button = screen.getByRole("button", BUILD);
    expect(button).toBeDisabled();
    expect(button).toHaveAccessibleDescription("Choose a Main weapon first.");
  });

  it("explains the button when it is enabled", () => {
    renderPlanner(ownersLink);
    expect(screen.getByRole("button", BUILD)).toHaveAccessibleDescription(
      "Picks spells, items, beads and Prophecies for your attributes and Gnosis.",
    );
  });

  it("says Computing the build… while the builder works", async () => {
    const client = manualClient();
    const user = userEvent.setup();
    renderPlanner(ownersLink, client.client);
    expect(screen.queryByText("Computing the build…")).toBeNull();
    await user.click(screen.getByRole("button", BUILD));
    expect(screen.getByText("Computing the build…")).toHaveAttribute("role", "status");
    expect(screen.getByRole("button", BUILD)).toBeDisabled();
    expect(client.requests).toHaveLength(1);
    expect(client.requests[0]?.state).toEqual(ownersState);
  });

  it("shows the proposal and moves focus to its title", async () => {
    const user = userEvent.setup();
    renderPlanner(ownersLink);
    await user.click(screen.getByRole("button", BUILD));
    const region = await screen.findByRole("region", { name: "Builder · Midas + Cricket" }, { timeout: 15000 });
    const heading = within(region).getByRole("heading", { level: 2, name: "Builder · Midas + Cricket" });
    expect(heading).toHaveFocus();
    expect(heading).toHaveClass("label");

    const proposal = buildAround(ownersState, gameData)!;
    const view = proposalView(ownersState, proposal, gameData);
    expect(within(region).getByText(formatDps(view.mainAfter))).toHaveClass("num");
    const rows = [...region.querySelectorAll("dl > div")].map((row) => [
      row.querySelector("dt")?.textContent, row.querySelector("dd")?.textContent,
    ]);
    expect(rows).toEqual(view.rows.map((row) => [row.label, row.text]));
    expect(view.kind).toBe("change");
    expect(within(region).getByText((_, el) => el?.tagName === "P" && el.textContent === view.summary)).toBeInTheDocument();
    const note = within(region).getByText(/New weapons, spells and items at Mysterium III.$/);
    expect(note).toHaveTextContent(view.kept ? `${view.kept} New weapons` : "New weapons");
    expect(within(region).getByRole("button", { name: "Apply" })).toBeInTheDocument();
    expect(within(region).getByRole("button", { name: "Cancel" })).toBeInTheDocument();
  }, 20000);

  it("puts the new Main DPS and the summary on one line, as in mockup A", async () => {
    const user = userEvent.setup();
    renderPlanner(ownersLink);
    await user.click(screen.getByRole("button", BUILD));
    const region = await screen.findByRole("region", { name: "Builder · Midas + Cricket" }, { timeout: 15000 });
    const view = proposalView(ownersState, buildAround(ownersState, gameData)!, gameData);
    const summary = within(region).getByText(/^Main DPS, now /);
    expect(summary.parentElement).not.toBe(region);
    expect(summary.parentElement).toContainElement(within(region).getByText(formatDps(view.mainAfter)));
  }, 20000);

  it("sets the new item of a row apart", async () => {
    const user = userEvent.setup();
    renderPlanner(ownersLink);
    await user.click(screen.getByRole("button", BUILD));
    const region = await screen.findByRole("region", { name: "Builder · Midas + Cricket" }, { timeout: 15000 });
    const view = proposalView(ownersState, buildAround(ownersState, gameData)!, gameData);
    const rows = [...region.querySelectorAll("dl > div")];
    const arrowRows = view.rows.map((row, i) => [row, rows[i]] as const).filter(([row]) => row.text.includes(" → "));
    expect(arrowRows.length).toBeGreaterThan(0);
    for (const [row, element] of arrowRows) {
      const to = element?.querySelector("dd > span");
      expect(to?.textContent).toBe(row.text.slice(row.text.indexOf(" → ") + 3));
    }
    const added = view.rows.findIndex((row) => row.text.startsWith("+ "));
    expect(added).toBeGreaterThanOrEqual(0);
    expect(rows[added]?.querySelector("dd > span")?.textContent).toBe(view.rows[added]?.text);
  }, 20000);

  it("applies the proposal: the planner shows its numbers and Back returns the build before it", async () => {
    window.history.pushState(null, "", "#/math");
    window.history.pushState(null, "", `#${ownersLink}`);
    const user = userEvent.setup();
    render(<HashRouter><AppRoutes optimizerClient={createInlineClient(gameData)} /></HashRouter>);
    await user.click(screen.getByRole("button", BUILD));
    await screen.findByRole("region", { name: "Builder · Midas + Cricket" }, { timeout: 15000 });

    const proposal = buildAround(ownersState, gameData)!;
    const view = proposalView(ownersState, proposal, gameData);
    expect(proposal.state.build.prophecies.length).toBeGreaterThan(ownersState.build.prophecies.length);
    await user.click(screen.getByRole("button", { name: "Apply" }));

    expect(panel()).toBeNull();
    expect(screen.getByRole("button", BUILD)).toHaveFocus();
    const main = within(results()).getByRole("region", { name: "Main weapon" });
    const shown = within(main).getAllByText(formatDps(view.mainAfter)).filter((el) => !el.closest("[data-testid='mobile-dps-bar']"));
    expect(shown).toHaveLength(1);
    expect(shown[0]).toHaveClass("num");
    await waitFor(() => expect(window.location.hash).toBe(`#/b/${encodeLink(proposal.state, CURRENT_GAME_VERSION)}`));
    expect(decodeLink(window.location.hash.slice("#/b/".length), gameData, OPTS).state).toEqual(proposal.state);

    await act(async () => {
      window.history.back();
      await new Promise((resolve) => { setTimeout(resolve, 0); });
    });
    expect(window.location.hash).toBe(`#${ownersLink}`);
    expect(decodeLink(window.location.hash.slice("#/b/".length), gameData, OPTS).state).toEqual(ownersState);
    expect(screen.getByRole("button", { name: "Main: Midas" })).toBeInTheDocument();
    expect(within(results()).getByRole("region", { name: "Main weapon" }))
      .not.toHaveTextContent(formatDps(view.mainAfter));
  }, 30000);

  it("closes the proposal when the build changes", async () => {
    const client = manualClient();
    const user = userEvent.setup();
    renderPlanner(ownersLink, client.client);
    await user.click(screen.getByRole("button", BUILD));
    await user.click(screen.getByRole("button", { name: "Boss" }));
    await client.resolve(0, answer(aProposalFor(client.requests[0]!)));
    await waitFor(() => expect(panel()).toBeNull());
    expect(screen.getByRole("button", BUILD)).toBeEnabled();
  });

  it("never shows a proposal asked for an older state", async () => {
    const client = manualClient();
    const user = userEvent.setup();
    renderPlanner(ownersLink, client.client);
    await user.click(screen.getByRole("button", BUILD));
    await user.click(screen.getByRole("button", { name: "Boss" }));
    await user.click(screen.getByRole("button", BUILD));
    expect(client.requests).toHaveLength(2);
    expect(client.requests[1]?.state.scenario.target).toBe("boss");
    const older = aProposalFor(client.requests[0]!);
    const newer = aProposalFor(client.requests[1]!);
    await client.resolve(1, answer(newer));
    await screen.findByRole("region", { name: "Builder · Midas + Cricket" });
    const shown = within(panel()!).getByText(formatDps(proposalView(client.requests[1]!.state, newer, gameData).mainAfter));
    await client.resolve(0, answer(older));
    expect(shown).toBeInTheDocument();
    expect(panel()).not.toBeNull();
    expect(within(panel()!).getByText(formatDps(proposalView(client.requests[1]!.state, newer, gameData).mainAfter))).toBeInTheDocument();
  });

  it("closes an open proposal on a change and never shows an old answer while a new one computes", async () => {
    const client = manualClient();
    const user = userEvent.setup();
    renderPlanner(ownersLink, client.client);
    await user.click(screen.getByRole("button", BUILD));
    await client.resolve(0, answer(aProposalFor(client.requests[0]!)));
    expect(await screen.findByRole("region", { name: /^Builder ·/ })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Boss" }));
    expect(panel()).toBeNull();
    // Back to the build the proposal was asked for: it stays closed, although its answer is still known.
    await user.click(screen.getByRole("button", { name: "Crowd" }));
    expect(panel()).toBeNull();

    await user.click(screen.getByRole("button", { name: "Boss" }));
    await user.click(screen.getByRole("button", BUILD));
    expect(client.requests).toHaveLength(2);
    expect(panel()).toBeNull();
    expect(screen.queryByRole("button", { name: "Apply" })).toBeNull();
    expect(screen.getByText("Computing the build…")).toHaveAttribute("role", "status");
  });

  it("offers only the Prophecies when the gear is already the best", async () => {
    const client = manualClient();
    const user = userEvent.setup();
    renderPlanner(ownersLink, client.client);
    await user.click(screen.getByRole("button", BUILD));
    const real = aProposalFor(client.requests[0]!);
    const state: PlannerState = {
      ...ownersState, build: { ...ownersState.build, prophecies: real.state.build.prophecies },
    };
    await client.resolve(0, answer({ state, prophecies: real.prophecies, notes: [], placedStyleBeads: [] }));
    const region = await screen.findByRole("region", { name: /^Builder ·/ });
    expect(within(region).getByText("Your spells, items and beads are already the best for these weapons.")).toBeInTheDocument();
    // A row for each Prophecy (design 6.8).
    const view = proposalView(ownersState, { state, prophecies: real.prophecies, notes: [], placedStyleBeads: [] }, gameData);
    const rows = [...region.querySelectorAll("dl > div")].map((row) => [
      row.querySelector("dt")?.textContent, row.querySelector("dd")?.textContent,
    ]);
    expect(real.prophecies.length).toBeGreaterThan(0);
    expect(rows.map(([label]) => label)).toEqual(real.prophecies.map((p) => p.name));
    expect(rows).toEqual(view.rows.map((row) => [row.label, row.text]));
    // No big number and no summary line (design 6.8).
    expect(region.querySelector("p.num")).toBeNull();
    expect(within(region).queryByText(formatDps(view.mainAfter))).toBeNull();
    expect(within(region).queryByText(/^Main DPS, now/)).toBeNull();
    expect(within(region).getByRole("button", { name: "Apply" })).toBeInTheDocument();
    expect(within(region).getByRole("button", { name: "Cancel" })).toBeInTheDocument();
  });

  it("says the build is already the best; Close returns focus to the button", async () => {
    const client = manualClient();
    const user = userEvent.setup();
    renderPlanner(ownersLink, client.client);
    await user.click(screen.getByRole("button", BUILD));
    await client.resolve(0, answer({ state: ownersState, prophecies: [], notes: [], placedStyleBeads: [] }));
    const region = await screen.findByRole("region", { name: /^Builder ·/ });
    expect(within(region).getByRole("heading", { level: 2 })).toHaveFocus();
    expect(within(region).getByText("Your build is already the best the builder finds for these weapons.")).toBeInTheDocument();
    expect(within(region).queryByRole("button", { name: "Apply" })).toBeNull();
    await user.click(within(region).getByRole("button", { name: "Close" }));
    expect(panel()).toBeNull();
    expect(screen.getByRole("button", BUILD)).toHaveFocus();
  });

  it("says when the build could not be computed", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const client = manualClient();
    const user = userEvent.setup();
    renderPlanner(ownersLink, client.client);
    await user.click(screen.getByRole("button", BUILD));
    await client.reject(0);
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("The build could not be computed.");
    expect(within(alert.closest("section")!).getByRole("heading", { level: 2 })).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("button", BUILD)).toHaveFocus();
  });

  it("computes the build again after Try again", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const client = manualClient();
    const user = userEvent.setup();
    renderPlanner(ownersLink, client.client);
    await user.click(screen.getByRole("button", BUILD));
    await client.reject(0);
    const alert = await screen.findByRole("alert");
    const names = within(alert.closest("section")!).getAllByRole("button").map((b) => b.textContent);
    expect(names).toEqual(["Try again", "Close"]);
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(client.requests).toHaveLength(2);
    expect(screen.queryByRole("alert")).toBeNull();
    // Try again leaves the page as the build is computed again: the panel stays and holds focus meanwhile.
    expect(panel()).toHaveFocus();
    await client.resolve(1, answer(aProposalFor(client.requests[1]!)));
    expect(await screen.findByRole("button", { name: "Apply" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(within(panel()!).getByRole("heading", { level: 2 })).toHaveFocus();
  });

  it("Cancel closes and keeps the build", async () => {
    const client = manualClient();
    const user = userEvent.setup();
    renderPlanner(ownersLink, client.client);
    await user.click(screen.getByRole("button", BUILD));
    await client.resolve(0, answer(aProposalFor(client.requests[0]!)));
    await user.click(await screen.findByRole("button", { name: "Cancel" }));
    expect(panel()).toBeNull();
    expect(screen.getByRole("button", BUILD)).toHaveFocus();
    expect(screen.getByRole("button", { name: "Main: Midas" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Backup: Cricket" })).toBeInTheDocument();
    // Nothing the proposal holds was applied.
    expect(screen.getByRole("button", { name: "Light spell: Fireballs" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Heavy spell: empty" })).toBeInTheDocument();
  });
});

describe("the builder's style", () => {
  const style = () => screen.getByRole("radiogroup", { name: "Style" });
  it("starts on Any, and the switch sits above the button", () => {
    renderPlanner(ownersLink);
    const labels = within(style()).getAllByRole("radio").map((r) => r.closest("label")?.textContent);
    expect(labels).toEqual(["Any", "Long range", "Close range", "Hit and run"]);
    expect(within(style()).getByRole("radio", { name: "Any" })).toBeChecked();
    expect(style().compareDocumentPosition(screen.getByRole("button", BUILD))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("asks for the chosen style and shows its line in the proposal", async () => {
    const client = manualClient();
    const user = userEvent.setup();
    renderPlanner(ownersLink, client.client);
    await user.click(within(style()).getByRole("radio", { name: "Hit and run" }));
    await user.click(screen.getByRole("button", BUILD));
    expect(client.requests[0]?.style).toBe("hitAndRun");
    await client.resolve(0, answer(aProposalFor(client.requests[0]!)));
    const region = await screen.findByRole("region", { name: /^Builder ·/ });
    const line = [...region.querySelectorAll("dl > div")].find((row) => row.querySelector("dt")?.textContent === "Style");
    expect(line?.querySelector("dd")?.textContent?.startsWith("Hit and run \u00B7 12\u00A0m")).toBe(true);
  });

  it("closes an open proposal when the style changes", async () => {
    const client = manualClient();
    const user = userEvent.setup();
    renderPlanner(ownersLink, client.client);
    await user.click(screen.getByRole("button", BUILD));
    await client.resolve(0, answer(aProposalFor(client.requests[0]!)));
    await screen.findByRole("region", { name: /^Builder ·/ });
    await user.click(within(style()).getByRole("radio", { name: "Close range" }));
    expect(panel()).toBeNull();
  });

  it("still shows the style's rows and notes when the build is already the best (I2)", async () => {
    // Oracle with attributes 0 and Hit and run: Apply the proposal, then build again with the same style.
    const oracle = stateWith({ main: ["oracle", 3], gnosis: 5 });
    const client = manualClient();
    const user = userEvent.setup();
    renderPlanner(`/b/${encodeLink(oracle, CURRENT_GAME_VERSION)}`, client.client);
    await user.click(within(style()).getByRole("radio", { name: "Hit and run" }));
    await user.click(screen.getByRole("button", BUILD));
    await client.resolve(0, answer(aProposalFor(client.requests[0]!)));
    await user.click(await screen.findByRole("button", { name: "Apply" }));
    await user.click(screen.getByRole("button", BUILD));
    expect(client.requests[1]?.style).toBe("hitAndRun");
    const again = aProposalFor(client.requests[1]!);
    const view = proposalView(client.requests[1]!.state, again, gameData, "hitAndRun");
    expect(view.kind).toBe("best");
    await client.resolve(1, answer(again));

    const region = await screen.findByRole("region", { name: /^Builder ·/ });
    expect(within(region).getByText("Your build is already the best the builder finds for these weapons.")).toBeInTheDocument();
    const rows = [...region.querySelectorAll("dl > div")].map((row) => [
      row.querySelector("dt")?.textContent, row.querySelector("dd")?.textContent,
    ]);
    expect(rows.filter(([label]) => label === "Note").map(([, text]) => text)).toEqual([
      "Long Range Bead needs Blood 20 and Arsenal 40.", "Dash Stamina Bead needs Flesh 20 and Blood 30.",
    ]);
    expect(rows.map(([label]) => label)).toEqual(["Style", "Note", "Note", "Main stamina"]);
    expect(rows).toEqual(view.styleRows.map((row) => [row.label, row.text]));
    expect(within(region).getByRole("button", { name: "Close" })).toBeInTheDocument();
    expect(within(region).queryByRole("button", { name: "Apply" })).toBeNull();

    // With Any the same view shows no rows, as before.
    await user.click(within(region).getByRole("button", { name: "Close" }));
    await user.click(within(style()).getByRole("radio", { name: "Any" }));
    await user.click(screen.getByRole("button", BUILD));
    await client.resolve(2, answer({ state: client.requests[2]!.state, prophecies: [], notes: [], placedStyleBeads: [] }));
    const plain = await screen.findByRole("region", { name: /^Builder ·/ });
    expect(within(plain).getByText("Your build is already the best the builder finds for these weapons.")).toBeInTheDocument();
    expect(plain.querySelector("dl")).toBeNull();
  }, 30_000);
});

describe("focus when a change closes the proposal", () => {
  it("returns focus to the builder button when a change closes an open proposal", async () => {
    const client = manualClient();
    let dispatch!: (action: PlannerAction) => void;
    function Probe() {
      dispatch = usePlanner().dispatch;
      return null;
    }
    const user = userEvent.setup();
    render(
      <OptimizerProvider client={client.client}>
        <PlannerProvider>
          <BuilderProvider apply={() => {}}>
            <Probe />
            <BuilderButton />
            <BuilderPanel />
          </BuilderProvider>
        </PlannerProvider>
      </OptimizerProvider>,
    );
    act(() => dispatch({ type: "pick", slot: { kind: "weapon", role: "main" }, slug: "midas" }));
    await user.click(screen.getByRole("button", BUILD));
    await client.resolve(0, answer(aProposalFor(client.requests[0]!)));
    const heading = within(await screen.findByRole("region", { name: /^Builder/ })).getByRole("heading", { level: 2 });
    expect(heading).toHaveFocus();

    act(() => dispatch({ type: "setTarget", target: "boss" }));
    expect(panel()).toBeNull();
    expect(screen.getByRole("button", BUILD)).toHaveFocus();
  });

  it("leaves focus alone when a change closes the proposal while focus is elsewhere", async () => {
    const client = manualClient();
    const user = userEvent.setup();
    renderPlanner(ownersLink, client.client);
    await user.click(screen.getByRole("button", BUILD));
    await client.resolve(0, answer(aProposalFor(client.requests[0]!)));
    await screen.findByRole("region", { name: /^Builder ·/ });
    await user.click(screen.getByRole("button", { name: "Boss" }));
    expect(panel()).toBeNull();
    expect(screen.getByRole("button", { name: "Boss" })).toHaveFocus();
  });
});

import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppRoutes } from "../../../app/AppRoutes";
import { gameData } from "../../../data";
import { CURRENT_GAME_VERSION } from "../../../data/version";
import { evaluateBuild } from "../../../engine";
import { stateWith } from "../../optimizer/testStates";
import type { OptimizerClient } from "../../optimizer/queue";
import { installIntersectionObserver } from "../../../test/intersectionObserver";
import { formatDps } from "../format";
import { encodeLink } from "../link";
import type { PlannerState } from "../state";

const at = (s: PlannerState) => `/b/${encodeLink(s, CURRENT_GAME_VERSION)}`;
/** A client whose requests never answer. */
const pendingClient = (): OptimizerClient => ({ request: () => new Promise(() => {}), dispose: () => {} });
const s = stateWith({ main: ["midas", 3] });

const renderAt = (path: string) =>
  render(<MemoryRouter initialEntries={[path]}><AppRoutes optimizerClient={pendingClient()} /></MemoryRouter>);

describe("mobile Main DPS bar", () => {
  let io: ReturnType<typeof installIntersectionObserver> | null = null;
  beforeEach(() => { io = installIntersectionObserver(); });
  afterEach(() => { io?.restore(); io = null; });

  it("shows the Main DPS and its target while the number is below the screen", () => {
    renderAt(at(s));
    act(() => io!.trigger({ isIntersecting: false, top: 2000 }));
    const bar = screen.getByTestId("mobile-dps-bar");
    expect(bar).toBeVisible();
    expect(within(bar).getByText("Main DPS · Crowd")).toBeInTheDocument();
    const main = evaluateBuild(s.build, s.scenario, gameData).main!;
    expect(within(bar).getByText(formatDps(main.sustainedDps))).toBeInTheDocument();
  });

  it("hides while the number is on the screen or above it", () => {
    renderAt(at(s));
    act(() => io!.trigger({ isIntersecting: false, top: 2000 }));
    expect(screen.getByTestId("mobile-dps-bar")).toBeVisible();
    act(() => io!.trigger({ isIntersecting: true, top: 300 }));
    expect(screen.getByTestId("mobile-dps-bar")).not.toBeVisible();
    act(() => io!.trigger({ isIntersecting: false, top: 2000 }));
    expect(screen.getByTestId("mobile-dps-bar")).toBeVisible();
    act(() => io!.trigger({ isIntersecting: false, top: -50 }));
    expect(screen.getByTestId("mobile-dps-bar")).not.toBeVisible();
  });

  it("counts the screen and everything above it as one state, so a jump past the screen in one frame still updates", () => {
    renderAt(at(s));
    // A real observer calls back only when isIntersecting changes. Its root reaches far above the screen, so a jump
    // from below the screen to above it, or back, changes isIntersecting; the root's bottom is still the screen's.
    expect(io!.options.map((o) => o?.rootMargin)).toEqual(["100000px 0px 0px 0px"]);
    act(() => io!.trigger({ isIntersecting: false, top: 2000 }));
    expect(screen.getByTestId("mobile-dps-bar")).toBeVisible();
    act(() => io!.trigger({ isIntersecting: true, top: -3000 }));
    expect(screen.getByTestId("mobile-dps-bar")).not.toBeVisible();
  });

  it("is not there without a Main weapon", () => {
    renderAt("/planner");
    expect(screen.queryByTestId("mobile-dps-bar")).toBeNull();
  });

  it("stays hidden where IntersectionObserver does not exist", () => {
    io!.restore();
    io = null;
    renderAt(at(s));
    expect(screen.getByTestId("mobile-dps-bar")).not.toBeVisible();
  });

  it("moves focus to the results with its button", async () => {
    const user = userEvent.setup();
    renderAt(at(s));
    act(() => io!.trigger({ isIntersecting: false, top: 2000 }));
    await user.click(within(screen.getByTestId("mobile-dps-bar")).getByRole("button", { name: "Results" }));
    expect(screen.getByRole("complementary", { name: "Results" })).toHaveFocus();
  });
});

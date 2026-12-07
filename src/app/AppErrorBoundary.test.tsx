import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { HashRouter, MemoryRouter, useLocation, useNavigate } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CURRENT_GAME_VERSION } from "../data/version";
import type * as Engine from "../engine";
import type { OptimizerClient } from "../features/optimizer/queue";
import { stateWith } from "../features/optimizer/testStates";
import { encodeLink } from "../features/planner/link";
import { AppErrorBoundary } from "./AppErrorBoundary";
import { AppRoutes } from "./AppRoutes";

// The engine fails for one build only: the one with Faith 77. PlannerProvider evaluates the build above the route's
// boundary, so only the app's boundary can catch this.
vi.mock("../engine", async (importOriginal) => {
  const engine = await importOriginal<typeof Engine>();
  return {
    ...engine,
    evaluateBuild: (...args: Parameters<typeof engine.evaluateBuild>) => {
      if (args[0].attributes.Faith === 77) throw new Error("engine broke");
      return engine.evaluateBuild(...args);
    },
  };
});

/** A client whose requests never answer. */
const pendingClient = (): OptimizerClient => ({ request: () => new Promise(() => {}), dispose: () => {} });
/** The link of the build the engine fails on. */
const BROKEN = `/b/${encodeLink(stateWith({ main: ["midas", 3], attributes: { Faith: 77 } }), CURRENT_GAME_VERSION)}`;

function Counter() {
  const [count, setCount] = useState(0);
  return <button type="button" onClick={() => setCount((c) => c + 1)}>Count {count}</button>;
}
/** Rewrites the address with a replace navigation to another path, as the planner does after each change. */
function AddressWriter() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return (
    <button type="button" onClick={() => navigate(pathname === "/b/one" ? "/b/two" : "/b/one", { replace: true })}>
      Write the address
    </button>
  );
}

afterEach(() => vi.restoreAllMocks());

describe("the app's error boundary", () => {
  it("shows a message in place of the app when the engine fails on a pasted link, and its link opens an empty planner", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const user = userEvent.setup();
    // Pasted into the address bar: the browser's own entry, with no router state.
    window.history.pushState(null, "", `#${BROKEN}`);
    render(<HashRouter><AppRoutes optimizerClient={pendingClient()} /></HashRouter>);
    expect(screen.getByRole("heading", { level: 1, name: "Something went wrong" })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("This page hit an unexpected error.");
    expect(error).toHaveBeenCalledWith("Page failed:", expect.objectContaining({ message: "engine broke" }));
    const back = screen.getByRole("link", { name: "Back to planner" });
    expect(back).toHaveAttribute("href", "#/planner");
    await user.click(back);
    expect(await screen.findByRole("button", { name: "Main: empty" })).toBeInTheDocument();
    expect(window.location.hash).toBe("#/planner");
    expect(screen.queryByRole("heading", { name: "Something went wrong" })).not.toBeInTheDocument();
  });

  it("keeps a healthy app's state when the address is rewritten to another path", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/planner"]}>
        <AppErrorBoundary>
          <AddressWriter />
          <Counter />
        </AppErrorBoundary>
      </MemoryRouter>,
    );
    await user.click(screen.getByRole("button", { name: "Count 0" }));
    await user.click(screen.getByRole("button", { name: "Write the address" }));
    await user.click(screen.getByRole("button", { name: "Write the address" }));
    expect(screen.getByRole("button", { name: "Count 1" })).toBeInTheDocument();
  });
});

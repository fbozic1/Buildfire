import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { HashRouter, MemoryRouter, Route, Routes, useLocation, useNavigate } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CURRENT_GAME_VERSION } from "../../data/version";
import { stateWith } from "../optimizer/testStates";
import { encodeLink } from "./link";
import { PlannerProvider, usePlanner } from "./PlannerContext";
import type { PlannerAction, PlannerState } from "./state";
import { useLinkSync } from "./useLinkSync";

/** The build the planner shows and the build Apply loads. */
const A = stateWith({ main: ["midas", 3] });
const B = stateWith({ main: ["oracle", 3] });
const at = (s: PlannerState) => `/b/${encodeLink(s, CURRENT_GAME_VERSION)}`;

/** The current path. */
function LocationProbe() {
  const { pathname } = useLocation();
  return <output data-testid="path">{pathname}</output>;
}

/** The planner's link sync, with Apply of `applied`, an ordinary change, Start over and Back as buttons. */
function Harness({ applied }: { applied: PlannerState }) {
  const { startOver, applyBuild } = useLinkSync();
  const { state, dispatch, notes } = usePlanner();
  const navigate = useNavigate();
  return (
    <>
      <button type="button" onClick={() => applyBuild(applied)}>apply</button>
      <button type="button" onClick={() => dispatch({ type: "setAttribute", attribute: "Faith", value: 20 })}>
        faith
      </button>
      <button type="button" onClick={startOver}>start over</button>
      <button type="button" onClick={() => navigate(-1)}>back</button>
      <output data-testid="main">{state.build.weapons.main?.slug}</output>
      <output data-testid="notes">{notes.length}</output>
    </>
  );
}

/** The harness on the planner's routes, opened at `path`; Apply loads `applied`. */
function renderHarness(path: string, applied: PlannerState, { strict = false } = {}) {
  const app = (
    <MemoryRouter initialEntries={[path]}>
      <PlannerProvider>
        <Routes>
          <Route path="/planner" element={<Harness applied={applied} />} />
          <Route path="/b/:payload" element={<Harness applied={applied} />} />
        </Routes>
      </PlannerProvider>
      <LocationProbe />
    </MemoryRouter>
  );
  return render(strict ? <StrictMode>{app}</StrictMode> : app);
}

/** The harness in the browser's own history at /planner, with `probe` inside the planner's provider. */
function renderInBrowserAtPlanner(probe: ReactNode) {
  window.history.pushState(null, "", "#/planner");
  return render(
    <HashRouter>
      <PlannerProvider>
        {probe}
        <Routes>
          <Route path="/planner" element={<Harness applied={B} />} />
          <Route path="/b/:payload" element={<Harness applied={B} />} />
        </Routes>
      </PlannerProvider>
      <LocationProbe />
    </HashRouter>,
  );
}

describe("useLinkSync", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("writes an applied build as a new history entry, so Back returns the build before it", async () => {
    const user = userEvent.setup();
    renderHarness(at(A), B);
    await user.click(screen.getByRole("button", { name: "apply" }));
    await waitFor(() => expect(screen.getByTestId("path")).toHaveTextContent(at(B)));
    await user.click(screen.getByRole("button", { name: "back" }));
    await waitFor(() => expect(screen.getByTestId("path")).toHaveTextContent(at(A)));
    expect(screen.getByTestId("main")).toHaveTextContent("midas");
  });

  it("still replaces the address for an ordinary change after Apply", async () => {
    const user = userEvent.setup();
    renderHarness(at(A), B);
    await user.click(screen.getByRole("button", { name: "apply" }));
    await user.click(screen.getByRole("button", { name: "faith" }));
    await waitFor(() => expect(screen.getByTestId("path")).not.toHaveTextContent(at(B)));
    await user.click(screen.getByRole("button", { name: "back" }));
    await waitFor(() => expect(screen.getByTestId("path")).toHaveTextContent(at(A)));
  });

  it("keeps Start over's push", async () => {
    const user = userEvent.setup();
    renderHarness(at(A), B);
    await user.click(screen.getByRole("button", { name: "start over" }));
    await waitFor(() => expect(screen.getByTestId("path")).toHaveTextContent("/planner"));
    await user.click(screen.getByRole("button", { name: "back" }));
    await waitFor(() => expect(screen.getByTestId("path")).toHaveTextContent(at(A)));
  });

  it("writes a change that waits for the window first, then the applied build at once", async () => {
    vi.useFakeTimers();
    // Testing Library ends each userEvent call on a setTimeout(0) that it advances only for Jest's fake timers.
    vi.stubGlobal("jest", { advanceTimersByTime: (ms: number) => vi.advanceTimersByTime(ms) });
    const user = userEvent.setup({ advanceTimers: (ms) => { vi.advanceTimersByTime(ms); } });
    renderHarness(at(A), B);
    // Start over's write opens a write window, so the change after it waits for the window's end.
    await user.click(screen.getByRole("button", { name: "start over" }));
    await user.click(screen.getByRole("button", { name: "faith" }));
    expect(screen.getByTestId("path")).toHaveTextContent("/planner");
    await user.click(screen.getByRole("button", { name: "apply" }));
    expect(screen.getByTestId("path")).toHaveTextContent(at(B));
    // The end of the window never writes over the applied build.
    act(() => { vi.advanceTimersByTime(200); });
    expect(screen.getByTestId("path")).toHaveTextContent(at(B));
    // The waiting change went out before Apply's push, as a replace: Back brings back the latest build.
    await user.click(screen.getByRole("button", { name: "back" }));
    expect(screen.getByTestId("path")).toHaveTextContent(at(stateWith({ attributes: { Faith: 20 } })));
  });

  it("writes an applied build as one history entry under StrictMode, which runs each effect twice", async () => {
    const user = userEvent.setup();
    renderHarness(at(A), B, { strict: true });
    await user.click(screen.getByRole("button", { name: "apply" }));
    await waitFor(() => expect(screen.getByTestId("path")).toHaveTextContent(at(B)));
    await user.click(screen.getByRole("button", { name: "back" }));
    await waitFor(() => expect(screen.getByTestId("path")).toHaveTextContent(at(A)));
    expect(screen.getByTestId("main")).toHaveTextContent("midas");
  });

  it("clears the notes of the link an applied build replaces", async () => {
    const user = userEvent.setup();
    renderHarness("/b/%25%25%25", B);
    expect(screen.getByTestId("notes")).toHaveTextContent("1");
    await user.click(screen.getByRole("button", { name: "apply" }));
    await waitFor(() => expect(screen.getByTestId("path")).toHaveTextContent(at(B)));
    expect(screen.getByTestId("notes")).toHaveTextContent("0");
  });

  // Ruling F-l's rare case: the router shows the hook's own write only after the browser has moved to another address.
  // Each change goes through flushSync, so it renders and writes before the router's transition lands.
  it("drops a waiting write when the router shows the hook's own write after the browser has moved on", () => {
    vi.useFakeTimers();
    let dispatch!: (action: PlannerAction) => void;
    // Hands the test the planner's dispatch: a change inside flushSync, where userEvent cannot run, renders at once.
    function Probe() {
      dispatch = usePlanner().dispatch;
      return null;
    }
    renderInBrowserAtPlanner(<Probe />);
    const faith = (value: number) => {
      flushSync(() => { dispatch({ type: "setAttribute", attribute: "Faith", value }); });
    };
    const written = at(stateWith({ attributes: { Faith: 1 } }));
    act(() => {
      // Faith 1 is written at once and opens a write window; Faith 2 waits for the window's end.
      faith(1);
      faith(2);
      expect(window.location.hash).toBe(`#${written}`);
      expect(screen.getByTestId("path")).toHaveTextContent("/planner");
      // The browser moves on, as after Back or a pasted link, before the router has shown the write.
      window.history.pushState(null, "", "#/library/weapons");
    });
    // The router now shows its echo of the write: the address the hook knows is still its own write's.
    expect(screen.getByTestId("path")).toHaveTextContent(written);
    act(() => { vi.advanceTimersByTime(200); });
    expect(window.location.hash).toBe("#/library/weapons");
  });
});

import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CURRENT_GAME_VERSION } from "../../data/version";
import { stateWith } from "../optimizer/testStates";
import { encodeLink } from "./link";
import { PlannerProvider, usePlanner } from "./PlannerContext";
import type { PlannerState } from "./state";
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

  it("writes an applied build at once, in place of a write that waits for the window", async () => {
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
    // The waiting write is dropped: the end of the window never writes over the applied build.
    act(() => { vi.advanceTimersByTime(200); });
    expect(screen.getByTestId("path")).toHaveTextContent(at(B));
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
});

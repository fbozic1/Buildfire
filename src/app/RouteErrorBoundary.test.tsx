import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OptimizerProvider } from "../features/optimizer/OptimizerContext";
import { PlannerProvider, usePlanner } from "../features/planner/PlannerContext";
import { RouteErrorBoundary } from "./RouteErrorBoundary";

function Thrower(): never {
  throw new Error("page broke");
}
function MainProbe() {
  const { state, dispatch } = usePlanner();
  return (
    <>
      <p data-testid="main">{state.build.weapons.main?.slug ?? "none"}</p>
      <button type="button" onClick={() => dispatch({ type: "pick", slot: { kind: "weapon", role: "main" }, slug: "midas" })}>
        Pick Midas
      </button>
    </>
  );
}
function Counter() {
  const [count, setCount] = useState(0);
  return <button type="button" onClick={() => setCount((c) => c + 1)}>Count {count}</button>;
}
function Navigator() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return (
    <>
      <button type="button" onClick={() => navigate(pathname, { replace: true })}>Replace the address</button>
      <button type="button" onClick={() => navigate("/boom")}>Go to boom</button>
      <button type="button" onClick={() => navigate("/library")}>Go to library</button>
    </>
  );
}
function Harness() {
  const location = useLocation();
  return (
    <RouteErrorBoundary resetKey={location.key}>
      <Routes>
        <Route path="/boom" element={<Thrower />} />
        <Route path="/planner" element={<MainProbe />} />
        <Route path="/library" element={<p>library</p>} />
        <Route path="/count" element={<Counter />} />
      </Routes>
    </RouteErrorBoundary>
  );
}
function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <OptimizerProvider client={{ request: () => new Promise(() => {}), dispose: () => {} }}>
        <PlannerProvider>
          <Navigator />
          <Harness />
        </PlannerProvider>
      </OptimizerProvider>
    </MemoryRouter>,
  );
}

afterEach(() => vi.restoreAllMocks());

describe("RouteErrorBoundary", () => {
  it("shows a message in place of a page that throws, and logs the error", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    renderAt("/boom");
    expect(screen.getByRole("heading", { level: 1, name: "Something went wrong" })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("This page hit an unexpected error.");
    expect(error).toHaveBeenCalledWith("Page failed:", expect.objectContaining({ message: "page broke" }));
  });

  it("opens an empty planner from Back to planner, even when the state held a build", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const user = userEvent.setup();
    renderAt("/planner");
    await user.click(screen.getByRole("button", { name: "Pick Midas" }));
    expect(screen.getByTestId("main")).toHaveTextContent("midas");
    await user.click(screen.getByRole("button", { name: "Go to boom" }));
    expect(screen.getByRole("heading", { level: 1, name: "Something went wrong" })).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: "Back to planner" }));
    expect(screen.getByTestId("main")).toHaveTextContent("none");
  });

  it("shows the next page after a navigation away from the failed one", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const user = userEvent.setup();
    renderAt("/boom");
    await user.click(screen.getByRole("button", { name: "Go to library" }));
    expect(screen.getByText("library")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Something went wrong" })).not.toBeInTheDocument();
  });

  it("keeps a healthy page's state when the address changes by a replace navigation", async () => {
    const user = userEvent.setup();
    renderAt("/count");
    await user.click(screen.getByRole("button", { name: "Count 0" }));
    await user.click(screen.getByRole("button", { name: "Count 1" }));
    await user.click(screen.getByRole("button", { name: "Replace the address" }));
    expect(screen.getByRole("button", { name: "Count 2" })).toBeInTheDocument();
  });
});

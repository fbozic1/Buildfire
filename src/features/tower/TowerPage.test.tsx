import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import { PlannerProvider, usePlanner } from "../planner/PlannerContext";
import { TAKEN_KEY } from "./takenStore";
import { TowerPage } from "./TowerPage";

let dispatch: ReturnType<typeof usePlanner>["dispatch"];
function Probe() {
  dispatch = usePlanner().dispatch;
  return null;
}

function renderPage(withMain: boolean) {
  const view = render(
    <MemoryRouter>
      <PlannerProvider>
        <Probe />
        <TowerPage />
      </PlannerProvider>
    </MemoryRouter>,
  );
  if (withMain) act(() => dispatch({ type: "pick", slot: { kind: "weapon", role: "main" }, slug: "midas" }));
  return view;
}

const row = (name: string) => screen.getByText(name).closest("li") as HTMLElement;

describe("TowerPage", () => {
  beforeEach(() => localStorage.clear());

  it("asks for a Main weapon first", () => {
    renderPage(false);
    expect(screen.getByText("Pick a Main weapon in the planner first.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open the planner" })).toHaveAttribute("href", "/planner");
    expect(screen.queryByRole("button", { name: "New expedition" })).toBeNull();
  });

  it("ranks the arcana for the planner build", () => {
    renderPage(true);
    for (const t of ["Free", "Mild", "Severe"]) expect(screen.getByRole("heading", { name: t })).toBeInTheDocument();
    expect(screen.getByText(/^For:/)).toHaveTextContent("For: Midas 0");
    const severe = screen.getByRole("region", { name: "Severe" });
    expect(within(severe).getByText("Dulled Primary").closest("li")).toHaveTextContent("\u221225 % Main DPS");
    expect(row("Stamina Halved")).toHaveTextContent("Max Stamina halved: fewer sprints and dashes.");
  });

  it("takes, undoes and starts a new expedition", async () => {
    const user = userEvent.setup();
    renderPage(true);
    await user.click(screen.getByRole("button", { name: "Take Silent Ring" }));
    expect(within(row("Silent Ring")).getByText("Taken \u00D71")).toBeInTheDocument();
    expect(screen.getByText("Taken: 1")).toBeInTheDocument();
    expect(localStorage.getItem(TAKEN_KEY)).toContain('"silent-ring":1');

    await user.click(screen.getByRole("button", { name: "Undo Silent Ring" }));
    expect(screen.getByText("Taken: 0")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Take Silent Ring" }));
    await user.click(screen.getByRole("button", { name: "Take Silent Ring" }));
    expect(screen.getByText("Taken: 2")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "New expedition" }));
    expect(screen.getByText("Taken: 0")).toBeInTheDocument();
    expect(localStorage.getItem(TAKEN_KEY) ?? "{}").toBe("{}");
  });

  it("stops at seven copies", async () => {
    const user = userEvent.setup();
    renderPage(true);
    for (let i = 0; i < 7; i++) await user.click(screen.getByRole("button", { name: "Take Silent Ring" }));
    expect(within(row("Silent Ring")).getByText("Taken \u00D77")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Take Silent Ring" })).toBeDisabled();
  });

  it("remembers the taken arcana", () => {
    localStorage.setItem(TAKEN_KEY, JSON.stringify({ "silent-ring": 1 }));
    renderPage(true);
    expect(screen.getByText("Taken: 1")).toBeInTheDocument();
  });

  it("shows the tips", () => {
    renderPage(true);
    expect(screen.getByRole("heading", { name: "Tips" })).toBeInTheDocument();
    for (const tip of [
      "Every Corrupted Totem costs another Corrupted Arcanum. Use one only when you really need the health or ammo.",
      "The first floor always has a Divine Essence Totem and a Standard Ammo Totem.",
      "Look for Free ones first: a curse on something you don't use, or have already lost, costs nothing.",
      "Corrupted Arcana stay until the end of the expedition.",
    ]) expect(screen.getByText(tip)).toBeInTheDocument();
  });
});

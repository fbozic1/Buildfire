import { render, screen, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router";
import { describe, expect, it } from "vitest";
import { AppRoutes } from "./AppRoutes";

function LocationProbe() {
  return <output data-testid="path">{useLocation().pathname}</output>;
}
const renderAt = (path: string) =>
  render(<MemoryRouter initialEntries={[path]}><AppRoutes /><LocationProbe /></MemoryRouter>);

describe("AppRoutes", () => {
  it("shows brand, nav and data version", () => {
    renderAt("/planner");
    expect(screen.getByRole("link", { name: "Buildfire" })).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Main" });
    for (const name of ["Planner", "Torments", "Library"]) {
      expect(within(nav).getByRole("link", { name })).toBeInTheDocument();
    }
    expect(screen.getByText("game v0.9.6 · wiki + game files")).toBeInTheDocument();
  });
  it.each([["/", "Planner"], ["/planner", "Planner"], ["/torments", "Torments"], ["/math", "How it's calculated"]])(
    "renders the page heading at %s", (path, title) => {
      renderAt(path);
      expect(screen.getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
    });
  it("keeps /torments a placeholder", () => {
    renderAt("/torments");
    expect(screen.getByText("Coming in a later phase.")).toBeInTheDocument();
  });
  it("redirects /library to /library/weapons", () => {
    renderAt("/library");
    expect(screen.getByTestId("path")).toHaveTextContent("/library/weapons");
  });
  it("shows not found for unknown routes", () => {
    renderAt("/nope");
    expect(screen.getByRole("heading", { name: "Page not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to planner" })).toHaveAttribute("href", "/planner");
  });
  it("shows attribution footer", () => {
    renderAt("/planner");
    expect(screen.getByText("Fan-made, not affiliated with The Astronauts.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Witchfire Wiki" })).toHaveAttribute("href", "https://witchfire.wiki.gg");
    expect(screen.getByRole("link", { name: "CC BY-SA 4.0" })).toHaveAttribute("href", "https://creativecommons.org/licenses/by-sa/4.0/");
    expect(screen.getByText(/and numbers from the game's files\./)).toBeInTheDocument();
  });
});

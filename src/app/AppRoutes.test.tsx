import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router";
import { describe, expect, it } from "vitest";
import { CURRENT_GAME_VERSION } from "../data/version";
import { emptyBuild } from "../engine";
import { encodeLink } from "../features/planner/link";
import { initialPlannerState } from "../features/planner/state";
import { AppRoutes } from "./AppRoutes";

function LocationProbe() {
  return <output data-testid="path">{useLocation().pathname}</output>;
}
const renderAt = (path: string) =>
  render(<MemoryRouter initialEntries={[path]}><AppRoutes /><LocationProbe /></MemoryRouter>);
/** The link of a build with Midas as Main. */
const LINK = `/b/${encodeLink({
  ...initialPlannerState(), build: { ...emptyBuild(), weapons: { ...emptyBuild().weapons, main: { slug: "midas", mysterium: 0 } } },
}, CURRENT_GAME_VERSION)}`;

describe("AppRoutes", () => {
  it("shows brand, nav and data version", () => {
    renderAt("/planner");
    expect(screen.getByRole("link", { name: "Buildfire" })).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Main" });
    const names = ["Planner", "Torments", "Vaults", "Tower", "Library", "Guide"];
    for (const name of names) {
      expect(within(nav).getByRole("link", { name })).toBeInTheDocument();
    }
    expect(within(nav).getAllByRole("link").map((l) => l.textContent)).toEqual(names);
    expect(screen.getByText("game v0.9.6 · wiki + game files")).toBeInTheDocument();
  });
  it.each([
    ["/", "Planner"], ["/planner", "Planner"], [LINK, "Planner"], ["/torments", "Torment I"], ["/vaults/outskirts", "Outskirts"], ["/tower", "Wailing Tower"], ["/math", "How it's calculated"], ["/guide", "Guide"],
  ])("renders the page heading at %s", (path, title) => {
    renderAt(path);
    expect(screen.getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
  });
  it("redirects /vaults to /vaults/island-of-the-damned", () => {
    renderAt("/vaults");
    expect(screen.getByTestId("path")).toHaveTextContent("/vaults/island-of-the-damned");
  });
  it("shows Copy link in the header on the planner's routes only", () => {
    const routes: [string, boolean][] = [
      ["/", true], ["/planner", true], [LINK, true], ["/library/weapons", false], ["/math", false], ["/torments", false],
    ];
    for (const [path, shown] of routes) {
      const { unmount } = renderAt(path);
      const header = screen.getByRole("banner");
      expect(within(header).queryAllByRole("button", { name: "Copy link" }), path).toHaveLength(shown ? 1 : 0);
      unmount();
    }
  });
  it("marks the Planner link current on the planner's routes only", () => {
    for (const [path, current] of [["/", true], ["/planner", true], [LINK, true], ["/library/weapons", false], ["/math", false]] as const) {
      const { unmount } = renderAt(path);
      const link = within(screen.getByRole("navigation", { name: "Main" })).getByRole("link", { name: "Planner" });
      if (current) expect(link, path).toHaveAttribute("aria-current", "page");
      else expect(link, path).not.toHaveAttribute("aria-current");
      unmount();
    }
  });
  it("marks the Guide tab current on /guide", () => {
    renderAt("/guide");
    const link = within(screen.getByRole("navigation", { name: "Main" })).getByRole("link", { name: "Guide" });
    expect(link).toHaveAttribute("aria-current", "page");
  });
  it("marks the Tower tab current on /tower", () => {
    renderAt("/tower");
    const link = within(screen.getByRole("navigation", { name: "Main" })).getByRole("link", { name: "Tower" });
    expect(link).toHaveAttribute("aria-current", "page");
  });
  it("shows the guide link on the planner only while there is no Main weapon", () => {
    const cases: [string, boolean][] = [["/", true], ["/planner", true], ["/b/%25%25%25", true], [LINK, false]];
    for (const [path, shown] of cases) {
      const { unmount } = renderAt(path);
      const links = screen.queryAllByRole("link", { name: "New here? Read the guide" });
      expect(links, path).toHaveLength(shown ? 1 : 0);
      if (shown) expect(links[0]).toHaveAttribute("href", "/guide");
      unmount();
    }
  });
  it("brings the guide link back after Start over", async () => {
    const user = userEvent.setup();
    renderAt(LINK);
    expect(screen.queryByRole("link", { name: "New here? Read the guide" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Start over" }));
    expect(screen.getByRole("link", { name: "New here? Read the guide" })).toBeInTheDocument();
  });
  it("redirects /torments to /torments/i", () => {
    renderAt("/torments");
    expect(screen.getByTestId("path")).toHaveTextContent("/torments/i");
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

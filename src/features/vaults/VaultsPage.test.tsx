import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router";
import { describe, expect, it } from "vitest";
import { AppRoutes } from "../../app/AppRoutes";
import { gameData } from "../../data";
import { findVault, resistanceSentence } from "./model";
import { storedVaultBuilds } from "./stored";

function Probe() {
  return <output data-testid="path">{useLocation().pathname}</output>;
}
const renderAt = (path: string) =>
  render(<MemoryRouter initialEntries={[path]}><AppRoutes /><Probe /></MemoryRouter>);
const outskirts = findVault("outskirts", gameData)!;
const nameOf = (slug: string) => gameData.enemies.find((e) => e.slug === slug)?.name ?? slug;

describe("VaultsPage", () => {
  it("lists the five vaults with their Gnosis", () => {
    renderAt("/vaults/outskirts");
    const links = within(screen.getByRole("navigation", { name: "Vaults" })).getAllByRole("link");
    expect(links).toHaveLength(5);
    expect(links.find((l) => l.getAttribute("href") === "/vaults/outskirts")).toHaveTextContent("Gnosis IV");
  });

  it("shows the vault's header", () => {
    renderAt("/vaults/outskirts");
    expect(screen.getByText("Needs Gnosis IV")).toBeInTheDocument();
    expect(screen.getByText("Timer 25:00")).toBeInTheDocument();
    expect(screen.getByText("Guardians: Fallen Liberator, Drowned Captain")).toBeInTheDocument();
    const names = outskirts.enemies.map((e) => nameOf(e.slug));
    expect(names).toHaveLength(16);
    expect(screen.getByText(`Enemies: ${names.join(" \u00B7 ")}`)).toBeInTheDocument();
    expect(screen.getByText(resistanceSentence(outskirts, gameData))).toBeInTheDocument();
    expect(screen.getByText("Notes from the Witchfire wiki")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Source: Witchfire Wiki" })).toHaveAttribute("href", outskirts.sources.wiki);
  });

  it("has no guardian line for a vault without guardians", () => {
    renderAt("/vaults/island-of-the-damned");
    expect(screen.getByRole("heading", { level: 1, name: "Island of the Damned" })).toBeInTheDocument();
    expect(screen.queryByText(/Guardians:/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Guardian times use base health/)).not.toBeInTheDocument();
  });

  it("shows no notes section when the vault has no notes", () => {
    renderAt("/vaults/irongate-castle");
    expect(screen.queryByText("Notes from the Witchfire wiki")).not.toBeInTheDocument();
  });

  it("links the wiki source even without notes", () => {
    const irongate = findVault("irongate-castle", gameData)!;
    expect(irongate.notes).toEqual([]);
    renderAt("/vaults/irongate-castle");
    expect(screen.queryByText("Notes from the Witchfire wiki")).not.toBeInTheDocument();
    const link = screen.getByRole("link", { name: "Source: Witchfire Wiki" });
    expect(link).toHaveAttribute("href", irongate.sources.wiki);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noreferrer");
    expect(screen.getByText(resistanceSentence(irongate, gameData)).nextElementSibling).toBe(link.closest("p"));
  });

  it("defaults to the vault's style and switches between stored builds", async () => {
    renderAt("/vaults/outskirts");
    expect(screen.getByRole("radio", { name: "Hit and run" })).toBeChecked();
    expect(screen.getByText("Default for Outskirts: Hit and run.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("radio", { name: "Close range" }));
    const first = storedVaultBuilds("outskirts", "close")![0]!;
    const main = gameData.weapons.find((w) => w.slug === first.pick.main)!.name;
    const card = within(screen.getByRole("list", { name: "Best builds" })).getAllByRole("listitem")[0]!;
    expect(card).toHaveTextContent(main);
    expect(screen.queryByText(/Computing/)).not.toBeInTheDocument();
  });

  it("lowercases the vault id in the address", () => {
    renderAt("/vaults/Outskirts");
    expect(screen.getByTestId("path")).toHaveTextContent("/vaults/outskirts");
  });

  it("says so for an unknown vault", () => {
    renderAt("/vaults/foo");
    expect(screen.getByRole("heading", { level: 1, name: "Unknown vault" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See all vaults" })).toHaveAttribute("href", "/vaults");
  });
});

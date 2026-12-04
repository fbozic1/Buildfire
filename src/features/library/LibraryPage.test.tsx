import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { AppRoutes } from "../../app/AppRoutes";
import { gameData } from "../../data";

const renderAt = (path: string) => render(<MemoryRouter initialEntries={[path]}><AppRoutes /></MemoryRouter>);
const bodyRows = () => within(screen.getByRole("table")).getAllByRole("row").slice(1);

describe("LibraryPage", () => {
  it("lists every weapon and sorts by damage", async () => {
    renderAt("/library/weapons");
    expect(bodyRows()).toHaveLength(gameData.weapons.length);
    await userEvent.click(screen.getByRole("button", { name: "Damage" }));
    await userEvent.click(screen.getByRole("button", { name: "Damage" })); // drugi klik: silazno
    const top = [...gameData.weapons].sort((a, b) => b.damage - a.damage || a.name.localeCompare(b.name))[0]!;
    expect(bodyRows()[0]).toHaveTextContent(top.name);
  });
  it("filters weapons by search and range", async () => {
    renderAt("/library/weapons");
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Range" }), "Demonic");
    expect(bodyRows()).toHaveLength(gameData.weapons.filter((w) => w.range === "Demonic").length);
    await userEvent.type(screen.getByRole("searchbox", { name: "Search" }), "vulture");
    expect(bodyRows()).toHaveLength(1);
  });
  it("shows bead requirements", () => {
    renderAt("/library/beads");
    const card = screen.getByRole("article", { name: "Ailment Power Bead I" });
    expect(card).toHaveTextContent("Requires Witchery 15");
  });
  it("shows the Gnosis table", () => {
    renderAt("/library/gnosis");
    expect(bodyRows()).toHaveLength(8);
  });
  it("says when nothing matches", async () => {
    renderAt("/library/arcana");
    await userEvent.type(screen.getByRole("searchbox", { name: "Search" }), "zzzz");
    expect(screen.getByText("No matches.")).toBeInTheDocument();
  });
  it("handles unknown categories", () => {
    renderAt("/library/foo");
    expect(screen.getByText("Unknown category.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Weapons" })).toHaveAttribute("href", "/library/weapons");
  });
});

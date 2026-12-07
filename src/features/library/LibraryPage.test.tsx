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
    await userEvent.click(screen.getByRole("button", { name: "Damage" })); // second click: descending
    const top = [...gameData.weapons].sort((a, b) => b.damage - a.damage || a.name.localeCompare(b.name))[0]!;
    expect(bodyRows()[0]).toHaveTextContent(top.name);
  });
  it("puts the weapons table in a named region that the keyboard can reach and that scrolls on its own", () => {
    renderAt("/library/weapons");
    const region = screen.getByRole("region", { name: "Weapons" });
    expect(region).toHaveAttribute("tabindex", "0");
    expect(within(region).getByRole("table", { name: "Weapons" })).toBeInTheDocument();
  });
  it("filters weapons by search and range", async () => {
    renderAt("/library/weapons");
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Range" }), "Demonic");
    expect(bodyRows()).toHaveLength(gameData.weapons.filter((w) => w.range === "Demonic").length);
    await userEvent.type(screen.getByRole("searchbox", { name: "Search" }), "vulture");
    expect(bodyRows()).toHaveLength(1);
  });
  it("shows weapon descriptions and fire modes", () => {
    renderAt("/library/weapons");
    const row = bodyRows().find((r) => within(r).queryByRole("link", { name: "Vulture" }))!;
    const [name, type] = within(row).getAllByRole("cell");
    expect(name).toHaveTextContent("Fires a difficult to satiate arrow that actively seeks the next target after wounding one.");
    expect(type).toHaveTextContent("Single Shot");
  });
  it("shows bead requirements", () => {
    renderAt("/library/beads");
    const card = screen.getByRole("article", { name: "Ailment Power Bead I" });
    expect(card).toHaveTextContent("Requires Witchery 15");
  });
  it("shows spell charges and recharge", () => {
    renderAt("/library/spells");
    expect(screen.getByRole("article", { name: "Fireballs" })).toHaveTextContent("Charges 2 · Recharge 25s");
  });
  it("shows melee damage and the special attack", () => {
    renderAt("/library/melee");
    const card = screen.getByRole("article", { name: "Zweihander" });
    expect(card).toHaveTextContent("Base 20 · Charged 50 · Special: 180, 120");
    expect(card).toHaveTextContent("Hold melee for a heavier blow. Hold longer to release a forward fire shockwave.");
  });
  it("shows enemy variants and thresholds", () => {
    renderAt("/library/enemies");
    const card = screen.getByRole("article", { name: "Axeman" });
    expect(card).toHaveTextContent("Stun threshold 100 · Exhaust threshold 30");
    expect(card).toHaveTextContent("Variants: Elite, Ascended");
  });
  it("shows the omen effect on prophecy cards", () => {
    renderAt("/library/prophecies");
    const card = screen.getByRole("article", { name: "Prophecy of Variety" });
    expect(card).toHaveTextContent("Omen: Omen of Rot");
    expect(card).toHaveTextContent(
      "The awakened Arcana get a powerful boost that decreases with four absorbed Witchfire Manifestations and disappears with six.",
    );
  });
  it("shows the Gnosis table", () => {
    renderAt("/library/gnosis");
    expect(bodyRows()).toHaveLength(8);
  });
  it("shows rosary slots per Gnosis level without notes", () => {
    renderAt("/library/gnosis");
    expect(bodyRows().map((row) => within(row).getAllByRole("cell")[1]!.textContent)).toEqual(["1", "2", "3", "4", "4", "5", "5", "5"]);
    expect(screen.queryByText("†")).not.toBeInTheDocument();
  });
  it("shows the math label on item cards", () => {
    renderAt("/library/beads");
    const card = (name: string) => screen.getByRole("article", { name });
    expect(within(card("Ailment Power Bead I")).getByText(/Burn, Decay and Shock chains ×1\.25\./)).toHaveTextContent("In math (game files): Burn, Decay and Shock chains ×1.25.");
    expect(card("Bead of Barachiel")).toHaveTextContent("Partly in math (game files): +25 % weapon damage after ammo pickups");
    expect(card("Sprint Bead")).toHaveTextContent("Not in math");
  });
  it("leaves the math label off enemy cards and hides an empty damage value", () => {
    renderAt("/library/enemies");
    const bloater = screen.getByRole("article", { name: "Bloater" });
    expect(bloater).toHaveTextContent("Gnosis 4 · Health 350");
    expect(bloater).not.toHaveTextContent("Damage");
    expect(bloater).not.toHaveTextContent("in math");
  });
  it("shows and sorts the neutral DPS of weapons", async () => {
    const user = userEvent.setup();
    renderAt("/library/weapons");
    const dpsCell = (name: string) => within(bodyRows().find((r) => within(r).queryByRole("link", { name }))!).getAllByRole("cell").at(-1)!;
    expect(dpsCell("All-Seeing Eye")).toHaveTextContent("25.3");
    expect(dpsCell("Koschei")).toHaveTextContent(/^approximate ≈/);
    await user.click(screen.getByRole("button", { name: /DPS/ }));
    await user.click(screen.getByRole("button", { name: /DPS/ }));
    const values = bodyRows().map((r) => Number(within(r).getAllByRole("cell").at(-1)!.textContent!.replace(/[^\d.]/g, "")));
    expect(values).toEqual([...values].sort((a, b) => b - a));
  });
  it("shows game-file numbers and marks a value that differs from the wiki", () => {
    renderAt("/library/weapons");
    const cells = (name: string) => within(bodyRows().find((r) => within(r).queryByRole("link", { name }))!).getAllByRole("cell");
    const rate = cells("Hangfire")[6]!;
    expect(rate).toHaveTextContent("1.82");
    const mark = rate.querySelector("sup")!;
    expect(mark).toHaveTextContent("*");
    expect(mark).toHaveAttribute("title", "Wiki: 2.2");
    expect(rate).toHaveTextContent("differs from the wiki, which lists 2.2");
    expect(cells("All-Seeing Eye")[2]).toHaveTextContent("full damage to 17 m");
    expect(screen.getByText(/Values from the game's files at Mysterium 0/)).toBeInTheDocument();
  });
  it("rounds Tempest's average ramp damage and marks it against the wiki", () => {
    renderAt("/library/weapons");
    const damage = within(bodyRows().find((r) => within(r).queryByRole("link", { name: "Tempest" }))!).getAllByRole("cell")[4]!;
    expect(damage).toHaveTextContent(/^20\.96\*, differs from the wiki, which lists 13$/);
    expect(damage.querySelector("sup")).toHaveAttribute("title", "Wiki: 13");
  });
  it("says when the reload is per shell and when the weapon refills itself", () => {
    renderAt("/library/weapons");
    const reload = (name: string) => within(bodyRows().find((r) => within(r).queryByRole("link", { name }))!).getAllByRole("cell")[7]!;
    // The game files give these four a shell chain and Koschei a self-refill.
    const nameOf = (slug: string) => gameData.weapons.find((w) => w.slug === slug)!.name;
    const shell = gameData.game.weapons.filter((g) => g.shellReload).map((g) => nameOf(g.slug));
    expect(shell).toEqual(["Echo", "Judgment", "Nemesis", "Psychopomp"]);
    for (const name of shell) expect(reload(name)).toHaveTextContent(/^0\.60 per shell$/);
    expect(reload("Koschei")).toHaveTextContent(/^1\.00 refills itself$/);
    expect(reload("Midas")).toHaveTextContent(/^4\.00$/);
  });
  it("shows weak spots and Powerful on enemy cards", () => {
    renderAt("/library/enemies");
    const card = (name: string) => screen.getByRole("article", { name });
    expect(card("Husk")).toHaveTextContent("Weak spot: Head ×1.2");
    expect(card("Executioner")).toHaveTextContent("Weak spot: Head, no bonus");
    expect(card("Anointer")).toHaveTextContent("Powerful");
    expect(card("Husk")).not.toHaveTextContent("Powerful");
    expect(card("Holy Sister")).toHaveTextContent("Weak spots: Head ×1.5 · Tail ×2");
    expect(card("Anointer")).toHaveTextContent("Weak spot: Head ×");
  });
  it("lists the Concelebrant's weak spots by part, without raw section names", () => {
    renderAt("/library/enemies");
    const text = screen.getByRole("article", { name: "Concelebrant" }).textContent ?? "";
    expect(text).toContain("Skull (4 spots) ×");
    expect(text).not.toContain("_");
  });
  it("says (game files) when a hook takes values from the game", () => {
    renderAt("/library/arcana");
    expect(screen.getByRole("article", { name: "Firepower Boost" })).toHaveTextContent("In math (game files)");
  });
  it("counts the shown items", async () => {
    renderAt("/library/weapons");
    expect(screen.getByRole("status")).toHaveTextContent(`${gameData.weapons.length} items`);
    await userEvent.type(screen.getByRole("searchbox", { name: "Search" }), "vulture");
    expect(screen.getByRole("status")).toHaveTextContent(/^1 item$/);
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

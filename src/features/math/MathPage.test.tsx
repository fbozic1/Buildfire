import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { gameData } from "../../data";
import { MathPage } from "./MathPage";

const renderPage = () => render(<MemoryRouter><MathPage /></MemoryRouter>);

describe("MathPage", () => {
  it("shows the formulas", () => {
    renderPage();
    expect(screen.getByRole("heading", { level: 1, name: "How it's calculated" })).toBeInTheDocument();
    for (const f of ["E_hit = D × crit × bonuses × (1 − resistance) × range × status", "uptime = 1 − (1 − u)^d",
      "Decay tick with Burn = tick × (1 + Burn) × 1.5"]) expect(screen.getByText(f)).toBeInTheDocument();
  });

  it("lists every assumption with its default and status", () => {
    renderPage();
    const rows = within(screen.getByRole("table", { name: "Assumptions" })).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(gameData.assumptions.length);
    const weakspot = rows.find((r) => within(r).queryByText("A-WEAKSPOT"))!;
    expect(within(weakspot).getByText("40 %")).toBeInTheDocument();
    expect(within(weakspot).getByText("assumed")).toBeInTheDocument();
    const crit = rows.find((r) => within(r).queryByText("A-CRIT"))!;
    expect(within(crit).getByRole("link", { name: "wiki" })).toHaveAttribute("href", "https://witchfire.wiki.gg/wiki/Game_Mechanics#Critical_Hit");
  });

  it("states the role metrics and the ailment power values", () => {
    renderPage();
    expect(screen.getByText(/Backup by sustained DPS on the other target/)).toBeInTheDocument();
    const power = screen.getByText(/multiplied by ailment power/);
    expect(power).toHaveTextContent("1.25 with Ailment Power Bead I, 2 with Acute Ailment Bead and 2.25 with both");
  });
});

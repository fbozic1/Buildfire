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
    expect(within(crit).getByRole("link", { name: "assumed" })).toHaveAttribute("href", "https://witchfire.wiki.gg/wiki/Game_Mechanics#Critical_Hit");
  });

  it("states the role metrics and the ailment power values", () => {
    renderPage();
    expect(screen.getByText(/Backup by sustained DPS on the other target/)).toBeInTheDocument();
    const power = screen.getByText(/multiplied by ailment power/);
    expect(power).toHaveTextContent("1.25 with Ailment Power Bead I, 2 with Acute Ailment Bead and 2.25 with both");
  });

  it("adds Shock chains, Decay and crowd hits to the weapon's own hits", () => {
    renderPage();
    expect(screen.getByText("DPS = hit DPS × (1 + chain share) + Decay DPS + crowd hits")).toBeInTheDocument();
    expect(screen.getByText(/burst and sustained DPS shown/)).toHaveTextContent(
      "The burst and sustained DPS shown add Shock chains, Decay and hits on other Crowd enemies to the weapon's own hits.");
  });

  it("explains Shock chains, Decay ticks and targets with the numbers from the data", () => {
    renderPage();
    expect(screen.queryByText(/Shock lance/)).toBeNull();
    expect(screen.getByText(/Shock chains hit the next enemy/)).toHaveTextContent("Shock chains hit the next enemy for a share of each hit " +
      "(75 % for Fatum), and each further jump deals 50 % as much as the one before; chains count only for a Crowd.");
    expect(screen.getByText(/Decay ticks/)).toHaveTextContent("Decay ticks 5 times per second (A-DECAY-TICK),");
    expect(screen.getByText(/where Shock chains and crowd hits land/)).toHaveTextContent(
      "A Crowd is the main target plus 2 extra Minor enemies (A-CROWD), where Shock chains and crowd hits land. " +
      "A Boss is one Familiar-rank enemy and counts as powerful.");
    expect(screen.getByText("Attribute effects on stats, except the base Blessed Aim you enter")).toBeInTheDocument();
  });
});

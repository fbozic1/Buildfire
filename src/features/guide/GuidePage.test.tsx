import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { GuidePage } from "./GuidePage";

const renderGuide = () => render(<MemoryRouter><GuidePage /></MemoryRouter>);

describe("GuidePage", () => {
  it("has the title, the sections and the five steps in order", () => {
    renderGuide();
    expect(screen.getByRole("heading", { level: 1, name: "Guide" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "Your first build in 5 steps", "Make it better", "Share your build", "Torments", "Library and How it's calculated",
    ]);
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual([
      "1. Set your Gnosis", "2. Choose your weapons", "3. Add spells, gear and beads", "4. Enter your attributes", "5. Read your DPS",
    ]);
  });
  it("links to How it's calculated, Torments and the Library", () => {
    renderGuide();
    for (const link of screen.getAllByRole("link", { name: "How it's calculated" })) expect(link).toHaveAttribute("href", "/math");
    expect(screen.getAllByRole("link", { name: /Torments/ })[0]).toHaveAttribute("href", "/torments");
    expect(screen.getAllByRole("link", { name: /Library/ })[0]).toHaveAttribute("href", "/library");
  });
  it("quotes no numbers in its paragraphs", () => {
    const { container } = renderGuide();
    for (const p of container.querySelectorAll("p")) expect(p.textContent, p.textContent ?? "").not.toMatch(/\d/);
  });
});

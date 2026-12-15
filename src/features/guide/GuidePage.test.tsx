import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { MANIFEST, SHOT_URLS } from "./GuideFigure";
import { GuidePage } from "./GuidePage";
import { MARKER_COUNTS, SHOT_IDS, type ShotId } from "./manifest";

const renderGuide = () => render(<MemoryRouter><GuidePage /></MemoryRouter>);

describe("GuidePage", () => {
  it("has the title, the sections and the five steps in order", () => {
    renderGuide();
    expect(screen.getByRole("heading", { level: 1, name: "Guide" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "Your first build in 5 steps", "Make it better", "Share your build", "Torments", "Witch Vaults", "Wailing Tower",
      "Library and How it's calculated",
    ]);
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual([
      "1. Set your Gnosis", "2. Choose your weapons", "3. Add spells, gear and beads", "4. Enter your attributes", "5. Read your DPS",
    ]);
  });
  it("links to How it's calculated, Torments, Vaults, the Tower and the Library", () => {
    renderGuide();
    for (const link of screen.getAllByRole("link", { name: "How it's calculated" })) expect(link).toHaveAttribute("href", "/math");
    expect(screen.getAllByRole("link", { name: /Torments/ })[0]).toHaveAttribute("href", "/torments");
    expect(screen.getByRole("link", { name: "Vaults" })).toHaveAttribute("href", "/vaults");
    expect(screen.getByRole("link", { name: "Tower" })).toHaveAttribute("href", "/tower");
    expect(screen.getAllByRole("link", { name: /Library/ })[0]).toHaveAttribute("href", "/library");
  });
  it("explains the playstyle of the builder, the Torments and the vaults, next to their shots", () => {
    const { container } = renderGuide();
    for (const id of ["weapons", "torments", "vaults"]) {
      const figure = container.querySelector(`figure[data-shot="${id}"]`);
      expect(figure?.textContent, id).toMatch(/Style: the playstyle the (builder follows|builds follow)/);
    }
    expect(screen.getByText(/Pick a playstyle first if you have one/)).toBeInTheDocument();
  });
  it("says which items the Torment and vault builds use", () => {
    renderGuide();
    expect(screen.getByText(/They use every item, so a build may have one you have not unlocked yet/)).toBeInTheDocument();
    expect(screen.getByText(/only items unlocked by the Gnosis the vault needs/)).toBeInTheDocument();
  });
  it("quotes no numbers in its paragraphs", () => {
    const { container } = renderGuide();
    for (const p of container.querySelectorAll("p")) expect(p.textContent, p.textContent ?? "").not.toMatch(/\d/);
  });
  it("shows every shot once, in order, with a legend item per marker and a description", () => {
    const { container } = renderGuide();
    const figures = [...container.querySelectorAll("figure[data-shot]")];
    expect(figures.map((f) => f.getAttribute("data-shot"))).toEqual([...SHOT_IDS]);
    for (const figure of figures) {
      const id = figure.getAttribute("data-shot") as ShotId;
      expect(within(figure as HTMLElement).getAllByRole("listitem"), id).toHaveLength(MARKER_COUNTS[id]);
      expect(within(figure as HTMLElement).getByRole("img").getAttribute("alt"), id).not.toBe("");
    }
  });
  it("has an image for every entry of the manifest", () => {
    for (const id of SHOT_IDS) {
      for (const v of ["desktop", "phone"] as const) expect(SHOT_URLS[MANIFEST[id][v].file], `${id} ${v}`).toBeDefined();
    }
  });
});

import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { GnosisLevel } from "../../data/schema";
import { GnosisTable } from "./GnosisTable";

const note = "Wiki pages disagree on rosary slots at this level.";
const level = (n: number, numeral: GnosisLevel["numeral"], notes?: string): GnosisLevel => ({
  level: n, numeral, rosarySlots: n + 1, prophecySlots: 0, unlocks: [], ...(notes ? { notes } : {}),
});
const bodyRows = () => within(screen.getByRole("table")).getAllByRole("row").slice(1);

describe("GnosisTable", () => {
  it("marks the rosary slots of levels with a note and shows the note once", () => {
    render(<GnosisTable levels={[level(0, "0"), level(1, "I", note), level(2, "II", note)]} />);
    const marked = bodyRows().filter((row) => within(row).queryByText("†"));
    expect(marked.map((row) => within(row).getAllByRole("cell")[0]!.textContent)).toEqual(["I", "II"]);
    for (const row of marked) {
      const rosarySlots = within(row).getAllByRole("cell")[1]!;
      expect(within(rosarySlots).getByText("†")).toBeInTheDocument();
      expect(within(rosarySlots).getByText("see note")).toBeInTheDocument();
    }
    expect(screen.getByText(note)).toHaveTextContent(`† ${note}`);
  });
  it("puts the Gnosis table in a named region", () => {
    render(<GnosisTable levels={[level(0, "0")]} />);
    const region = screen.getByRole("region", { name: "Gnosis levels" });
    expect(within(region).getByRole("table", { name: "Gnosis levels" })).toBeInTheDocument();
  });
  it("shows no marker without notes", () => {
    render(<GnosisTable levels={[level(0, "0")]} />);
    expect(screen.queryByText("†")).not.toBeInTheDocument();
  });
});

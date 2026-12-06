import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { AppRoutes } from "../../../app/AppRoutes";

// No arcanum of the game silences the Main slot, so in this file Silent Secondary silences Main instead of Backup.
vi.mock("../../../data", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../../data")>();
  const effects = actual.gameData.effects.map((entry) => (entry.kind === "arcanum" && entry.slug === "silent-secondary"
    ? { ...entry, effects: entry.effects.map((e) => (e.type === "disableSlot" ? { ...e, slot: "main" as const } : e)) }
    : entry));
  return { ...actual, gameData: { ...actual.gameData, effects } };
});

describe("results of a Main disabled by an arcanum", () => {
  it("says the Main is disabled and shows one dash for each time to kill", async () => {
    const user = userEvent.setup();
    render(<MemoryRouter initialEntries={["/planner"]}><AppRoutes /></MemoryRouter>);
    await user.click(screen.getByRole("button", { name: "Main: empty" }));
    await user.click(within(screen.getByRole("dialog", { name: "Choose Main weapon" })).getByRole("button", { name: "Midas" }));
    await user.click(screen.getByRole("button", { name: "Add arcanum" }));
    await user.click(within(screen.getByRole("dialog", { name: "Choose arcanum" })).getByRole("button", { name: "Silent Secondary" }));
    const results = screen.getByRole("complementary", { name: "Results" });
    const main = within(results).getByRole("region", { name: "Main weapon" });
    expect(within(main).getByText("Main · Midas · Crowd")).toBeInTheDocument();
    expect(within(main).getByText("Disabled by an arcanum in this run.")).toBeInTheDocument();
    const rows = within(within(results).getByRole("list", { name: "Time to kill" })).getAllByRole("listitem");
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) expect(row.lastElementChild?.textContent).toBe("—");
  });
});

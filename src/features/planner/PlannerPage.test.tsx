import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { AppRoutes } from "../../app/AppRoutes";
import { gameData } from "../../data";
import { DEFAULT_SCENARIO, emptyBuild, evaluateBuild } from "../../engine";
import type { Build, Mysterium } from "../../engine";
import { formatDps, formatMeters } from "./format";

const renderPlanner = () =>
  render(<MemoryRouter initialEntries={["/planner"]}><AppRoutes /></MemoryRouter>);
const resultOf = (build: Build) => evaluateBuild(build, DEFAULT_SCENARIO, gameData);
const withMain = (slug: string, mysterium: Mysterium = 0): Build => ({
  ...emptyBuild(), weapons: { ...emptyBuild().weapons, main: { slug, mysterium } },
});

async function pickMain(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(screen.getByRole("button", { name: "Main: empty" }));
  const dialog = screen.getByRole("dialog", { name: "Choose Main weapon" });
  await user.click(within(dialog).getByRole("button", { name }));
}

describe("build column", () => {
  it("picks the Main weapon from the picker and shows its DPS", async () => {
    const user = userEvent.setup();
    renderPlanner();
    expect(screen.getByText("Choose a Main weapon to see its DPS.")).toBeInTheDocument();
    await pickMain(user, "Midas");
    expect(screen.getByRole("button", { name: "Main: Midas" })).toBeInTheDocument();
    const dps = resultOf(withMain("midas")).main!.sustainedDps;
    const results = screen.getByRole("complementary", { name: "Results" });
    expect(within(results).getByText("Sustained DPS")).toBeInTheDocument();
    expect(within(results).getByText(formatDps(dps))).toBeInTheDocument();
  });

  it("changes the Mysterium", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await pickMain(user, "Midas");
    await user.selectOptions(screen.getByRole("combobox", { name: "Main Mysterium" }), "III");
    const dps = resultOf(withMain("midas", 3)).main!.sustainedDps;
    expect(within(screen.getByRole("complementary", { name: "Results" })).getByText(formatDps(dps))).toBeInTheDocument();
  });

  it("swaps Main and Backup", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await pickMain(user, "Midas");
    await user.click(screen.getByRole("button", { name: "Backup: empty" }));
    await user.click(within(screen.getByRole("dialog", { name: "Choose Backup weapon" })).getByRole("button", { name: "Cricket" }));
    await user.click(screen.getByRole("button", { name: "Swap Main and Backup" }));
    expect(screen.getByRole("button", { name: "Main: Cricket" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Backup: Midas" })).toBeInTheDocument();
  });

  it("does not offer the Backup weapon for Main", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await user.click(screen.getByRole("button", { name: "Backup: empty" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cricket" }));
    await user.click(screen.getByRole("button", { name: "Main: empty" }));
    const dialog = screen.getByRole("dialog", { name: "Choose Main weapon" });
    expect(within(dialog).queryByRole("button", { name: "Cricket" })).not.toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Midas" })).toBeInTheDocument();
  });

  it("describes what Gnosis V unlocks", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await user.click(screen.getByRole("button", { name: "V" }));
    expect(screen.getByRole("button", { name: "V" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Unlocks 5 rosary slots and 5 prophecy slots")).toBeInTheDocument();
  });

  it("uses the singular for one slot at Gnosis 0", () => {
    renderPlanner();
    expect(screen.getByText("Unlocks 1 rosary slot")).toBeInTheDocument();
  });

  it("shows the range line for Midas", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await pickMain(user, "Midas");
    const { hip, aimed } = resultOf(withMain("midas")).main!.rangeM;
    expect(screen.getByText(`Full damage to ${formatMeters(hip)} · aimed ${formatMeters(aimed)}`)).toBeInTheDocument();
  });

  it("empties the slots with Start over", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await pickMain(user, "Midas");
    await user.click(screen.getByRole("button", { name: "Start over" }));
    expect(screen.getByRole("button", { name: "Main: empty" })).toBeInTheDocument();
  });

  it("has the Planner heading", () => {
    renderPlanner();
    expect(screen.getByRole("heading", { level: 1, name: "Planner" })).toBeInTheDocument();
  });
});

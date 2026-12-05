import { fireEvent, render, screen, within } from "@testing-library/react";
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

describe("rosary, attributes and run extras", () => {
  const bigNumber = (dps: number) =>
    within(screen.getByRole("complementary", { name: "Results" })).getByText(formatDps(dps));
  const pickInto = async (user: ReturnType<typeof userEvent.setup>, opener: string, title: string, name: string) => {
    await user.click(screen.getByRole("button", { name: opener }));
    await user.click(within(screen.getByRole("dialog", { name: title })).getByRole("button", { name }));
  };
  const addBead = (user: ReturnType<typeof userEvent.setup>, name: string) =>
    pickInto(user, "Add bead", "Choose bead", name);

  it("adds a bead and the big number follows the engine", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await pickMain(user, "Midas");
    await addBead(user, "Bead of Cain");
    expect(screen.getByRole("button", { name: "Bead: Bead of Cain" })).toBeInTheDocument();
    const build = { ...withMain("midas"), beads: ["bead-of-cain"] };
    expect(bigNumber(resultOf(build).main!.sustainedDps)).toBeInTheDocument();
    expect(screen.getByText("1 / 1 slots")).toBeInTheDocument();
  });

  it("marks the beads beyond the Gnosis slots inactive and the engine ignores them", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await pickMain(user, "Midas");
    await user.click(screen.getByRole("button", { name: "II" }));
    await addBead(user, "Bead of Cain");
    await addBead(user, "Bead of Barachiel");
    await addBead(user, "Bead of Elias");
    await user.click(screen.getByRole("button", { name: "0" }));
    expect(screen.getAllByText("inactive at Gnosis 0")).toHaveLength(2);
    const build = { ...withMain("midas"), beads: ["bead-of-cain", "bead-of-barachiel", "bead-of-elias"] };
    expect(bigNumber(resultOf(build).main!.sustainedDps)).toBeInTheDocument();
    expect(screen.getByText("1 / 1 slots")).toBeInTheDocument();
  });

  it("follows the engine when an unmet bead comes first", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await pickMain(user, "Midas");
    await user.click(screen.getByRole("button", { name: "II" }));
    await addBead(user, "Acute Ailment Bead");
    await addBead(user, "Bead of Cain");
    await user.click(screen.getByRole("button", { name: "0" }));
    expect(screen.getAllByText("needs Witchery 30").length).toBeGreaterThan(0);
    expect(screen.queryByText(/inactive at/)).not.toBeInTheDocument();
    const build = { ...withMain("midas"), beads: ["acute-ailment-bead", "bead-of-cain"] };
    expect(bigNumber(resultOf(build).main!.sustainedDps)).toBeInTheDocument();
    expect(screen.getByText("1 / 1 slots")).toBeInTheDocument();
  });

  it("keeps the attribute fields within 0 to 100", async () => {
    const user = userEvent.setup();
    renderPlanner();
    const faith = screen.getByRole("spinbutton", { name: "Faith" });
    expect(faith).toHaveAttribute("min", "0");
    expect(faith).toHaveAttribute("max", "100");
    fireEvent.change(faith, { target: { value: "250" } });
    expect(faith).toHaveValue(100);
    fireEvent.change(faith, { target: { value: "-5" } });
    expect(faith).toHaveValue(0);
    fireEvent.change(faith, { target: { value: "40" } });
    fireEvent.change(faith, { target: { value: "abc" } });
    expect(faith).toHaveValue(40);
    await user.click(screen.getByRole("button", { name: "Raise Faith" }));
    expect(faith).toHaveValue(41);
    fireEvent.change(faith, { target: { value: "0" } });
    await user.click(screen.getByRole("button", { name: "Lower Faith" }));
    expect(faith).toHaveValue(0);
  });

  it("names the unmet bead requirement until it is met", async () => {
    const user = userEvent.setup();
    renderPlanner();
    expect(screen.getByText("Meets all bead requirements")).toBeInTheDocument();
    await addBead(user, "Acute Ailment Bead");
    expect(screen.getByText("needs Witchery 30")).toBeInTheDocument();
    expect(screen.getByText("Acute Ailment Bead needs Witchery 30")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("spinbutton", { name: "Witchery" }), { target: { value: "30" } });
    expect(screen.queryByText("needs Witchery 30")).not.toBeInTheDocument();
    expect(screen.queryByText("Acute Ailment Bead needs Witchery 30")).not.toBeInTheDocument();
  });

  it("offers the Accelerant tiers and keeps the chosen one", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await pickInto(user, "Add arcanum", "Choose arcanum", "Accelerant");
    const select = screen.getByRole("combobox", { name: "Accelerant tier" });
    expect(within(select).getAllByRole("option").map((o) => o.textContent)).toEqual(["15 %", "25 %"]);
    await user.selectOptions(select, "25 %");
    expect(screen.getByRole("combobox", { name: "Accelerant tier" })).toHaveValue("1");
    expect(screen.getByRole("option", { name: "25 %" })).toHaveProperty("selected", true);
  });

  it("opens the prophecy slots at Gnosis IV", async () => {
    const user = userEvent.setup();
    renderPlanner();
    expect(screen.getByText("Prophecy slots open at Gnosis IV.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add prophecy" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "IV" }));
    expect(screen.getByRole("button", { name: "Add prophecy" })).toBeInTheDocument();
  });
});

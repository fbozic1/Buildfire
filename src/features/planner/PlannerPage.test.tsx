import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { AppRoutes } from "../../app/AppRoutes";
import { gameData } from "../../data";
import { DEFAULT_SCENARIO, emptyBuild, evaluateBuild } from "../../engine";
import type { Build, Mysterium } from "../../engine";
import { formatDps, formatMeters, formatSeconds } from "./format";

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

describe("results column", () => {
  const results = () => screen.getByRole("complementary", { name: "Results" });
  const pickInto = async (user: ReturnType<typeof userEvent.setup>, opener: string, title: string, name: string) => {
    await user.click(screen.getByRole("button", { name: opener }));
    await user.click(within(screen.getByRole("dialog", { name: title })).getByRole("button", { name }));
  };
  const scenario = (patch: object) => ({ ...DEFAULT_SCENARIO, ...patch });

  it("measures the Boss for Main and the Crowd for Backup", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await pickMain(user, "Midas");
    await pickInto(user, "Backup: empty", "Choose Backup weapon", "Cricket");
    expect(within(results()).getByText("Main · Midas · Crowd")).toBeInTheDocument();
    await user.click(within(results()).getByRole("button", { name: "Boss" }));
    expect(within(results()).getByRole("button", { name: "Boss" })).toHaveAttribute("aria-pressed", "true");
    expect(within(results()).getByText("Main · Midas · Boss")).toBeInTheDocument();
    expect(within(results()).getByText("Backup · Cricket · Crowd")).toBeInTheDocument();
  });

  it("opens the enemy picker and lists the chosen enemy first in the time to kill", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await pickMain(user, "Midas");
    await pickInto(user, "Enemy", "Choose enemy", "Husk");
    expect(screen.getByRole("button", { name: "Enemy: Husk" })).toBeInTheDocument();
    const rows = within(within(results()).getByRole("list", { name: "Time to kill" })).getAllByRole("listitem");
    const names = rows.map((r) => (r.querySelector("[data-enemy]") as HTMLElement).textContent);
    expect(names).toEqual(["Husk", "Swordsman", "Grenadier", "Galley Slave"]);
    const r = evaluateBuild(withMain("midas"), scenario({ target: "enemy", enemy: "husk" }), gameData);
    const first = r.main!.ttk[0]!;
    expect(rows[0]!.textContent).toContain(formatSeconds(first.seconds));
    expect(rows[0]!.textContent).toContain(first.shots === 1 ? "1 shot" : `${first.shots} shots`);
  });

  it("disables the variant for a Boss and the missing variants of an enemy", async () => {
    const user = userEvent.setup();
    renderPlanner();
    const variant = within(results()).getByRole("combobox", { name: "Variant" });
    expect(variant).toBeEnabled();
    await user.click(within(results()).getByRole("button", { name: "Boss" }));
    expect(variant).toBeDisabled();
    expect(within(results()).getByText("Bosses have no variants.")).toBeInTheDocument();
    await pickInto(user, "Enemy", "Choose enemy", "Husk");
    expect(variant).toBeEnabled();
    expect(within(variant).getByRole("option", { name: "Elite" })).toBeEnabled();
    expect(within(variant).getByRole("option", { name: "Ascended" })).toBeDisabled();
    expect(within(variant).getByRole("option", { name: "Elite + Ascended" })).toBeDisabled();
    await user.selectOptions(variant, "Elite");
    expect(variant).toHaveValue("elite");
  });

  it("measures every weapon at one distance", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await pickMain(user, "Midas");
    const each = within(results()).getByRole("radio", { name: "Each weapon at its full-damage range" });
    expect(each).toBeChecked();
    await user.click(within(results()).getByRole("radio", { name: "All weapons at" }));
    const field = within(results()).getByRole("spinbutton", { name: "Distance in metres" });
    expect(field).toHaveValue(gameData.game.torments.rangeRuleM);
    fireEvent.change(field, { target: { value: "30" } });
    const dps = evaluateBuild(withMain("midas"), scenario({ distance: 30 }), gameData).main!.sustainedDps;
    expect(within(results()).getAllByText(formatDps(dps)).length).toBeGreaterThan(0);
    await user.click(each);
    expect(each).toBeChecked();
    expect(within(results()).getAllByText(formatDps(resultOf(withMain("midas")).main!.sustainedDps)).length)
      .toBeGreaterThan(0);
  });

  it("keeps the distance within 1 and the maximum and ignores text", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await user.click(within(results()).getByRole("radio", { name: "All weapons at" }));
    const field = within(results()).getByRole("spinbutton", { name: "Distance in metres" });
    expect(field).toHaveAttribute("min", "1");
    expect(field).toHaveAttribute("max", "100");
    fireEvent.change(field, { target: { value: "500" } });
    expect(field).toHaveValue(100);
    fireEvent.change(field, { target: { value: "abc" } });
    expect(field).toHaveValue(100);
    fireEvent.change(field, { target: { value: "0" } });
    expect(field).toHaveValue(1);
  });

  it("sets the weak spot share and keeps it within 0 to 100", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await pickMain(user, "Midas");
    const field = within(results()).getByRole("spinbutton", { name: "Weak spot hits (%)" });
    expect(field).toHaveValue(40);
    fireEvent.change(field, { target: { value: "60" } });
    const dps = evaluateBuild(withMain("midas"), scenario({ overrides: { "A-WEAKSPOT": 0.6 } }), gameData)
      .main!.sustainedDps;
    expect(field).toHaveValue(60);
    expect(within(results()).getAllByText(formatDps(dps)).length).toBeGreaterThan(0);
    fireEvent.change(field, { target: { value: "150" } });
    expect(field).toHaveValue(100);
    fireEvent.change(field, { target: { value: "abc" } });
    expect(field).toHaveValue(100);
  });

  it("shows a Demonic row and no Main without NaN or undefined", async () => {
    const user = userEvent.setup();
    const { container } = renderPlanner();
    await pickInto(user, "Demonic: empty", "Choose Demonic weapon", "Vulture");
    expect(within(results()).getByText("Choose a Main weapon to see its DPS.")).toBeInTheDocument();
    expect(within(results()).getByText("Demonic · Vulture")).toBeInTheDocument();
    for (const bad of ["NaN", "undefined", "Infinity"]) expect(container.textContent).not.toContain(bad);
  });

  it("says a weapon is disabled by an arcanum", async () => {
    const user = userEvent.setup();
    const { container } = renderPlanner();
    await pickMain(user, "Midas");
    await pickInto(user, "Backup: empty", "Choose Backup weapon", "Cricket");
    await pickInto(user, "Add arcanum", "Choose arcanum", "Silent Secondary");
    expect(within(results()).getByText("Backup · Cricket · Boss")).toBeInTheDocument();
    expect(within(results()).getByText("Disabled by an arcanum in this run.")).toBeInTheDocument();
    for (const bad of ["NaN", "undefined", "Infinity"]) expect(container.textContent).not.toContain(bad);
  });

  it("shows the weapon note of Judgment", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await pickMain(user, "Judgment");
    expect(within(results()).getByText(/^Charged shots/)).toBeInTheDocument();
  });

  it("warns about a bead whose requirements are not met", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await pickInto(user, "Add bead", "Choose bead", "Acute Ailment Bead");
    expect(within(results()).getByText("Check your build")).toBeInTheDocument();
    expect(within(results()).getByText("Acute Ailment Bead needs Witchery 30; it does not count.")).toBeInTheDocument();
  });

  it("shows the damage per full ammo only when ammo matters", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await pickMain(user, "Midas");
    const r = resultOf(withMain("midas"));
    if (r.ammoRelevant) expect(within(results()).getByText("Damage per full ammo")).toBeInTheDocument();
    else expect(within(results()).queryByText("Damage per full ammo")).not.toBeInTheDocument();
  });
});

describe("torment and assumptions", () => {
  const results = () => screen.getByRole("complementary", { name: "Results" });
  const pickInto = async (user: ReturnType<typeof userEvent.setup>, opener: string, title: string, name: string) => {
    await user.click(screen.getByRole("button", { name: opener }));
    await user.click(within(screen.getByRole("dialog", { name: title })).getByRole("button", { name }));
  };
  const scenario = (patch: object) => ({ ...DEFAULT_SCENARIO, ...patch });
  const tormentSelect = () => screen.getByRole("combobox", { name: "Torment" });
  const tormentSection = () => screen.getByRole("region", { name: "Torment" });
  const openAssumptions = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(within(results()).getByRole("button", { name: /^⚠ \d+ assumptions?$/ }));
    return within(results()).getByRole("list", { name: "Assumptions" });
  };

  it("Torment I gives the engine's number", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await pickMain(user, "Midas");
    expect(within(tormentSelect()).getAllByRole("option").map((o) => o.textContent))
      .toEqual(["None", ...gameData.torments.map((t) => t.name)]);
    await user.selectOptions(tormentSelect(), "Torment I");
    const dps = evaluateBuild(withMain("midas"), scenario({ torment: "i" }), gameData).main!.sustainedDps;
    expect(within(results()).getAllByText(formatDps(dps)).length).toBeGreaterThan(0);
  });

  it("Torment IV lists its modifier as in math and warns that Whisper cannot crit", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await pickInto(user, "Demonic: empty", "Choose Demonic weapon", "Whisper");
    await user.selectOptions(tormentSelect(), "Torment IV");
    const item = within(tormentSection()).getByText("Only Critical Hits inflict damage").closest("li")!;
    expect(within(item).getByText("In math")).toBeInTheDocument();
    expect(within(results()).getByText("Whisper cannot crit, so it deals no damage while only critical hits count."))
      .toBeInTheDocument();
  });

  it("limits Torment Alpha to three modifiers and disables the exclusive pair", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await user.selectOptions(tormentSelect(), "Torment Alpha");
    const group = screen.getByRole("group", { name: "Alpha modifiers (choose 3)" });
    expect(within(group).getAllByRole("checkbox")).toHaveLength(13);
    await user.click(within(group).getByRole("checkbox", { name: "Everyone has more health" }));
    expect(within(group).getByRole("checkbox", { name: "Everyone has less health" })).toBeDisabled();
    const boxes = within(group).getAllByRole("checkbox");
    const free = boxes.filter((b) => !(b as HTMLInputElement).disabled && !(b as HTMLInputElement).checked);
    await user.click(free[0]!);
    await user.click(free[1]!);
    for (const b of within(group).getAllByRole("checkbox")) {
      if (!(b as HTMLInputElement).checked) expect(b).toBeDisabled();
      else expect(b).toBeEnabled();
    }
  });

  it("says Torment VII needs Gnosis VII at Gnosis 0", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await user.selectOptions(tormentSelect(), "Torment VII");
    expect(within(tormentSection()).getByText("Needs Gnosis VII.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "VII" }));
    expect(within(tormentSection()).queryByText("Needs Gnosis VII.")).not.toBeInTheDocument();
  });

  it("shows the 18 m note for Torment IV and for Alpha with the far modifier, and hides it with a distance", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await user.selectOptions(tormentSelect(), "Torment IV");
    expect(within(results()).getByText("Torment IV measures every weapon at 18 m.")).toBeInTheDocument();
    await user.click(within(results()).getByRole("radio", { name: "All weapons at" }));
    expect(within(results()).queryByText(/measures every weapon at/)).not.toBeInTheDocument();
    await user.selectOptions(tormentSelect(), "Torment Alpha");
    await user.click(screen.getByRole("checkbox", { name: "Firearms deal normal damage only to distant enemies" }));
    expect(within(results()).queryByText(/measures every weapon at/)).not.toBeInTheDocument();
    await user.click(within(results()).getByRole("radio", { name: "Each weapon at its full-damage range" }));
    expect(within(results()).getByText("Torment Alpha measures every weapon at 18 m.")).toBeInTheDocument();
  });

  it("typing a distance while Each weapon is checked switches to All weapons at", async () => {
    renderPlanner();
    const each = within(results()).getByRole("radio", { name: "Each weapon at its full-damage range" });
    expect(each).toBeChecked();
    const field = within(results()).getByRole("spinbutton", { name: "Distance in metres" });
    fireEvent.change(field, { target: { value: "25" } });
    expect(each).not.toBeChecked();
    expect(within(results()).getByRole("radio", { name: "All weapons at" })).toBeChecked();
    expect(field).toHaveValue(25);
  });

  it("counts the assumptions on the button and lists them", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await pickMain(user, "Midas");
    const used = resultOf(withMain("midas")).assumptionsUsed;
    const button = within(results()).getByRole("button", { name: `⚠ ${used.length} assumptions` });
    expect(button).toHaveAttribute("aria-expanded", "false");
    await user.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    const list = within(results()).getByRole("list", { name: "Assumptions" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(used.length);
    expect(within(list).getByRole("spinbutton", { name: "Weak spot hits" })).toHaveValue(40);
    expect(within(results()).getByRole("link", { name: "How it's calculated" })).toHaveAttribute("href", "/math");
  });

  it("overrides and resets an assumption", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await pickMain(user, "Midas");
    const list = await openAssumptions(user);
    const field = within(list).getByRole("spinbutton", { name: "Weak spot hits" });
    expect(within(list).queryByRole("button", { name: "Reset Weak spot hits" })).not.toBeInTheDocument();
    fireEvent.change(field, { target: { value: "55" } });
    const dps = evaluateBuild(withMain("midas"), scenario({ overrides: { "A-WEAKSPOT": 0.55 } }), gameData)
      .main!.sustainedDps;
    expect(field).toHaveValue(55);
    expect(within(results()).getAllByText(formatDps(dps)).length).toBeGreaterThan(0);
    await user.click(within(list).getByRole("button", { name: "Reset Weak spot hits" }));
    expect(field).toHaveValue(40);
  });

  it("clamps a percentage to 100 and ignores text", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await pickMain(user, "Midas");
    const list = await openAssumptions(user);
    const field = within(list).getByRole("spinbutton", { name: "Weak spot hits" });
    fireEvent.change(field, { target: { value: "250" } });
    expect(field).toHaveValue(100);
    fireEvent.change(field, { target: { value: "abc" } });
    expect(field).toHaveValue(100);
  });

  it("shows an empty field with the display as placeholder for A-BLESSED", async () => {
    const user = userEvent.setup();
    renderPlanner();
    const build = {
      ...withMain("midas"), beads: ["blessed-aim-bead-i"], attributes: { ...emptyBuild().attributes, Faith: 15 },
    };
    const used = resultOf(build).assumptionsUsed;
    expect(used.map((u) => u.id)).toContain("A-BLESSED");
    await pickMain(user, "Midas");
    await pickInto(user, "Add bead", "Choose bead", "Blessed Aim Bead I");
    fireEvent.change(screen.getByRole("spinbutton", { name: "Faith" }), { target: { value: "15" } });
    const list = await openAssumptions(user);
    expect(within(results()).getByRole("button", { name: `⚠ ${used.length} assumptions` })).toBeInTheDocument();
    const field = within(list).getByRole("spinbutton", { name: "Base Blessed Aim" });
    expect(field).toHaveValue(null);
    expect(field).toHaveAttribute("placeholder", "from Faith and Arsenal");
  });
});

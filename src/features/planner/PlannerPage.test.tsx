import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import LZString from "lz-string";
import { StrictMode, useEffect, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { HashRouter, MemoryRouter, useLocation, useNavigate } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppRoutes } from "../../app/AppRoutes";
import { gameData, versionChanges } from "../../data";
import { CURRENT_GAME_VERSION } from "../../data/version";
import { arcanumTierCount, DEFAULT_SCENARIO, emptyBuild, evaluateBuild, maxDistanceM } from "../../engine";
import type { Build, Mysterium } from "../../engine";
import { formatDps, formatMeters, formatSeconds } from "./format";
import { decodeLink, encodeLink } from "./link";
import { initialPlannerState, type PlannerState } from "./state";

/** A number and its unit are joined by a no-break space. */
const NBSP = "\u00A0";
const renderPlanner = () =>
  render(<MemoryRouter initialEntries={["/planner"]}><AppRoutes /></MemoryRouter>);
const resultOf = (build: Build) => evaluateBuild(build, DEFAULT_SCENARIO, gameData);
/** The mobile bar repeats the Main number, so a lookup of "the big number" leaves the bar's copy out. */
const withoutBar = (found: HTMLElement[]) => found.filter((el) => !el.closest("[data-testid='mobile-dps-bar']"));
const withMain = (slug: string, mysterium: Mysterium = 0): Build => ({
  ...emptyBuild(), weapons: { ...emptyBuild().weapons, main: { slug, mysterium } },
});

/** Enters a value into a number field and leaves it: a value past the range is clamped when the field loses focus. */
function enter(field: HTMLElement, value: string) {
  fireEvent.focus(field);
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
}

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
    expect(withoutBar(within(results).getAllByText(formatDps(dps)))).toHaveLength(1);
  });

  it("changes the Mysterium", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await pickMain(user, "Midas");
    await user.selectOptions(screen.getByRole("combobox", { name: "Main Mysterium" }), "III");
    const dps = resultOf(withMain("midas", 3)).main!.sustainedDps;
    expect(withoutBar(within(screen.getByRole("complementary", { name: "Results" })).getAllByText(formatDps(dps)))).toHaveLength(1);
  });

  it("shows Hangfire's slug explosions from Mysterium II, and none for Midas", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await pickMain(user, "Hangfire");
    await user.selectOptions(screen.getByRole("combobox", { name: "Main Mysterium" }), "II");
    const results = screen.getByRole("complementary", { name: "Results" });
    const explosionDps = resultOf(withMain("hangfire", 2)).main!.explosionDps;
    expect(explosionDps).toBeGreaterThan(0);
    const row = within(results).getByText("Slug explosions").closest("div, li") as HTMLElement;
    expect(row).toHaveTextContent(`+${formatDps(explosionDps)}`);
    await user.click(screen.getByRole("button", { name: "Main: Hangfire" }));
    await user.click(within(screen.getByRole("dialog", { name: "Choose Main weapon" })).getByRole("button", { name: "Midas" }));
    expect(within(screen.getByRole("complementary", { name: "Results" })).queryByText("Slug explosions")).toBeNull();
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
    const line = `Full damage to ${formatMeters(hip)} · aimed ${formatMeters(aimed)}`;
    // getByText normalises the no-break space in the page's text, so compare the raw text.
    expect(screen.getByText((_, el) => el?.textContent === line && el.children.length === 0)).toBeInTheDocument();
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
    withoutBar(within(screen.getByRole("complementary", { name: "Results" })).getAllByText(formatDps(dps)))[0]!;
  const pickInto = async (user: ReturnType<typeof userEvent.setup>, opener: string, title: string, name: string) => {
    await user.click(screen.getByRole("button", { name: opener }));
    await user.click(within(screen.getByRole("dialog", { name: title })).getByRole("button", { name }));
  };
  const addBead = (user: ReturnType<typeof userEvent.setup>, name: string) =>
    pickInto(user, "Add bead", "Choose bead", name);

  it("puts focus on the Rosary heading after the last bead is removed", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await pickMain(user, "Midas");
    await addBead(user, "Bead of Cain");
    await user.click(screen.getByRole("button", { name: "Bead: Bead of Cain" }));
    await user.click(within(screen.getByRole("dialog", { name: "Choose bead" })).getByRole("button", { name: "Remove" }));
    expect(screen.queryByRole("button", { name: "Bead: Bead of Cain" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Rosary" })).toHaveFocus();
  });

  it("labels the distance field with visible text", () => {
    renderPlanner();
    expect(screen.getByText("Metres")).toBeVisible();
    expect(screen.getByRole("spinbutton", { name: "Distance in metres" })).toBeInTheDocument();
  });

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

  it("describes a slot with its status text and keeps the slot's name", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await user.click(screen.getByRole("button", { name: "II" }));
    await addBead(user, "Bead of Cain");
    await addBead(user, "Bead of Barachiel");
    await user.click(screen.getByRole("button", { name: "0" }));
    const inactive = screen.getByRole("button", { name: "Bead: Bead of Barachiel" });
    expect(inactive).toHaveAccessibleName("Bead: Bead of Barachiel");
    expect(inactive).toHaveAccessibleDescription("inactive at Gnosis 0");
    expect(screen.getByRole("button", { name: "Bead: Bead of Cain" })).toHaveAccessibleDescription("");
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
    enter(faith, "250");
    expect(faith).toHaveValue(100);
    enter(faith, "-5");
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

  it("takes an attribute typed key by key after deleting the old one", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await addBead(user, "Acute Ailment Bead");
    const witchery = screen.getByRole("spinbutton", { name: "Witchery" });
    fireEvent.change(witchery, { target: { value: "12" } });
    await user.type(witchery, "{Backspace}{Backspace}30");
    await user.tab();
    expect(witchery).toHaveValue(30);
    expect(screen.queryByText("needs Witchery 30")).not.toBeInTheDocument();
    expect(screen.getByText("Meets all bead requirements")).toBeInTheDocument();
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

  it("offers the Accelerant tiers from the engine and keeps the chosen one", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await pickInto(user, "Add arcanum", "Choose arcanum", "Accelerant");
    const select = screen.getByRole("combobox", { name: "Accelerant tier" });
    const options = within(select).getAllByRole("option");
    expect(options.map((o) => o.textContent)).toEqual([`I · +15${NBSP}%`, `II · +20${NBSP}%`, `III · +25${NBSP}%`]);
    await user.selectOptions(select, options[2]!);
    expect(screen.getByRole("combobox", { name: "Accelerant tier" })).toHaveValue("2");
    expect(within(select).getByRole("option", { name: /^III/ })).toHaveProperty("selected", true);
  });

  it("offers another bead when a bead's requirements are not met", () => {
    // Gnosis 0 has one slot; a bead whose requirements the zero attributes do not meet takes no slot.
    const bead = gameData.beads.find((b) => b.requirements.some((r) => r.value > 0))!;
    const build: Build = { ...emptyBuild(), gnosis: 0, beads: [bead.slug] };
    expect(resultOf(build).warnings.some((w) => w.code === "beadRequirementsUnmet" && w.slug === bead.slug)).toBe(true);
    const state: PlannerState = { ...initialPlannerState(), build };
    render(<MemoryRouter initialEntries={[`/b/${encodeLink(state, CURRENT_GAME_VERSION)}`]}><AppRoutes /></MemoryRouter>);
    expect(screen.getByRole("button", { name: "Add bead" })).toBeInTheDocument();
  });

  it("computes the chosen Accelerant tier with the engine", async () => {
    const user = userEvent.setup();
    const build = (tier: number): Build => ({
      ...withMain("midas"), heavySpell: { slug: "burning-stake", mysterium: 0 }, arcana: [{ slug: "accelerant", tier }],
    });
    const state: PlannerState = { ...initialPlannerState(), build: build(0) };
    render(<MemoryRouter initialEntries={[`/b/${encodeLink(state, CURRENT_GAME_VERSION)}`]}><AppRoutes /></MemoryRouter>);
    const big = () => within(screen.getByRole("region", { name: "Main weapon" }))
      .getByText("Sustained DPS").previousElementSibling?.textContent;
    const tier1 = resultOf(build(1)).main!.sustainedDps;
    const tier2 = resultOf(build(2)).main!.sustainedDps;
    expect(tier2).not.toBe(tier1);
    expect(big()).toBe(formatDps(resultOf(build(0)).main!.sustainedDps));
    const select = screen.getByRole("combobox", { name: "Accelerant tier" });
    await user.selectOptions(select, within(select).getAllByRole("option")[2]!);
    expect(big()).toBe(formatDps(tier2));
    expect(big()).not.toBe(formatDps(tier1));
  });

  it("shows a tier select only for an arcanum with several engine tiers", async () => {
    const user = userEvent.setup();
    renderPlanner();
    // Bonus Witchfire has a wiki tier line but no value list in the engine: one tier.
    expect(arcanumTierCount(gameData, "bonus-witchfire")).toBe(1);
    await pickInto(user, "Add arcanum", "Choose arcanum", "Bonus Witchfire");
    expect(screen.getByRole("button", { name: "Arcanum: Bonus Witchfire" })).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Bonus Witchfire tier" })).not.toBeInTheDocument();
    // Anti-Element has three engine tiers and no wiki line.
    expect(arcanumTierCount(gameData, "anti-element")).toBe(3);
    await pickInto(user, "Add arcanum", "Choose arcanum", "Anti-Element");
    const select = screen.getByRole("combobox", { name: "Anti-Element tier" });
    expect(within(select).getAllByRole("option")).toHaveLength(3);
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

  it("keeps the variant for a Boss and disables the missing variants of an enemy", async () => {
    const user = userEvent.setup();
    renderPlanner();
    const variant = within(results()).getByRole("combobox", { name: "Variant" });
    expect(variant).toBeEnabled();
    await user.click(within(results()).getByRole("button", { name: "Boss" }));
    expect(variant).toBeEnabled();
    expect(within(results())
      .getByText("Bosses have no variants. The variant applies to the Crowd (Backup) and the time-to-kill rows."))
      .toBeInTheDocument();
    await pickInto(user, "Enemy", "Choose enemy", "Husk");
    expect(variant).toBeEnabled();
    expect(within(variant).getByRole("option", { name: "Elite" })).toBeEnabled();
    expect(within(variant).getByRole("option", { name: "Ascended" })).toBeDisabled();
    expect(within(variant).getByRole("option", { name: "Elite + Ascended" })).toBeDisabled();
    await user.selectOptions(variant, "Elite");
    expect(variant).toHaveValue("elite");
  });

  it("changes the Backup's Crowd with the variant under Boss and never names a variant for the Boss", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await pickMain(user, "Midas");
    await pickInto(user, "Backup: empty", "Choose Backup weapon", "Cricket");
    await user.click(within(results()).getByRole("button", { name: "Boss" }));
    expect(within(results()).getByText("Backup · Cricket · Crowd")).toBeInTheDocument();
    await user.selectOptions(within(results()).getByRole("combobox", { name: "Variant" }), "Elite");
    expect(within(results()).getByText("Backup · Cricket · Crowd (Elite)")).toBeInTheDocument();
    expect(within(results()).getByText("Main · Midas · Boss")).toBeInTheDocument();
  });

  it("names a Crowd variant that is not Normal in brackets", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await pickMain(user, "Midas");
    await user.selectOptions(within(results()).getByRole("combobox", { name: "Variant" }), "Elite");
    expect(within(results()).getByText("Main · Midas · Crowd (Elite)")).toBeInTheDocument();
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
    enter(field, "500");
    expect(field).toHaveValue(100);
    fireEvent.change(field, { target: { value: "abc" } });
    expect(field).toHaveValue(100);
    enter(field, "0");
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
    enter(field, "150");
    expect(field).toHaveValue(100);
    fireEvent.change(field, { target: { value: "abc" } });
    expect(field).toHaveValue(100);
  });

  it("commits a fractional weak spot as a whole percent, so the field and the numbers agree", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await pickMain(user, "Midas");
    const field = within(results()).getByRole("spinbutton", { name: "Weak spot hits (%)" });
    await user.clear(field);
    await user.type(field, "40.5");
    await user.tab();
    expect(field).toHaveValue(41);
    const dps = evaluateBuild(withMain("midas"), scenario({ overrides: { "A-WEAKSPOT": 0.41 } }), gameData)
      .main!.sustainedDps;
    expect(within(results()).getAllByText(formatDps(dps)).length).toBeGreaterThan(0);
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

  it("steps the Torment multipliers by 0.05 and the other whole ranges by 1", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await pickMain(user, "Midas");
    // From Mysterium II Midas burns, so Torment VII's Burn power multiplier counts too.
    await user.selectOptions(screen.getByRole("combobox", { name: "Main Mysterium" }), "II");
    await user.selectOptions(tormentSelect(), "Torment VII");
    const list = await openAssumptions(user);
    expect(within(list).getByRole("spinbutton", { name: "Torment health" })).toHaveAttribute("step", "0.05");
    expect(within(list).getByRole("spinbutton", { name: "\"Greatly increased\" status power" }))
      .toHaveAttribute("step", "0.05");
    expect(within(list).getByRole("spinbutton", { name: "Crowd size" })).toHaveAttribute("step", "1");
  });

  it("clamps a percentage to 100 and ignores text", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await pickMain(user, "Midas");
    const list = await openAssumptions(user);
    const field = within(list).getByRole("spinbutton", { name: "Weak spot hits" });
    enter(field, "250");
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

describe("share links", () => {
  const OPTS = { version: CURRENT_GAME_VERSION, changes: versionChanges };
  const results = () => screen.getByRole("complementary", { name: "Results" });
  const banner = () => screen.queryByRole("status", { name: "About this link" });
  const path = () => screen.getByTestId("path").textContent ?? "";
  /** The payload of a path `/b/<payload>` or of a link `…#/b/<payload>`: a payload never holds "/". */
  const payloadOf = (text: string) => text.split("/b/").pop() ?? "";
  const linkTo = (state: PlannerState) => `/b/${encodeLink(state, CURRENT_GAME_VERSION)}`;
  const pageAddress = () => `${window.location.origin}${window.location.pathname}`;
  const withMainState = (slug: string, mysterium: Mysterium = 0): PlannerState => ({
    ...initialPlannerState(), build: withMain(slug, mysterium),
  });
  /** The payload of a state's link after an edit of its v1 JSON: a hand-edited link. */
  const editedLink = (state: PlannerState, edit: (json: { build: Record<string, unknown> }) => void) => {
    const json = JSON.parse(LZString.decompressFromEncodedURIComponent(encodeLink(state, CURRENT_GAME_VERSION)));
    edit(json);
    return `/b/${LZString.compressToEncodedURIComponent(JSON.stringify(json))}`;
  };
  /** The big number of the Main weapon: the text just above "Sustained DPS". */
  const bigNumber = () =>
    within(screen.getByRole("region", { name: "Main weapon" })).getByText("Sustained DPS").previousElementSibling?.textContent;

  /** The current path; `seen` collects every path the app renders. */
  function LocationProbe({ seen }: { seen?: string[] }) {
    const { pathname } = useLocation();
    useEffect(() => { seen?.push(pathname); }, [pathname, seen]);
    return <output data-testid="path">{pathname}</output>;
  }
  /** Opens a link from outside the planner, as a link pasted into the address bar. */
  function OpenLink({ to }: { to: string }) {
    const navigate = useNavigate();
    return <button type="button" onClick={() => navigate(to)}>Open pasted link</button>;
  }
  const renderAt = (path: string, seen?: string[], extra?: ReactNode) =>
    render(<MemoryRouter initialEntries={[path]}><AppRoutes /><LocationProbe seen={seen} />{extra}</MemoryRouter>);
  /** Renders the app in the browser's own history at `path`, after an entry of another page that Back can reach. */
  const renderInBrowser = (path: string) => {
    window.history.pushState(null, "", "#/math");
    window.history.pushState(null, "", `#${path}`);
    return render(<HashRouter><AppRoutes /></HashRouter>);
  };
  /**
   * The browser's Back or Forward, with every render and effect it causes. jsdom moves two tasks later, so the wait is
   * for its popstate rather than for a tick: a tick can end act before the move when the test runs in a setImmediate.
   */
  const traverse = (move: () => void) => act(async () => {
    const moved = new Promise((resolve) => { window.addEventListener("popstate", resolve, { once: true }); });
    move();
    await moved;
  });
  const goBack = () => traverse(() => window.history.back());
  const goForward = () => traverse(() => window.history.forward());
  /** Fake timers, and a userEvent that advances them: the write window lasts 200 ms of them. */
  const userWithFakeTimers = () => {
    vi.useFakeTimers();
    // Testing Library ends each userEvent call on a setTimeout(0) that it advances only for Jest's fake timers.
    vi.stubGlobal("jest", { advanceTimersByTime: (ms: number) => vi.advanceTimersByTime(ms) });
    return userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  };
  const withAttributes = (patch: Partial<Build["attributes"]>): PlannerState => ({
    ...initialPlannerState(), build: { ...emptyBuild(), attributes: { ...emptyBuild().attributes, ...patch } },
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("opens a shared build", () => {
    renderAt(linkTo(withMainState("midas")));
    expect(screen.getByRole("button", { name: "Main: Midas" })).toBeInTheDocument();
    expect(banner()).not.toBeInTheDocument();
  });

  it("stays on the link it opens and never passes through /planner", () => {
    const seen: string[] = [];
    const to = linkTo(withMainState("midas"));
    renderAt(to, seen);
    expect(screen.getByRole("button", { name: "Main: Midas" })).toBeInTheDocument();
    expect(path()).toBe(to);
    expect(seen).toEqual([to]);
  });

  it("stays on the link it opens under StrictMode, which runs each effect twice", () => {
    const seen: string[] = [];
    const to = linkTo(withMainState("midas"));
    render(
      <StrictMode>
        <MemoryRouter initialEntries={[to]}><AppRoutes /><LocationProbe seen={seen} /></MemoryRouter>
      </StrictMode>,
    );
    expect(screen.getByRole("button", { name: "Main: Midas" })).toBeInTheDocument();
    expect(path()).toBe(to);
    expect(seen.filter((p) => p !== to)).toEqual([]);
  });

  it("lists what a link had to change and dismisses the list (Review Focus 1)", async () => {
    const user = userEvent.setup();
    renderAt(editedLink(withMainState("midas"), (json) => { json.build.gnosis = 9; }));
    const status = screen.getByRole("status", { name: "About this link" });
    expect(within(status).getAllByRole("listitem").map((li) => li.textContent))
      .toEqual(["Gnosis had an invalid value and was reset to 0."]);
    expect(screen.getByRole("button", { name: "Main: Midas" })).toBeInTheDocument();
    expect(path()).toBe(linkTo(withMainState("midas")));
    await user.click(within(status).getByRole("button", { name: "Dismiss" }));
    expect(banner()).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Main: Midas" })).toBeInTheDocument();
  });

  it("puts focus on the page title after Dismiss", async () => {
    const user = userEvent.setup();
    renderAt(editedLink(withMainState("midas"), (json) => { json.build.gnosis = 9; }));
    await user.click(within(screen.getByRole("status", { name: "About this link" })).getByRole("button", { name: "Dismiss" }));
    expect(screen.getByRole("heading", { level: 1, name: "Planner" })).toHaveFocus();
  });

  it("has the link's status region before any note arrives", () => {
    renderAt("/planner");
    const region = screen.getByRole("heading", { level: 1, name: "Planner" }).nextElementSibling;
    expect(region).toHaveAttribute("role", "status");
    expect(region).toBeEmptyDOMElement();
  });

  it("lists the first 5 notes of a link and counts the rest", () => {
    renderAt(editedLink(withMainState("midas"), (json) => {
      json.build.main = ["midas", 9];
      json.build.attributes = [-1, -1, -1, -1, -1, -1];
      json.build.gnosis = 9;
    }));
    const status = screen.getByRole("status", { name: "About this link" });
    expect(within(status).getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      "Main Mysterium had an invalid value and was reset to 0.",
      ...["Flesh", "Blood", "Mind", "Witchery"].map((a) => `${a} had an invalid value and was reset to 0.`),
    ]);
    expect(within(status).getByText("And 3 more.")).toBeInTheDocument();
  });

  it("opens an arcanum tier above the arcanum's tiers at the first tier, with a note", () => {
    renderAt(editedLink(withMainState("midas"), (json) => { json.build.arcana = [["accelerant", 3]]; }));
    const status = screen.getByRole("status", { name: "About this link" });
    expect(within(status).getAllByRole("listitem").map((li) => li.textContent))
      .toEqual(["Arcana: Accelerant had an invalid tier and was reset to the lowest tier."]);
    const select = screen.getByRole("combobox", { name: "Accelerant tier" });
    expect(select).toHaveValue("0");
    expect(within(select).getByRole("option", { name: /^I ·/ })).toHaveProperty("selected", true);
  });

  it("starts empty with a note when a link cannot be read (Review Focus 2)", () => {
    renderAt("/b/%25%25%25");
    const status = screen.getByRole("status", { name: "About this link" });
    expect(within(status).getByText("This link could not be read. The planner starts with an empty build."))
      .toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Main: empty" })).toBeInTheDocument();
    expect(path()).toBe("/planner");
  });

  it("keeps the address in step with the build", async () => {
    const user = userEvent.setup();
    renderAt("/planner");
    await pickMain(user, "Midas");
    expect(path()).toMatch(/^\/b\/[A-Za-z0-9+$-]+$/);
    expect(decodeLink(payloadOf(path()), gameData, OPTS)).toEqual({ state: withMainState("midas"), notes: [] });
    await user.selectOptions(screen.getByRole("combobox", { name: "Main Mysterium" }), "III");
    // A change soon after a write goes out when the write window ends.
    await waitFor(() => expect(decodeLink(payloadOf(path()), gameData, OPTS))
      .toEqual({ state: withMainState("midas", 3), notes: [] }));
  });

  it("opens a link pasted while the planner shows another build", async () => {
    const user = userEvent.setup();
    const to = linkTo(withMainState("cricket"));
    renderAt("/planner", undefined, <OpenLink to={to} />);
    await pickMain(user, "Midas");
    await user.click(screen.getByRole("button", { name: "Open pasted link" }));
    expect(screen.getByRole("button", { name: "Main: Cricket" })).toBeInTheDocument();
    expect(path()).toBe(to);
  });

  // fireEvent.click inside flushSync, not userEvent: only so does a click render before the router's transition lands.
  it("keeps a quick second change while the router has not caught up with the first", () => {
    vi.useFakeTimers();
    renderAt("/planner");
    fireEvent.click(screen.getByRole("button", { name: "I" }));
    expect(path()).toBe(linkTo({ ...initialPlannerState(), build: { ...emptyBuild(), gnosis: 1 } }));
    // The write window ends, so the next change is written at once.
    act(() => { vi.advanceTimersByTime(200); });
    // The router applies a navigation as a transition: the second click renders before the address of the first.
    act(() => {
      flushSync(() => { fireEvent.click(screen.getByRole("button", { name: "II" })); });
      flushSync(() => { fireEvent.click(screen.getByRole("button", { name: "III" })); });
    });
    expect(screen.getByRole("button", { name: "III" })).toHaveAttribute("aria-pressed", "true");
    // III came inside the window that the write of II opened: it goes out when that window ends.
    act(() => { vi.advanceTimersByTime(200); });
    expect(path()).toBe(linkTo({ ...initialPlannerState(), build: { ...emptyBuild(), gnosis: 3 } }));
  });

  it("goes back to /planner with Start over", async () => {
    const user = userEvent.setup();
    renderAt(linkTo(withMainState("midas")));
    await user.click(screen.getByRole("button", { name: "Start over" }));
    expect(screen.getByRole("button", { name: "Main: empty" })).toBeInTheDocument();
    expect(path()).toBe("/planner");
  });

  it("clears the banner with Start over", async () => {
    const user = userEvent.setup();
    renderAt(editedLink(withMainState("midas"), (json) => { json.build.gnosis = 9; }));
    expect(banner()).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Start over" }));
    expect(banner()).not.toBeInTheDocument();
  });

  it("brings the build back with the browser's Back after Start over, without a banner", async () => {
    const user = userEvent.setup();
    const to = linkTo(withMainState("midas"));
    renderInBrowser(to);
    await user.click(screen.getByRole("button", { name: "Start over" }));
    expect(screen.getByRole("button", { name: "Main: empty" })).toBeInTheDocument();
    expect(window.location.hash).toBe("#/planner");
    await goBack();
    expect(screen.getByRole("button", { name: "Main: Midas" })).toBeInTheDocument();
    expect(window.location.hash).toBe(`#${to}`);
    expect(banner()).not.toBeInTheDocument();
  });

  it("keeps the latest change when Start over follows it inside the 200 ms window", async () => {
    const user = userWithFakeTimers();
    renderInBrowser(linkTo(withMainState("midas")));
    // "1" is written at once and opens the write window; "12" waits for the window's end.
    await user.type(screen.getByRole("spinbutton", { name: "Faith" }), "{Backspace}12");
    await user.click(screen.getByRole("button", { name: "Start over" }));
    expect(window.location.hash).toBe("#/planner");
    window.history.back();
    await act(async () => { await vi.advanceTimersByTimeAsync(1); });
    expect(screen.getByRole("button", { name: "Main: Midas" })).toBeInTheDocument();
    expect(screen.getByRole("spinbutton", { name: "Faith" })).toHaveValue(12);
  });

  it("empties the build again when Forward returns to Start over's /planner", async () => {
    const user = userEvent.setup();
    renderInBrowser(linkTo(withMainState("midas")));
    await user.click(screen.getByRole("button", { name: "Start over" }));
    await goBack();
    expect(screen.getByRole("button", { name: "Main: Midas" })).toBeInTheDocument();
    await goForward();
    expect(window.location.hash).toBe("#/planner");
    expect(screen.getByRole("button", { name: "Main: empty" })).toBeInTheDocument();
  });

  it("empties the build and its banner when Back returns to /planner", async () => {
    window.history.pushState(null, "", "#/planner");
    window.history.pushState(null, "", `#${editedLink(withMainState("midas"), (json) => { json.build.gnosis = 9; })}`);
    render(<HashRouter><AppRoutes /></HashRouter>);
    expect(banner()).toBeInTheDocument();
    await goBack();
    expect(window.location.hash).toBe("#/planner");
    expect(screen.getByRole("button", { name: "Main: empty" })).toBeInTheDocument();
    expect(banner()).not.toBeInTheDocument();
  });

  it("keeps the build when the Planner link is clicked from the Library", async () => {
    const user = userEvent.setup();
    const to = linkTo(withMainState("midas"));
    renderInBrowser(to);
    const nav = () => within(screen.getByRole("navigation", { name: "Main" }));
    await user.click(nav().getByRole("link", { name: "Library" }));
    expect(window.location.hash).toBe("#/library/weapons");
    await user.click(nav().getByRole("link", { name: "Planner" }));
    expect(screen.getByRole("button", { name: "Main: Midas" })).toBeInTheDocument();
    expect(window.location.hash).toBe(`#${to}`);
  });

  it("keeps an undismissed banner and the build after Library and the browser's Back", async () => {
    const user = userEvent.setup();
    renderInBrowser(editedLink(withMainState("midas"), (json) => { json.build.gnosis = 9; }));
    const note = "Gnosis had an invalid value and was reset to 0.";
    expect(within(screen.getByRole("status", { name: "About this link" })).getByText(note)).toBeInTheDocument();
    await user.click(within(screen.getByRole("navigation", { name: "Main" })).getByRole("link", { name: "Library" }));
    expect(window.location.hash).toBe("#/library/weapons");
    await goBack();
    expect(screen.getByRole("button", { name: "Main: Midas" })).toBeInTheDocument();
    expect(within(screen.getByRole("status", { name: "About this link" })).getByText(note)).toBeInTheDocument();
    expect(window.location.hash).toBe(`#${linkTo(withMainState("midas"))}`);
  });

  // Ruling R-T9-1: Back onto /planner empties the build only when it is not already empty.
  it("keeps the note of a link that could not be read after Library and the browser's Back", async () => {
    const user = userEvent.setup();
    renderInBrowser("/b/%25%25%25");
    const note = "This link could not be read. The planner starts with an empty build.";
    expect(window.location.hash).toBe("#/planner");
    expect(within(screen.getByRole("status", { name: "About this link" })).getByText(note)).toBeInTheDocument();
    await user.click(within(screen.getByRole("navigation", { name: "Main" })).getByRole("link", { name: "Library" }));
    expect(window.location.hash).toBe("#/library/weapons");
    await goBack();
    expect(window.location.hash).toBe("#/planner");
    expect(screen.getByRole("button", { name: "Main: empty" })).toBeInTheDocument();
    expect(within(screen.getByRole("status", { name: "About this link" })).getByText(note)).toBeInTheDocument();
  });

  it("writes 150 changes made inside one 200 ms window at most twice and ends on the last one", () => {
    vi.useFakeTimers();
    renderInBrowser("/planner");
    const writes = vi.spyOn(window.history, "replaceState");
    fireEvent.click(screen.getByRole("button", { name: "Raise Faith" }));
    expect(window.location.hash).toBe(`#${linkTo(withAttributes({ Faith: 1 }))}`);
    for (let i = 1; i < 100; i++) fireEvent.click(screen.getByRole("button", { name: "Raise Faith" }));
    for (let i = 0; i < 50; i++) fireEvent.click(screen.getByRole("button", { name: "Raise Arsenal" }));
    act(() => { vi.advanceTimersByTime(200); });
    expect(window.location.hash).toBe(`#${linkTo(withAttributes({ Faith: 100, Arsenal: 50 }))}`);
    expect(writes.mock.calls.length).toBeLessThanOrEqual(2);
  });

  it("drops a write still waiting when the player leaves the planner", () => {
    vi.useFakeTimers();
    renderInBrowser("/planner");
    fireEvent.click(screen.getByRole("button", { name: "Raise Faith" }));
    fireEvent.click(screen.getByRole("button", { name: "Raise Faith" }));
    fireEvent.click(within(screen.getByRole("navigation", { name: "Main" })).getByRole("link", { name: "Library" }));
    expect(window.location.hash).toBe("#/library/weapons");
    act(() => { vi.advanceTimersByTime(200); });
    expect(window.location.hash).toBe("#/library/weapons");
  });

  it("follows an edit back to an earlier build", () => {
    vi.useFakeTimers();
    renderInBrowser("/planner");
    fireEvent.click(screen.getByRole("button", { name: "Raise Faith" }));
    act(() => { vi.advanceTimersByTime(200); });
    fireEvent.click(screen.getByRole("button", { name: "Raise Faith" }));
    expect(window.location.hash).toBe(`#${linkTo(withAttributes({ Faith: 2 }))}`);
    fireEvent.click(screen.getByRole("button", { name: "Lower Faith" }));
    act(() => { vi.advanceTimersByTime(200); });
    expect(window.location.hash).toBe(`#${linkTo(withAttributes({ Faith: 1 }))}`);
    fireEvent.click(screen.getByRole("button", { name: "Lower Faith" }));
    act(() => { vi.advanceTimersByTime(200); });
    expect(window.location.hash).toBe("#/planner");
  });

  it("does not write a trailing address over a Library page the player just opened", () => {
    vi.useFakeTimers();
    renderInBrowser("/planner");
    fireEvent.click(screen.getByRole("button", { name: "Raise Faith" }));
    fireEvent.click(screen.getByRole("button", { name: "Raise Faith" }));
    expect(window.location.hash).toBe(`#${linkTo(withAttributes({ Faith: 1 }))}`);
    act(() => {
      fireEvent.click(within(screen.getByRole("navigation", { name: "Main" })).getByRole("link", { name: "Library" }));
      vi.advanceTimersByTime(200);
    });
    expect(window.location.hash).toBe("#/library/weapons");
    expect(screen.queryByRole("heading", { level: 1, name: "Planner" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Library" })).toBeInTheDocument();
  });

  it("does not write a trailing address over the page Back returns to", async () => {
    vi.useFakeTimers();
    renderInBrowser("/planner");
    fireEvent.click(screen.getByRole("button", { name: "Raise Faith" }));
    fireEvent.click(screen.getByRole("button", { name: "Raise Faith" }));
    expect(window.location.hash).toBe(`#${linkTo(withAttributes({ Faith: 1 }))}`);
    window.history.back();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
      await vi.advanceTimersByTimeAsync(199);
    });
    expect(window.location.hash).toBe("#/math");
  });

  it("keeps the page when the browser refuses an address write, and the address catches up after", () => {
    vi.useFakeTimers();
    renderInBrowser("/planner");
    const refuse = vi.spyOn(window.history, "replaceState").mockImplementation(() => {
      throw new DOMException("Attempt to use history.replaceState() more than 100 times per 10 seconds", "SecurityError");
    });
    fireEvent.click(screen.getByRole("button", { name: "Raise Faith" }));
    expect(screen.getByRole("heading", { level: 1, name: "Planner" })).toBeInTheDocument();
    expect(screen.getByRole("spinbutton", { name: "Faith" })).toHaveValue(1);
    expect(window.location.hash).toBe("#/planner");
    refuse.mockRestore();
    act(() => { vi.advanceTimersByTime(200); });
    expect(window.location.hash).toBe(`#${linkTo(withAttributes({ Faith: 1 }))}`);
  });

  it("copies the link of the current build", async () => {
    const user = userEvent.setup();
    renderAt("/planner");
    await pickMain(user, "Midas");
    await user.selectOptions(screen.getByRole("combobox", { name: "Main Mysterium" }), "III");
    await user.click(screen.getByRole("button", { name: "Copy link" }));
    expect(await screen.findByText("Link copied")).toBeInTheDocument();
    const link = await navigator.clipboard.readText();
    // Copy link encodes the build itself; the address catches up when the write window ends.
    await waitFor(() => expect(link).toBe(`${pageAddress()}#${path()}`));
    expect(link).toMatch(/#\/b\/[A-Za-z0-9+$-]+$/);
    expect(decodeLink(payloadOf(link), gameData, OPTS)).toEqual({ state: withMainState("midas", 3), notes: [] });
  });

  it("shows the link in a read-only field when copying fails", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
    renderAt(linkTo(withMainState("midas")));
    await user.click(screen.getByRole("button", { name: "Copy link" }));
    const field = await screen.findByRole("textbox", { name: "Share link" });
    expect(field).toHaveValue(`${pageAddress()}#${linkTo(withMainState("midas"))}`);
    expect(field).toHaveAttribute("readonly");
    expect(screen.getByText("Copy this link:")).toBeInTheDocument();
    expect(screen.queryByText("Link copied")).not.toBeInTheDocument();
  });

  it("does not show the share field again after the Library and back", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
    renderInBrowser(linkTo(withMainState("midas")));
    await user.click(screen.getByRole("button", { name: "Copy link" }));
    expect(await screen.findByRole("textbox", { name: "Share link" })).toHaveFocus();
    await user.click(within(screen.getByRole("navigation", { name: "Main" })).getByRole("link", { name: "Library" }));
    await goBack();
    expect(screen.getByRole("button", { name: "Main: Midas" })).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Share link" })).toBeNull();
  });

  it("opens a copied link with the same build and big number (smoke test, spec §9)", async () => {
    const user = userEvent.setup();
    const first = renderAt("/planner");
    await pickMain(user, "Midas");
    const big = bigNumber();
    expect(big).toBe(formatDps(resultOf(withMain("midas")).main!.sustainedDps));
    await user.click(screen.getByRole("button", { name: "Copy link" }));
    await screen.findByText("Link copied");
    const link = await navigator.clipboard.readText();
    first.unmount();
    renderAt(`/b/${payloadOf(link)}`);
    expect(screen.getByRole("button", { name: "Main: Midas" })).toBeInTheDocument();
    expect(bigNumber()).toBe(big);
  });

  it("writes the clamped extremes of the fields into a link that reads without notes", async () => {
    const user = userEvent.setup();
    renderAt("/planner");
    await pickMain(user, "Midas");
    const distance = within(results()).getByRole("spinbutton", { name: "Distance in metres" });
    const weakSpot = within(results()).getByRole("spinbutton", { name: "Weak spot hits (%)" });
    enter(distance, "500");
    enter(weakSpot, "150");
    expect(distance).toHaveValue(maxDistanceM(gameData));
    expect(weakSpot).toHaveValue(100);
    const state = withMainState("midas");
    state.scenario = { ...state.scenario, distance: maxDistanceM(gameData), overrides: { "A-WEAKSPOT": 1 } };
    await waitFor(() => expect(decodeLink(payloadOf(path()), gameData, OPTS)).toEqual({ state, notes: [] }));
  });
});

describe("planner explanations and units", () => {
  const results = () => screen.getByRole("complementary", { name: "Results" });
  const pickInto = async (user: ReturnType<typeof userEvent.setup>, opener: string, title: string, name: string) => {
    await user.click(screen.getByRole("button", { name: opener }));
    await user.click(within(screen.getByRole("dialog", { name: title })).getByRole("button", { name }));
  };
  it("explains the weak spot field and keeps its accessible name", () => {
    renderPlanner();
    const field = within(results()).getByRole("spinbutton", { name: "Weak spot hits (%)" });
    expect(within(results()).getByText("Weak spot hits")).toBeInTheDocument();
    expect(within(results()).getByText("%")).toBeInTheDocument();
    expect(within(results()).getByText("Share of your shots that hit a weak spot, such as the head. Those hits are critical hits."))
      .toBeInTheDocument();
    expect(field).toHaveValue(40);
  });

  it("explains which target Main and Backup are measured on", () => {
    renderPlanner();
    expect(within(results()).getByText("Main is measured on this target, Backup on the other one. A chosen enemy counts for both."))
      .toBeInTheDocument();
  });

  it("shows the enemy card only while the target is Enemy and brings it back", async () => {
    const user = userEvent.setup();
    renderPlanner();
    await pickInto(user, "Enemy", "Choose enemy", "Husk");
    expect(screen.getByRole("button", { name: "Enemy: Husk" })).toBeInTheDocument();
    await user.click(within(results()).getByRole("button", { name: "Boss" }));
    expect(screen.queryByRole("button", { name: "Enemy: Husk" })).not.toBeInTheDocument();
    await user.click(within(results()).getByRole("button", { name: "Enemy" }));
    expect(screen.getByRole("button", { name: "Enemy: Husk" })).toBeInTheDocument();
    expect(within(results()).getByRole("button", { name: "Enemy" })).toHaveAttribute("aria-pressed", "true");
  });

  it("leaves the distance field empty with the rule distance as placeholder until a distance is set", () => {
    renderPlanner();
    const field = within(results()).getByRole("spinbutton", { name: "Distance in metres" });
    expect(field).toHaveValue(null);
    expect(field).toHaveAttribute("placeholder", String(gameData.game.torments.rangeRuleM));
    fireEvent.change(field, { target: { value: "25" } });
    expect(field).toHaveValue(25);
    expect(within(results()).getByRole("radio", { name: "All weapons at" })).toBeChecked();
  });

  it("keeps a number and its unit together with a no-break space", () => {
    expect(formatMeters(22.8)).toBe(`22.8${NBSP}m`);
    expect(formatMeters(22.8)).not.toContain(" ");
  });
});

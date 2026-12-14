import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { gameData } from "../../data";
import { MathPage } from "./MathPage";

const renderPage = () => render(<MemoryRouter><MathPage /></MemoryRouter>);

describe("MathPage", () => {
  it("lists Prophecies apart from omens under Not in math", () => {
    renderPage();
    const list = screen.getByRole("heading", { name: "Not in math" }).nextElementSibling as HTMLElement;
    const items = within(list).getAllByRole("listitem").map((li) => li.textContent ?? "");
    expect(items).toContain("Omens");
    expect(items.some((text) => text.includes("they never change the DPS"))).toBe(true);
    expect(items).not.toContain("Prophecies and omens");
  });

  it("shows the formulas and the section headings", () => {
    renderPage();
    expect(screen.getByRole("heading", { level: 1, name: "How it's calculated" })).toBeInTheDocument();
    for (const f of ["E_hit = D × bonuses × crit × status × resistance × falloff × Torment",
      "weak spot = base × (1 + (multiplier − 1) × weapon factor)", "uptime = 1 − (1 − u)^d",
      "status = (1 + Burn) × (1 + Freeze) × (1 + Stun)", "Decay tick with Burn = tick × (1 + Burn) × 1.5"]) expect(screen.getByText(f)).toBeInTheDocument();
    for (const h of ["Damage per hit", "Critical hits", "Attributes", "Distance", "Fire cycle", "Status effects", "Targets", "Torments"]) {
      expect(screen.getByRole("heading", { level: 2, name: h })).toBeInTheDocument();
    }
    expect(screen.getByText(/Numbers come from the game's files, from the Witchfire Wiki/)).toBeInTheDocument();
  });

  it("keeps every number with its unit", () => {
    renderPage();
    expect(document.body.textContent).not.toMatch(/\d (m|s|%)(?![A-Za-z])/);
    expect(document.body.textContent).toContain("5 rosary slots");
  });

  it("explains Hangfire's slug explosions in the fire cycle", () => {
    renderPage();
    expect(screen.getByText(/The explosions come during the reload, so they count in sustained DPS and in damage per full ammo, but not in burst DPS or time to kill \(A-HANGFIRE, A-HANGFIRE-RULES, A-HANGFIRE-TAIL\)\./)).toBeInTheDocument();
  });

  it("puts each table in a named region", () => {
    renderPage();
    for (const name of ["Assumptions", "Attribute stats", "Status durations by rank"]) {
      expect(within(screen.getByRole("region", { name })).getByRole("table")).toBeInTheDocument();
    }
  });

  it("explains how the best builds are chosen in six points", () => {
    renderPage();
    const heading = screen.getByRole("heading", { level: 2, name: "Best builds" });
    const list = heading.nextElementSibling?.tagName === "UL" ? heading.nextElementSibling : heading.nextElementSibling?.nextElementSibling;
    expect(list?.tagName).toBe("UL");
    expect(within(list as HTMLElement).getAllByRole("listitem")).toHaveLength(6);
    expect(within(list as HTMLElement).getAllByRole("listitem")[0]).toHaveTextContent(
      "Each Torment has a default playstyle, and its builds follow that playstyle's rules (see Playstyles).");
  });

  it("scopes the five rules to the Torments page and describes Better swaps separately", () => {
    renderPage();
    expect(screen.getByText(/^The Torments page looks for the build with the highest score\./)).toBeInTheDocument();
    const swaps = screen.getByText(/^Better swaps does not search for a whole build/);
    expect(swaps).toHaveTextContent("one change at a time");
    expect(swaps).toHaveTextContent("your own attributes, Gnosis and Mysterium");
    expect(swaps).toHaveTextContent("never suggests weapons or Arcana");
    expect(swaps).toHaveTextContent(
      "Because it keeps your attributes and looks at Main DPS alone, it can still suggest a change to a build opened from the Torments page.",
    );
  });

  it("describes the builder after Best builds, with Mysterium III and the Prophecy ranking", () => {
    renderPage();
    const best = screen.getByRole("heading", { level: 2, name: "Best builds" });
    const builder = screen.getByRole("heading", { level: 2, name: "The builder" });
    expect(best.compareDocumentPosition(builder) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByText(/Every new item, and a Backup the builder picks, counts at Mysterium III/)).toBeInTheDocument();
    expect(screen.getByText(/can therefore replace yours at a lower Mysterium/)).toHaveTextContent(
      "after Apply, Better swaps or a second build may suggest yours back at Mysterium III.");
    expect(screen.getByText(/A change is offered only if one of the three rises\./)).toHaveTextContent(
      "The one exception is the Prophecies: when only they would change, the builder offers just those.");
    expect(screen.getByText(/At Gnosis IV and above it replaces the Prophecies you had/)).toHaveTextContent(
      "below Gnosis IV there are no Prophecy slots, so it leaves yours as they are.");
    const prophecies = screen.getByText(/^Each Prophecy is scored by/);
    expect(prophecies).toHaveTextContent("Arcana");
    expect(prophecies).toHaveTextContent("The Torment builds get their Prophecies by the same rule.");
    expect(screen.getByText(/it is not proven optimal/)).toBeInTheDocument();
    expect(screen.queryByText(/provably|guaranteed/i)).toBeNull();
  });

  it("explains stages, crit, distance and the 18 m rule with numbers from the data", () => {
    renderPage();
    expect(screen.getByText(/Two stages are exceptions/)).toHaveTextContent("each bonus is its own factor");
    expect(screen.getByText(/Two stages are exceptions/)).toHaveTextContent("Freeze and Stun together give ×3.");
    expect(screen.getByText(/PostAdd bonuses: Freeze/)).toHaveTextContent("each multiplies on its own");
    expect(screen.getByText(/The standard weak spot has a base/)).toHaveTextContent("×1.34");
    expect(screen.getByText(/Torment IV evaluates every weapon at 18 m/)).toBeInTheDocument();
    expect(screen.getByText(/aimed range is the hip-fire range × the weapon's optics multiplier/)).toBeInTheDocument();
    expect(screen.getByText(/Torment III and IV judge range/)).toHaveTextContent("18 m");
  });

  it("shows the attribute stats and the status durations from the game data", () => {
    renderPage();
    const stats = within(screen.getByRole("table", { name: "Attribute stats" }));
    expect(stats.getByText("Elemental Duration")).toBeInTheDocument();
    expect(screen.getByText(/Blessed Aim chance runs from 0 to 35 %/)).toBeInTheDocument();
    const dur = screen.getByRole("table", { name: "Status durations by rank" });
    const freeze = within(dur).getAllByRole("row").find((r) => within(r).queryByText("Freeze"))!;
    expect(within(freeze).getAllByRole("cell").map((c) => c.textContent)).toEqual(["Freeze", "8 s", "3 s", "2 s"]);
    const burn = within(dur).getAllByRole("row").find((r) => within(r).queryByText("Burn"))!;
    expect(within(burn).getAllByRole("cell").map((c) => c.textContent)).toEqual(["Burn", "—", "7 s", "—"]);
  });

  it("describes torments from the data", () => {
    renderPage();
    expect(screen.getByText(/Torment I multiplies ranged damage by 1.5/)).toHaveTextContent("health ×2 and ×0.5");
  });

  it("lists every assumption with its default and status", () => {
    renderPage();
    const rows = within(screen.getByRole("table", { name: "Assumptions" })).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(gameData.assumptions.length);
    const weakspot = rows.find((r) => within(r).queryByText("A-WEAKSPOT"))!;
    expect(within(weakspot).getByText("40 %")).toBeInTheDocument();
    expect(within(weakspot).getByText("assumed")).toBeInTheDocument();
    const crit = rows.find((r) => within(r).queryByText("A-CRIT"))!;
    expect(within(crit).getByRole("link", { name: "measured, wiki source for A-CRIT" })).toHaveAttribute("href", "https://witchfire.wiki.gg/wiki/Game_Mechanics#Critical_Hit");
    for (const id of ["A-ATTR-INPUT", "A-MAXAMMO", "A-ADS-RANGE"]) expect(within(rows.find((r) => within(r).queryByText(id))!).getByText("measured")).toBeInTheDocument();
    expect(rows.some((r) => within(r).queryByText("game-files"))).toBe(true);
  });

  it("names every source link with its status and assumption", () => {
    renderPage();
    const sourced = gameData.assumptions.filter((a) => a.source);
    expect(sourced.length).toBeGreaterThan(0);
    const names = screen.getAllByRole("link").filter((l) => l.getAttribute("href")?.startsWith("http")).map((l) => l.getAttribute("aria-label"));
    expect(names).toEqual(sourced.map((a) => `${a.status}, wiki source for ${a.id}`));
    expect(screen.getByRole("link", { name: "measured, wiki source for A-CRIT" })).toBeInTheDocument();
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
    expect(screen.getByText(/Decay ticks/)).toHaveTextContent("Decay ticks 4 times per second (A-DECAY-TICK),");
    expect(screen.getByText(/An enemy.s type is Minor/)).toHaveTextContent("and an enemy that is both has four times the health (A-VARIANT)");
    expect(screen.getByText(/where Shock chains and crowd hits land/)).toHaveTextContent(
      "A Crowd is the main target plus 2 extra Minor enemies (A-CROWD), where Shock chains and crowd hits land. " +
      "A Boss is one Boss-type enemy and counts as powerful.");
    expect(screen.getByText("Direct spell damage")).toBeInTheDocument();
  });

  it("counts Whispered enemies as powerful, as the engine does", () => {
    renderPage();
    expect(screen.getByText(/Powerful means/)).toHaveTextContent("Powerful means Miniboss, Boss or Whispered (A-POWERFUL).");
  });

  it("explains the Wailing Tower ranking before Not in math", () => {
    renderPage();
    const tower = screen.getByRole("heading", { level: 2, name: "Wailing Tower" });
    const notIn = screen.getByRole("heading", { level: 2, name: "Not in math" });
    expect(tower.compareDocumentPosition(notIn) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByText(/^The Tower tab ranks the Corrupted Arcana/)).toHaveTextContent(
      "Its score is the loss of Main DPS, plus half the loss of Backup DPS, plus a quarter of the loss of Demonic damage per load.");
    expect(screen.getByText(/^The Tower tab ranks the Corrupted Arcana/).textContent).toContain(
      "Below 0.5\u00A0% it is Free, up to 5\u00A0% Mild, up to 15\u00A0% Moderate, and above that Severe.");
    expect(screen.getByText(/^The Tower tab ranks the Corrupted Arcana/).textContent).toContain(
      "A taken one keeps its place, and its row shows the tier of another copy.");
    const rows = within(screen.getByRole("table", { name: "Assumptions" })).getAllByRole("row");
    expect(rows.some((r) => within(r).queryByText("A-CORRUPT-STACK"))).toBe(true);
  });

  it("explains the playstyles between The builder and Wailing Tower", () => {
    renderPage();
    const builder = screen.getByRole("heading", { level: 2, name: "The builder" });
    const styles = screen.getByRole("heading", { level: 2, name: "Playstyles" });
    const tower = screen.getByRole("heading", { level: 2, name: "Wailing Tower" });
    expect(builder.compareDocumentPosition(styles) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(styles.compareDocumentPosition(tower) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByText(/Within these rules the search picks the highest score, as before\./)).toBeInTheDocument();
    expect(screen.getByText(/A distance you set in the planner stays/)).toHaveTextContent(
      "With a playstyle other than Any, the builder always offers the best build it finds within these rules, even if your current build scores higher, " +
      "and the proposal names any rule that your attributes or rosary slots cannot meet. A distance you set in the planner stays; otherwise Apply sets the playstyle's distance.");
    const items = screen.getAllByRole("listitem").map((li) => li.textContent);
    expect(items).toContain("Long range is measured at 25\u00A0m and takes a Main with long range.");
    expect(items).toContain("Close range is measured at 7\u00A0m and takes a Main with close range.");
    expect(items.some((t) => t?.startsWith("Hit and run is measured at 12\u00A0m and takes"))).toBe(true);
    expect(items).toContain("Torment I: Close range");
    expect(items).toContain("Torment IV: Hit and run");
    expect(items).toContain(
      "Torment Alpha: Close range when a modifier makes firearms deal normal damage only to close enemies, otherwise Hit and run.");
    const rows = within(screen.getByRole("table", { name: "Assumptions" })).getAllByRole("row");
    expect(rows.some((r) => within(r).queryByText("A-STYLE-RANGE"))).toBe(true);
  });

  it("says that a playstyle keeps your weapons in the builder and how it fills an empty Backup", () => {
    renderPage();
    const sentence = "In the builder the weapons stay yours, so a playstyle does not filter the Main, and an empty Backup is filled " +
      "only with a weapon that costs no stamina or whose bead the build already has.";
    const paragraph = screen.getByText(/A distance you set in the planner stays/).textContent ?? "";
    expect(paragraph).toContain(`otherwise Apply sets the playstyle's distance. ${sentence}`);
    expect(paragraph.endsWith(sentence)).toBe(true);
  });

  it("explains the vault builds between Playstyles and Wailing Tower", () => {
    renderPage();
    const styles = screen.getByRole("heading", { level: 2, name: "Playstyles" });
    const vaults = screen.getByRole("heading", { level: 2, name: "Witch Vaults" });
    const tower = screen.getByRole("heading", { level: 2, name: "Wailing Tower" });
    expect(styles.compareDocumentPosition(vaults) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(vaults.compareDocumentPosition(tower) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const text = screen.getByText(/^The Vaults tab ranks builds for each Witch Vault/);
    expect(text.textContent).toBe(
      "The Vaults tab ranks builds for each Witch Vault by the Main's sustained DPS averaged over the vault's enemies, "
      + "guardians included, each counted once and with the same weight (A-VAULT-WEIGHTS). Each enemy is measured alone, "
      + "so Shock chains and hits on other enemies do not count. A build is computed at the lowest Gnosis that opens the "
      + "vault, so it fits that rosary and those Prophecy slots, with Mysterium III, the attributes its beads need, only "
      + "the items unlocked by that Gnosis, no Torment and the playstyle's distance. Items we have no unlock data for "
      + "count as available, and a vault's own rewards count as locked in that vault; the unlock levels come from the "
      + "Witchfire wiki and the game files. At a low Gnosis a playstyle may get no dash ring, no Demonic weapon or no "
      + "build at all when nothing it needs is unlocked yet. The playstyle rules are the same as on the Torments page. "
      + "A guardian's time is its health, raised where the game files show the vault's "
      + "boost (A-VAULT-BOSS-HP), divided by the Main's sustained DPS against it. Traps and puzzles are not in the math. "
      + "Open in planner shows the build on the Crowd target, which resists nothing and counts those extra hits. The vault "
      + "timers and Velmorne's guardian, the High Executioner, come from the game files; the enemy lists and notes come "
      + "from the Witchfire wiki pages of the vaults.",
    );
    expect(screen.getByText("Outskirts: Gnosis IV, 16 enemies")).toBeInTheDocument();
    const rows = within(screen.getByRole("table", { name: "Assumptions" })).getAllByRole("row");
    for (const id of ["A-VAULT-WEIGHTS", "A-VAULT-BOSS-HP"]) expect(rows.some((r) => within(r).queryByText(id))).toBe(true);
  });
});

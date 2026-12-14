import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { gameData, versionChanges } from "../../data";
import { CURRENT_GAME_VERSION } from "../../data/version";
import { evaluateBuild } from "../../engine";
import { prophecyShortName } from "../optimizer/prophecies";
import { STYLE_LABELS, TORMENT_STYLES } from "../optimizer/styles";
import { formatDps } from "../planner/format";
import { decodeLink } from "../planner/link";
import { findVault, guardianSeconds, vaultResults, vaultState } from "./model";
import { storedVaultBuilds } from "./stored";
import { VaultBuildCards } from "./VaultBuildCards";

const outskirts = findVault("outskirts", gameData)!;
const stored = storedVaultBuilds("outskirts", "hitAndRun")!;
const NBSP = "\u00A0";

const renderCards = () =>
  render(<MemoryRouter><VaultBuildCards vault={outskirts} style="hitAndRun" /></MemoryRouter>);
const cardsOf = () => within(screen.getByRole("list", { name: "Best builds" })).getAllByRole("listitem");
const nameOf = (slug: string) => gameData.enemies.find((e) => e.slug === slug)?.name ?? slug;

describe("VaultBuildCards", () => {
  it("shows three cards with the vault DPS", () => {
    renderCards();
    const cards = cardsOf();
    expect(cards).toHaveLength(3);
    cards.forEach((card, i) => {
      expect(within(card).getByText("Vault DPS")).toBeInTheDocument();
      expect(within(card).getByText(formatDps(stored[i]!.score))).toBeInTheDocument();
      expect(within(card).getByRole("link", { name: `Open in planner, build #${i + 1}` })).toBeInTheDocument();
    });
  });

  it("times each guardian", () => {
    renderCards();
    cardsOf().forEach((card, i) => {
      const state = vaultState(stored[i]!.pick, outskirts, "hitAndRun", gameData);
      const rows = vaultResults(state.build, state.scenario, outskirts, gameData);
      const parts = outskirts.guardians.map((g) => {
        const dps = rows.find((r) => r.slug === g.slug)?.main?.sustainedDps ?? 0;
        const seconds = guardianSeconds(g, dps, outskirts, gameData);
        return `${nameOf(g.slug)} ${seconds === null ? "\u2014" : `~${Math.round(seconds)}${NBSP}s`}`;
      });
      expect(card.textContent).toContain(parts.join(" \u00B7 "));
      expect(card.textContent).not.toMatch(/Infinity|NaN/);
    });
  });

  it("lists the stored Prophecies", () => {
    renderCards();
    cardsOf().forEach((card, i) => {
      const names = stored[i]!.prophecies.map((slug) => {
        const p = gameData.prophecies.find((x) => x.slug === slug)!;
        return prophecyShortName(p.name);
      });
      if (names.length > 0) expect(card).toHaveTextContent(`Prophecies: ${names.join(" \u00B7 ")}`);
      else expect(card).not.toHaveTextContent("Prophecies:");
    });
  });

  it("links to the planner at the vault's Gnosis with the Prophecies", () => {
    renderCards();
    cardsOf().forEach((card, i) => {
      const href = within(card).getByRole("link", { name: /^Open in planner/ }).getAttribute("href")!;
      const { state } = decodeLink(href.slice("/b/".length), gameData, { version: CURRENT_GAME_VERSION, changes: versionChanges });
      expect(state.build.gnosis).toBe(4);
      expect(state.build.prophecies).toEqual(stored[i]!.prophecies);
      expect(state.scenario.target).toBe("crowd");
      expect(state.scenario.distance).toBe(12);
      // Sanity: the linked build evaluates.
      expect(evaluateBuild(state.build, state.scenario, gameData).main).not.toBeNull();
    });
  });

  it("explains the numbers above the cards", () => {
    renderCards();
    expect(
      screen.getByText(
        "Computed with Mysterium III against this vault's enemies, each measured alone, so Shock chains and hits on "
        + "other enemies do not count. Uses only items unlocked by Gnosis IV; items we have no unlock data for count as "
        + "available. The planner opens on the Crowd target, which resists nothing and counts those extra hits, so its "
        + "numbers and Better swaps can differ. Guardian times use base health; the vault may give guardians more.",
        { normalizer: (t) => t.replace(/\s+/g, " ").trim() },
      ),
    ).toBeInTheDocument();
  });

  it("shows as many cards as stored builds", () => {
    for (const vault of gameData.vaults) {
      const numeral = gameData.gnosis.find((g) => g.level === vault.gnosis)!.numeral;
      for (const style of TORMENT_STYLES) {
        const { unmount } = render(<MemoryRouter><VaultBuildCards vault={vault} style={style} /></MemoryRouter>);
        const count = storedVaultBuilds(vault.id, style)!.length;
        const none = `No ${STYLE_LABELS[style]} build at Gnosis ${numeral}: each Main for this playstyle unlocks later or `
          + "needs a bead that does.";
        if (count > 0) {
          expect(cardsOf(), `${vault.id} ${style}`).toHaveLength(count);
          expect(screen.queryByText(none)).not.toBeInTheDocument();
        } else {
          expect(screen.queryByRole("list", { name: "Best builds" }), `${vault.id} ${style}`).not.toBeInTheDocument();
          expect(screen.getByText(none)).toBeInTheDocument();
        }
        unmount();
      }
    }
  });

  it("shows only Main and Backup when no Demonic is unlocked", () => {
    const island = findVault("island-of-the-damned", gameData)!;
    const { pick } = storedVaultBuilds(island.id, "hitAndRun")![0]!;
    expect(pick.demonic).toBeNull();
    const weaponName = (slug: string | null) => gameData.weapons.find((w) => w.slug === slug)!.name;
    const line = [pick.main, pick.backup].map(weaponName).join(" · ");
    render(<MemoryRouter><VaultBuildCards vault={island} style="hitAndRun" /></MemoryRouter>);
    // Exact text: the weapon line holds the two names and no third.
    expect(within(cardsOf()[0]!).getByText(line).textContent).toBe(line);
  });

  it("says so when a playstyle has no build at the vault's Gnosis", () => {
    const island = findVault("island-of-the-damned", gameData)!;
    expect(storedVaultBuilds(island.id, "close")).toEqual([]);
    render(<MemoryRouter><VaultBuildCards vault={island} style="close" /></MemoryRouter>);
    expect(screen.queryByRole("list", { name: "Best builds" })).not.toBeInTheDocument();
    expect(
      screen.getByText("No Close range build at Gnosis I: each Main for this playstyle unlocks later or needs a bead that does."),
    ).toBeInTheDocument();
    expect(screen.getByText(/^Computed with Mysterium III/)).toHaveTextContent("Uses only items unlocked by Gnosis I;");
  });
});

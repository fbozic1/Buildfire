import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { gameData, versionChanges } from "../../data";
import { CURRENT_GAME_VERSION } from "../../data/version";
import { evaluateBuild } from "../../engine";
import { prophecyShortName } from "../optimizer/prophecies";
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
        + "other enemies do not count. Some items may unlock at a higher Gnosis. The planner opens on the Crowd target, "
        + "which resists nothing and counts those extra hits, so its numbers and Better swaps can differ. "
        + "Guardian times use base health; the vault may give guardians more.",
        { normalizer: (t) => t.replace(/\s+/g, " ").trim() },
      ),
    ).toBeInTheDocument();
  });
});

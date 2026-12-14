import { useMemo } from "react";
import { Link } from "react-router";
import { gameData } from "../../data";
import type { Vault } from "../../data/schema";
import { CURRENT_GAME_VERSION } from "../../data/version";
import { AttributeSchema } from "../../data/schema";
import { prophecyShortName } from "../optimizer/prophecies";
import { staminaLine, STYLE_DISTANCE_M, STYLE_LABELS, styleBeads, styleLine, type TormentStyle } from "../optimizer/styles";
import { DASH, formatDps } from "../planner/format";
import { encodeLink } from "../planner/link";
import { guardianSeconds, vaultResults, vaultState, vaultWhy } from "./model";
import { storedVaultBuilds } from "./stored";
import styles from "./Vaults.module.css";

const NBSP = "\u00A0";
const nameOf = (slug: string) => gameData.weapons.find((w) => w.slug === slug)?.name ?? slug;
const enemyName = (slug: string) => gameData.enemies.find((e) => e.slug === slug)?.name ?? slug;

export function VaultBuildCards({ vault, style }: { vault: Vault; style: TormentStyle }) {
  const cards = useMemo(() => (storedVaultBuilds(vault.id, style) ?? []).map((build, i) => {
    const { pick } = build;
    const state = vaultState(pick, vault, style, gameData);
    const rows = vaultResults(state.build, state.scenario, vault, gameData);
    const guardians = vault.guardians.map((g) => {
      const dps = rows.find((r) => r.slug === g.slug)?.main?.sustainedDps ?? 0;
      const seconds = guardianSeconds(g, dps, vault, gameData);
      return `${enemyName(g.slug)} ${seconds === null ? DASH : `~${Math.round(seconds)}${NBSP}s`}`;
    });
    const needs = AttributeSchema.options
      .filter((a) => state.build.attributes[a] > 0)
      .map((a) => `${a} ${state.build.attributes[a]}`);
    return {
      rank: i + 1,
      score: build.score,
      guardians: guardians.length > 0 ? guardians.join(" \u00B7 ") : null,
      weapons: [pick.main, pick.backup, pick.demonic].filter((s): s is string => s !== null).map(nameOf).join(" \u00B7 "),
      style: styleLine(
        style, STYLE_DISTANCE_M[style], pick.ring, styleBeads(style, [pick.main, pick.backup], gameData), gameData,
      ),
      stamina: [pick.main, pick.backup].flatMap((slug) => {
        const line = slug === null ? null : staminaLine(slug, pick.beads, gameData);
        return slug !== null && line !== null ? [{ weapon: nameOf(slug), line }] : [];
      }),
      needs: needs.length > 0 ? `Needs ${needs.join(" \u00B7 ")}` : "No attribute requirements",
      prophecies: build.prophecies.length > 0
        ? `Prophecies: ${build.prophecies.map((slug) => prophecyShortName(gameData.prophecies.find((p) => p.slug === slug)?.name ?? slug)).join(" \u00B7 ")}`
        : null,
      why: vaultWhy(pick, vault, style, gameData),
      href: `/b/${encodeLink({ ...state, build: { ...state.build, prophecies: build.prophecies } }, CURRENT_GAME_VERSION)}`,
    };
  }), [vault, style]);
  const guardiansUnknown = vault.guardians.some((g) => g.healthMultiplier === null);
  const numeral = gameData.gnosis.find((g) => g.level === vault.gnosis)?.numeral ?? String(vault.gnosis);

  return (
    <section className={styles.builds}>
      <h2 className={styles.buildsTitle}>Best builds for {vault.name}</h2>
      <p className={styles.note}>
        Computed with Mysterium III against this vault&apos;s enemies, each measured alone, so Shock chains and hits on
        other enemies do not count. Uses only items unlocked by Gnosis {numeral}; items we have no unlock data for count
        as available. The planner opens on the Crowd target, which resists nothing and counts those extra hits, so its
        numbers and Better swaps can differ.
        {guardiansUnknown && " Guardian times use base health; the vault may give guardians more."}
      </p>
      {cards.length === 0 ? (
        <p className={styles.note}>
          No {STYLE_LABELS[style]} build at Gnosis {numeral}: each Main for this playstyle unlocks later or needs a bead
          that does.
        </p>
      ) : (
        <ol className={styles.cards} aria-label="Best builds">
          {cards.map((card) => (
            <li key={card.rank} className={styles.card}>
              <p className="label">#{card.rank}</p>
              <p className="label">Vault DPS</p>
              <p className={`num ${styles.bigNumber}`}>{formatDps(card.score)}</p>
              {card.guardians !== null && <p className={styles.needs}>{card.guardians}</p>}
              <p className={styles.weapons}>{card.weapons}</p>
              {card.style !== null && <p className={styles.needs}>{card.style}</p>}
              {card.stamina.map((s) => (
                <p key={s.weapon} className={styles.needs}>
                  <span>{s.weapon}</span>{" \u00B7 "}<span>{s.line}</span>
                </p>
              ))}
              {card.prophecies !== null && <p className={styles.needs}>{card.prophecies}</p>}
              <p className={styles.needs}>{card.needs}</p>
              <p className={styles.why}>{card.why}</p>
              <Link to={card.href} className={styles.open} aria-label={`Open in planner, build #${card.rank}`}>
                Open in planner
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

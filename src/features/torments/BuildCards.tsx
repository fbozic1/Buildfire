import { useMemo, useRef } from "react";
import { gameData } from "../../data";
import { CURRENT_GAME_VERSION } from "../../data/version";
import { AttributeSchema } from "../../data/schema";
import { evaluateBuild } from "../../engine";
import { bareState, tormentKeys, toPlannerState, type TormentSettings } from "../optimizer/model";
import { staminaLine, STYLE_DISTANCE_M, styleBeads, styleLine } from "../optimizer/styles";
import { prophecyShortName, rankProphecies, withProphecies } from "../optimizer/prophecies";
import { whySentence } from "../optimizer/why";
import { DASH, formatDps } from "../planner/format";
import { encodeLink } from "../planner/link";
import { Link } from "react-router";
import { useTormentBuilds } from "./useTormentBuilds";
import styles from "./Torments.module.css";

type Torment = (typeof gameData.torments)[number];

const nameOf = (slug: string) => gameData.weapons.find((w) => w.slug === slug)?.name ?? slug;

export function BuildCards({ torment, settings, waiting }: {
  torment: Torment;
  settings: TormentSettings;
  /** A newer weak spot waits to reach `settings`: computing, and never the builds or the error of the older one. */
  waiting: boolean;
}) {
  const tormentBuilds = useTormentBuilds(settings);
  const { builds, retry } = tormentBuilds;
  const title = useRef<HTMLHeadingElement | null>(null);
  const tryAgain = () => {
    retry();
    // Try again leaves the page while the builds are computed again: focus goes to the section's title.
    title.current?.focus();
  };
  // A weak spot changes nothing while three Alpha modifiers are still missing, so that message stays.
  const status = waiting && tormentBuilds.status !== "needsModifiers" ? "computing" : tormentBuilds.status;
  const keys = useMemo(() => tormentKeys(settings, gameData), [settings]);
  const showsAmmo = keys.has("noAmmoDrops");
  const cards = useMemo(() => builds.map((build, i) => {
    const state = toPlannerState(build.pick, settings, gameData);
    const main = evaluateBuild(state.build, state.scenario, gameData).main;
    const bareBuild = bareState(build.pick.main, settings, gameData);
    const bare = evaluateBuild(bareBuild.build, bareBuild.scenario, gameData).main;
    const choices = rankProphecies(state, gameData);
    const needs = AttributeSchema.options
      .filter((a) => state.build.attributes[a] > 0)
      .map((a) => `${a} ${state.build.attributes[a]}`);
    return {
      rank: i + 1,
      main,
      why: main && bare ? whySentence(main, bare, keys) : null,
      weapons: [build.pick.main, build.pick.backup, build.pick.demonic]
        .filter((s): s is string => s !== null).map(nameOf).join(" · "),
      style: styleLine(
        settings.style, STYLE_DISTANCE_M[settings.style], build.pick.ring,
        styleBeads(settings.style, [build.pick.main, build.pick.backup], gameData), gameData,
      ),
      stamina: [build.pick.main, build.pick.backup].flatMap((slug) => {
        const line = slug === null ? null : staminaLine(slug, build.pick.beads, gameData);
        return slug !== null && line !== null ? [{ weapon: nameOf(slug), line }] : [];
      }),
      needs: needs.length > 0 ? `Needs ${needs.join(" · ")}` : "No attribute requirements",
      prophecies: choices.length > 0
        ? `Prophecies: ${choices.map((c) => prophecyShortName(c.name)).join(" · ")}` : null,
      href: `/b/${encodeLink(withProphecies(state, choices), CURRENT_GAME_VERSION)}`,
    };
  }), [builds, settings, keys]);

  return (
    <section className={styles.builds}>
      <h2 ref={title} tabIndex={-1} className={styles.buildsTitle}>Best builds for {torment.name}</h2>
      <p className={styles.note}>
        Computed with Mysterium III, the attributes each build&apos;s beads need, and every item.{" "}
        In the planner, Better swaps keeps the attributes as they are and looks at Main DPS alone, so it may still suggest a change.
      </p>
      {showsAmmo && <p className={styles.note}>Ranked by Main DPS and damage per full ammo together.</p>}
      {status === "needsModifiers" && <p>Choose 3 modifiers to compute the best builds.</p>}
      <p role="status">{status === "computing" ? "Computing the best builds…" : ""}</p>
      {status === "error" && (
        <>
          <p role="alert">The best builds could not be computed.</p>
          <button type="button" className={styles.button} onClick={tryAgain}>Try again</button>
        </>
      )}
      {status === "done" && (
        <ol className={styles.cards} aria-label="Best builds">
          {cards.map((card) => (
            <li key={card.rank} className={styles.card}>
              <p className="label">#{card.rank}</p>
              <p className="label">Main DPS</p>
              <p className={`num ${styles.bigNumber}`}>{card.main ? formatDps(card.main.sustainedDps) : DASH}</p>
              {showsAmmo && card.main && (
                <p className={styles.ammoRow}>
                  <span className="label">Damage per full ammo</span>
                  <span className="num">{formatDps(card.main.ammoEconomy)}</span>
                </p>
              )}
              <p className={styles.weapons}>{card.weapons}</p>
              {card.style !== null && <p className={styles.needs}>{card.style}</p>}
              {card.stamina.map((s) => (
                <p key={s.weapon} className={styles.needs}>
                  <span>{s.weapon}</span>{" \u00B7 "}<span>{s.line}</span>
                </p>
              ))}
              {card.prophecies !== null && <p className={styles.needs}>{card.prophecies}</p>}
              <p className={styles.needs}>{card.needs}</p>
              {card.why !== null && <p className={styles.why}>{card.why}</p>}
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

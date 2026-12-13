import { useEffect, useMemo } from "react";
import { Link } from "react-router";
import { gameData, versionChanges } from "../../data";
import { CURRENT_GAME_VERSION } from "../../data/version";
import { decodeLink, encodeLink } from "../planner/link";
import { MYSTERIUM_LABELS } from "../planner/labels";
import { usePlanner } from "../planner/PlannerContext";
import { corruptedSlugs, costText, rankCorruptions, TIER_LABELS, TIER_ORDER } from "./ranking";
import { MAX_TAKEN, readBuild, useTaken, writeBuild } from "./takenStore";
import styles from "./TowerPage.module.css";

const VALID_SLUGS: ReadonlySet<string> = new Set(corruptedSlugs(gameData));
const LINK_OPTIONS = { version: CURRENT_GAME_VERSION, changes: versionChanges };
const weaponName = (slug: string) => gameData.weapons.find((w) => w.slug === slug)?.name ?? slug;

const TIPS = [
  "Every Corrupted Totem costs another Corrupted Arcanum. Use one only when you really need the health or ammo.",
  "The first floor always has a Divine Essence Totem and a Standard Ammo Totem.",
  "Look for Free ones first: a curse on something you don't use, or have already lost, costs nothing.",
  "Corrupted Arcana stay until the end of the expedition.",
];

export function TowerPage() {
  const { state, dispatch } = usePlanner();
  const { taken, take, undo, reset } = useTaken(VALID_SLUGS);
  const ranked = useMemo(() => rankCorruptions(state, taken, gameData), [state, taken]);
  const hasMain = state.build.weapons.main !== null;

  // An empty planner (a reload) gets the last remembered build back; a build with a Main weapon is remembered.
  useEffect(() => {
    if (hasMain) return;
    const payload = readBuild();
    if (payload === null) return;
    const { state: stored } = decodeLink(payload, gameData, LINK_OPTIONS);
    if (stored.build.weapons.main !== null) dispatch({ type: "load", state: stored });
  }, [hasMain, dispatch]);
  useEffect(() => {
    if (hasMain) writeBuild(encodeLink(state, CURRENT_GAME_VERSION));
  }, [hasMain, state]);

  const takenTotal = Object.values(taken).reduce((sum, n) => sum + n, 0);

  const { main, backup, demonic } = state.build.weapons;
  const buildParts = [
    main && `${weaponName(main.slug)} ${MYSTERIUM_LABELS[main.mysterium]}`,
    backup && `${weaponName(backup.slug)} ${MYSTERIUM_LABELS[backup.mysterium]}`,
    demonic && weaponName(demonic),
  ].filter(Boolean);

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Wailing Tower</h1>
      <p className={styles.intro}>
        Corrupted Arcana ranked for the build in your planner, cheapest first. Mark the ones you take; the rest are ranked again.
      </p>
      {main === null ? (
        <p className={styles.empty}>
          Pick a Main weapon in the planner first. <Link to="/planner">Open the planner</Link>
        </p>
      ) : (
        <>
          <div className={styles.top}>
            <p className={styles.build}>
              For: {buildParts.join(" \u00B7 ")} <Link to="/planner">Edit in planner</Link>
            </p>
            <div className={styles.bar}>
              <button type="button" className={styles.button} onClick={reset}>New expedition</button>
              <span className={styles.total}>Taken: {takenTotal}</span>
            </div>
          </div>
          <div className={styles.groups}>
          {TIER_ORDER.map((tier) => {
            const rows = ranked.filter((c) => c.tier === tier);
            if (rows.length === 0) return null;
            const headingId = `tower-tier-${tier}`;
            return (
              <section key={tier} aria-labelledby={headingId} className={styles.group}>
                <h2 id={headingId} className={styles.groupTitle}>{TIER_LABELS[tier]}</h2>
                <ul className={styles.list}>
                  {rows.map((c) => (
                    <li key={c.slug} className={c.taken > 0 ? `${styles.row} ${styles.rowTaken}` : styles.row}>
                      <span className={styles.name}>{c.name}</span>
                      <span className={styles.cost}>{costText(c)}</span>
                      <span className={styles.actions}>
                        {c.taken > 0 && (
                          <>
                            <span className={styles.takenMark}>
                              Taken {"\u00D7"}{c.taken}
                              {c.another !== null && <span>{` \u00B7 Another copy: ${TIER_LABELS[c.another]}`}</span>}
                            </span>
                            <button type="button" className={styles.button} aria-label={`Undo ${c.name}`} onClick={() => undo(c.slug)}>{"\u2212"}</button>
                          </>
                        )}
                        <button type="button" className={styles.button} aria-label={`Take ${c.name}`} disabled={c.taken >= MAX_TAKEN} onClick={() => take(c.slug)}>Take</button>
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
          </div>
          <section className={styles.tips} aria-labelledby="tower-tips">
            <h2 id="tower-tips" className={styles.groupTitle}>Tips</h2>
            <ul className={styles.tipList}>
              {TIPS.map((tip) => <li key={tip}>{tip}</li>)}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}

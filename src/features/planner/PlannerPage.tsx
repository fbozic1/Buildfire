import { Link } from "react-router";
import { BuilderProvider } from "./builder/BuilderContext";
import { LinkBanner } from "./LinkBanner";
import { usePlanner } from "./PlannerContext";
import styles from "./Planner.module.css";
import { ResultsColumn } from "./results/ResultsColumn";
import { Attributes } from "./sections/Attributes";
import { Gear } from "./sections/Gear";
import { Gnosis } from "./sections/Gnosis";
import { Rosary } from "./sections/Rosary";
import { RunExtras } from "./sections/RunExtras";
import { Spells, Weapons } from "./sections/Weapons";
import { Torment } from "./sections/Torment";
import { useLinkSync } from "./useLinkSync";

export function PlannerPage() {
  const { startOver, applyBuild } = useLinkSync();
  const { state } = usePlanner();
  const showGuideLink = state.build.weapons.main === null;
  return (
    <div className={styles.page}>
      <h1 id="planner-title" tabIndex={-1} className={styles.srOnly}>Planner</h1>
      <LinkBanner />
      <BuilderProvider apply={applyBuild}>
        <section className={styles.build} aria-label="Build">
          <div className={showGuideLink ? `${styles.toolbar} ${styles.toolbarSplit}` : styles.toolbar}>
            {showGuideLink && <Link to="/guide">New here? Read the guide</Link>}
            <button type="button" className={styles.button} onClick={startOver}>
              Start over
            </button>
          </div>
          <Gnosis />
          <Weapons />
          <Spells />
          <Gear />
          <Rosary />
          <Attributes />
          <Torment />
          <RunExtras />
        </section>
        <ResultsColumn />
      </BuilderProvider>
    </div>
  );
}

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
  const { dispatch } = usePlanner();
  useLinkSync();
  return (
    <div className={styles.page}>
      <h1 className={styles.srOnly}>Planner</h1>
      <LinkBanner />
      <section className={styles.build} aria-label="Build">
        <div className={styles.toolbar}>
          <button type="button" className={styles.button} onClick={() => dispatch({ type: "reset" })}>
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
    </div>
  );
}

import { formatDps } from "../format";
import { usePlanner } from "../PlannerContext";
import styles from "../Planner.module.css";

/** Temporary: only the headline number until the full results arrive. */
export function ResultsColumn() {
  const { result } = usePlanner();
  return (
    <aside className={styles.results} aria-label="Results">
      {result.main ? (
        <>
          <p className="label">Sustained DPS</p>
          <p className={`${styles.bigNumber} num`}>{formatDps(result.main.sustainedDps)}</p>
        </>
      ) : (
        <p className={styles.note}>Choose a Main weapon to see its DPS.</p>
      )}
    </aside>
  );
}

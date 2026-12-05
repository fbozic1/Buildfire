import { gameData } from "../../../data";
import type { GnosisLevelNumber } from "../../../engine";
import { usePlanner } from "../PlannerContext";
import styles from "../Planner.module.css";

export function Gnosis() {
  const { state, dispatch } = usePlanner();
  const level = gameData.gnosis.find((g) => g.level === state.build.gnosis);
  const note = level
    ? `Unlocks ${level.rosarySlots} rosary slots${level.prophecySlots > 0 ? ` and ${level.prophecySlots} prophecy slots` : ""}`
    : "";
  return (
    <section className={styles.section} aria-labelledby="planner-gnosis">
      <h2 id="planner-gnosis" className={styles.heading}>Gnosis</h2>
      <p className={styles.note}>{note}</p>
      <div className={styles.gnosisRow}>
        {gameData.gnosis.map((g) => (
          <button
            key={g.level}
            type="button"
            className={`${styles.gnosisButton} num`}
            aria-pressed={g.level === state.build.gnosis}
            onClick={() => dispatch({ type: "setGnosis", gnosis: g.level as GnosisLevelNumber })}
          >
            {g.numeral}
          </button>
        ))}
      </div>
    </section>
  );
}

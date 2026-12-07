import { gameData } from "../../../data";
import type { GnosisLevelNumber } from "../../../engine";
import { usePlanner } from "../PlannerContext";
import styles from "../Planner.module.css";

export function Gnosis() {
  const { state, dispatch } = usePlanner();
  const level = gameData.gnosis.find((g) => g.level === state.build.gnosis);
  const slots = (n: number, noun: string) => `${n} ${noun} slot${n === 1 ? "" : "s"}`;
  const note = level
    ? `Unlocks ${slots(level.rosarySlots, "rosary")}${level.prophecySlots > 0 ? ` and ${slots(level.prophecySlots, "prophecy")}` : ""}`
    : "";
  return (
    <section className={styles.section} aria-labelledby="planner-gnosis">
      <h2 id="planner-gnosis" tabIndex={-1} className={styles.heading}>Gnosis</h2>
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

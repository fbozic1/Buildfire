import { StyleSwitch } from "../../../components/StyleSwitch";
import { PLAY_STYLES } from "../../optimizer/styles";
import { usePlanner } from "../PlannerContext";
import styles from "../Planner.module.css";
import { useBuilder } from "./BuilderContext";

export function BuilderButton() {
  const { state } = usePlanner();
  const { status, style, setStyle, start, buttonRef } = useBuilder();
  const noMain = state.build.weapons.main === null;
  const computing = status === "computing";
  return (
    <div className={styles.builderStart}>
      <StyleSwitch styles={PLAY_STYLES} value={style} onChange={setStyle} />
      <button
        ref={buttonRef}
        type="button"
        className={`${styles.button} ${styles.builderButton}`}
        disabled={noMain || computing}
        aria-describedby={noMain ? "builder-needs-main" : "builder-note"}
        onClick={start}
      >
        Build the rest around these weapons
      </button>
      {noMain && <p id="builder-needs-main" className={styles.note}>Choose a Main weapon first.</p>}
      <p id="builder-note" className={styles.note}>Picks spells, items, beads and Prophecies for your attributes and Gnosis.</p>
      <p role="status" className={styles.note}>{computing ? "Computing the build…" : ""}</p>
    </div>
  );
}

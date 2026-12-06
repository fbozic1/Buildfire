import { useId } from "react";
import { usePlanner } from "./PlannerContext";
import styles from "./Planner.module.css";

/** What an opened link had to change: an older game version, values reset, items gone (spec §7.5). */
export function LinkBanner() {
  const { notes, setNotes } = usePlanner();
  const titleId = useId();
  if (notes.length === 0) return null;
  return (
    <div role="status" aria-labelledby={titleId} className={styles.banner}>
      <div>
        <h2 id={titleId} className={`label ${styles.bannerTitle}`}>About this link</h2>
        <ul className={styles.bannerList}>
          {notes.map((note, i) => <li key={i}>{note.text}</li>)}
        </ul>
      </div>
      <button type="button" className={styles.button} onClick={() => setNotes([])}>
        Dismiss
      </button>
    </div>
  );
}

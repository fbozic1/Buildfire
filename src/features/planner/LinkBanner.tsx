import { useId } from "react";
import { usePlanner } from "./PlannerContext";
import styles from "./Planner.module.css";

/** The notes the banner lists; any more are only counted. */
const MAX_NOTES = 5;

/** What an opened link had to change: an older game version, values reset, items gone (spec §7.5). */
export function LinkBanner() {
  const { notes, setNotes } = usePlanner();
  const titleId = useId();
  if (notes.length === 0) return null;
  const more = notes.length - MAX_NOTES;
  return (
    <div role="status" aria-labelledby={titleId} className={styles.banner}>
      <div>
        <h2 id={titleId} className={`label ${styles.bannerTitle}`}>About this link</h2>
        <ul className={styles.bannerList}>
          {notes.slice(0, MAX_NOTES).map((note, i) => <li key={i}>{note.text}</li>)}
        </ul>
        {more > 0 && <p className={styles.note}>{`And ${more} more.`}</p>}
      </div>
      <button type="button" className={styles.button} onClick={() => setNotes([])}>
        Dismiss
      </button>
    </div>
  );
}

import type { GnosisLevel } from "../../data/schema";
import styles from "./LibraryPage.module.css";

export function GnosisTable({ levels }: { levels: readonly GnosisLevel[] }) {
  // Each distinct note gets one marker (†, ††, …), shown at the rosary slots it qualifies and again below the table.
  const notes = [...new Set(levels.flatMap((g) => (g.notes ? [g.notes] : [])))];
  const markFor = (note: string) => "†".repeat(notes.indexOf(note) + 1);
  return (
    <>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col" className="label">Level</th>
              <th scope="col" className={`label ${styles.numCell}`}>Rosary slots</th>
              <th scope="col" className={`label ${styles.numCell}`}>Prophecy slots</th>
              <th scope="col" className="label">Unlocks</th>
            </tr>
          </thead>
          <tbody>
            {levels.map((g) => (
              <tr key={g.level}>
                <td className="num">{g.numeral}</td>
                <td className={`num ${styles.numCell}`}>
                  {g.rosarySlots}
                  {g.notes && (
                    <sup className={styles.noteMark}>
                      <span className={styles.visuallyHidden}> see note </span>
                      {markFor(g.notes)}
                    </sup>
                  )}
                </td>
                <td className={`num ${styles.numCell}`}>{g.prophecySlots}</td>
                <td>{g.unlocks.length > 0 ? g.unlocks.join(" · ") : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {notes.map((note) => (
        <p key={note} className={styles.note}>
          <span className={styles.noteMark}>{markFor(note)}</span> {note}
        </p>
      ))}
    </>
  );
}

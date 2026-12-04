import type { GnosisLevel } from "../../data/schema";
import styles from "./LibraryPage.module.css";

export function GnosisTable({ levels }: { levels: readonly GnosisLevel[] }) {
  return (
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
              <td className={`num ${styles.numCell}`}>{g.rosarySlots}</td>
              <td className={`num ${styles.numCell}`}>{g.prophecySlots}</td>
              <td>{g.unlocks.length > 0 ? g.unlocks.join(" · ") : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

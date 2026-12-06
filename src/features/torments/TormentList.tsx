import { NavLink } from "react-router";
import { gameData } from "../../data";
import styles from "./Torments.module.css";

export function TormentList() {
  return (
    <nav aria-label="Torments" className={styles.list}>
      {gameData.torments.map((t) => {
        const numeral = gameData.gnosis.find((g) => g.level === t.gnosis)?.numeral;
        return (
          <NavLink key={t.id} to={`/torments/${t.id}`} className={styles.item}>
            <b>{t.name}</b>
            <small>{t.id === "alpha" ? "3 random" : `Gnosis ${numeral ?? t.gnosis}`}</small>
          </NavLink>
        );
      })}
    </nav>
  );
}

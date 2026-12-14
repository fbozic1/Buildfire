import { NavLink } from "react-router";
import { gameData } from "../../data";
import styles from "./Vaults.module.css";

export function VaultList() {
  return (
    <nav aria-label="Vaults" className={styles.list}>
      {gameData.vaults.map((v) => {
        const numeral = gameData.gnosis.find((g) => g.level === v.gnosis)?.numeral ?? String(v.gnosis);
        return (
          <NavLink key={v.id} to={`/vaults/${v.id}`} className={styles.item}>
            <b>{v.name}</b>
            <small>Gnosis {numeral}</small>
          </NavLink>
        );
      })}
    </nav>
  );
}

import { useState } from "react";
import type { Weapon } from "../../data/schema";
import { ElementList } from "./ItemCard";
import { sortWeapons, type WeaponSortKey } from "./search";
import styles from "./LibraryPage.module.css";

type Column =
  | { label: string; sortKey: WeaponSortKey; numeric: boolean }
  | { label: string; sortKey?: undefined; numeric: false };

const COLUMNS: readonly Column[] = [
  { label: "Name", sortKey: "name", numeric: false },
  { label: "Type", numeric: false },
  { label: "Range", numeric: false },
  { label: "Elements", numeric: false },
  { label: "Damage", sortKey: "damage", numeric: true },
  { label: "Crit %", sortKey: "critDamagePct", numeric: true },
  { label: "Fire rate", sortKey: "rateOfFire", numeric: true },
  { label: "Reload", sortKey: "reloadSpeed", numeric: true },
  { label: "Mag", sortKey: "magSize", numeric: true },
  { label: "Reserves", sortKey: "ammoReserves", numeric: true },
];

export function WeaponTable({ weapons }: { weapons: readonly Weapon[] }) {
  const [sort, setSort] = useState<{ key: WeaponSortKey; dir: "asc" | "desc" }>({ key: "name", dir: "asc" });
  const rows = sortWeapons(weapons, sort.key, sort.dir);
  const toggle = (key: WeaponSortKey) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }));

  return (
    <>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              {COLUMNS.map((col) => {
                const cls = `label ${col.numeric ? styles.numCell : ""}`;
                if (!col.sortKey) return <th key={col.label} scope="col" className={cls}>{col.label}</th>;
                const active = sort.key === col.sortKey;
                const sortKey = col.sortKey;
                return (
                  <th
                    key={col.label}
                    scope="col"
                    className={cls}
                    aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
                  >
                    <button type="button" className={styles.sortButton} onClick={() => toggle(sortKey)}>
                      {col.label}
                      <span className={styles.sortArrow} aria-hidden="true">
                        {active ? (sort.dir === "asc" ? "▲" : "▼") : ""}
                      </span>
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((w) => (
              <tr key={w.slug}>
                <td>
                  <a href={w.wikiUrl} target="_blank" rel="noreferrer noopener">{w.name}</a>
                  {w.description && <span className={styles.subLine}>{w.description}</span>}
                </td>
                <td className={styles.noWrap}>
                  {w.weaponType}
                  {w.fireMode && <span className={styles.subLine}>{w.fireMode}</span>}
                </td>
                <td>{w.range}</td>
                <td><ElementList elements={w.elements} /></td>
                <td className={`num ${styles.numCell}`}>{w.damage}</td>
                <td className={`num ${styles.numCell}`}>{w.critDamagePct}</td>
                <td className={`num ${styles.numCell}`}>{w.rateOfFire}</td>
                <td className={`num ${styles.numCell}`}>{w.reloadSpeed}</td>
                <td className={`num ${styles.numCell}`}>{w.magSize}</td>
                <td className={`num ${styles.numCell}`}>{w.ammoReserves}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={styles.note}>Values as listed on the Witchfire Wiki.</p>
    </>
  );
}

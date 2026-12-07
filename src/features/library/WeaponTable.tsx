import { useId, useMemo, useState } from "react";
import { Link } from "react-router";
import { TableScroll } from "../../components/TableScroll";
import { gameData } from "../../data";
import type { Weapon } from "../../data/schema";
import { STANDARD_WEAK_SPOT, isApproximate, neutralSustainedDps, neutralWeaponStats, sectionMultiplier } from "../../engine";
import { ElementList } from "./ItemCard";
import { differsFromWiki } from "./wikiMark";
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
  { label: "DPS", sortKey: "dps", numeric: true },
];

/** Up to 2 decimals, no trailing zeros. */
const trim2 = (n: number) => String(Number(n.toFixed(2)));

/** The number, with a mark when the game's value differs from the wiki's. */
function Value({ text, differs, wiki }: { text: string; differs: boolean; wiki: number }) {
  return (
    <>
      {text}
      {differs && (
        <>
          <sup className={styles.sourceMark} title={`Wiki: ${wiki}`} aria-hidden="true">*</sup>
          <span className={styles.visuallyHidden}>, differs from the wiki, which lists {wiki}</span>
        </>
      )}
    </>
  );
}

export function WeaponTable({ weapons }: { weapons: readonly Weapon[] }) {
  const [sort, setSort] = useState<{ key: WeaponSortKey; dir: "asc" | "desc" }>({ key: "name", dir: "asc" });
  const dps = useMemo(
    () => new Map(weapons.flatMap((w) => { const v = neutralSustainedDps(gameData, w.slug); return v === null ? [] : [[w.slug, v] as const]; })),
    [weapons],
  );
  const game = useMemo(
    () =>
      new Map(
        weapons.flatMap((w) => {
          const st = neutralWeaponStats(gameData, w.slug);
          if (!st) return [];
          const crit = st.noCrit ? 100 : Math.round(100 * sectionMultiplier(STANDARD_WEAK_SPOT, st.csm));
          // The same data the fire cycle reads: a shell chain reloads one shell per reload time, a self-refill has no reload.
          const reloadNote = st.shellReload ? "per shell" : st.refill ? "refills itself" : null;
          return [[w.slug, { damage: st.damage, critDamagePct: crit, rateOfFire: st.rateOfFire, reloadSpeed: st.reloadSeconds, magSize: st.clipSize, ammoReserves: st.reserves, reloadNote }] as const];
        }),
      ),
    [weapons],
  );
  const captionId = useId();
  const rows = sortWeapons(weapons, sort.key, sort.dir, dps, game);
  const toggle = (key: WeaponSortKey) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }));

  return (
    <>
      <TableScroll className={styles.tableWrap} labelledBy={captionId}>
        <table className={styles.table}>
          <caption id={captionId} className={styles.visuallyHidden}>Weapons</caption>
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
                <td>
                  {w.range}
                  {game.has(w.slug) && (
                    <span className={`${styles.subLine} ${styles.noWrap}`}>
                      full damage to <span className="num">{trim2(Math.round(neutralWeaponStats(gameData, w.slug)!.rangeM.hip * 100) / 100)}</span> m
                    </span>
                  )}
                </td>
                <td><ElementList elements={w.elements} /></td>
                {(() => {
                  const g = game.get(w.slug);
                  const cell = (text: string, differs: boolean, wiki: number, sub: string | null = null) => (
                    <td className={`num ${styles.numCell}`}>
                      <Value text={text} differs={differs} wiki={wiki} />
                      {sub && <>{" "}<span className={`${styles.subLine} ${styles.noWrap}`}>{sub}</span></>}
                    </td>
                  );
                  if (!g) {
                    return (
                      <>
                        {cell(String(w.damage), false, w.damage)}{cell(String(w.critDamagePct), false, w.critDamagePct)}
                        {cell(String(w.rateOfFire), false, w.rateOfFire)}{cell(String(w.reloadSpeed), false, w.reloadSpeed)}
                        {cell(String(w.magSize), false, w.magSize)}{cell(String(w.ammoReserves), false, w.ammoReserves)}
                      </>
                    );
                  }
                  // Damage is shown to 2 decimals (Tempest's ramp average is not whole), and the shown value is compared.
                  const damage = trim2(g.damage);
                  return (
                    <>
                      {cell(damage, differsFromWiki(g.damage, w.damage), w.damage)}
                      {cell(String(g.critDamagePct), differsFromWiki(g.critDamagePct, w.critDamagePct), w.critDamagePct)}
                      {cell(trim2(g.rateOfFire), differsFromWiki(g.rateOfFire, w.rateOfFire), w.rateOfFire)}
                      {cell(g.reloadSpeed.toFixed(2), differsFromWiki(g.reloadSpeed, w.reloadSpeed), w.reloadSpeed, g.reloadNote)}
                      {cell(String(g.magSize), differsFromWiki(g.magSize, w.magSize), w.magSize)}
                      {cell(String(g.ammoReserves), differsFromWiki(g.ammoReserves, w.ammoReserves), w.ammoReserves)}
                    </>
                  );
                })()}
                <td className={`num ${styles.numCell}`}>
                  {dps.has(w.slug) ? (
                    <>
                      {isApproximate(gameData, w) && (
                        <>
                          <span className={styles.visuallyHidden}>approximate </span>≈
                        </>
                      )}
                      {dps.get(w.slug)!.toFixed(1)}
                    </>
                  ) : (
                    "—"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
      <p className={styles.note}>Values from the game's files at Mysterium 0; * marks a value that differs from the wiki.</p>
      <p className={styles.note}>
        DPS: sustained damage per second at Mysterium 0 with no beads, spells or items, attributes at 0 and 40 % weak spot hits,
        against a Crowd within each weapon's full-damage range. ≈ marks an approximate fire mode. <Link to="/math">How it's calculated</Link>
      </p>
    </>
  );
}

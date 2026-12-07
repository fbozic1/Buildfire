import { BuilderPanel } from "../builder/BuilderPanel";
import { formatDps, formatSeconds } from "../format";
import { usePlanner } from "../PlannerContext";
import styles from "../Planner.module.css";
import { warningText } from "../warnings";
import { gameData } from "../../../data";
import { AssumptionsPanel } from "./AssumptionsPanel";
import { BetterSwaps } from "./BetterSwaps";
import { ResultsAnnouncer } from "./ResultsAnnouncer";
import { TargetControls } from "./TargetControls";
import { enemyName, WeaponRows } from "./WeaponRows";
import { VARIANT_LABELS } from "../labels";

export function ResultsColumn() {
  const { result } = usePlanner();
  const { main } = result;
  const seen = new Set<string>();
  const warnings = result.warnings.filter((w) => {
    const key = `${w.code}:${w.slug ?? ""}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return (
    <aside id="planner-results" tabIndex={-1} className={styles.results} aria-label="Results">
      <TargetControls />
      <BuilderPanel />
      <WeaponRows />

      {main && (
        <section className={styles.weaponBlock}>
          <p className="label">Time to kill · Main</p>
          <ul className={styles.ttkList} aria-label="Time to kill">
            {main.ttk.map((row) => (
              <li key={`${row.enemy}:${row.variant}`} className={styles.resultRow}>
                <span data-enemy>
                  {enemyName(row.enemy)}{row.variant === "normal" ? "" : ` (${VARIANT_LABELS[row.variant]})`}
                </span>
                <span className="num">
                  {row.shots === null
                    ? "—"
                    : `${formatSeconds(row.seconds)} · ${row.shots === 1 ? "1 shot" : `${row.shots} shots`}`}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {main && result.ammoRelevant && (
        <section className={styles.weaponBlock}>
          <div className={styles.resultRow}>
            <span>Damage per full ammo</span>
            <span className="num">{formatDps(main.ammoEconomy)}</span>
          </div>
        </section>
      )}

      <BetterSwaps />
      <ResultsAnnouncer text={main ? `Main DPS ${formatDps(main.sustainedDps)}` : ""} />

      {warnings.length > 0 && (
        <section className={styles.warnings} aria-label="Warnings">
          <p className="label">Check your build</p>
          <ul>
            {warnings.map((w) => <li key={`${w.code}:${w.slug ?? ""}`}>{warningText(w, gameData)}</li>)}
          </ul>
        </section>
      )}

      <AssumptionsPanel />
    </aside>
  );
}

import { useState } from "react";
import { Link } from "react-router";
import { gameData } from "../../../data";
import type { Assumption } from "../../../data/schema";
import { NumberField } from "../NumberField";
import { usePlanner } from "../PlannerContext";
import styles from "../Planner.module.css";

const STATUS_LABELS: Record<Assumption["status"], string> = {
  assumed: "assumed", "game-files": "game files", wiki: "wiki", measured: "measured",
};

/** The Torment multipliers: their spinner steps by 0.05, so it reaches values such as 1.5. */
const MULTIPLIERS = new Set(["A-T-HEALTH", "A-T-POWER"]);

/** The spinner's step: 0.05 for a multiplier, 1 for a percentage or a range of whole numbers, otherwise 0.1. */
function stepOf(id: string, range: readonly [number, number], isPercent: boolean): number {
  if (MULTIPLIERS.has(id)) return 0.05;
  return isPercent || (Number.isInteger(range[0]) && Number.isInteger(range[1])) ? 1 : 0.1;
}

function AssumptionRow({ assumption }: { assumption: Assumption }) {
  const { state, dispatch } = usePlanner();
  const { id, title, explanation, display, adjustable, range } = assumption;
  const override = state.scenario.overrides[id];
  const isPercent = range !== undefined && range[0] === 0 && range[1] === 1;
  const raw = override ?? assumption.value;
  const shown = raw === null ? null : isPercent ? Math.round(100 * raw) : raw;
  const set = (v: number) => dispatch({ type: "setOverride", id, value: isPercent ? v / 100 : v });

  return (
    <li className={styles.assumption}>
      <div className={styles.assumptionHead}>
        <span className="num">{id}</span>
        <strong>{title}</strong>
        <span className={styles.tag}>{STATUS_LABELS[assumption.status]}</span>
      </div>
      <p className={styles.note}>{explanation}</p>
      {adjustable && range ? (
        <div className={styles.assumptionControl}>
          <NumberField
            label={title}
            value={shown}
            placeholder={display}
            min={isPercent ? 0 : range[0]}
            max={isPercent ? 100 : range[1]}
            step={stepOf(id, range, isPercent)}
            onCommit={set}
          />
          {isPercent && <span aria-hidden="true">%</span>}
          {override !== undefined && (
            <button
              type="button"
              className={styles.button}
              aria-label={`Reset ${title}`}
              onClick={() => dispatch({ type: "setOverride", id, value: null })}
            >
              Reset
            </button>
          )}
        </div>
      ) : (
        <p className="num">{display}</p>
      )}
    </li>
  );
}

export function AssumptionsPanel() {
  const { result } = usePlanner();
  const [open, setOpen] = useState(false);
  const n = result.assumptionsUsed.length;
  const rows = result.assumptionsUsed
    .map((u) => gameData.assumptions.find((a) => a.id === u.id))
    .filter((a): a is Assumption => a !== undefined);

  return (
    <section className={styles.assumptions}>
      <button
        type="button"
        className={styles.button}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        ⚠ {n} {n === 1 ? "assumption" : "assumptions"}
      </button>
      {open && (
        <>
          <ul className={styles.assumptionList} aria-label="Assumptions">
            {rows.map((a) => <AssumptionRow key={a.id} assumption={a} />)}
          </ul>
          <Link to="/math">How it's calculated</Link>
        </>
      )}
    </section>
  );
}

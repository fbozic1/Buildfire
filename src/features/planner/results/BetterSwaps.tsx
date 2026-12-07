import { useRef } from "react";
import { useOptimizerResult } from "../../optimizer/useOptimizerResult";
import type { Swap } from "../../optimizer/swaps";
import { formatDelta } from "../format";
import { slotLabel } from "../labels";
import { usePlanner } from "../PlannerContext";
import styles from "../Planner.module.css";
import { currentSlug } from "../state";

/**
 * The two swaps that raise the Main DPS most (spec 7.2), each with an Apply button. The only consumer of the
 * optimizer's "swaps" requests: the queue serves one active request per kind.
 */
export function BetterSwaps() {
  const { state, dispatch } = usePlanner();
  const section = useRef<HTMLElement | null>(null);
  const { status, result, retry } = useOptimizerResult(state.build.weapons.main === null ? null : { kind: "swaps", state });
  if (status === "idle") return null;

  const swaps: Swap[] = result?.kind === "swaps" ? result.swaps : [];
  const busy = status === "computing";
  const apply = (swap: Swap) => {
    // The build may have changed since the swap was computed: do nothing when the slot no longer holds `from`.
    if (currentSlug(state, swap.slot) !== (swap.from?.slug ?? null)) return;
    dispatch({ type: "pick", slot: swap.slot, slug: swap.to.slug });
    // The Apply button is about to be disabled while the list is recomputed: keep focus on the section.
    section.current?.focus();
  };
  const tryAgain = () => {
    retry();
    // Try again leaves the page while the list is computed again: keep focus on the section.
    section.current?.focus();
  };

  return (
    <section ref={section} tabIndex={-1} className={styles.weaponBlock} aria-label="Better swaps" aria-busy={busy}>
      <p className="label">Better swaps</p>
      <p role="status" className={swaps.length > 0 ? styles.visuallyHidden : undefined}>
        {busy ? "Computing better swaps…" : ""}
      </p>
      {status === "error" && (
        <>
          <p role="alert">Better swaps could not be computed.</p>
          <button type="button" className={styles.button} onClick={tryAgain}>Try again</button>
        </>
      )}
      {status !== "error" && swaps.length === 0 && !busy && <p>No swap raises the Main DPS.</p>}
      {swaps.length > 0 && (
        <ul className={styles.swapList}>
          {swaps.map((swap) => (
            <li key={`${JSON.stringify(swap.slot)}:${swap.to.slug}`} className={styles.swapRow}>
              <span>{`${slotLabel(swap.slot)}: ${swap.from?.name ?? "empty"} → ${swap.to.name}`}</span>
              <span className="num">{formatDelta(swap.delta, swap.base)}</span>
              <button
                type="button"
                className={styles.button}
                disabled={status !== "done"}
                onClick={() => apply(swap)}
                aria-label={`Apply: ${slotLabel(swap.slot)}, ${swap.to.name}`}
              >
                Apply
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

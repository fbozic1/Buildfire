import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { formatDps } from "../format";
import styles from "../Planner.module.css";
import { useBuilder } from "./BuilderContext";
import type { ProposalRow } from "./proposalView";

const TITLE_ID = "builder-title";
const ARROW = " → ";

/** A row's text with its new item set apart in gold: the part after the first arrow, or the whole of a "+ " row. */
function rowText(text: string) {
  if (text.startsWith("+ ")) return <span className={styles.builderTo}>{text}</span>;
  const arrow = text.indexOf(ARROW);
  if (arrow < 0) return text;
  return <>{text.slice(0, arrow + ARROW.length)}<span className={styles.builderTo}>{text.slice(arrow + ARROW.length)}</span></>;
}

/**
 * The proposal, or the notice that there is none, in the results column. Focus goes to its title when it arrives.
 * Try again keeps the panel, which holds focus while the proposal is computed again.
 */
export function BuilderPanel() {
  const { status } = useBuilder();
  // Whether the panel is up: from the first answer until the builder closes, so Try again's wait keeps it.
  const [up, setUp] = useState(false);
  const shows = status === "done" || status === "error" || (status === "computing" && up);
  if (shows !== up) setUp(shows);
  return shows ? <Proposal /> : null;
}

function Proposal() {
  const { status, view, close, retry, apply, buttonRef } = useBuilder();
  const title = useRef<HTMLHeadingElement | null>(null);
  const panel = useRef<HTMLElement | null>(null);
  const waiting = status === "computing";
  // Each answer moves focus to the title: the first one, and the one Try again waits for.
  useEffect(() => {
    if (!waiting) title.current?.focus();
  }, [waiting]);
  // A change of state closes the panel while focus may still be inside it. This cleanup runs before the panel leaves
  // the page, so it can still see that, and hands focus to the builder button. Cancel and Apply have already moved
  // focus there by then, so it is not moved twice.
  useLayoutEffect(() => () => {
    if (panel.current?.contains(document.activeElement)) buttonRef.current?.focus();
  }, [buttonRef]);

  const tryAgain = () => {
    retry();
    // Try again leaves the page while the proposal is computed again: focus waits on the panel.
    panel.current?.focus();
  };

  const heading = (text: string) => (
    <h2 id={TITLE_ID} ref={title} className={`label ${styles.builderTitle}`} tabIndex={-1}>{text}</h2>
  );

  // The panel can take focus (tabIndex -1) in every view: Try again's wait gives it focus, and it keeps focus until
  // the answer's title takes it.
  if (waiting || status === "error" || view === null) {
    return (
      <section ref={panel} tabIndex={-1} className={styles.builderPanel} aria-labelledby={TITLE_ID}>
        {heading("Builder")}
        {!waiting && (
          <>
            <p role="alert">The build could not be computed.</p>
            <div className={styles.builderActions}>
              <button type="button" className={styles.button} onClick={tryAgain}>Try again</button>
              <button type="button" className={styles.button} onClick={close}>Close</button>
            </div>
          </>
        )}
      </section>
    );
  }

  const list = (items: ProposalRow[]) => items.length > 0 && (
    <dl className={styles.builderRows}>
      {items.map((row, i) => (
        <div key={`${row.label}:${i}`} className={styles.builderRow}>
          <dt>{row.label}</dt>
          <dd className="num">{rowText(row.text)}</dd>
        </div>
      ))}
    </dl>
  );
  const rows = list(view.rows);
  const actions = (
    <div className={styles.builderActions}>
      <button type="button" className={`${styles.button} ${styles.primaryButton}`} onClick={apply}>Apply</button>
      <button type="button" className={styles.button} onClick={close}>Cancel</button>
    </div>
  );

  return (
    <section ref={panel} tabIndex={-1} className={styles.builderPanel} aria-labelledby={TITLE_ID}>
      {heading(view.title)}
      {/* The playstyle's rows, with every kind: the notes say which of its rules the builder could not meet. */}
      {list(view.styleRows)}
      {view.kind === "change" && (
        <>
          <div className={styles.builderHead}>
            <p className={`${styles.builderNumber} num`}>{formatDps(view.mainAfter)}</p>
            {view.summary && <p className={styles.builderSummary}>{view.summary}</p>}
          </div>
          {rows}
          <p className={styles.builderNote}>
            {view.kept && `${view.kept} `}New weapons, spells and items at Mysterium III.
          </p>
          {actions}
        </>
      )}
      {view.kind === "prophecies" && (
        <>
          <p>Your spells, items and beads are already the best for these weapons.</p>
          {rows}
          {actions}
        </>
      )}
      {view.kind === "best" && (
        <>
          <p>Your build is already the best the builder finds for these weapons.</p>
          <div className={styles.builderActions}>
            <button type="button" className={styles.button} onClick={close}>Close</button>
          </div>
        </>
      )}
    </section>
  );
}

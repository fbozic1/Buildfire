import { useEffect, useLayoutEffect, useRef } from "react";
import { formatDps } from "../format";
import styles from "../Planner.module.css";
import { useBuilder } from "./BuilderContext";

const TITLE_ID = "builder-title";

/** The proposal, or the notice that there is none, in the results column. Focus goes to its title when it arrives. */
export function BuilderPanel() {
  const { status } = useBuilder();
  return status === "done" || status === "error" ? <Proposal /> : null;
}

function Proposal() {
  const { status, view, close, retry, apply, buttonRef } = useBuilder();
  const title = useRef<HTMLHeadingElement | null>(null);
  const panel = useRef<HTMLElement | null>(null);
  useEffect(() => {
    title.current?.focus();
  }, []);
  // A change of state closes the panel while focus may still be inside it. This cleanup runs before the panel leaves
  // the page, so it can still see that, and hands focus to the builder button. Cancel and Apply have already moved
  // focus there by then, so it is not moved twice.
  useLayoutEffect(() => () => {
    if (panel.current?.contains(document.activeElement)) buttonRef.current?.focus();
  }, [buttonRef]);

  const heading = (text: string) => (
    <h2 id={TITLE_ID} ref={title} className={`label ${styles.builderTitle}`} tabIndex={-1}>{text}</h2>
  );

  if (status === "error" || view === null) {
    return (
      <section ref={panel} className={styles.builderPanel} aria-labelledby={TITLE_ID}>
        {heading("Builder")}
        <p role="alert">The build could not be computed.</p>
        <div className={styles.builderActions}>
          <button type="button" className={styles.button} onClick={retry}>Try again</button>
          <button type="button" className={styles.button} onClick={close}>Close</button>
        </div>
      </section>
    );
  }

  const rows = view.rows.length > 0 && (
    <dl className={styles.builderRows}>
      {view.rows.map((row, i) => (
        <div key={`${row.label}:${i}`} className={styles.builderRow}>
          <dt>{row.label}</dt>
          <dd className="num">{row.text}</dd>
        </div>
      ))}
    </dl>
  );
  const actions = (
    <div className={styles.builderActions}>
      <button type="button" className={`${styles.button} ${styles.primaryButton}`} onClick={apply}>Apply</button>
      <button type="button" className={styles.button} onClick={close}>Cancel</button>
    </div>
  );

  return (
    <section ref={panel} className={styles.builderPanel} aria-labelledby={TITLE_ID}>
      {heading(view.title)}
      {view.kind === "change" && (
        <>
          <p className={`${styles.bigNumber} num`}>{formatDps(view.mainAfter)}</p>
          {view.summary && <p>{view.summary}</p>}
          {rows}
          {view.kept && <p className={styles.note}>{view.kept}</p>}
          <p className={styles.note}>New weapons, spells and items at Mysterium III.</p>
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

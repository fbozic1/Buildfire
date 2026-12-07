import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useModalLock } from "../../components/useModalLock";
import { MATH_LABELS } from "../library/mathLabels";
import { matchesQuery } from "../library/search";
import type { CandidateList } from "./candidates";
import { formatDelta } from "./format";
import styles from "./Picker.module.css";

export type PickerProps = {
  title: string;
  list: CandidateList;
  canRemove: boolean;
  onPick: (slug: string | null) => void;
  onClose: () => void;
};

const FOCUSABLE = "button:not([disabled]), input:not([disabled]), [href], select, textarea, [tabindex]:not([tabindex='-1'])";

export function Picker({ title, list, canRemove, onPick, onClose }: PickerProps) {
  const [query, setQuery] = useState("");
  const uid = useId();
  const titleId = `${uid}-title`;
  const searchRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const pressStartedOnBackdrop = useRef(false);
  useModalLock();

  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    // If the opener is gone by then (a removed slot), focus goes to its section's heading.
    const fallback = opener?.closest("section")?.querySelector<HTMLElement>("h2[tabindex='-1']") ?? null;
    searchRef.current?.focus();
    return () => {
      if (opener?.isConnected) opener.focus();
      else fallback?.focus();
    };
  }, []);

  // On the document, so Escape and the Tab trap work even when a click left focus on the page body.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !panelRef.current.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !panelRef.current.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const shown = list.candidates.filter((c) =>
    matchesQuery({ name: c.name, description: `${c.summary} ${c.detail ?? ""}` }, query),
  );

  return createPortal(
    <div
      className={styles.backdrop}
      data-testid="picker-backdrop"
      onPointerDown={(e) => {
        pressStartedOnBackdrop.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && pressStartedOnBackdrop.current) onClose();
        pressStartedOnBackdrop.current = false;
      }}
    >
      <div ref={panelRef} className={styles.panel} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className={styles.head}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          {canRemove && (
            <button type="button" className={styles.remove} onClick={() => onPick(null)}>
              Remove
            </button>
          )}
        </div>
        <label className={styles.search}>
          <span className="label">Search</span>
          <input ref={searchRef} type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        {shown.length === 0 ? (
          <p className={styles.empty}>No matches.</p>
        ) : (
          <ul className={styles.list}>
            {shown.map((c) => {
              const descId = `${uid}-d-${c.slug}`;
              const deltaId = `${uid}-x-${c.slug}`;
              const showDelta = list.metricLabel !== null && c.delta !== null;
              return (
                <li key={c.slug}>
                  <button
                    type="button"
                    className={`${styles.row} ${c.current ? styles.current : ""}`}
                    aria-label={c.name}
                    aria-describedby={showDelta ? `${descId} ${deltaId}` : descId}
                    onClick={() => onPick(c.slug)}
                  >
                    <span className={styles.main}>
                      <span className={styles.name}>{c.name}</span>
                      <span id={descId} className={styles.desc}>
                        {c.current && <span className={styles.badge}>Current </span>}
                        {c.detail && <span className={styles.detail}>{c.detail} </span>}
                        {c.summary && <span className={styles.summary}>{c.summary} </span>}
                        {c.note && <span className={styles.note}>{c.note} </span>}
                        {c.requirements.length > 0 && (
                          <span className={styles.reqs}>
                            {c.requirements.map((r) => (
                              <span key={r.attribute} className={r.met ? styles.met : styles.unmet}>
                                {`${r.attribute} ${r.value} ${r.met ? "✓" : "✗"}`}
                                <span className={styles.srOnly}>{r.met ? " met" : " not met"}</span>{" "}
                              </span>
                            ))}
                          </span>
                        )}
                        {c.math && <span className={styles.math}>{MATH_LABELS[c.math]} </span>}
                      </span>
                    </span>
                    {showDelta && (
                      <span id={deltaId} className={`${styles.delta} num`}>
                        <span className={styles.srOnly}>{list.metricLabel}:</span>{" "}
                        <span>{formatDelta(c.delta, list.base)}</span>
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>,
    document.body,
  );
}

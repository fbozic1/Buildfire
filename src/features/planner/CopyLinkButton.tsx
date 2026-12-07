import { useRef, useState, type JSX } from "react";
import { flushSync } from "react-dom";
import { useLocation } from "react-router";
import { CURRENT_GAME_VERSION } from "../../data/version";
import { encodeLink } from "./link";
import { useOptionalPlanner } from "./PlannerContext";
import { isPlannerPath } from "./routes";
import styles from "./Planner.module.css";
import type { PlannerState } from "./state";

/** The page's own address with the build's route: under the hash router, the router's location is only the hash. */
function shareLink(state: PlannerState): string {
  return `${window.location.origin}${window.location.pathname}#/b/${encodeLink(state, CURRENT_GAME_VERSION)}`;
}

/**
 * "Copy link" in the header, on the planner's routes only. The outcome of a copy goes with the planner's routes, so
 * coming back to the planner, from the Library for example, never shows an old outcome or its field again.
 */
export function CopyLinkButton(): JSX.Element | null {
  const planner = useOptionalPlanner();
  const { pathname } = useLocation();
  if (planner === null || !isPlannerPath(pathname)) return null;
  return <CopyLink state={planner.state} />;
}

/** Copies the link of the build. Without a clipboard it shows the link to copy by hand. */
function CopyLink({ state }: { state: PlannerState }): JSX.Element {
  // The outcome of the last copy and the state it copied: any later change to the build hides it.
  const [copy, setCopy] = useState<{ state: PlannerState; copied: boolean } | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const outcome = copy?.state === state ? copy.copied : null;

  const onCopy = async () => {
    try {
      // Outside a secure context navigator.clipboard is missing: the TypeError lands here too.
      await navigator.clipboard.writeText(shareLink(state));
      setCopy({ state, copied: true });
    } catch {
      // The field takes focus right after the failure, and only then: it never focuses itself when it renders.
      flushSync(() => { setCopy({ state, copied: false }); });
      field.current?.focus();
    }
  };

  return (
    <div className={styles.share}>
      <button type="button" className={`${styles.button} ${styles.shareButton}`} onClick={onCopy}>Copy link</button>
      <span aria-live="polite" className={styles.shareStatus}>
        {outcome === true && "Link copied"}
        {outcome === false && "Copy this link:"}
      </span>
      {outcome === false && (
        <input
          ref={field}
          className={styles.shareField}
          readOnly
          aria-label="Share link"
          value={shareLink(state)}
          onFocus={(e) => e.currentTarget.select()}
        />
      )}
    </div>
  );
}

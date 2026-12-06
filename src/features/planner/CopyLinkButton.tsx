import { useState, type JSX } from "react";
import { matchPath, useLocation } from "react-router";
import { CURRENT_GAME_VERSION } from "../../data/version";
import { encodeLink } from "./link";
import { useOptionalPlanner } from "./PlannerContext";
import styles from "./Planner.module.css";
import type { PlannerState } from "./state";

/** The routes that show the planner. */
const PLANNER_ROUTES = ["/", "/planner", "/b/:payload"];

/** The page's own address with the build's route: under the hash router, the router's location is only the hash. */
function shareLink(state: PlannerState): string {
  return `${window.location.origin}${window.location.pathname}#/b/${encodeLink(state, CURRENT_GAME_VERSION)}`;
}

/** "Copy link" in the header, on the planner's routes only. Without a clipboard it shows the link to copy by hand. */
export function CopyLinkButton(): JSX.Element | null {
  const planner = useOptionalPlanner();
  const { pathname } = useLocation();
  // The outcome of the last copy and the state it copied: any later change to the build hides it.
  const [copy, setCopy] = useState<{ state: PlannerState; copied: boolean } | null>(null);
  if (planner === null || !PLANNER_ROUTES.some((route) => matchPath(route, pathname) !== null)) return null;
  const { state } = planner;
  const outcome = copy?.state === state ? copy.copied : null;

  const onCopy = async () => {
    try {
      // Outside a secure context navigator.clipboard is missing: the TypeError lands here too.
      await navigator.clipboard.writeText(shareLink(state));
      setCopy({ state, copied: true });
    } catch {
      setCopy({ state, copied: false });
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
          className={styles.shareField}
          readOnly
          aria-label="Share link"
          value={shareLink(state)}
          autoFocus
          onFocus={(e) => e.currentTarget.select()}
        />
      )}
    </div>
  );
}

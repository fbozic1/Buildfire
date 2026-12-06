import { useCallback, useEffect, useRef } from "react";
import { useNavigate, useParams, type NavigateFunction } from "react-router";
import { gameData, versionChanges } from "../../data";
import { CURRENT_GAME_VERSION } from "../../data/version";
import { decodeLink, encodeLink } from "./link";
import { usePlanner } from "./PlannerContext";
import { isInitialState, type PlannerState } from "./state";

const LINK_OPTIONS = { version: CURRENT_GAME_VERSION, changes: versionChanges };
/** At most one address write per window of this length: WebKit throws after 100 writes in 10 seconds. */
const WRITE_WINDOW_MS = 200;
/** The address /planner, among the payloads of /b/<payload>: a payload is never empty. */
const PLANNER = "";

type LinkSync = {
  /** The route's address when the effect last ran: a link opens only when the route changes. */
  route: string;
  /** The addresses the planner wrote, in order, that the route has not shown yet. */
  written: string[];
  /** The state a link's load replaces: the address waits until the loaded state has rendered. */
  loading: PlannerState | null;
  /** The address the state asks for, as of the effect's last run. */
  want: string;
  /** The open write window; null when the last write is at least a window old. */
  timer: ReturnType<typeof setTimeout> | null;
  /** A write waits for the end of the window. */
  pending: boolean;
  /**
   * The address whose write is a push, so Back brings back the build before it: /planner after Start over, the applied
   * build's address after Apply. Null when no push is due.
   */
  pushFor: string | null;
  /** The browser's address as the hook last knew it: when the route last changed, or right after its own last write. */
  hash: string;
  /** The router's navigate as of the effect's last run, for the write at the end of a window. */
  navigate: NavigateFunction;
};

/** The latest address: the last write the route has not shown yet, otherwise the route's. */
const latest = (s: LinkSync) => s.written.at(-1) ?? s.route;

/** The address a state asks for: PLANNER for the empty build, otherwise the payload of its link. */
function addressOf(state: PlannerState): string {
  return isInitialState(state) ? PLANNER : encodeLink(state, CURRENT_GAME_VERSION);
}

/** Ends the write window now and drops a write that waits for its end. */
function closeWindow(s: LinkSync): void {
  if (s.timer !== null) clearTimeout(s.timer);
  s.timer = null;
  s.pending = false;
}

/**
 * Writes the address the state asks for, unless it is already the latest, and opens a write window. The write is a
 * push when the address is `pushFor`, otherwise a replace. A refused write (a browser can throw on too many writes)
 * leaves the address behind, and the end of the window tries again.
 */
function write(s: LinkSync): void {
  s.pending = false;
  if (s.want === latest(s)) return;
  s.timer = setTimeout(() => {
    s.timer = null;
    // A navigation changes the browser's address before the router shows it: a write then would overwrite it.
    if (s.pending) {
      if (window.location.hash === s.hash) write(s);
      else s.pending = false;
    }
  }, WRITE_WINDOW_MS);
  const push = s.want === s.pushFor;
  s.written.push(s.want);
  try {
    s.navigate(s.want === PLANNER ? "/planner" : `/b/${s.want}`, { replace: !push });
    s.pushFor = null;
    s.hash = window.location.hash;
  } catch {
    s.written.pop();
    s.pending = true;
  }
}

/**
 * Keeps the build and the address `#/b/<payload>` in step (plan decision 2), in one effect that runs in order:
 * 1. A payload that comes from outside (a link opened, pasted or reached with Back) is decoded and loaded, with its
 *    notes for the banner, unless it is the payload of the build already shown (Library and Back keep the banner).
 *    The address then waits for the loaded state, so an opened link never passes through /planner, even when
 *    StrictMode runs the effect twice.
 * 2. The address follows the state: `/b/<payload>` for a build and `/planner` for the empty one, with replace. The
 *    first change after a quiet window is written at once; later changes inside the window wait for its end and go out
 *    as one write of the latest state (ruling F-e). The write of the address `pushFor` names is a push instead, written
 *    at once: Start over's (ruling F-a) and Apply's (phase 4b plan decision 9).
 * The router applies each navigation later, as a transition, so the route can still show an older address after the
 * state has changed again. The route reaching an address the planner wrote is therefore its own echo, never a link.
 * Returns Start over (the empty build) and Apply (the build it is given). Each loads its build without a banner, as a
 * new history entry, so Back brings back the build before it.
 */
export function useLinkSync(): { startOver: () => void; applyBuild: (state: PlannerState) => void } {
  const { payload } = useParams();
  const navigate = useNavigate();
  const { state, dispatch, setNotes } = usePlanner();
  const sync = useRef<LinkSync>({
    route: PLANNER, written: [], loading: null, want: PLANNER, timer: null, pending: false, pushFor: null,
    hash: window.location.hash, navigate,
  });

  // A write still waiting when the planner goes is dropped, so it never lands on another page such as /library.
  useEffect(() => () => closeWindow(sync.current), []);

  useEffect(() => {
    const s = sync.current;
    s.navigate = navigate;
    const route = payload ?? PLANNER;
    if (route !== s.route) {
      s.route = route;
      const own = s.written.indexOf(route);
      if (own >= 0) {
        // The router has caught up with this write; the writes before it are behind it.
        s.written.splice(0, own + 1);
      } else {
        // An address from outside replaces whatever was waiting to be written, and is the address now known.
        s.hash = window.location.hash;
        s.written = [];
        s.pending = false;
        s.pushFor = null;
        if (payload !== undefined && payload !== encodeLink(state, CURRENT_GAME_VERSION)) {
          const link = decodeLink(payload, gameData, LINK_OPTIONS);
          s.loading = state;
          dispatch({ type: "load", state: link.state });
          setNotes(link.notes);
          return;
        }
      }
    }
    if (state === s.loading) return;
    s.loading = null;
    s.want = addressOf(state);
    if (s.want === latest(s)) {
      s.pending = false;
      s.pushFor = null;
    } else if (s.want === s.pushFor) {
      // A push goes out at once, in place of a write waiting for the window.
      closeWindow(s);
      write(s);
    } else if (s.timer === null) {
      write(s);
    } else {
      s.pending = true;
    }
  }, [payload, state, dispatch, setNotes, navigate]);

  const startOver = useCallback(() => {
    sync.current.pushFor = PLANNER;
    dispatch({ type: "reset" });
    setNotes([]);
  }, [dispatch, setNotes]);

  const applyBuild = useCallback((applied: PlannerState) => {
    sync.current.pushFor = addressOf(applied);
    dispatch({ type: "load", state: applied });
    setNotes([]);
  }, [dispatch, setNotes]);

  return { startOver, applyBuild };
}

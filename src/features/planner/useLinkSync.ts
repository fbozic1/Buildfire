import { useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router";
import { gameData, versionChanges } from "../../data";
import { CURRENT_GAME_VERSION } from "../../data/version";
import { decodeLink, encodeLink } from "./link";
import { usePlanner } from "./PlannerContext";
import { isInitialState, type PlannerState } from "./state";

const LINK_OPTIONS = { version: CURRENT_GAME_VERSION, changes: versionChanges };

type LinkSync = {
  /** The route's payload when the effect last ran: a link opens only when the route changes. */
  route: string | undefined;
  /** The payloads the planner wrote, in order, that the route has not shown yet. */
  written: string[];
  /** The state a link's load replaces: the address waits until the loaded state has rendered. */
  loading: PlannerState | null;
};

/**
 * Keeps the build and the address `#/b/<payload>` in step (plan decision 2), in one effect that runs in order:
 * 1. A payload that comes from outside (a link opened, pasted or reached with Back) is decoded and loaded, with its
 *    notes for the banner. The address then waits for the loaded state, so an opened link never passes through
 *    /planner, even when StrictMode runs the effect twice.
 * 2. The address follows the state: `/b/<payload>` for a build and `/planner` for the empty one, always with replace.
 * The router applies each navigation later, as a transition, so the route can still show an older payload after the
 * state has changed again. The route reaching a payload the planner wrote is therefore its own echo, never a link.
 */
export function useLinkSync(): void {
  const { payload } = useParams();
  const navigate = useNavigate();
  const { state, dispatch, setNotes } = usePlanner();
  const sync = useRef<LinkSync>({ route: undefined, written: [], loading: null });

  useEffect(() => {
    const s = sync.current;
    if (payload !== s.route) {
      s.route = payload;
      const own = payload === undefined ? -1 : s.written.indexOf(payload);
      if (own >= 0) {
        // The router has caught up with this write; the writes before it are behind it.
        s.written.splice(0, own + 1);
      } else {
        s.written = [];
        if (payload !== undefined) {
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
    if (isInitialState(state)) {
      if (payload !== undefined) navigate("/planner", { replace: true });
      return;
    }
    const encoded = encodeLink(state, CURRENT_GAME_VERSION);
    if (encoded !== payload && encoded !== s.written.at(-1)) {
      s.written.push(encoded);
      navigate(`/b/${encoded}`, { replace: true });
    }
  }, [payload, state, dispatch, setNotes, navigate]);
}

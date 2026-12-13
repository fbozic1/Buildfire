import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
  type ReactNode, type RefObject,
} from "react";
import { gameData } from "../../../data";
import type { PlayStyle } from "../../optimizer/styles";
import { useOptimizerResult } from "../../optimizer/useOptimizerResult";
import { usePlanner } from "../PlannerContext";
import type { PlannerState } from "../state";
import { proposalView, type ProposalView } from "./proposalView";

export type BuilderStatus = "closed" | "computing" | "done" | "error";
export type Builder = {
  status: BuilderStatus;
  view: ProposalView | null;
  /** The playstyle the next build follows; changing it closes an open proposal. */
  style: PlayStyle;
  setStyle: (style: PlayStyle) => void;
  start: () => void;
  close: () => void;
  /** Asks again for the same proposal, after an error. */
  retry: () => void;
  apply: () => void;
  buttonRef: RefObject<HTMLButtonElement | null>;
};

const BuilderContext = createContext<Builder | null>(null);

/**
 * The builder's request and proposal. The only consumer of the optimizer's "build" requests. The proposal is open
 * only while the planner's state equals the state the builder was started for (plan decision 10), so an answer for
 * an older state never shows and Apply never applies one.
 */
export function BuilderProvider({ apply, children }: { apply: (state: PlannerState) => void; children: ReactNode }) {
  const { state } = usePlanner();
  const [style, setStyle] = useState<PlayStyle>("any");
  const [started, setStarted] = useState<{ state: PlannerState; style: PlayStyle } | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  const open = started !== null && JSON.stringify(started.state) === JSON.stringify(state) && started.style === style;
  // A build that changed closes the proposal for good: going back to the same build does not reopen it.
  useEffect(() => {
    if (started !== null && !open) setStarted(null);
  }, [started, open]);

  const { status: asked, result, retry } = useOptimizerResult(open ? { kind: "build", state: started.state, style: started.style } : null);
  const proposal = open && asked === "done" && result?.kind === "build" ? result.proposal : null;
  const status: BuilderStatus = !open || asked === "idle" ? "closed"
    : asked === "computing" ? "computing"
      : proposal === null ? "error" : "done";

  const view = useMemo(() => (proposal === null ? null : proposalView(state, proposal, gameData, started?.style ?? "any")), [state, proposal, started]);

  const start = useCallback(() => setStarted({ state, style }), [state, style]);
  const close = useCallback(() => {
    setStarted(null);
    buttonRef.current?.focus();
  }, []);
  const applyProposal = useCallback(() => {
    if (proposal === null) return;
    // Only the load: the link effect makes it a history push, and any other change in this handler would spoil that.
    apply(proposal.state);
    setStarted(null);
    buttonRef.current?.focus();
  }, [apply, proposal]);

  const value = useMemo<Builder>(
    () => ({ status, view, style, setStyle, start, close, retry, apply: applyProposal, buttonRef }),
    [status, view, style, start, close, retry, applyProposal],
  );
  return <BuilderContext.Provider value={value}>{children}</BuilderContext.Provider>;
}

export function useBuilder(): Builder {
  const value = useContext(BuilderContext);
  if (value === null) throw new Error("useBuilder must be used inside a BuilderProvider");
  return value;
}

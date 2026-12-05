import { createContext, useContext, useMemo, useReducer, useState, type ReactNode } from "react";
import { gameData } from "../../data";
import { evaluateBuild } from "../../engine";
import type { BuildResult } from "../../engine";
import type { LinkNote } from "./link";
import { initialPlannerState, plannerReducer, type PlannerAction, type PlannerState } from "./state";

export type PlannerContextValue = {
  state: PlannerState;
  dispatch: (action: PlannerAction) => void;
  result: BuildResult;
  notes: LinkNote[];
  setNotes: (notes: LinkNote[]) => void;
};

const PlannerContext = createContext<PlannerContextValue | null>(null);

export function PlannerProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(plannerReducer, undefined, initialPlannerState);
  const [notes, setNotes] = useState<LinkNote[]>([]);
  const result = useMemo(() => evaluateBuild(state.build, state.scenario, gameData), [state]);
  const value = useMemo(() => ({ state, dispatch, result, notes, setNotes }), [state, result, notes]);
  return <PlannerContext.Provider value={value}>{children}</PlannerContext.Provider>;
}

export function useOptionalPlanner(): PlannerContextValue | null {
  return useContext(PlannerContext);
}

export function usePlanner(): PlannerContextValue {
  const value = useOptionalPlanner();
  if (value === null) throw new Error("usePlanner must be used inside a PlannerProvider");
  return value;
}

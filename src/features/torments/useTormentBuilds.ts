import { useMemo } from "react";
import { gameData } from "../../data";
import { MAX_ALPHA_MODIFIERS } from "../planner/state";
import { defaultWeakSpot, type TormentBuild, type TormentSettings } from "../optimizer/model";
import { storedTormentBuilds } from "../optimizer/stored";
import { useOptimizerResult } from "../optimizer/useOptimizerResult";
import type { OptimizerRequest } from "../optimizer/handle";

export type TormentBuildsState = {
  status: "computing" | "done" | "error" | "needsModifiers";
  /** Empty unless done. While computing it is never the answer to an older request. */
  builds: TormentBuild[];
  /** Asks the optimizer again; it does something only for builds that are computed live. */
  retry: () => void;
};

const NONE: TormentBuild[] = [];

/** The builds for the settings: stored ones for the defaults (plan Decision 11), else computed by the optimizer. */
export function useTormentBuilds(settings: TormentSettings): TormentBuildsState {
  const isAlpha = settings.torment === "alpha";
  const needsModifiers = isAlpha && settings.alphaModifiers.length < MAX_ALPHA_MODIFIERS;
  const stored = !isAlpha && settings.lockedBeads.length === 0 && settings.weakSpot === defaultWeakSpot(gameData)
    ? storedTormentBuilds(settings.torment, settings.target)
    : null;
  const live = !needsModifiers && stored === null;
  // The engine reads the Alpha modifiers as a set, so they go sorted: the same three in another order are the same
  // request, and the queue gives it the answer of the search that is already running.
  const request = useMemo((): OptimizerRequest | null => (live
    ? { kind: "torment", settings: { ...settings, alphaModifiers: [...settings.alphaModifiers].sort() } }
    : null), [live, settings]);
  const optimized = useOptimizerResult(request);

  const { retry } = optimized;
  if (needsModifiers) return { status: "needsModifiers", builds: NONE, retry };
  if (stored !== null) return { status: "done", builds: stored, retry };
  if (optimized.status === "error") return { status: "error", builds: NONE, retry };
  if (optimized.status === "done" && optimized.result?.kind === "torment") {
    return { status: "done", builds: optimized.result.builds, retry };
  }
  return { status: "computing", builds: NONE, retry };
}

import { useCallback, useEffect, useMemo, useState } from "react";
import type { OptimizerRequest, OptimizerResult } from "./handle";
import { useOptimizerClient } from "./OptimizerContext";

export type OptimizerStatus = "idle" | "computing" | "done" | "error";
/** `result` is the answer when done; while computing it keeps the last done answer; idle and error give null. */
export type OptimizerState = { status: OptimizerStatus; result: OptimizerResult | null };
/** `retry` asks again for the same request, also after an error. */
export type OptimizerResultState = OptimizerState & { retry: () => void };

const IDLE: OptimizerState = { status: "idle", result: null };

/** How the request with this key ended, at this attempt (each `retry` starts a new one). */
type Outcome = { key: string; attempt: number; status: "done" | "error"; result: OptimizerResult | null };
type Answers = { outcome: Outcome | null; lastDone: OptimizerResult | null };

/**
 * The optimizer's answer to `request`, from the provider's client (a Web Worker where there is one). The newest
 * request wins: an answer that comes back for an older one never changes what is shown. Idle without a request and
 * outside an OptimizerProvider (ruling R-P2). One hook per kind of request at a time: the queue answers a request
 * that a newer one of its kind replaced with null, and the hook that asked stays computing. `retry` asks again, even
 * for an equal request: a stored outcome counts only for the same key and the same attempt. A request the hook no
 * longer needs (a newer one, or the component went away) is aborted, so the queue drops it if it still waits.
 */
export function useOptimizerResult(request: OptimizerRequest | null): OptimizerResultState {
  const client = useOptimizerClient();
  const key = request === null ? null : JSON.stringify(request);
  const [answers, setAnswers] = useState<Answers>({ outcome: null, lastDone: null });
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  // `key` stands for `request` here: an equal request made anew at each render asks only once.
  useEffect(() => {
    if (request === null || key === null || client === null || client === undefined) return;
    let current = true;
    const controller = new AbortController();
    let asked: Promise<OptimizerResult | null>;
    try {
      asked = client.request(request, controller.signal);
    } catch (error) {
      asked = Promise.reject(error);
    }
    asked.then(
      (result) => {
        // null: the queue dropped this request for a newer one of its kind, whose answer is the one to wait for.
        if (!current || result === null) return;
        setAnswers({ outcome: { key, attempt, status: "done", result }, lastDone: result });
      },
      (error: unknown) => {
        // Logged even for an older request, so every failure can be diagnosed; only the current one is shown.
        console.error("Optimizer request failed:", error);
        if (!current) return;
        setAnswers((previous) => ({ ...previous, outcome: { key, attempt, status: "error", result: null } }));
      },
    );
    return () => {
      current = false;
      controller.abort();
    };
  }, [client, key, attempt]);

  return useMemo((): OptimizerResultState => {
    if (client === undefined || key === null) return { ...IDLE, retry };
    const { outcome, lastDone } = answers;
    if (outcome !== null && outcome.key === key && outcome.attempt === attempt) {
      return { status: outcome.status, result: outcome.result, retry };
    }
    // Asked and not answered yet, or the provider has no client yet.
    return { status: "computing", result: lastDone, retry };
  }, [client, key, answers, attempt, retry]);
}

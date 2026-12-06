import type { GameData } from "../../data/schema";
import { handleRequest, type OptimizerRequest, type OptimizerResult, type WorkerMessage } from "./handle";
import { createQueuedClient, type OptimizerClient } from "./queue";

// Where the optimizer runs: in a Web Worker (worker.ts) when the browser can make one, else on the page, each request
// on its own setTimeout(0). Both sit behind the latest-wins queue (queue.ts).

export type WorkerLike = {
  postMessage(message: unknown): void;
  addEventListener(type: "message" | "error", listener: (event: { data?: unknown; message?: string }) => void): void;
  terminate(): void;
};

/** The rejection for a worker error event that carries no message of its own (ruling R-P5). */
const WORKER_FAILED = "The optimizer worker failed.";

/** Runs requests on the page, each on a setTimeout(0) so the page can show "Computing…" first. */
function inlineRunner(data: GameData) {
  const timers = new Set<ReturnType<typeof setTimeout>>();
  return {
    execute: (request: OptimizerRequest) => new Promise<OptimizerResult>((resolve, reject) => {
      const timer = setTimeout(() => {
        timers.delete(timer);
        try {
          resolve(handleRequest(request, data));
        } catch (error) {
          reject(error);
        }
      }, 0);
      timers.add(timer);
    }),
    /** Drops the runs that have not started. */
    cancel: () => {
      for (const timer of timers) clearTimeout(timer);
      timers.clear();
    },
  };
}

export function createInlineClient(data: GameData): OptimizerClient {
  const runner = inlineRunner(data);
  return createQueuedClient(runner.execute, runner.cancel);
}

type Pending = { resolve: (result: OptimizerResult) => void; reject: (error: unknown) => void };

/**
 * Runs requests in the worker `makeWorker` gives. The worker is made at the first request and gets the data once, in
 * an init message before the first run. If it cannot be made, or it fires an error event, every request it still owes
 * is rejected with that error's message and from then on everything runs inline (ruling R-P5).
 */
export function createWorkerClient(data: GameData, makeWorker: () => WorkerLike): OptimizerClient {
  const inline = inlineRunner(data);
  const pending = new Map<number, Pending>();
  let worker: WorkerLike | null = null;
  /** The worker could not be made or failed (or the client was disposed): everything runs inline. */
  let failed = false;
  let lastId = 0;

  function onReply(reply: unknown) {
    if (typeof reply !== "object" || reply === null) return;
    const { id } = reply as { id?: unknown };
    if (typeof id !== "number") return;
    const owed = pending.get(id);
    if (owed === undefined) return;
    pending.delete(id);
    if ("error" in reply) owed.reject(new Error(String(reply.error)));
    else owed.resolve((reply as { result: OptimizerResult }).result);
  }

  function onError(message: string | undefined) {
    if (failed) return;
    failed = true;
    worker?.terminate();
    worker = null;
    const owed = [...pending.values()];
    pending.clear();
    for (const p of owed) p.reject(new Error(message || WORKER_FAILED));
  }

  /** The worker, made at the first call and sent the data; null when everything runs inline. */
  function ready(): WorkerLike | null {
    if (worker !== null || failed) return worker;
    let made: WorkerLike | null = null;
    try {
      made = makeWorker();
      made.addEventListener("message", (event) => onReply(event.data));
      made.addEventListener("error", (event) => onError(event.message));
      made.postMessage({ type: "init", data } satisfies WorkerMessage);
      worker = made;
    } catch {
      // No Worker after all (blocked, or the data could not be sent): run inline.
      made?.terminate();
      failed = true;
    }
    return worker;
  }

  function execute(request: OptimizerRequest): Promise<OptimizerResult> {
    const target = ready();
    if (target === null) return inline.execute(request);
    return new Promise((resolve, reject) => {
      const id = ++lastId;
      pending.set(id, { resolve, reject });
      try {
        target.postMessage({ type: "run", id, request } satisfies WorkerMessage);
      } catch (error) {
        pending.delete(id);
        reject(error);
      }
    });
  }

  return createQueuedClient(execute, () => {
    failed = true;
    inline.cancel();
    pending.clear();
    worker?.terminate();
    worker = null;
  });
}

/** A Worker when the browser can make one (made at the first request), else the inline client. */
export function createDefaultClient(data: GameData): OptimizerClient {
  if (typeof Worker === "undefined") return createInlineClient(data);
  // createWorkerClient calls this inside a try: a constructor that throws means the inline runner instead.
  return createWorkerClient(data, () => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }));
}

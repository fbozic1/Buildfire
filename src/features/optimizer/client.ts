import type { GameData } from "../../data/schema";
import { handleRequest, type OptimizerRequest, type OptimizerResult, type WorkerMessage } from "./handle";
import { createQueuedClient, type OptimizerClient } from "./queue";

// Where the optimizer runs: in a Web Worker (worker.ts) when the browser can make one, else on the page, each request
// once the page has painted. Both sit behind the latest-wins queue (queue.ts), which also takes the requests' signals.

export type WorkerLike = {
  postMessage(message: unknown): void;
  addEventListener(type: "message" | "error", listener: (event: { data?: unknown; message?: string }) => void): void;
  terminate(): void;
};

/**
 * Calls `callback` once the page has painted: in the second animation frame, as the first comes before the paint;
 * 30 ms later where there are no animation frames. Returns what cancels the call.
 */
function afterPaint(callback: () => void): () => void {
  if (typeof requestAnimationFrame !== "function") {
    const timer = setTimeout(callback, 30);
    return () => clearTimeout(timer);
  }
  let frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(callback);
  });
  return () => cancelAnimationFrame(frame);
}

/** Runs requests on the page, each after a paint, so the page shows "Computing…" before the search blocks it. */
function inlineRunner(data: GameData) {
  const waits = new Set<() => void>();
  return {
    execute: (request: OptimizerRequest) => new Promise<OptimizerResult>((resolve, reject) => {
      const cancel = afterPaint(() => {
        waits.delete(cancel);
        try {
          resolve(handleRequest(request, data));
        } catch (error) {
          reject(error);
        }
      });
      waits.add(cancel);
    }),
    /** Drops the runs that have not started. */
    cancel: () => {
      for (const cancel of waits) cancel();
      waits.clear();
    },
  };
}

export function createInlineClient(data: GameData): OptimizerClient {
  const runner = inlineRunner(data);
  return createQueuedClient(runner.execute, runner.cancel);
}

type Pending = { request: OptimizerRequest; resolve: (result: OptimizerResult) => void; reject: (error: unknown) => void };

/**
 * Runs requests in the worker `makeWorker` gives. The worker is made at the first request and gets the data once, in
 * an init message before the first run. A run the worker answers with an error (the handler threw) rejects with that
 * message. If the worker cannot be made, or it fires an error event (almost always a load failure: a 404, CSP or
 * file://), the reason is logged and everything runs inline from then on, the requests the worker still owed
 * included (ruling R-P5, revised).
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
    console.error("Optimizer worker failed, so the optimizer now runs on the page:", message || "(no message)");
    // Each rerun settles the job the queue is already running, so the lanes, and latest-wins, carry on unchanged.
    const owed = [...pending.values()];
    pending.clear();
    for (const p of owed) inline.execute(p.request).then(p.resolve, p.reject);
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
    } catch (error) {
      // No Worker after all (blocked, or the data could not be sent): run inline.
      console.error("Optimizer worker could not be made, so the optimizer runs on the page:", error);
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
      pending.set(id, { request, resolve, reject });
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

import type { OptimizerRequest, OptimizerResult } from "./handle";

// The latest-wins queue in front of the worker and of the inline runner (plan Decision 13). For each kind of request
// one runs and at most one waits: a newer request takes the waiting one's place, and the one it replaces resolves
// null. Kinds do not replace each other. Pure apart from Promises.

export type OptimizerClient = {
  /** Resolves null when a newer request of the same kind replaced this one before it ran, or on dispose. */
  request(r: OptimizerRequest): Promise<OptimizerResult | null>;
  dispose(): void;
};

type Job = {
  request: OptimizerRequest;
  resolve: (result: OptimizerResult | null) => void;
  reject: (error: unknown) => void;
};
type Lane = { running: Job | null; waiting: Job | null };

export function createQueuedClient(
  execute: (r: OptimizerRequest) => Promise<OptimizerResult>,
  onDispose?: () => void,
): OptimizerClient {
  const lanes: Record<OptimizerRequest["kind"], Lane> = {
    torment: { running: null, waiting: null },
    swaps: { running: null, waiting: null },
    build: { running: null, waiting: null },
  };
  let disposed = false;

  function start(lane: Lane, job: Job) {
    lane.running = job;
    let run: Promise<OptimizerResult>;
    try {
      run = execute(job.request);
    } catch (error) {
      run = Promise.reject(error);
    }
    run.then(
      (result) => finish(lane, job, () => job.resolve(result)),
      (error: unknown) => finish(lane, job, () => job.reject(error)),
    );
  }

  /** Settles the job that ran, then starts the one waiting. A job dispose has already settled is left alone. */
  function finish(lane: Lane, job: Job, settle: () => void) {
    if (lane.running !== job) return;
    lane.running = null;
    settle();
    const next = lane.waiting;
    lane.waiting = null;
    if (next !== null) start(lane, next);
  }

  return {
    request(request) {
      if (disposed) return Promise.reject(new Error("The optimizer client was disposed."));
      return new Promise((resolve, reject) => {
        const lane = lanes[request.kind];
        const job: Job = { request, resolve, reject };
        if (lane.running === null) {
          start(lane, job);
          return;
        }
        lane.waiting?.resolve(null);
        lane.waiting = job;
      });
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const lane of Object.values(lanes)) {
        const { running, waiting } = lane;
        lane.running = null;
        lane.waiting = null;
        running?.resolve(null);
        waiting?.resolve(null);
      }
      onDispose?.();
    },
  };
}

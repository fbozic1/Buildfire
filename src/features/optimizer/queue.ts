import type { OptimizerRequest, OptimizerResult } from "./handle";

// The latest-wins queue in front of the worker and of the inline runner (plan Decision 13). For each kind of request
// one runs and at most one waits: a newer request takes the waiting one's place, and the one it replaces resolves
// null. Kinds do not replace each other. A request equal to the running one (the same JSON.stringify key) shares its
// answer, and a waiting request whose signal aborts leaves the queue (phase 5a, plan decision 7). Pure apart from
// Promises and the caller's AbortSignal (ruling R-P6).

export type OptimizerClient = {
  /**
   * A request equal to the running one gets that run's answer. Resolves null when the request leaves the queue before
   * it runs (a newer request of its kind took its place, a request equal to the running one dropped it, or its signal
   * aborted), and on dispose. Aborting a request that already runs changes nothing.
   */
  request(r: OptimizerRequest, signal?: AbortSignal): Promise<OptimizerResult | null>;
  dispose(): void;
};

type Job = {
  request: OptimizerRequest;
  /** JSON.stringify(request): equal requests have equal keys. */
  key: string;
  /** What every caller of the job gets. */
  answer: Promise<OptimizerResult | null>;
  resolve: (result: OptimizerResult | null) => void;
  reject: (error: unknown) => void;
  /** Stops listening to the signal the job waited with; does nothing for a job that never waited with one. */
  unlisten: () => void;
};
type Lane = { running: Job | null; waiting: Job | null };

function jobFor(request: OptimizerRequest, key: string): Job {
  let resolve!: Job["resolve"];
  let reject!: Job["reject"];
  const answer = new Promise<OptimizerResult | null>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { request, key, answer, resolve, reject, unlisten: () => {} };
}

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
    const next = takeWaiting(lane);
    if (next !== null) start(lane, next);
  }

  /** Takes the waiting job out of the lane and stops listening to its signal, so the signal keeps nothing alive. */
  function takeWaiting(lane: Lane): Job | null {
    const job = lane.waiting;
    lane.waiting = null;
    job?.unlisten();
    return job;
  }

  /** Puts the job in the waiting place. If its signal aborts while it waits, it leaves the queue with null. */
  function wait(lane: Lane, job: Job, signal: AbortSignal | undefined) {
    lane.waiting = job;
    if (signal === undefined) return;
    const onAbort = () => {
      if (lane.waiting !== job) return;
      takeWaiting(lane);
      job.resolve(null);
    };
    signal.addEventListener("abort", onAbort);
    job.unlisten = () => signal.removeEventListener("abort", onAbort);
  }

  return {
    request(request, signal) {
      if (disposed) return Promise.reject(new Error("The optimizer client was disposed."));
      // Aborted before it was asked: nobody waits for the answer.
      if (signal?.aborted) return Promise.resolve(null);
      const lane = lanes[request.kind];
      const key = JSON.stringify(request);
      const running = lane.running;
      if (running !== null && running.key === key) {
        takeWaiting(lane)?.resolve(null);
        return running.answer;
      }
      const job = jobFor(request, key);
      if (running === null) {
        start(lane, job);
      } else {
        takeWaiting(lane)?.resolve(null);
        wait(lane, job, signal);
      }
      return job.answer;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const lane of Object.values(lanes)) {
        const running = lane.running;
        const waiting = takeWaiting(lane);
        lane.running = null;
        running?.resolve(null);
        waiting?.resolve(null);
      }
      onDispose?.();
    },
  };
}

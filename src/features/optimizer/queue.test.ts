import { describe, expect, it, vi } from "vitest";
import { gameData } from "../../data";
import type { TormentId } from "../../engine";
import { initialPlannerState, withPick } from "../planner/state";
import type { OptimizerRequest, OptimizerResult } from "./handle";
import { defaultTormentSettings } from "./model";
import { createQueuedClient } from "./queue";

const swapsFor = (main: string): OptimizerRequest =>
  ({ kind: "swaps", state: withPick(initialPlannerState(), { kind: "weapon", role: "main" }, main) });
const tormentFor = (torment: TormentId): OptimizerRequest =>
  ({ kind: "torment", settings: defaultTormentSettings(torment, gameData) });
const buildFor = (main: string): OptimizerRequest =>
  ({ kind: "build", state: withPick(initialPlannerState(), { kind: "weapon", role: "main" }, main), style: "any" });
// Stand-in answers: the queue passes them through untouched, so the tests compare them by identity.
const swapsAnswer = (): OptimizerResult => ({ kind: "swaps", swaps: [] });
const buildAnswer = (): OptimizerResult => ({ kind: "build", proposal: null });
const tormentAnswer = (): OptimizerResult => ({ kind: "torment", builds: [] });

type Run = { request: OptimizerRequest; resolve: (result: OptimizerResult) => void; reject: (error: unknown) => void };

/** An execute whose every run waits until the test settles it. */
function manualExecute() {
  const runs: Run[] = [];
  const execute = vi.fn((request: OptimizerRequest) =>
    new Promise<OptimizerResult>((resolve, reject) => { runs.push({ request, resolve, reject }); }));
  const run = (index: number): Run => {
    const found = runs[index];
    if (found === undefined) throw new Error(`execute has no run ${index}`);
    return found;
  };
  return { execute, run };
}

type Settled<T> = { done: boolean; value?: T; error?: unknown };
/** How a promise settled; its handlers are attached at once, so a rejection is never unhandled. */
function track<T>(promise: Promise<T>): Settled<T> {
  const settled: Settled<T> = { done: false };
  promise.then(
    (value) => { settled.done = true; settled.value = value; },
    (error: unknown) => { settled.done = true; settled.error = error; },
  );
  return settled;
}
/** Lets every pending promise callback run. */
const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** The signal, with the number of listeners added to it and not yet removed. */
function listenersOn(signal: AbortSignal) {
  const added = vi.spyOn(signal, "addEventListener");
  const removed = vi.spyOn(signal, "removeEventListener");
  const count = () => {
    const live = new Set(added.mock.calls.map((call) => call[1]));
    for (const call of removed.mock.calls) live.delete(call[1]);
    return live.size;
  };
  return { signal, count };
}

describe("createQueuedClient", () => {
  it("runs the first of three rapid requests, answers the second with null and runs the third after the first", async () => {
    const { execute, run } = manualExecute();
    const client = createQueuedClient(execute);
    const [a, b, c] = [swapsFor("midas"), swapsFor("fatum"), swapsFor("tribunal")];
    const first = track(client.request(a));
    const second = track(client.request(b));
    const third = track(client.request(c));
    expect(execute).toHaveBeenCalledTimes(1);
    expect(run(0).request).toBe(a);
    await flush();
    expect(second).toEqual({ done: true, value: null });
    expect(first.done).toBe(false);
    expect(third.done).toBe(false);

    const answerA = swapsAnswer();
    run(0).resolve(answerA);
    await flush();
    expect(first).toEqual({ done: true, value: answerA });
    expect(execute).toHaveBeenCalledTimes(2);
    expect(run(1).request).toBe(c);

    const answerC = swapsAnswer();
    run(1).resolve(answerC);
    await flush();
    expect(third.value).toBe(answerC);
    expect(execute).toHaveBeenCalledTimes(2);
  });

  it("does not let requests of different kinds replace each other", async () => {
    const { execute, run } = manualExecute();
    const client = createQueuedClient(execute);
    const torment1 = track(client.request(tormentFor("iv")));
    const swaps1 = track(client.request(swapsFor("midas")));
    // One request of each kind runs at once.
    expect(execute).toHaveBeenCalledTimes(2);
    const tormentRequest2 = tormentFor("vii");
    const swapsRequest2 = swapsFor("fatum");
    const torment2 = track(client.request(tormentRequest2));
    const swaps2 = track(client.request(swapsRequest2));
    await flush();
    expect([torment1, swaps1, torment2, swaps2].some((p) => p.done)).toBe(false);
    expect(execute).toHaveBeenCalledTimes(2);

    const tormentA = tormentAnswer();
    run(0).resolve(tormentA);
    await flush();
    expect(torment1.value).toBe(tormentA);
    expect(run(2).request).toBe(tormentRequest2);

    const swapsA = swapsAnswer();
    run(1).resolve(swapsA);
    await flush();
    expect(swaps1.value).toBe(swapsA);
    expect(run(3).request).toBe(swapsRequest2);

    const tormentB = tormentAnswer();
    const swapsB = swapsAnswer();
    run(2).resolve(tormentB);
    run(3).resolve(swapsB);
    await flush();
    expect(torment2.value).toBe(tormentB);
    expect(swaps2.value).toBe(swapsB);
  });

  it("keeps build requests in their own lane", async () => {
    const { execute, run } = manualExecute();
    const client = createQueuedClient(execute);
    const swaps1 = track(client.request(swapsFor("midas")));
    const build1 = track(client.request(buildFor("midas")));
    // One request of each kind runs at once.
    expect(execute).toHaveBeenCalledTimes(2);
    const swapsRequest2 = swapsFor("fatum");
    const buildRequest2 = buildFor("fatum");
    const swaps2 = track(client.request(swapsRequest2));
    const build2 = track(client.request(buildRequest2));
    // A waiting build does not replace a waiting swaps request, nor the other way round.
    const build3 = track(client.request(buildFor("tribunal")));
    await flush();
    expect(build2).toEqual({ done: true, value: null });
    expect([swaps1, build1, swaps2, build3].some((p) => p.done)).toBe(false);
    expect(execute).toHaveBeenCalledTimes(2);

    const buildA = buildAnswer();
    run(1).resolve(buildA);
    await flush();
    expect(build1.value).toBe(buildA);
    expect(execute).toHaveBeenCalledTimes(3);
    expect(run(2).request).toEqual(buildFor("tribunal"));
    expect(swaps2.done).toBe(false);

    const swapsA = swapsAnswer();
    run(0).resolve(swapsA);
    await flush();
    expect(swaps1.value).toBe(swapsA);
    expect(run(3).request).toBe(swapsRequest2);

    const buildB = buildAnswer();
    const swapsB = swapsAnswer();
    run(2).resolve(buildB);
    run(3).resolve(swapsB);
    await flush();
    expect(build3.value).toBe(buildB);
    expect(swaps2.value).toBe(swapsB);
  });

  it("rejects with the error execute gave, and still runs the next request", async () => {
    const { execute, run } = manualExecute();
    const client = createQueuedClient(execute);
    const failing = track(client.request(swapsFor("midas")));
    const next = track(client.request(swapsFor("fatum")));
    const error = new Error("worker crashed");
    run(0).reject(error);
    await flush();
    expect(failing.error).toBe(error);
    expect((failing.error as Error).message).toBe("worker crashed");
    expect(execute).toHaveBeenCalledTimes(2);

    const answer = swapsAnswer();
    run(1).resolve(answer);
    await flush();
    expect(next.value).toBe(answer);
    // With nothing running, the next request runs at once.
    track(client.request(swapsFor("tribunal")));
    expect(execute).toHaveBeenCalledTimes(3);
  });

  it("treats an execute that throws like one that rejects", async () => {
    const error = new Error("cannot run");
    const answer = swapsAnswer();
    const execute = vi.fn<(request: OptimizerRequest) => Promise<OptimizerResult>>()
      .mockImplementationOnce(() => { throw error; })
      .mockImplementation(() => Promise.resolve(answer));
    const client = createQueuedClient(execute);
    const failing = track(client.request(swapsFor("midas")));
    const next = track(client.request(swapsFor("fatum")));
    await flush();
    expect(failing.error).toBe(error);
    expect(next.value).toBe(answer);
  });

  it("answers a request equal to the running one with that job's answer, and drops the one waiting", async () => {
    const { execute, run } = manualExecute();
    const client = createQueuedClient(execute);
    const first = track(client.request(swapsFor("midas")));
    const waiting = track(client.request(swapsFor("fatum")));
    // Equal to the running request, though a different object.
    const again = track(client.request(swapsFor("midas")));
    expect(execute).toHaveBeenCalledTimes(1);
    await flush();
    expect(waiting).toEqual({ done: true, value: null });
    expect(again.done).toBe(false);

    const answer = swapsAnswer();
    run(0).resolve(answer);
    await flush();
    expect(first.value).toBe(answer);
    expect(again.value).toBe(answer);
    expect(execute).toHaveBeenCalledTimes(1);
  });

  it("drops a waiting request whose signal aborts, and resolves it null", async () => {
    const { execute, run } = manualExecute();
    const client = createQueuedClient(execute);
    const first = track(client.request(swapsFor("midas")));
    const controller = new AbortController();
    const waiting = track(client.request(swapsFor("fatum"), controller.signal));
    controller.abort();
    await flush();
    expect(waiting).toEqual({ done: true, value: null });

    const answer = swapsAnswer();
    run(0).resolve(answer);
    await flush();
    expect(first.value).toBe(answer);
    expect(execute).toHaveBeenCalledTimes(1);
  });

  it("resolves a request whose signal has already aborted null, without running it or dropping the one waiting", async () => {
    const { execute, run } = manualExecute();
    const client = createQueuedClient(execute);
    const aborted = AbortSignal.abort();
    const idle = track(client.request(buildFor("midas"), aborted));
    expect(execute).not.toHaveBeenCalled();
    track(client.request(swapsFor("midas")));
    const waitingRequest = swapsFor("fatum");
    const waiting = track(client.request(waitingRequest));
    const busy = track(client.request(swapsFor("tribunal"), aborted));
    await flush();
    expect(idle).toEqual({ done: true, value: null });
    expect(busy).toEqual({ done: true, value: null });
    expect(waiting.done).toBe(false);

    run(0).resolve(swapsAnswer());
    await flush();
    expect(execute).toHaveBeenCalledTimes(2);
    expect(run(1).request).toBe(waitingRequest);
  });

  it("ignores the abort of a running request, also one that waited first", async () => {
    const { execute, run } = manualExecute();
    const client = createQueuedClient(execute);
    const [firstController, secondController] = [new AbortController(), new AbortController()];
    const first = track(client.request(swapsFor("midas"), firstController.signal));
    const second = track(client.request(swapsFor("fatum"), secondController.signal));
    firstController.abort();
    const answerA = swapsAnswer();
    run(0).resolve(answerA);
    await flush();
    expect(first.value).toBe(answerA);
    expect(execute).toHaveBeenCalledTimes(2);

    secondController.abort();
    const answerB = swapsAnswer();
    run(1).resolve(answerB);
    await flush();
    expect(second.value).toBe(answerB);
  });

  it("stops listening to a request's signal once the request leaves the queue", async () => {
    const { execute, run } = manualExecute();
    const client = createQueuedClient(execute);
    track(client.request(swapsFor("midas")));
    // Waits, then runs.
    const started = listenersOn(new AbortController().signal);
    track(client.request(swapsFor("fatum"), started.signal));
    expect(started.count()).toBe(1);
    run(0).resolve(swapsAnswer());
    await flush();
    expect(execute).toHaveBeenCalledTimes(2);
    expect(started.count()).toBe(0);
    // Waits, then a newer request takes its place.
    const replaced = listenersOn(new AbortController().signal);
    track(client.request(swapsFor("tribunal"), replaced.signal));
    const dropped = listenersOn(new AbortController().signal);
    track(client.request(swapsFor("midas"), dropped.signal));
    expect(replaced.count()).toBe(0);
    expect(dropped.count()).toBe(1);
    // Waits, then a request equal to the running one drops it.
    track(client.request(swapsFor("fatum")));
    expect(dropped.count()).toBe(0);
    // Waits, then dispose answers it.
    const disposed = listenersOn(new AbortController().signal);
    track(client.request(swapsFor("tribunal"), disposed.signal));
    expect(disposed.count()).toBe(1);
    client.dispose();
    expect(disposed.count()).toBe(0);
  });

  it("dispose calls onDispose once, answers the running and waiting requests with null and refuses new ones", async () => {
    const { execute, run } = manualExecute();
    const onDispose = vi.fn();
    const client = createQueuedClient(execute, onDispose);
    const running = track(client.request(swapsFor("midas")));
    const waiting = track(client.request(swapsFor("fatum")));
    client.dispose();
    client.dispose();
    expect(onDispose).toHaveBeenCalledTimes(1);
    await flush();
    expect(running).toEqual({ done: true, value: null });
    expect(waiting).toEqual({ done: true, value: null });

    // A late answer changes nothing and starts nothing.
    run(0).resolve(swapsAnswer());
    await flush();
    expect(running.value).toBeNull();
    expect(execute).toHaveBeenCalledTimes(1);

    const after = track(client.request(swapsFor("tribunal")));
    await flush();
    expect(execute).toHaveBeenCalledTimes(1);
    expect(after.error).toEqual(new Error("The optimizer client was disposed."));
  });
});

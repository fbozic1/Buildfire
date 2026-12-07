import { afterEach, describe, expect, it, vi } from "vitest";
import { gameData } from "../../data";
import type { TormentId } from "../../engine";
import { initialPlannerState, withPick } from "../planner/state";
import { createDefaultClient, createInlineClient, createWorkerClient, type WorkerLike } from "./client";
import { handleRequest, type OptimizerRequest, type OptimizerResult } from "./handle";
import { defaultTormentSettings } from "./model";

const swapsFor = (main: string): OptimizerRequest =>
  ({ kind: "swaps", state: withPick(initialPlannerState(), { kind: "weapon", role: "main" }, main) });
const tormentFor = (torment: TormentId): OptimizerRequest =>
  ({ kind: "torment", settings: defaultTormentSettings(torment, gameData) });
// Stand-in answers from the fake worker: the client passes them through, so the tests compare them by identity.
const swapsAnswer = (): OptimizerResult => ({ kind: "swaps", swaps: [] });
const tormentAnswer = (): OptimizerResult => ({ kind: "torment", builds: [] });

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

type Listener = Parameters<WorkerLike["addEventListener"]>[1];
type Run = { type: "run"; id: number; request: OptimizerRequest };
const typeOf = (message: unknown) => (message as { type?: unknown }).type;

/** A WorkerLike that records what the client posts and lets the test answer or fail. */
function fakeWorker() {
  const posted: unknown[] = [];
  const listeners: Record<"message" | "error", Listener[]> = { message: [], error: [] };
  const worker = {
    postMessage: vi.fn((message: unknown) => { posted.push(message); }),
    addEventListener: vi.fn((type: "message" | "error", listener: Listener) => { listeners[type].push(listener); }),
    terminate: vi.fn(),
  } satisfies WorkerLike;
  const run = (index: number): Run => {
    const found = posted.filter((m): m is Run => typeOf(m) === "run")[index];
    if (found === undefined) throw new Error(`the worker got no run ${index}`);
    return found;
  };
  return {
    worker,
    posted,
    run,
    reply: (data: unknown) => { for (const listener of listeners.message) listener({ data }); },
    fail: (event: { message?: string }) => { for (const listener of listeners.error) listener(event); },
  };
}

/** Keeps an expected console.error out of the test output; the test asserts its calls. */
const silenceErrors = () => vi.spyOn(console, "error").mockImplementation(() => {});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("createWorkerClient", () => {
  it("makes the worker at the first request, not before", () => {
    const fake = fakeWorker();
    const make = vi.fn(() => fake.worker);
    const client = createWorkerClient(gameData, make);
    expect(make).not.toHaveBeenCalled();
    track(client.request(tormentFor("iv")));
    track(client.request(swapsFor("midas")));
    expect(make).toHaveBeenCalledTimes(1);
    client.dispose();
  });

  it("sends init with the data exactly once, before the first run", async () => {
    const fake = fakeWorker();
    const client = createWorkerClient(gameData, () => fake.worker);
    const torment = tormentFor("iv");
    const swaps = swapsFor("midas");
    track(client.request(torment));
    track(client.request(swaps));
    expect(fake.posted[0]).toEqual({ type: "init", data: gameData });
    expect((fake.posted[0] as { data: unknown }).data).toBe(gameData);
    expect(fake.posted.slice(1)).toEqual([
      { type: "run", id: fake.run(0).id, request: torment },
      { type: "run", id: fake.run(1).id, request: swaps },
    ]);

    // A later request goes to the same worker, without a second init.
    fake.reply({ id: fake.run(1).id, result: swapsAnswer() });
    await flush();
    track(client.request(swapsFor("fatum")));
    expect(fake.posted.filter((m) => typeOf(m) === "init")).toHaveLength(1);
    expect(fake.posted.filter((m) => typeOf(m) === "run")).toHaveLength(3);
    client.dispose();
  });

  it("matches the replies to the requests by id", async () => {
    const fake = fakeWorker();
    const client = createWorkerClient(gameData, () => fake.worker);
    const torment = track(client.request(tormentFor("iv")));
    const swaps = track(client.request(swapsFor("midas")));
    expect(fake.run(0).id).not.toBe(fake.run(1).id);

    const swapsResult = swapsAnswer();
    fake.reply({ id: fake.run(1).id, result: swapsResult });
    await flush();
    expect(swaps.value).toBe(swapsResult);
    expect(torment.done).toBe(false);

    const tormentResult = tormentAnswer();
    fake.reply({ id: fake.run(0).id, result: tormentResult });
    await flush();
    expect(torment.value).toBe(tormentResult);
    client.dispose();
  });

  it("rejects a request the worker answers with an error", async () => {
    const fake = fakeWorker();
    const client = createWorkerClient(gameData, () => fake.worker);
    const failing = track(client.request(tormentFor("iv")));
    fake.reply({ id: fake.run(0).id, error: "Unknown Torment" });
    await flush();
    expect(failing.error).toEqual(new Error("Unknown Torment"));
    client.dispose();
  });

  it("ignores replies it did not ask for", async () => {
    const fake = fakeWorker();
    const client = createWorkerClient(gameData, () => fake.worker);
    const swaps = track(client.request(swapsFor("midas")));
    const { id } = fake.run(0);
    for (const noise of [null, "done", { result: swapsAnswer() }, { id: id + 1, result: swapsAnswer() }]) fake.reply(noise);
    await flush();
    expect(swaps.done).toBe(false);
    const answer = swapsAnswer();
    fake.reply({ id, result: answer });
    await flush();
    expect(swaps.value).toBe(answer);
    client.dispose();
  });

  it("terminates the worker on dispose", () => {
    const fake = fakeWorker();
    const client = createWorkerClient(gameData, () => fake.worker);
    track(client.request(swapsFor("midas")));
    expect(fake.worker.terminate).not.toHaveBeenCalled();
    client.dispose();
    expect(fake.worker.terminate).toHaveBeenCalledTimes(1);
  });

  it("on a worker error logs its message, terminates it and runs every request it owed, and every later one, inline", async () => {
    const errors = silenceErrors();
    const fake = fakeWorker();
    const make = vi.fn(() => fake.worker);
    const client = createWorkerClient(gameData, make);
    const torment = tormentFor("iv");
    const swaps = swapsFor("midas");
    const owedTorment = client.request(torment);
    const owedSwaps = client.request(swaps);
    fake.fail({ message: "Uncaught SyntaxError: Unexpected token '<'" });
    expect(errors.mock.calls).toEqual([
      ["Optimizer worker failed, so the optimizer now runs on the page:", "Uncaught SyntaxError: Unexpected token '<'"],
    ]);
    expect(fake.worker.terminate).toHaveBeenCalledTimes(1);
    await expect(owedSwaps).resolves.toEqual(handleRequest(swaps, gameData));
    await expect(owedTorment).resolves.toEqual(handleRequest(torment, gameData));

    const postedBefore = fake.posted.length;
    const later = swapsFor("fatum");
    await expect(client.request(later)).resolves.toEqual(handleRequest(later, gameData));
    expect(fake.posted).toHaveLength(postedBefore);
    expect(make).toHaveBeenCalledTimes(1);
    expect(errors).toHaveBeenCalledTimes(1);
    client.dispose();
  }, 30_000);

  it("keeps latest-wins across the switch: the owed request reruns inline and the newest waiting one runs next", async () => {
    const errors = silenceErrors();
    const fake = fakeWorker();
    const client = createWorkerClient(gameData, () => fake.worker);
    const [first, second, third] = [swapsFor("midas"), swapsFor("fatum"), swapsFor("tribunal")];
    const owed = track(client.request(first));
    const replaced = track(client.request(second));
    fake.fail({ message: "Worker crashed" });
    // While the first reruns on the page, a newer request takes the waiting one's place.
    const newest = client.request(third);
    await expect(newest).resolves.toEqual(handleRequest(third, gameData));
    expect(owed).toEqual({ done: true, value: handleRequest(first, gameData) });
    expect(replaced).toEqual({ done: true, value: null });
    expect(fake.posted.filter((m) => typeOf(m) === "run")).toHaveLength(1);
    expect(errors).toHaveBeenCalledTimes(1);
    client.dispose();
  });

  it("logs a plain text when the error event has no message, and still answers inline", async () => {
    const errors = silenceErrors();
    const fake = fakeWorker();
    const client = createWorkerClient(gameData, () => fake.worker);
    const request = swapsFor("midas");
    const owed = client.request(request);
    fake.fail({});
    expect(errors.mock.calls).toEqual([["Optimizer worker failed, so the optimizer now runs on the page:", "(no message)"]]);
    await expect(owed).resolves.toEqual(handleRequest(request, gameData));
    client.dispose();
  });

  it("runs inline when the worker cannot be made, and logs why", async () => {
    const errors = silenceErrors();
    const blocked = new Error("Workers are blocked");
    const make = vi.fn((): WorkerLike => { throw blocked; });
    const client = createWorkerClient(gameData, make);
    const first = swapsFor("midas");
    const second = swapsFor("fatum");
    await expect(client.request(first)).resolves.toEqual(handleRequest(first, gameData));
    await expect(client.request(second)).resolves.toEqual(handleRequest(second, gameData));
    expect(make).toHaveBeenCalledTimes(1);
    expect(errors.mock.calls).toEqual([["Optimizer worker could not be made, so the optimizer runs on the page:", blocked]]);
    client.dispose();
  });
});

// jsdom has requestAnimationFrame, and Vitest's fake timers fake it too: a frame comes every 16 ms of fake time.
describe("createInlineClient", () => {
  it("waits for a paint before it runs a request in the page, so Computing shows first", async () => {
    vi.useFakeTimers();
    const client = createInlineClient(gameData);
    const request = swapsFor("midas");
    const answer = client.request(request);
    const seen = track(answer);
    expect(seen.done).toBe(false);
    await Promise.resolve();
    expect(seen.done).toBe(false);
    // The first frame comes before the paint, so the run waits for the second.
    await vi.advanceTimersByTimeAsync(16);
    expect(seen.done).toBe(false);
    await vi.advanceTimersByTimeAsync(44);
    expect(seen).toEqual({ done: true, value: handleRequest(request, gameData) });
    client.dispose();
  });

  it("waits 30 ms instead where the page has no animation frames", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("requestAnimationFrame", undefined);
    const client = createInlineClient(gameData);
    const request = swapsFor("midas");
    const seen = track(client.request(request));
    await vi.advanceTimersByTimeAsync(29);
    expect(seen.done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(seen).toEqual({ done: true, value: handleRequest(request, gameData) });
    client.dispose();
  });

  it("drops a run that has not started when disposed, whether it waits for a frame or a timer", async () => {
    vi.useFakeTimers();
    const beforeFrames = createInlineClient(gameData);
    const first = beforeFrames.request(swapsFor("midas"));
    beforeFrames.dispose();
    expect(vi.getTimerCount()).toBe(0);
    await expect(first).resolves.toBeNull();

    const betweenFrames = createInlineClient(gameData);
    const second = betweenFrames.request(swapsFor("midas"));
    await vi.advanceTimersByTimeAsync(16);
    expect(vi.getTimerCount()).toBe(1);
    betweenFrames.dispose();
    expect(vi.getTimerCount()).toBe(0);
    await expect(second).resolves.toBeNull();

    vi.stubGlobal("requestAnimationFrame", undefined);
    const onTimer = createInlineClient(gameData);
    const third = onTimer.request(swapsFor("midas"));
    expect(vi.getTimerCount()).toBe(1);
    onTimer.dispose();
    expect(vi.getTimerCount()).toBe(0);
    await expect(third).resolves.toBeNull();
  });
});

describe("createDefaultClient", () => {
  it("runs inline where there is no Worker, as in jsdom, with handleRequest's result", async () => {
    expect(typeof Worker).toBe("undefined");
    const client = createDefaultClient(gameData);
    const request = swapsFor("midas");
    await expect(client.request(request)).resolves.toEqual(handleRequest(request, gameData));
    client.dispose();
  });

  it("runs inline when the Worker constructor throws, and logs why", async () => {
    const errors = silenceErrors();
    let attempts = 0;
    vi.stubGlobal("Worker", class {
      constructor() {
        attempts += 1;
        throw new Error("Workers are blocked");
      }
    });
    const client = createDefaultClient(gameData);
    const request = swapsFor("midas");
    await expect(client.request(request)).resolves.toEqual(handleRequest(request, gameData));
    expect(attempts).toBe(1);
    expect(errors.mock.calls).toEqual([
      ["Optimizer worker could not be made, so the optimizer runs on the page:", new Error("Workers are blocked")],
    ]);
    client.dispose();
  });

  it("starts worker.ts as a module worker and gets handleRequest's result through it", async () => {
    const { made } = await loopbackWorker();
    const client = createDefaultClient(gameData);
    const first = swapsFor("midas");
    const second = swapsFor("fatum");
    await expect(client.request(first)).resolves.toEqual(handleRequest(first, gameData));
    await expect(client.request(second)).resolves.toEqual(handleRequest(second, gameData));
    expect(made).toEqual([{ url: expect.stringMatching(/worker\.ts/), options: { type: "module" } }]);
    client.dispose();
  });

  it("rejects with the message of an error worker.ts caught, and worker.ts logs the error itself", async () => {
    const errors = silenceErrors();
    await loopbackWorker();
    // A request the handler cannot answer: betterSwaps reads the state's build.
    const broken = { kind: "swaps", state: null } as unknown as OptimizerRequest;
    let thrown: unknown;
    try {
      handleRequest(broken, gameData);
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(TypeError);
    const { message } = thrown as Error;

    const client = createDefaultClient(gameData);
    await expect(client.request(broken)).rejects.toEqual(new Error(message));
    expect(errors).toHaveBeenCalledTimes(1);
    expect(errors).toHaveBeenCalledWith("Optimizer request failed in the worker:", expect.any(TypeError));
    expect((errors.mock.calls[0]?.[1] as Error).message).toBe(message);
    client.dispose();
  });
});

/**
 * Loads worker.ts afresh against a stand-in for its global scope, and stubs Worker with a class that talks to it. Every
 * message crosses as a structured clone, as between a page and a worker, so the data, the requests and the results
 * must all survive the copy. Returns the Workers made, with their URL and options.
 */
async function loopbackWorker() {
  let toWorker: ((event: { data: unknown }) => void) | undefined;
  let toPage: (data: unknown) => void = () => {};
  vi.stubGlobal("self", {
    addEventListener: (type: string, listener: (event: { data: unknown }) => void) => {
      if (type === "message") toWorker = listener;
    },
    postMessage: (message: unknown) => {
      const copy = structuredClone(message);
      setTimeout(() => toPage(copy), 0);
    },
  });
  vi.resetModules();
  await import("./worker");
  // worker.ts keeps its stand-in scope; the page's own self comes back, which new URL(…, import.meta.url) needs here.
  vi.unstubAllGlobals();
  expect(toWorker).toBeDefined();

  const made: { url: string; options: unknown }[] = [];
  vi.stubGlobal("Worker", class implements WorkerLike {
    private readonly listeners: Listener[] = [];
    constructor(url: URL | string, options?: unknown) {
      made.push({ url: String(url), options });
      toPage = (data) => { for (const listener of this.listeners) listener({ data }); };
    }
    postMessage(message: unknown) {
      const copy = structuredClone(message);
      setTimeout(() => toWorker?.({ data: copy }), 0);
    }
    addEventListener(type: "message" | "error", listener: Listener) {
      if (type === "message") this.listeners.push(listener);
    }
    terminate() {}
  });
  return { made };
}

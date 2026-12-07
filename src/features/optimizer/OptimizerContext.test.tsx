import { act, render, screen, waitFor } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { gameData } from "../../data";
import type { GameData } from "../../data/schema";
import { initialPlannerState, withPick, type PlannerState } from "../planner/state";
import { createInlineClient } from "./client";
import { handleRequest, type OptimizerRequest, type OptimizerResult } from "./handle";
import { OptimizerProvider } from "./OptimizerContext";
import { createQueuedClient, type OptimizerClient } from "./queue";
import { betterSwaps } from "./swaps";
import { useOptimizerResult, type OptimizerState } from "./useOptimizerResult";

// Every client the provider makes for itself (the real default one, inline in jsdom), with what happened to it, so the
// StrictMode test can show that no client gets a request after its dispose.
type Made = { disposed: boolean; requests: number; requestsAfterDispose: number };
const made = vi.hoisted(() => [] as Made[]);
vi.mock("./client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./client")>();
  return {
    ...actual,
    createDefaultClient: (data: GameData): OptimizerClient => {
      const inner = actual.createDefaultClient(data);
      const record: Made = { disposed: false, requests: 0, requestsAfterDispose: 0 };
      made.push(record);
      return {
        request: (request, signal) => {
          record.requests += 1;
          if (record.disposed) record.requestsAfterDispose += 1;
          return inner.request(request, signal);
        },
        dispose: () => {
          record.disposed = true;
          inner.dispose();
        },
      };
    },
  };
});

const MAIN = { kind: "weapon", role: "main" } as const;
const stateWith = (main: string): PlannerState => withPick(initialPlannerState(), MAIN, main);
const swapsFor = (main: string): OptimizerRequest => ({ kind: "swaps", state: stateWith(main) });
const answerTo = (request: OptimizerRequest): OptimizerResult => handleRequest(request, gameData);

/** Every value the hook returned, in render order. */
let seen: OptimizerState[] = [];
const latest = () => seen[seen.length - 1];
beforeEach(() => {
  seen = [];
  made.length = 0;
});
afterEach(() => {
  vi.restoreAllMocks();
});

/** Keeps an expected console.error out of the test output; the test asserts its calls. */
const silenceErrors = () => vi.spyOn(console, "error").mockImplementation(() => {});
const LOGGED = "Optimizer request failed:";

function Probe({ request }: { request: OptimizerRequest | null }) {
  const { status, result } = useOptimizerResult(request);
  seen.push({ status, result });
  return <p role="status">{status}</p>;
}

type Call = {
  request: OptimizerRequest;
  signal: AbortSignal | undefined;
  resolve: (result: OptimizerResult | null) => void;
  reject: (error: unknown) => void;
};

/** A client whose every request waits until the test settles it; it does not queue. */
function manualClient() {
  const calls: Call[] = [];
  const client = {
    request: vi.fn((request: OptimizerRequest, signal?: AbortSignal) =>
      new Promise<OptimizerResult | null>((resolve, reject) => { calls.push({ request, signal, resolve, reject }); })),
    dispose: vi.fn(),
  } satisfies OptimizerClient;
  const call = (index: number): Call => {
    const found = calls[index];
    if (found === undefined) throw new Error(`the client got no request ${index}`);
    return found;
  };
  return { client, call };
}

describe("useOptimizerResult", () => {
  it("is idle outside an OptimizerProvider, without throwing", () => {
    render(<Probe request={swapsFor("midas")} />);
    expect(latest()).toEqual({ status: "idle", result: null });
    expect(screen.getByRole("status")).toHaveTextContent("idle");
  });

  it("is idle without a request and asks the client nothing", () => {
    const { client } = manualClient();
    render(<OptimizerProvider client={client}><Probe request={null} /></OptimizerProvider>);
    expect(latest()).toEqual({ status: "idle", result: null });
    expect(client.request).not.toHaveBeenCalled();
  });

  it("goes from computing to done with betterSwaps for a swaps request", async () => {
    const state = stateWith("midas");
    render(<OptimizerProvider><Probe request={{ kind: "swaps", state }} /></OptimizerProvider>);
    // The first render comes before the provider has made its client.
    expect(seen[0]).toEqual({ status: "computing", result: null });
    expect(screen.getByRole("status")).toHaveTextContent("computing");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("done"));
    const swaps = betterSwaps(state, gameData);
    expect(swaps.length).toBeGreaterThan(0);
    expect(latest()).toEqual({ status: "done", result: { kind: "swaps", swaps } });
  });

  it("shows only the result of the second of two rapid requests", async () => {
    const runs: { request: OptimizerRequest; resolve: (result: OptimizerResult) => void }[] = [];
    const client = createQueuedClient((request) =>
      new Promise<OptimizerResult>((resolve) => { runs.push({ request, resolve }); }));
    const first = swapsFor("midas");
    const second = swapsFor("fatum");
    const view = render(<OptimizerProvider client={client}><Probe request={first} /></OptimizerProvider>);
    view.rerender(<OptimizerProvider client={client}><Probe request={second} /></OptimizerProvider>);
    // The second waits behind the first in the queue.
    expect(runs.map((r) => r.request)).toEqual([first]);

    await act(async () => { runs[0]?.resolve(answerTo(first)); });
    expect(latest()).toEqual({ status: "computing", result: null });
    expect(runs.map((r) => r.request)).toEqual([first, second]);

    await act(async () => { runs[1]?.resolve(answerTo(second)); });
    expect(latest()).toEqual({ status: "done", result: answerTo(second) });
    client.dispose();
  });

  it("never lets a late answer for an older request replace the newer one", async () => {
    const { client, call } = manualClient();
    const first = swapsFor("midas");
    const second = swapsFor("fatum");
    const view = render(<OptimizerProvider client={client}><Probe request={first} /></OptimizerProvider>);
    view.rerender(<OptimizerProvider client={client}><Probe request={second} /></OptimizerProvider>);
    await act(async () => { call(1).resolve(answerTo(second)); });
    expect(latest()).toEqual({ status: "done", result: answerTo(second) });

    await act(async () => { call(0).resolve(answerTo(first)); });
    expect(latest()).toEqual({ status: "done", result: answerTo(second) });
  });

  it("never lets a late failure of an older request change what the newer one shows, but logs it", async () => {
    const errors = silenceErrors();
    const { client, call } = manualClient();
    const [first, second, third] = [swapsFor("midas"), swapsFor("fatum"), swapsFor("tribunal")];
    const view = render(<OptimizerProvider client={client}><Probe request={first} /></OptimizerProvider>);
    view.rerender(<OptimizerProvider client={client}><Probe request={second} /></OptimizerProvider>);
    view.rerender(<OptimizerProvider client={client}><Probe request={third} /></OptimizerProvider>);
    // Before the newest is answered…
    const early = new Error("worker crashed");
    await act(async () => { call(0).reject(early); });
    expect(latest()).toEqual({ status: "computing", result: null });

    await act(async () => { call(2).resolve(answerTo(third)); });
    expect(latest()).toEqual({ status: "done", result: answerTo(third) });
    // …and after.
    const late = new Error("worker crashed again");
    await act(async () => { call(1).reject(late); });
    expect(latest()).toEqual({ status: "done", result: answerTo(third) });
    expect(errors.mock.calls).toEqual([[LOGGED, early], [LOGGED, late]]);
  });

  it("keeps the last done result while the next request computes", async () => {
    const { client, call } = manualClient();
    const first = swapsFor("midas");
    const second = swapsFor("fatum");
    const view = render(<OptimizerProvider client={client}><Probe request={first} /></OptimizerProvider>);
    await act(async () => { call(0).resolve(answerTo(first)); });
    expect(latest()).toEqual({ status: "done", result: answerTo(first) });

    view.rerender(<OptimizerProvider client={client}><Probe request={second} /></OptimizerProvider>);
    expect(latest()).toEqual({ status: "computing", result: answerTo(first) });

    await act(async () => { call(1).resolve(answerTo(second)); });
    expect(latest()).toEqual({ status: "done", result: answerTo(second) });
  });

  it("stays computing when the queue answers its request with null", async () => {
    const { client, call } = manualClient();
    render(<OptimizerProvider client={client}><Probe request={swapsFor("midas")} /></OptimizerProvider>);
    await act(async () => { call(0).resolve(null); });
    expect(latest()).toEqual({ status: "computing", result: null });
  });

  it("gives error, without throwing, when the client rejects, and logs the reason", async () => {
    const errors = silenceErrors();
    const crash = new Error("worker crashed");
    const client: OptimizerClient = { request: () => Promise.reject(crash), dispose: () => {} };
    render(<OptimizerProvider client={client}><Probe request={swapsFor("midas")} /></OptimizerProvider>);
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("error"));
    expect(latest()).toEqual({ status: "error", result: null });
    expect(errors.mock.calls).toEqual([[LOGGED, crash]]);
  });

  it("logs the real error, stack and all, when an inline run throws", async () => {
    const errors = silenceErrors();
    const client = createInlineClient(gameData);
    // A request the handler cannot answer: betterSwaps reads the state's build.
    const broken = { kind: "swaps", state: null } as unknown as OptimizerRequest;
    render(<OptimizerProvider client={client}><Probe request={broken} /></OptimizerProvider>);
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("error"));
    expect(latest()).toEqual({ status: "error", result: null });
    expect(errors).toHaveBeenCalledTimes(1);
    expect(errors).toHaveBeenCalledWith(LOGGED, expect.any(TypeError));
    expect((errors.mock.calls[0]?.[1] as Error).stack).toContain("betterSwaps");
    client.dispose();
  });

  it("asks again after retry, even for the same request", async () => {
    const errors = silenceErrors();
    const request = swapsFor("midas");
    const ask = vi.fn()
      .mockRejectedValueOnce(new Error("worker crashed"))
      .mockResolvedValue(answerTo(request));
    const client: OptimizerClient = { request: ask, dispose: () => {} };
    let retry: () => void = () => {};
    function RetryProbe() {
      const value = useOptimizerResult(request);
      retry = value.retry;
      seen.push({ status: value.status, result: value.result });
      return <p role="status">{value.status}</p>;
    }
    render(<OptimizerProvider client={client}><RetryProbe /></OptimizerProvider>);
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("error"));
    expect(ask).toHaveBeenCalledTimes(1);

    act(() => retry());
    // The cached error is not shown again: the retry is computing at once.
    expect(screen.getByRole("status")).toHaveTextContent("computing");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("done"));
    expect(ask).toHaveBeenCalledTimes(2);
    expect(latest()).toEqual({ status: "done", result: answerTo(request) });
    expect(errors).toHaveBeenCalledTimes(1);
  });

  it("asks once for equal requests made anew at each render", () => {
    const { client } = manualClient();
    const view = render(<OptimizerProvider client={client}><Probe request={swapsFor("midas")} /></OptimizerProvider>);
    view.rerender(<OptimizerProvider client={client}><Probe request={swapsFor("midas")} /></OptimizerProvider>);
    expect(client.request).toHaveBeenCalledTimes(1);
  });

  it("aborts its waiting request when the component goes away", () => {
    const { client, call } = manualClient();
    const view = render(<OptimizerProvider client={client}><Probe request={swapsFor("midas")} /></OptimizerProvider>);
    const { signal } = call(0);
    expect(signal?.aborted).toBe(false);
    view.unmount();
    expect(signal?.aborted).toBe(true);
  });

  it("ignores an answer that arrives after unmount", async () => {
    const error = vi.spyOn(console, "error");
    const { client, call } = manualClient();
    const view = render(<OptimizerProvider client={client}><Probe request={swapsFor("midas")} /></OptimizerProvider>);
    const renders = seen.length;
    view.unmount();
    await act(async () => { call(0).resolve(answerTo(swapsFor("midas"))); });
    expect(seen).toHaveLength(renders);
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
});

describe("OptimizerProvider", () => {
  it("works under StrictMode and never calls a client it disposed", async () => {
    const first = swapsFor("midas");
    const view = render(<StrictMode><OptimizerProvider><Probe request={first} /></OptimizerProvider></StrictMode>);
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("done"));
    expect(latest()).toEqual({ status: "done", result: answerTo(first) });
    // StrictMode ran the provider's effect twice: the first client was disposed at once, the second one answered.
    expect(made).toHaveLength(2);
    expect(made[0]?.disposed).toBe(true);
    expect(made[1]?.disposed).toBe(false);
    expect(made[1]?.requests).toBeGreaterThan(0);

    const second = swapsFor("fatum");
    view.rerender(<StrictMode><OptimizerProvider><Probe request={second} /></OptimizerProvider></StrictMode>);
    await waitFor(() => expect(latest()).toEqual({ status: "done", result: answerTo(second) }));
    view.unmount();
    expect(made.every((m) => m.disposed)).toBe(true);
    expect(made.map((m) => m.requestsAfterDispose)).toEqual([0, 0]);
  });

  it("never disposes a client passed as a prop, even under StrictMode", async () => {
    const client = createInlineClient(gameData);
    const dispose = vi.spyOn(client, "dispose");
    const request = swapsFor("midas");
    const view = render(<StrictMode><OptimizerProvider client={client}><Probe request={request} /></OptimizerProvider></StrictMode>);
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("done"));
    expect(latest()).toEqual({ status: "done", result: answerTo(request) });
    view.unmount();
    expect(dispose).not.toHaveBeenCalled();
    expect(made).toHaveLength(0);
    client.dispose();
  });
});

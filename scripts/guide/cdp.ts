/** A small Chrome DevTools Protocol client over one WebSocket: a browser's or a page's. */
export type Cdp = {
  /** Sends a command and resolves with its result; rejects with the protocol's error or after SEND_TIMEOUT_MS. */
  send<T = unknown>(method: string, params?: object): Promise<T>;
  /** Resolves with the params of the first `event` that `predicate` accepts; rejects after `ms` or when the socket closes. */
  waitFor<T = unknown>(event: string, predicate: (params: T) => boolean, ms: number): Promise<T>;
  close(): void;
};

const SEND_TIMEOUT_MS = 60_000;

type Message = { id?: number; method?: string; params?: unknown; result?: unknown; error?: { message: string } };
type Pending = { method: string; resolve: (result: unknown) => void; reject: (error: Error) => void; timer: ReturnType<typeof setTimeout> };
type Listener = {
  event: string;
  accept: (params: unknown) => boolean;
  resolve: (params: unknown) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
};

export function connect(wsUrl: string): Promise<Cdp> {
  return new Promise((resolveConnect, rejectConnect) => {
    const ws = new WebSocket(wsUrl);
    const pending = new Map<number, Pending>();
    const listeners = new Set<Listener>();
    let nextId = 1;
    let closed = false;

    /** Rejects every pending command and wait, and clears their timers, so none keeps the process alive. */
    const failAll = (error: Error) => {
      for (const p of pending.values()) {
        clearTimeout(p.timer);
        p.reject(error);
      }
      pending.clear();
      for (const listener of listeners) {
        clearTimeout(listener.timer);
        listener.reject(error);
      }
      listeners.clear();
    };

    ws.onmessage = (event: MessageEvent) => {
      const message = JSON.parse(String(event.data)) as Message;
      if (message.id !== undefined) {
        const p = pending.get(message.id);
        if (!p) return;
        pending.delete(message.id);
        clearTimeout(p.timer);
        if (message.error) p.reject(new Error(`${p.method}: ${message.error.message}`));
        else p.resolve(message.result);
        return;
      }
      if (message.method === undefined) return;
      for (const listener of listeners) {
        if (listener.event === message.method && listener.accept(message.params)) {
          listeners.delete(listener);
          clearTimeout(listener.timer);
          listener.resolve(message.params);
        }
      }
    };
    ws.onclose = () => {
      closed = true;
      failAll(new Error(`CDP connection closed: ${wsUrl}`));
    };
    ws.onerror = () => {
      if (ws.readyState !== WebSocket.OPEN) rejectConnect(new Error(`could not connect to ${wsUrl}`));
    };
    ws.onopen = () => {
      resolveConnect({
        send<T>(method: string, params: object = {}): Promise<T> {
          if (closed) return Promise.reject(new Error(`${method}: the CDP connection is closed`));
          const id = nextId++;
          return new Promise<T>((resolve, reject) => {
            const timer = setTimeout(() => {
              pending.delete(id);
              reject(new Error(`${method}: no answer within ${SEND_TIMEOUT_MS} ms`));
            }, SEND_TIMEOUT_MS);
            pending.set(id, { method, resolve: resolve as (result: unknown) => void, reject, timer });
            ws.send(JSON.stringify({ id, method, params }));
          });
        },
        waitFor<T>(event: string, predicate: (params: T) => boolean, ms: number): Promise<T> {
          if (closed) return Promise.reject(new Error(`${event}: the CDP connection is closed`));
          return new Promise<T>((resolve, reject) => {
            const listener: Listener = {
              event,
              accept: (params) => predicate(params as T),
              resolve: (params) => resolve(params as T),
              reject,
              timer: setTimeout(() => {
                listeners.delete(listener);
                reject(new Error(`no ${event} within ${ms} ms`));
              }, ms),
            };
            listeners.add(listener);
          });
        },
        close() {
          closed = true;
          failAll(new Error(`CDP connection closed: ${wsUrl}`));
          ws.close();
        },
      });
    };
  });
}

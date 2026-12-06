import type { GameData } from "../../data/schema";
import { handleRequest, type WorkerMessage, type WorkerReply } from "./handle";

// The optimizer's Web Worker. It gets the game data once ({ type: "init" }) and answers each run with handleRequest's
// result or the error's message. It imports no data itself, so the data is not bundled a second time.

/** The parts of the worker's global scope used here: tsconfig has no WebWorker lib. */
type WorkerScope = {
  addEventListener(type: "message", listener: (event: { data: unknown }) => void): void;
  postMessage(message: WorkerReply): void;
};

const scope = self as unknown as WorkerScope;
let data: GameData | null = null;

scope.addEventListener("message", (event) => {
  const message = event.data as WorkerMessage;
  if (message.type === "init") {
    data = message.data;
    return;
  }
  if (message.type !== "run") return;
  const { id, request } = message;
  try {
    if (data === null) throw new Error("The optimizer worker has no game data.");
    scope.postMessage({ id, result: handleRequest(request, data) });
  } catch (error) {
    // Logged here, where DevTools shows the real stack; the page gets the message. This also covers a result that
    // cannot be posted back, so the page still gets an answer for this id.
    console.error("Optimizer request failed in the worker:", error);
    scope.postMessage({ id, error: error instanceof Error ? error.message : String(error) });
  }
});

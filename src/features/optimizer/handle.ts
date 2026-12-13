import type { GameData } from "../../data/schema";
import type { PlannerState } from "../planner/state";
import type { TormentBuild, TormentSettings } from "./model";
import { buildAround, type BuilderProposal } from "./builder";
import { searchTorment } from "./search";
import type { PlayStyle } from "./styles";
import { betterSwaps, type Swap } from "./swaps";

// The optimizer's one entry point, the same in the Web Worker (worker.ts) and on the page (client.ts). Pure: the game
// data comes in as a parameter, so the worker can get it by message instead of bundling it a second time.

export type OptimizerRequest =
  | { kind: "torment"; settings: TormentSettings }
  | { kind: "swaps"; state: PlannerState }
  | { kind: "build"; state: PlannerState; style: PlayStyle };
export type OptimizerResult =
  | { kind: "torment"; builds: TormentBuild[] }
  | { kind: "swaps"; swaps: Swap[] }
  | { kind: "build"; proposal: BuilderProposal | null };

/** What the page posts to the worker: the game data once, then each request with its id. */
export type WorkerMessage = { type: "init"; data: GameData } | { type: "run"; id: number; request: OptimizerRequest };
/** What the worker posts back for a run: its result, or the message of the error it threw. */
export type WorkerReply = { id: number; result: OptimizerResult } | { id: number; error: string };

export function handleRequest(request: OptimizerRequest, data: GameData): OptimizerResult {
  switch (request.kind) {
    case "torment": return { kind: "torment", builds: searchTorment(request.settings, data) };
    case "swaps": return { kind: "swaps", swaps: betterSwaps(request.state, data) };
    case "build": return { kind: "build", proposal: buildAround(request.state, data, { style: request.style }) };
  }
}

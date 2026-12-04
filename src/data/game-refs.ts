import type { GameValues } from "./schema";

export class GameRefError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GameRefError";
  }
}

type Plain = Record<string, unknown>;
const isPlain = (x: unknown): x is Plain => typeof x === "object" && x !== null && !Array.isArray(x);
const isRef = (x: unknown): x is { game: string; at?: number; excess?: boolean } =>
  isPlain(x) && typeof x.game === "string";

const excessOf = (v: number) => +(v - 1).toPrecision(12);

// Resolves one ref. A list is only allowed as the `value` of an arcanum hook (one number per level).
function resolveRef(ref: { game: string; at?: number; excess?: boolean }, values: GameValues, listOk: boolean): number | number[] {
  const entry = values[ref.game];
  if (!entry) throw new GameRefError(`Unknown game value "${ref.game}"`);
  let v: unknown = entry.value;
  if (ref.at !== undefined) {
    if (!Array.isArray(v) || !Number.isInteger(ref.at) || ref.at < 0 || ref.at >= v.length)
      throw new GameRefError(`Index ${ref.at} out of range for "${ref.game}"`);
    v = v[ref.at];
  }
  const numbers = (x: unknown): x is number[] => Array.isArray(x) && x.every((n) => typeof n === "number");
  if (typeof v === "number") return ref.excess ? excessOf(v) : v;
  if (listOk && numbers(v)) return ref.excess ? v.map(excessOf) : v;
  throw new GameRefError(`Game value "${ref.game}" is not a number`);
}

function resolveEffect(fx: unknown, values: GameValues, isArcanum: boolean): unknown {
  if (!isPlain(fx)) return fx;
  const fields: Record<string, string> = {};
  const walk = (node: unknown, path: string): unknown => {
    if (isRef(node)) {
      fields[path] = node.game;
      return resolveRef(node, values, isArcanum && path === "value");
    }
    if (Array.isArray(node)) return node.map((x, i) => walk(x, `${path}.${i}`));
    if (isPlain(node)) return Object.fromEntries(Object.entries(node).map(([k, x]) => [k, walk(x, `${path}.${k}`)]));
    return node;
  };
  const out: Plain = {};
  for (const [k, x] of Object.entries(fx)) out[k] = walk(x, k);
  return Object.keys(fields).length === 0 ? fx : { ...out, gameFields: { ...(isPlain(fx.gameFields) ? fx.gameFields : {}), ...fields } };
}

/** Replaces `{ game, at?, excess? }` references in every effect with the value from the game files. */
export function resolveGameRefs(effects: readonly unknown[], values: GameValues): unknown[] {
  return effects.map((entry) => {
    if (!isPlain(entry) || !Array.isArray(entry.effects)) return entry;
    const list: unknown[] = entry.effects;
    const resolved = list.map((fx) => resolveEffect(fx, values, entry.kind === "arcanum"));
    return resolved.every((fx, i) => fx === list[i]) ? entry : { ...entry, effects: resolved };
  });
}

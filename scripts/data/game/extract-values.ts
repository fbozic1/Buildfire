import type { GameCurve, GameValue, GameValues } from "../../../src/data/schema";
import { evalCurve } from "../../../src/engine/curves";
import { GameDataError, curveAsset, curveTableCurve, dataTableRow, readExports, readRefNumber } from "./fmodel";
import type { ValueEntry } from "./manifest";

// Curve evaluation, the division and unit conversion leave float noise (0.15000000000000002); 12 significant digits drop it.
const tidy = (n: number) => Number(n.toPrecision(12));

const SHOCK_NOTE = " × shock share / 100";

// Times are divided by 1 / xScale (cm → m divides by 100); tangents are per unit of time, so they are multiplied by it.
function scaleCurve(curve: GameCurve, xScale: number): GameCurve {
  const perUnit = 1 / xScale;
  return {
    keys: curve.keys.map((k) => ({
      ...k,
      time: tidy(k.time / perUnit),
      arriveTangent: tidy(k.arriveTangent * perUnit),
      leaveTangent: tidy(k.leaveTangent * perUnit),
    })),
  };
}

function readOne(root: string, entry: ValueEntry, shockShare: number): GameValue {
  const ctx = `value ${entry.key}`;
  const s = entry.source;
  const transformed = (n: number) => tidy(entry.transform === "shockChainFromPower" ? (n * shockShare) / 100 : n);
  const note = entry.transform === "shockChainFromPower" ? SHOCK_NOTE : "";
  if (entry.transform !== undefined && s.kind === "curveAsset") {
    throw new GameDataError(ctx, s.file, "transform", "a curve cannot be transformed");
  }
  switch (s.kind) {
    case "curveRow": {
      const exports = readExports(root, s.file);
      dataTableRow(exports, s.row, ctx, s.file);
      const curve = curveTableCurve(exports, s.row, ctx);
      const values = s.levels.map((l) => transformed(evalCurve(curve, l)));
      const first = values[0];
      if (first === undefined) throw new GameDataError(ctx, s.file, "levels", "no levels");
      return { value: values.length === 1 ? first : values, source: `${s.file}#${s.row}@${s.levels.join(",")}${note}` };
    }
    case "field":
      return { value: transformed(readRefNumber(root, s.ref, ctx)), source: `${s.ref.file}#${s.ref.object}.${s.ref.path}${note}` };
    case "curveAsset": {
      const curve = curveAsset(readExports(root, s.file), `${ctx} (${s.file})`, { ignoreTangentWeights: s.ignoreTangentWeights });
      return s.xScale === undefined
        ? { value: curve, source: s.file }
        : { value: scaleCurve(curve, s.xScale), source: `${s.file} × ${s.xScale} on time` };
    }
  }
}

export function extractValues(root: string, entries: ValueEntry[], shockShare: number): GameValues {
  const out: GameValues = {};
  const sorted = [...entries].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  for (const entry of sorted) out[entry.key] = readOne(root, entry, shockShare);
  return out;
}

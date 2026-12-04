import type { GameCurve, GameValue, GameValues } from "../../../src/data/schema";
import { evalCurve } from "../../../src/engine/curves";
import { GameDataError, curveAsset, curveTableCurve, dataTableRow, readExports, readRefNumber } from "./fmodel";
import type { ValueEntry } from "./manifest";

// Curve evaluation and the division leave float noise (0.15000000000000002); 12 significant digits drop it.
const tidy = (n: number) => Number(n.toPrecision(12));

const SHOCK_NOTE = " × shock share / 100";

function scaleCurve(curve: GameCurve, xScale: number): GameCurve {
  return {
    keys: curve.keys.map((k) => ({
      ...k,
      time: k.time * xScale,
      arriveTangent: k.arriveTangent / xScale,
      leaveTangent: k.leaveTangent / xScale,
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
      const curve = curveAsset(readExports(root, s.file), `${ctx} (${s.file})`);
      return s.xScale === undefined
        ? { value: curve, source: s.file }
        : { value: scaleCurve(curve, s.xScale), source: `${s.file} × ${s.xScale} on time` };
    }
  }
}

export function extractValues(root: string, entries: ValueEntry[], shockShare: number): GameValues {
  const out: GameValues = {};
  for (const entry of [...entries].sort((a, b) => a.key.localeCompare(b.key))) out[entry.key] = readOne(root, entry, shockShare);
  return out;
}

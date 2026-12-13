import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { GameCurve, GameCurveKey } from "../../../src/data/schema";
import type { FieldRef } from "./manifest";

// Reads the FModel JSON export as plain text. Nothing from it is ever executed or imported.

export class GameDataError extends Error {
  constructor(ctx: string, file: string, field: string, problem: string) {
    super(`${ctx}: ${file} → ${field}: ${problem}`);
    this.name = "GameDataError";
  }
}

export type FExport = {
  Type: string;
  Name: string;
  Super?: { ObjectName: string; ObjectPath: string };
  Outer?: { ObjectName: string };
  Properties?: Record<string, unknown>;
  Rows?: Record<string, unknown>;
};

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

export function readExports(root: string, relPath: string): FExport[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(join(root, relPath), "utf8"));
  } catch (e) {
    throw new GameDataError("export", relPath, "(file)", e instanceof Error ? e.message : "cannot read");
  }
  if (!Array.isArray(parsed)) throw new GameDataError("export", relPath, "(file)", "expected an array of exports");
  return parsed as FExport[];
}

export function exportByName(exports: FExport[], name: string, ctx: string): FExport {
  const found = exports.find((e) => e.Name === name);
  if (!found) throw new GameDataError(ctx, "(export list)", name, "export not found");
  return found;
}

export function classDefaults(exports: FExport[], ctx: string): Record<string, unknown> {
  const found = exports.find((e) => e.Name.startsWith("Default__"));
  if (!found) throw new GameDataError(ctx, "(export list)", "Default__*", "class defaults export not found");
  return found.Properties ?? {};
}

export function dataTableRow(exports: FExport[], row: string, ctx: string, file = "(data table)"): Record<string, unknown> {
  const r = exports.find((e) => e.Rows !== undefined)?.Rows?.[row];
  if (!isRecord(r)) throw new GameDataError(ctx, file, `Rows["${row}"]`, "row not found");
  return r;
}

const INTERP: Record<string, GameCurveKey["interp"]> = {
  RCIM_Linear: "linear",
  RCIM_Constant: "constant",
  RCIM_Cubic: "cubic",
};

function num(v: unknown, ctx: string, field: string): number {
  if (typeof v !== "number" || !Number.isFinite(v)) throw new GameDataError(ctx, "(curve)", field, "expected a finite number");
  return v;
}

export function curveTableCurve(exports: FExport[], row: string, ctx: string): GameCurve {
  const r = dataTableRow(exports, row, ctx);
  const interp = INTERP[String(r.InterpMode)];
  if (!interp) throw new GameDataError(ctx, "(curve table)", `Rows["${row}"].InterpMode`, `unknown mode ${String(r.InterpMode)}`);
  if (!Array.isArray(r.Keys) || r.Keys.length === 0) throw new GameDataError(ctx, "(curve table)", `Rows["${row}"].Keys`, "no keys");
  const keys = r.Keys.map((k: unknown, i: number) => {
    const o = isRecord(k) ? k : {};
    return {
      time: num(o.Time, ctx, `Rows["${row}"].Keys[${i}].Time`),
      value: num(o.Value, ctx, `Rows["${row}"].Keys[${i}].Value`),
      interp,
      arriveTangent: 0,
      leaveTangent: 0,
    };
  });
  return { keys };
}

// ignoreTangentWeights: opt-in per manifest entry for a curve whose weighted keys only bend a segment the engine never samples inside.
export function curveAsset(exports: FExport[], ctx: string, opts: { ignoreTangentWeights?: boolean } = {}): GameCurve {
  const asset = exports.find((e) => e.Type === "CurveFloat");
  const raw = isRecord(asset?.Properties?.FloatCurve) ? asset.Properties.FloatCurve.Keys : undefined;
  if (!Array.isArray(raw) || raw.length === 0) throw new GameDataError(ctx, "(curve asset)", "Properties.FloatCurve.Keys", "no keys");
  const keys = raw.map((k: unknown, i: number) => {
    const o = isRecord(k) ? k : {};
    const f = `Properties.FloatCurve.Keys[${i}]`;
    if (o.TangentWeightMode !== "RCTWM_WeightedNone" && !opts.ignoreTangentWeights) {
      throw new GameDataError(ctx, "(curve asset)", `${f}.TangentWeightMode`, "weighted tangents are not supported");
    }
    const interp = INTERP[String(o.InterpMode)];
    if (!interp) throw new GameDataError(ctx, "(curve asset)", `${f}.InterpMode`, `unknown mode ${String(o.InterpMode)}`);
    return {
      time: num(o.Time, ctx, `${f}.Time`),
      value: num(o.Value, ctx, `${f}.Value`),
      interp,
      arriveTangent: num(o.ArriveTangent ?? 0, ctx, `${f}.ArriveTangent`),
      leaveTangent: num(o.LeaveTangent ?? 0, ctx, `${f}.LeaveTangent`),
    };
  });
  return { keys };
}

// Path segments: `.name`, `[n]` for an index, `["key"]` for a key that contains dots.
export function getPath(obj: unknown, path: string): unknown {
  const re = /\["([^"]*)"\]|\[(\d+)\]|\.?([^.[\]]+)/g;
  let cur: unknown = obj;
  for (const m of path.matchAll(re)) {
    if (cur === null || cur === undefined) return undefined;
    if (m[2] !== undefined) {
      cur = Array.isArray(cur) ? cur[Number(m[2])] : undefined;
    } else {
      const key = m[1] ?? m[3] ?? "";
      cur = isRecord(cur) ? cur[key] : undefined;
    }
  }
  return cur;
}

export function readNumber(obj: unknown, path: string, ctx: string, file = "(unknown file)"): number {
  const v = getPath(obj, path);
  if (typeof v !== "number" || !Number.isFinite(v)) {
    throw new GameDataError(ctx, file, path, v === undefined ? "missing" : "expected a finite number");
  }
  return v;
}

export function readMap(obj: unknown, path: string, ctx: string, file = "(unknown file)"): Record<string, number> {
  const v = getPath(obj, path);
  if (!Array.isArray(v)) throw new GameDataError(ctx, file, path, v === undefined ? "missing" : "expected a map");
  const out: Record<string, number> = {};
  v.forEach((e: unknown, i: number) => {
    const key = isRecord(e) ? e.Key : undefined;
    const value = isRecord(e) ? e.Value : undefined;
    if (typeof key !== "string" || typeof value !== "number" || !Number.isFinite(value)) {
      throw new GameDataError(ctx, file, `${path}[${i}]`, "expected {Key: string, Value: number}");
    }
    out[key] = value;
  });
  return out;
}

// Turns a reference ({ObjectPath} or {AssetPathName}) into a `.json` path relative to Content.
export function refToRelPath(ref: unknown, ctx: string): string {
  const o = isRecord(ref) ? ref : {};
  const raw = typeof o.ObjectPath === "string" ? o.ObjectPath : typeof o.AssetPathName === "string" ? o.AssetPathName : undefined;
  if (raw === undefined) throw new GameDataError(ctx, "(reference)", "ObjectPath", "not an object reference");
  const stripped = raw.replace(/^Witchfire\/Content\//, "").replace(/^\/Game\//, "");
  return `${stripped.replace(/\.[^./]+$/, "")}.json`;
}

// Reads the object a FieldRef points at: the named export, then the path from it.
export function readRefValue(root: string, ref: FieldRef, ctx: string): unknown {
  return getPath(exportByName(readExports(root, ref.file), ref.object, ctx), ref.path);
}

export function readRefNumber(root: string, ref: FieldRef, ctx: string): number {
  return readNumber(exportByName(readExports(root, ref.file), ref.object, ctx), ref.path, ctx, ref.file);
}

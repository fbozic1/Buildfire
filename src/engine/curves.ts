import type { GameCurveKey } from "../data/schema";

// Unreal RichCurve evaluation with constant extrapolation. The key list is read-only.
export function evalCurve(curve: { readonly keys: readonly GameCurveKey[] }, x: number): number {
  const keys = [...curve.keys].sort((a, b) => a.time - b.time);
  const first = keys[0];
  const last = keys[keys.length - 1];
  if (!first || !last) return 0;
  if (!Number.isFinite(x) || x <= first.time) return first.value;
  if (x >= last.time) return last.value;
  for (let i = 0; i < keys.length - 1; i++) {
    const k0 = keys[i];
    const k1 = keys[i + 1];
    if (!k0 || !k1 || x >= k1.time) continue;
    const dt = k1.time - k0.time;
    if (dt <= 0 || k0.interp === "constant") return k0.value;
    const alpha = (x - k0.time) / dt;
    if (k0.interp === "linear") return k0.value + (k1.value - k0.value) * alpha;
    const p1 = k0.value + (k0.leaveTangent * dt) / 3;
    const p2 = k1.value - (k1.arriveTangent * dt) / 3;
    const u = 1 - alpha;
    return u * u * u * k0.value + 3 * u * u * alpha * p1 + 3 * u * alpha * alpha * p2 + alpha * alpha * alpha * k1.value;
  }
  return last.value;
}

/**
 * Where a damage-by-distance curve stops dealing its damage at 0 m: the largest key time up to which every key holds
 * that value (the constant value before the first key counts), or 0 when no key holds it.
 */
export function fullDamageDistance(curve: { readonly keys: readonly GameCurveKey[] }): number {
  const atZero = evalCurve(curve, 0);
  let distance = 0;
  for (const k of [...curve.keys].sort((a, b) => a.time - b.time)) {
    if (k.value !== atZero) break;
    distance = Math.max(distance, k.time);
  }
  return distance;
}

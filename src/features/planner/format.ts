const MINUS = "\u2212";
/** Keeps a number and its unit on one line. */
const NBSP = "\u00A0";
export const DASH = "\u2014";

const signed = (n: number, text: string) => (n < 0 ? `${MINUS}${text}` : `+${text}`);

/** A DPS-like number: whole above 100, one decimal below, a dash when it is not a number. */
export function formatDps(n: number): string {
  if (!Number.isFinite(n)) return DASH;
  if (n === 0) return "0";
  const one = Math.abs(n).toFixed(1);
  const text = Number(one) >= 100 ? String(Math.round(Math.abs(n))) : one;
  return n < 0 ? `${MINUS}${text}` : text;
}

/** A signed difference: a percentage of `base` when it is positive, otherwise an absolute number. */
export function formatDelta(delta: number | null, base: number): string {
  if (delta === null || !Number.isFinite(delta) || !Number.isFinite(base)) return DASH;
  if (base > 0) {
    const p = (delta / base) * 100;
    if (!Number.isFinite(p) || Math.abs(p) < 0.05) return DASH;
    const one = Math.abs(p).toFixed(1);
    const text = Number(one) >= 10 ? String(Math.round(Math.abs(p))) : one;
    return `${signed(p, text)}${NBSP}%`;
  }
  if (Math.abs(delta) < 0.05) return DASH;
  return signed(delta, formatDps(Math.abs(delta)));
}

export function formatSeconds(s: number | null): string {
  if (s === null || !Number.isFinite(s)) return DASH;
  return `${Number(s.toFixed(1))}${NBSP}s`;
}

export function formatMeters(m: number): string {
  if (!Number.isFinite(m)) return DASH;
  return `${Number(m.toFixed(1))}${NBSP}m`;
}

export function formatShare(x: number): string {
  if (!Number.isFinite(x)) return DASH;
  return `${Math.round(x * 100)}${NBSP}%`;
}

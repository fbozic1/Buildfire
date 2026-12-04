import type { GameFiles } from "../../../src/data/schema";

export function toJson(value: unknown): string {
  return JSON.stringify(value, null, 2) + "\n";
}

type Rec = { id: string; value: unknown };

function leaves(v: unknown, prefix: string, out: Map<string, string>): void {
  if (Array.isArray(v)) v.forEach((x, i) => leaves(x, `${prefix}[${i}]`, out));
  else if (typeof v === "object" && v !== null) {
    for (const [k, x] of Object.entries(v)) leaves(x, prefix ? `${prefix}.${k}` : k, out);
  } else out.set(prefix, v === null ? "null" : typeof v === "string" ? JSON.stringify(v) : String(v));
}

function records(f: GameFiles): Map<string, Rec[]> {
  const bySlug = (xs: { slug: string }[]): Rec[] => xs.map((x) => ({ id: x.slug, value: x }));
  return new Map<string, Rec[]>([
    ["weapons", bySlug(f.weapons)],
    ["enemies", bySlug(f.enemies)],
    ["stats", Object.entries(f.stats).map(([id, value]) => ({ id, value }))],
    ["statuses", Object.entries(f.statuses).map(([id, value]) => ({ id, value }))],
    ["torments", Object.entries(f.torments).map(([id, value]) => ({ id, value }))],
    ["values", Object.entries(f.values).map(([id, value]) => ({ id, value }))],
  ]);
}

export function diffGameFiles(prev: GameFiles | undefined, next: GameFiles): string[] {
  if (!prev) return [`First game-files snapshot for ${next.meta.gameVersion}.`];
  const lines: string[] = [];
  const before = records(prev);
  const after = records(next);
  for (const [file, nextRecs] of after) {
    const prevRecs = before.get(file) ?? [];
    const prevById = new Map(prevRecs.map((r) => [r.id, r]));
    const nextById = new Map(nextRecs.map((r) => [r.id, r]));
    const wholeFile = file === "stats" || file === "statuses" || file === "torments";
    for (const r of nextRecs) {
      const old = prevById.get(r.id);
      if (!old) {
        if (!wholeFile) lines.push(`+ ${r.id}`);
        continue;
      }
      const a = new Map<string, string>();
      const b = new Map<string, string>();
      leaves(old.value, "", a);
      leaves(r.value, "", b);
      for (const path of [...new Set([...a.keys(), ...b.keys()])].sort()) {
        const ov = a.get(path) ?? "(none)";
        const nv = b.get(path) ?? "(none)";
        if (ov !== nv) lines.push([file, r.id, path, `${ov} → ${nv}`].filter((x) => x !== "").join(" "));
      }
    }
    for (const r of prevRecs) if (!nextById.has(r.id) && !wholeFile) lines.push(`- ${r.id}`);
  }
  return lines;
}

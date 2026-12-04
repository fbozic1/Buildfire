import type { GameFiles } from "../../../src/data/schema";

export function toJson(value: unknown): string {
  return JSON.stringify(value, null, 2) + "\n";
}

type Rec = { id: string; value: unknown };

function numbers(v: unknown, prefix: string, out: Map<string, number>): void {
  if (typeof v === "number") out.set(prefix, v);
  else if (Array.isArray(v)) v.forEach((x, i) => numbers(x, `${prefix}[${i}]`, out));
  else if (typeof v === "object" && v !== null) {
    for (const [k, x] of Object.entries(v)) numbers(x, prefix ? `${prefix}.${k}` : k, out);
  }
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
      const a = new Map<string, number>();
      const b = new Map<string, number>();
      numbers(old.value, "", a);
      numbers(r.value, "", b);
      for (const [path, nv] of b) {
        const ov = a.get(path);
        if (ov !== undefined && ov !== nv) lines.push(`${file} ${r.id} ${path} ${ov} → ${nv}`);
      }
    }
    for (const r of prevRecs) if (!nextById.has(r.id) && !wholeFile) lines.push(`- ${r.id}`);
  }
  return lines;
}

import { existsSync, readFileSync } from "node:fs";
import { dirname, posix } from "node:path";
import { describe, expect, it } from "vitest";

// Walks the static relative imports from worker.ts: `import … from "…"`, `export … from "…"` and `import "…"`.
// `import type`, `export type` and an import whose every specifier is `type` are type-only and skipped.
// "./x" resolves to x.ts, x.tsx or x/index.ts. Paths are relative to the repository root, with "/" separators.

const STATEMENT = /^\s*(import|export)\b([^;"']*?)(?:\bfrom\s*)?["'](\.{1,2}\/[^"']*)["']/gm;

function isTypeOnly(kind: string, clause: string): boolean {
  const text = clause.trim();
  if (text.startsWith("type ") || text.startsWith("type{")) return true;
  if (kind === "export" && !text.includes("{") && !text.includes("*")) return false;
  const named = /^\{([^}]*)\}$/.exec(text);
  if (!named) return false;
  const specifiers = named[1]!.split(",").map((s) => s.trim()).filter((s) => s !== "");
  return specifiers.length > 0 && specifiers.every((s) => s.startsWith("type "));
}

function resolve(fromFile: string, specifier: string): string | null {
  const base = posix.normalize(posix.join(dirname(fromFile), specifier));
  for (const candidate of [`${base}.ts`, `${base}.tsx`, `${base}/index.ts`]) {
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

function importsFrom(entry: string): string[] {
  const seen = new Set<string>();
  const queue = [entry];
  while (queue.length > 0) {
    const file = queue.pop()!;
    const source = readFileSync(file, "utf8");
    for (const match of source.matchAll(STATEMENT)) {
      if (isTypeOnly(match[1]!, match[2]!)) continue;
      const target = resolve(file, match[3]!);
      if (target !== null && !seen.has(target)) {
        seen.add(target);
        queue.push(target);
      }
    }
  }
  return [...seen];
}

describe("the optimizer worker's static imports", () => {
  it("never reaches the game data from the worker", () => {
    const reached = importsFrom("src/features/optimizer/worker.ts");
    expect(reached).toContain("src/features/optimizer/handle.ts");
    expect(reached.filter((p) => p === "src/data/index.ts" || p.startsWith("src/data/0.9.6/"))).toEqual([]);
  });
});

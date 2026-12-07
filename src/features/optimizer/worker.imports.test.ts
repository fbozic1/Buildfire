import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, posix } from "node:path";
import { describe, expect, it } from "vitest";

// Walks the static relative imports from worker.ts: `import … from "…"`, `export … from "…"` and `import "…"`.
// `import type`, `export type` and an import whose every specifier is `type` are type-only and skipped.
// "./x" resolves to the file x itself when it exists (an import that names its extension, such as a .json file), else
// to x.ts, x.tsx or x/index.ts; a relative import that resolves to none of them fails the walk. A JSON file imports
// nothing. Paths are relative to the repository root, with "/" separators.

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

function resolve(fromFile: string, specifier: string): string {
  const base = posix.normalize(posix.join(dirname(fromFile), specifier));
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`]) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  }
  throw new Error(`Cannot resolve the import "${specifier}" in ${fromFile}`);
}

function importsFrom(entry: string): string[] {
  const seen = new Set<string>();
  const queue = [entry];
  while (queue.length > 0) {
    const file = queue.pop()!;
    if (file.endsWith(".json")) continue;
    const source = readFileSync(file, "utf8");
    for (const match of source.matchAll(STATEMENT)) {
      if (isTypeOnly(match[1]!, match[2]!)) continue;
      const target = resolve(file, match[3]!);
      if (!seen.has(target)) {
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

  it("follows an import of a JSON file, as stored.ts imports the stored Torment builds", () => {
    expect(importsFrom("src/features/optimizer/stored.ts")).toContain("src/data/0.9.6/torment-builds.json");
  });

  it("fails on a relative import it cannot resolve, rather than skip it", () => {
    expect(() => resolve("src/features/optimizer/worker.ts", "./missing")).toThrow('"./missing"');
  });
});

import { useCallback, useEffect, useState } from "react";
import type { TakenCounts } from "./ranking";

export const TAKEN_KEY = "buildfire.tower.taken.v1";
export const MAX_TAKEN = 7;
/** The last build the Tower page showed, as a link payload; a new build replaces it. */
export const BUILD_KEY = "buildfire.tower.build.v1";

export function readBuild(): string | null {
  try {
    return window.localStorage.getItem(BUILD_KEY);
  } catch {
    return null;
  }
}

export function writeBuild(payload: string): void {
  try {
    window.localStorage.setItem(BUILD_KEY, payload);
  } catch {
    // No storage: the build is not remembered across a reload.
  }
}

/** Keeps only known arcana with a whole count from 1 to MAX_TAKEN; anything else is dropped without a word. */
export function parseTaken(raw: string | null, validSlugs: ReadonlySet<string>): TakenCounts {
  if (raw === null) return {};
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return {};
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
  const taken: Record<string, number> = {};
  for (const [slug, n] of Object.entries(value)) {
    if (!validSlugs.has(slug) || typeof n !== "number" || !Number.isFinite(n)) continue;
    const count = Math.min(MAX_TAKEN, Math.floor(n));
    if (count >= 1) taken[slug] = count;
  }
  return taken;
}

function readStored(): string | null {
  try {
    return window.localStorage.getItem(TAKEN_KEY);
  } catch {
    return null;
  }
}

export function useTaken(validSlugs: ReadonlySet<string>) {
  const [taken, setTaken] = useState<TakenCounts>(() => parseTaken(readStored(), validSlugs));

  useEffect(() => {
    try {
      window.localStorage.setItem(TAKEN_KEY, JSON.stringify(taken));
    } catch {
      // No storage: the marks live in memory only while the Tower page stays open.
    }
  }, [taken]);

  const take = useCallback((slug: string) => {
    setTaken((t) => ({ ...t, [slug]: Math.min(MAX_TAKEN, (t[slug] ?? 0) + 1) }));
  }, []);
  const undo = useCallback((slug: string) => {
    setTaken((t) => {
      const { [slug]: current = 0, ...rest } = t;
      return current > 1 ? { ...rest, [slug]: current - 1 } : rest;
    });
  }, []);
  const reset = useCallback(() => setTaken({}), []);
  return { taken, take, undo, reset };
}

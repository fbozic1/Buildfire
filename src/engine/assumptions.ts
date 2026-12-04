import type { Assumption, UptimeClass } from "../data/schema";
import type { AssumptionUse } from "./types";

/** Reads assumption values (with player overrides) and records which ones a calculation used. */
export class AssumptionTracker {
  private readonly registry = new Map<string, Assumption>();
  private readonly used = new Map<string, number | null>();

  constructor(registry: readonly Assumption[], private readonly overrides: Readonly<Record<string, number>>) {
    for (const a of registry) this.registry.set(a.id, a);
  }

  private entry(id: string): Assumption {
    const a = this.registry.get(id);
    if (!a) throw new Error(`Unknown assumption ${id}`);
    return a;
  }

  private current(a: Assumption): number | null {
    const o = this.overrides[a.id];
    if (a.adjustable && a.range && typeof o === "number" && Number.isFinite(o)) {
      return Math.min(a.range[1], Math.max(a.range[0], o));
    }
    return a.value;
  }

  value(id: string): number {
    const a = this.entry(id);
    const v = this.current(a);
    if (v === null) throw new Error(`Assumption ${id} has no numeric value`);
    this.used.set(id, v);
    return v;
  }

  optional(id: string): number | null {
    const v = this.current(this.entry(id));
    if (v !== null) this.used.set(id, v);
    return v;
  }

  use(id: string): void {
    this.used.set(id, this.current(this.entry(id)));
  }

  /** The value value() or optional() would return, without recording a use. */
  peek(id: string): number | null {
    return this.current(this.entry(id));
  }

  list(): AssumptionUse[] {
    return [...this.used.keys()].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)).map((id) => ({ id, value: this.used.get(id) ?? null }));
  }
}

export function classUptime(c: UptimeClass, track: AssumptionTracker): number {
  if (c === "always") return 1;
  track.use("A-UPTIME");
  return track.value(`A-UPTIME-${c.toUpperCase()}`);
}

export type FakeEntry = { isIntersecting: boolean; top: number; bottom?: number };

/**
 * Replaces IntersectionObserver with a fake whose observers fire only on trigger(); restore() puts the old one back.
 * `options` holds the options each observer was made with, in order.
 */
export function installIntersectionObserver(): {
  trigger(entry: FakeEntry): void;
  options: (IntersectionObserverInit | undefined)[];
  restore(): void;
} {
  const original = (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver;
  const live = new Set<{ callback: IntersectionObserverCallback; targets: Set<Element> }>();
  const options: (IntersectionObserverInit | undefined)[] = [];

  class FakeIntersectionObserver {
    private readonly record: { callback: IntersectionObserverCallback; targets: Set<Element> };
    constructor(callback: IntersectionObserverCallback, init?: IntersectionObserverInit) {
      this.record = { callback, targets: new Set() };
      live.add(this.record);
      options.push(init);
    }
    observe(target: Element) { this.record.targets.add(target); }
    unobserve(target: Element) { this.record.targets.delete(target); }
    disconnect() { live.delete(this.record); }
    takeRecords(): IntersectionObserverEntry[] { return []; }
  }
  (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver = FakeIntersectionObserver;

  return {
    trigger({ isIntersecting, top, bottom }) {
      for (const { callback, targets } of [...live]) {
        for (const target of targets) {
          const entry = {
            isIntersecting,
            boundingClientRect: { top },
            rootBounds: { bottom: bottom ?? 844 },
            target,
          } as unknown as IntersectionObserverEntry;
          callback([entry], this as unknown as IntersectionObserver);
        }
      }
    },
    options,
    restore() {
      if (original === undefined) delete (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver;
      else (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver = original;
      live.clear();
    },
  };
}

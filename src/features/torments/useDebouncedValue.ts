import { useEffect, useState } from "react";

/** The last value that stayed unchanged for `ms`; pending while a newer value waits. */
export function useDebouncedValue<T>(value: T, ms: number): { value: T; pending: boolean } {
  const [settled, setSettled] = useState<T>(() => value);
  useEffect(() => {
    if (Object.is(value, settled)) return;
    // Each newer value clears this timer and starts its own.
    const timer = setTimeout(() => setSettled(() => value), ms);
    return () => clearTimeout(timer);
  }, [value, settled, ms]);
  return { value: settled, pending: !Object.is(value, settled) };
}

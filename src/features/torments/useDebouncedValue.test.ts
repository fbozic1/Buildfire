import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDebouncedValue } from "./useDebouncedValue";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const debounced = (value: number) => renderHook((props) => useDebouncedValue(props.value, 250), { initialProps: { value } });

describe("useDebouncedValue", () => {
  it("gives a value once it has stayed for the delay, and is pending meanwhile", () => {
    const { result, rerender } = debounced(0.4);
    expect(result.current).toEqual({ value: 0.4, pending: false });
    rerender({ value: 0.5 });
    expect(result.current).toEqual({ value: 0.4, pending: true });
    act(() => { vi.advanceTimersByTime(249); });
    expect(result.current).toEqual({ value: 0.4, pending: true });
    act(() => { vi.advanceTimersByTime(1); });
    expect(result.current).toEqual({ value: 0.5, pending: false });
  });

  it("waits for the last of quick changes, and is not pending once the value comes back", () => {
    const { result, rerender } = debounced(0.4);
    rerender({ value: 0.5 });
    act(() => { vi.advanceTimersByTime(200); });
    rerender({ value: 0.55 });
    act(() => { vi.advanceTimersByTime(249); });
    expect(result.current).toEqual({ value: 0.4, pending: true });
    act(() => { vi.advanceTimersByTime(1); });
    expect(result.current).toEqual({ value: 0.55, pending: false });

    rerender({ value: 0.6 });
    rerender({ value: 0.55 });
    expect(result.current).toEqual({ value: 0.55, pending: false });
    // The value it came back from never arrives.
    act(() => { vi.advanceTimersByTime(250); });
    expect(result.current).toEqual({ value: 0.55, pending: false });
  });
});

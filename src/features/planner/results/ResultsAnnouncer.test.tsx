import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ResultsAnnouncer } from "./ResultsAnnouncer";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("ResultsAnnouncer", () => {
  it("says nothing at first", () => {
    render(<ResultsAnnouncer text="Main DPS 91.8" />);
    act(() => { vi.advanceTimersByTime(2000); });
    expect(screen.getByRole("status")).toHaveTextContent("");
  });

  it("says the new Main DPS one second after the last change", () => {
    const { rerender } = render(<ResultsAnnouncer text="Main DPS 91.8" />);
    rerender(<ResultsAnnouncer text="Main DPS 95.0" />);
    act(() => { vi.advanceTimersByTime(999); });
    expect(screen.getByRole("status")).toHaveTextContent("");
    rerender(<ResultsAnnouncer text="Main DPS 97.3" />);
    act(() => { vi.advanceTimersByTime(1000); });
    expect(screen.getByRole("status")).toHaveTextContent("Main DPS 97.3");
  });

  it("says nothing when the text goes empty or comes back to what was already said", () => {
    const { rerender } = render(<ResultsAnnouncer text="Main DPS 91.8" />);
    rerender(<ResultsAnnouncer text="" />);
    act(() => { vi.advanceTimersByTime(1000); });
    expect(screen.getByRole("status")).toHaveTextContent("");
    rerender(<ResultsAnnouncer text="Main DPS 91.8" />);
    act(() => { vi.advanceTimersByTime(1000); });
    expect(screen.getByRole("status")).toHaveTextContent("");
  });

  it("drops a pending announcement when it unmounts", () => {
    const { rerender, unmount } = render(<ResultsAnnouncer text="Main DPS 91.8" />);
    rerender(<ResultsAnnouncer text="Main DPS 95.0" />);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});

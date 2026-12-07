import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Candidate, CandidateList } from "./candidates";
import { Picker } from "./Picker";

const base: Candidate = {
  slug: "x", name: "X", summary: "", detail: null, note: null, math: "in-math",
  requirements: [], current: false, delta: 0,
};
const LIST: CandidateList = {
  metricLabel: "DPS",
  base: 100,
  candidates: [
    { ...base, slug: "zeal", name: "Zeal", summary: "Burns foes", detail: "Hand Cannon · Medium", delta: 6.2, current: true },
    { ...base, slug: "midas", name: "Midas", summary: "Gold touch", note: "Only on bosses", math: "partial", delta: -12,
      requirements: [{ attribute: "Faith", value: 40, met: false }] },
    { ...base, slug: "ash", name: "Ash", summary: "Grey dust", math: "not-in-math", delta: 0.01,
      requirements: [{ attribute: "Mind", value: 10, met: true }] },
  ],
};

function setup(overrides: Partial<Parameters<typeof Picker>[0]> = {}) {
  const props = { title: "Pick a weapon", list: LIST, canRemove: true, onPick: vi.fn(), onClose: vi.fn(), ...overrides };
  const user = userEvent.setup();
  const view = render(<Picker {...props} />);
  return { ...props, user, view };
}

describe("Picker", () => {
  it("is a labelled modal dialog", () => {
    setup();
    const dialog = screen.getByRole("dialog", { name: "Pick a weapon" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
  });

  it("lists rows in the given order with formatted differences", () => {
    setup();
    const rows = screen.getAllByRole("button").filter((b) => ["Zeal", "Midas", "Ash"].includes(b.getAttribute("aria-label") ?? ""));
    expect(rows.map((r) => r.getAttribute("aria-label"))).toEqual(["Zeal", "Midas", "Ash"]);
    expect(screen.getByRole("button", { name: "Zeal" })).toHaveAccessibleDescription(/Current/);
    expect(screen.getByRole("button", { name: "Zeal" })).toHaveAccessibleDescription(/DPS: \+6\.2 %/);
    expect(screen.getByRole("button", { name: "Midas" })).toHaveAccessibleDescription(/DPS: −12 %/);
    expect(screen.getByRole("button", { name: "Ash" })).toHaveAccessibleDescription(/DPS: —/);
    expect(screen.getByRole("button", { name: "Midas" })).toHaveAccessibleDescription(/Partly in math/);
    expect(screen.getByRole("button", { name: "Zeal" })).toHaveAccessibleDescription(/Hand Cannon · Medium/);
  });

  it("shows only the visible number, not the metric label", () => {
    setup();
    expect(screen.getAllByText((_, el) => el?.textContent === "+6.2 %" && el.children.length === 0).length).toBe(1);
  });

  it("filters by the search text", async () => {
    const { user } = setup();
    await user.type(screen.getByRole("searchbox", { name: "Search" }), "mid");
    expect(screen.getByRole("button", { name: "Midas" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Zeal" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Ash" })).not.toBeInTheDocument();
  });

  it("says so when nothing matches", async () => {
    const { user } = setup();
    await user.type(screen.getByRole("searchbox", { name: "Search" }), "zzzz");
    expect(screen.getByText("No matches.")).toBeInTheDocument();
  });

  it("picks a row", async () => {
    const { user, onPick } = setup();
    await user.click(screen.getByRole("button", { name: "Midas" }));
    expect(onPick).toHaveBeenCalledWith("midas");
  });

  it("removes with Remove only when allowed", async () => {
    const { user, onPick, view } = setup();
    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(onPick).toHaveBeenCalledWith(null);
    view.unmount();
    setup({ canRemove: false });
    expect(screen.queryByRole("button", { name: "Remove" })).not.toBeInTheDocument();
  });

  it("closes on Escape and on a backdrop click", async () => {
    const { user, onClose } = setup();
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
    await user.click(screen.getByTestId("picker-backdrop"));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("stays open when a press starts in the panel and ends on the backdrop", async () => {
    const { user, onClose } = setup();
    await user.pointer([
      { keys: "[MouseLeft>]", target: screen.getByRole("searchbox", { name: "Search" }) },
      { keys: "[/MouseLeft]", target: screen.getByTestId("picker-backdrop") },
    ]);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("renders into the document body, outside the container it was rendered in", () => {
    const { view } = setup();
    expect(view.container).not.toContainElement(screen.getByRole("dialog"));
    expect(document.body).toContainElement(screen.getByRole("dialog"));
  });

  it("makes the page behind it inert and still while it is open, and undoes both when it closes", () => {
    const root = document.body.appendChild(Object.assign(document.createElement("div"), { id: "root" }));
    try {
      const { unmount } = render(<Picker title="T" list={LIST} canRemove={false} onPick={vi.fn()} onClose={vi.fn()} />, { container: root });
      expect(root).toHaveAttribute("inert");
      expect(document.documentElement).toHaveClass("modal-open");
      unmount();
      expect(root).not.toHaveAttribute("inert");
      expect(document.documentElement).not.toHaveClass("modal-open");
    } finally {
      root.remove();
    }
  });

  it("moves focus to the fallback when the opener has left the page", () => {
    const section = document.createElement("section");
    const heading = Object.assign(document.createElement("h2"), { tabIndex: -1 });
    const opener = document.createElement("button");
    section.append(heading, opener);
    document.body.append(section);
    opener.focus();
    const { view } = setup();
    opener.remove();
    // The opener is detached, but the section it was in is still found through the fallback taken on mount.
    view.unmount();
    expect(heading).toHaveFocus();
    section.remove();
  });

  it("does not close when clicking inside the panel", async () => {
    const { user, onClose } = setup();
    await user.click(screen.getByRole("dialog"));
    expect(onClose).not.toHaveBeenCalled();
  });

  it("focuses the search and restores focus after unmount", () => {
    const opener = document.createElement("button");
    document.body.append(opener);
    opener.focus();
    const { view } = setup();
    expect(screen.getByRole("searchbox", { name: "Search" })).toHaveFocus();
    view.unmount();
    expect(opener).toHaveFocus();
    opener.remove();
  });

  it("shows the note and the requirements", () => {
    setup();
    expect(screen.getByText("Only on bosses")).toBeInTheDocument();
    expect(screen.getByText("Faith 40 ✗")).toBeInTheDocument();
    expect(screen.getByText("Mind 10 ✓")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Midas" })).toHaveAccessibleDescription(/not met/);
  });

  it("shows no difference without a metric", () => {
    setup({ list: { ...LIST, metricLabel: null } });
    expect(screen.getByRole("button", { name: "Zeal" })).not.toHaveAccessibleDescription(/%/);
  });

  it("keeps Tab inside the dialog", async () => {
    const { user } = setup();
    const dialog = screen.getByRole("dialog");
    const focusables = within(dialog).getAllByRole("button").concat(within(dialog).getAllByRole("searchbox"));
    expect(focusables.length).toBeGreaterThan(2);
    const search = screen.getByRole("searchbox", { name: "Search" });
    const last = within(dialog).getAllByRole("button").at(-1)!;
    last.focus();
    await user.tab();
    const first = dialog.querySelector<HTMLElement>("input, button")!;
    expect(first).toHaveFocus();
    await user.tab({ shift: true });
    expect(last).toHaveFocus();
    expect(search).toBeInTheDocument();
  });

  it("still closes on Escape after a click on a non-focusable part of the panel", async () => {
    const { user, onClose } = setup();
    await user.click(screen.getByRole("heading", { name: "Pick a weapon" }));
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("still keeps Tab inside the dialog after a click on a non-focusable part of the panel", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("heading", { name: "Pick a weapon" }));
    await user.tab();
    expect(screen.getByRole("dialog")).toContainElement(document.activeElement as HTMLElement);
    await user.click(screen.getByRole("heading", { name: "Pick a weapon" }));
    await user.tab({ shift: true });
    expect(screen.getByRole("dialog")).toContainElement(document.activeElement as HTMLElement);
  });
});

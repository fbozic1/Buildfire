import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { AppRoutes } from "../../../app/AppRoutes";
import { gameData } from "../../../data";
import { createInlineClient } from "../../optimizer/client";
import type { OptimizerResult } from "../../optimizer/handle";
import type { OptimizerClient } from "../../optimizer/queue";
import { betterSwaps, type Swap } from "../../optimizer/swaps";
import { formatDelta } from "../format";
import { slotLabel } from "../labels";
import { initialPlannerState, withPick, type SlotRef } from "../state";

const MAIN: SlotRef = { kind: "weapon", role: "main" };
const midasState = () => withPick(initialPlannerState(), MAIN, "midas");
const rowText = (w: Swap) => `${slotLabel(w.slot)}: ${w.from?.name ?? "empty"} → ${w.to.name}`;
const applyName = (w: Swap) => `Apply: ${slotLabel(w.slot)}, ${w.to.name}`;
/** The name of the planner's slot button for the slot of `w`, once it holds `w.to`. */
const slotButton = (w: Swap) => `${w.slot.kind === "bead" ? "Bead" : slotLabel(w.slot)}: ${w.to.name}`;

async function renderPlanner(client: OptimizerClient) {
  const user = userEvent.setup();
  render(<MemoryRouter initialEntries={["/planner"]}><AppRoutes optimizerClient={client} /></MemoryRouter>);
  return user;
}
async function pickMidas(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Main: empty" }));
  await user.click(within(screen.getByRole("dialog", { name: "Choose Main weapon" })).getByRole("button", { name: "Midas" }));
}
const panel = () => screen.getByRole("region", { name: "Better swaps" });
const fakeClient = (answer: () => Promise<OptimizerResult | null>): OptimizerClient => ({ request: vi.fn(answer), dispose: () => {} });
const swapsOf = (swaps: Swap[]): OptimizerResult => ({ kind: "swaps", swaps });

describe("Better swaps", () => {
  it("shows no section without a Main weapon", async () => {
    await renderPlanner(createInlineClient(gameData));
    expect(screen.queryByRole("region", { name: "Better swaps" })).not.toBeInTheDocument();
  });

  it("lists the two best swaps for Midas with their differences", async () => {
    const swaps = betterSwaps(midasState(), gameData);
    expect(swaps.length).toBe(2);
    const user = await renderPlanner(createInlineClient(gameData));
    await pickMidas(user);
    const region = await screen.findByRole("region", { name: "Better swaps" });
    await within(region).findByText(rowText(swaps[0] as Swap));
    expect(within(region).getByText("Better swaps")).toHaveClass("label");
    const rows = within(region).getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    swaps.forEach((w, i) => {
      const row = rows[i] as HTMLElement;
      expect(within(row).getByText(rowText(w))).toBeInTheDocument();
      const num = row.querySelector(".num");
      expect(num?.textContent).toBe(formatDelta(w.delta, w.base));
      expect(within(row).getByRole("button", { name: applyName(w) })).toBeEnabled();
    });
    expect(region).toHaveAttribute("aria-busy", "false");
  });

  it("applies the first swap to its slot", async () => {
    const first = betterSwaps(midasState(), gameData)[0] as Swap;
    const user = await renderPlanner(createInlineClient(gameData));
    await pickMidas(user);
    await user.click(await screen.findByRole("button", { name: applyName(first) }));
    expect(screen.getByRole("button", { name: slotButton(first) })).toBeInTheDocument();
  });

  it("keeps focus in Better swaps after Apply", async () => {
    const first = betterSwaps(midasState(), gameData)[0] as Swap;
    const user = await renderPlanner(createInlineClient(gameData));
    await pickMidas(user);
    await user.click(await screen.findByRole("button", { name: applyName(first) }));
    expect(panel()).toHaveFocus();
  });

  it("keeps one status region: visible while there is no list, hidden while an old list stays, empty otherwise", async () => {
    const swaps = betterSwaps(midasState(), gameData);
    let calls = 0;
    let answerFirst!: () => void;
    const first = new Promise<OptimizerResult>((resolve) => { answerFirst = () => resolve(swapsOf(swaps)); });
    const user = await renderPlanner(fakeClient(() => (++calls === 1 ? first : new Promise(() => {}))));
    await user.click(screen.getByRole("button", { name: "Main: empty" }));
    await user.click(within(screen.getByRole("dialog", { name: "Choose Main weapon" })).getByRole("button", { name: "Midas" }));
    const status = within(panel()).getByRole("status");
    expect(status).toHaveTextContent("Computing better swaps…");
    expect(status.className).not.toMatch(/visuallyHidden/);
    answerFirst();
    await within(panel()).findByText(rowText(swaps[0] as Swap));
    expect(within(panel()).getByRole("status")).toBe(status);
    expect(status).toBeEmptyDOMElement();
    await user.click(screen.getByRole("button", { name: applyName(swaps[0] as Swap) }));
    await waitFor(() => expect(status).toHaveTextContent("Computing better swaps…"));
    expect(status.className).toMatch(/visuallyHidden/);
    expect(within(panel()).getAllByRole("status")).toHaveLength(1);
  });

  it("says so when no swap raises the Main DPS", async () => {
    const user = await renderPlanner(fakeClient(() => Promise.resolve(swapsOf([]))));
    await pickMidas(user);
    expect(await screen.findByText("No swap raises the Main DPS.")).toBeInTheDocument();
    expect(within(panel()).queryByRole("button")).not.toBeInTheDocument();
  });

  it("says so when the optimizer fails", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const user = await renderPlanner(fakeClient(() => Promise.reject(new Error("boom"))));
    await pickMidas(user);
    expect(await screen.findByText("Better swaps could not be computed.")).toBeInTheDocument();
    expect(error).toHaveBeenCalled();
    error.mockRestore();
  });

  it("computes the better swaps again after Try again", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const swaps = betterSwaps(midasState(), gameData);
    let calls = 0;
    const client = fakeClient(() => (++calls === 1 ? Promise.reject(new Error("boom")) : Promise.resolve(swapsOf(swaps))));
    const user = await renderPlanner(client);
    await pickMidas(user);
    expect(await within(panel()).findByRole("alert")).toHaveTextContent("Better swaps could not be computed.");
    await user.click(within(panel()).getByRole("button", { name: "Try again" }));
    // Try again leaves the page as the list is computed again: focus stays in Better swaps.
    expect(panel()).toHaveFocus();
    expect(await within(panel()).findByText(rowText(swaps[0] as Swap))).toBeInTheDocument();
    expect(within(panel()).queryByRole("alert")).not.toBeInTheDocument();
    expect(calls).toBe(2);
  });

  it("keeps the old rows, disables Apply and is busy while a new answer is awaited", async () => {
    const swaps = betterSwaps(midasState(), gameData);
    let calls = 0;
    const user = await renderPlanner(fakeClient(() => (++calls === 1 ? Promise.resolve(swapsOf(swaps)) : new Promise(() => {}))));
    await pickMidas(user);
    const first = swaps[0] as Swap;
    await user.click(await screen.findByRole("button", { name: applyName(first) }));
    await waitFor(() => expect(panel()).toHaveAttribute("aria-busy", "true"));
    expect(within(panel()).getByText(rowText(first))).toBeInTheDocument();
    for (const button of within(panel()).getAllByRole("button")) expect(button).toBeDisabled();
    expect(within(panel()).getByRole("status")).toBeInTheDocument();
  });

  it("does nothing when the slot no longer holds the swap's from", async () => {
    const real = betterSwaps(midasState(), gameData)[0] as Swap;
    const stale: Swap = { ...real, from: { slug: "not-in-this-slot", name: "Old item" } };
    const user = await renderPlanner(fakeClient(() => Promise.resolve(swapsOf([stale]))));
    await pickMidas(user);
    await user.click(await screen.findByRole("button", { name: applyName(stale) }));
    expect(screen.queryByRole("button", { name: slotButton(stale) })).not.toBeInTheDocument();
  });
});

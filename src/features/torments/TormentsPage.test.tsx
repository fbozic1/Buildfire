import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router";
import { describe, expect, it } from "vitest";
import { AppRoutes } from "../../app/AppRoutes";
import { gameData } from "../../data";
import type { OptimizerClient } from "../optimizer/queue";
import { HOOK_LABELS } from "../planner/labels";

function Probe() {
  return <output data-testid="path">{useLocation().pathname}</output>;
}
// These tests are about the list, the details, the Alpha picker and the redirects, not the builds.
// A client that never answers keeps the live search (which jsdom would run inline and slowly) from starting.
const pendingClient = (): OptimizerClient => ({ request: () => new Promise(() => {}), dispose: () => {} });
const renderAt = (path: string) =>
  render(<MemoryRouter initialEntries={[path]}><AppRoutes optimizerClient={pendingClient()} /><Probe /></MemoryRouter>);

const iv = gameData.torments.find((t) => t.id === "iv")!;
const alpha = gameData.torments.find((t) => t.id === "alpha")!;

describe("TormentsPage", () => {
  it("redirects /torments to /torments/i and marks the Torments link current", () => {
    renderAt("/torments");
    expect(screen.getByTestId("path")).toHaveTextContent("/torments/i");
    expect(screen.getByRole("heading", { level: 1, name: "Torment I" })).toBeInTheDocument();
    const main = screen.getByRole("navigation", { name: "Main" });
    expect(within(main).getByRole("link", { name: "Torments" })).toHaveAttribute("aria-current", "page");
  });

  it("lists the nine Torments and marks the open one", () => {
    renderAt("/torments/iv");
    const list = within(screen.getByRole("navigation", { name: "Torments" })).getAllByRole("link");
    expect(list).toHaveLength(9);
    const link = list.find((l) => l.textContent?.includes("Torment IV"))!;
    expect(link).toHaveTextContent("Gnosis V");
    expect(link).toHaveAttribute("aria-current", "page");
    expect(list.filter((l) => l.getAttribute("aria-current") === "page")).toHaveLength(1);
    expect(list.at(-1)).toHaveTextContent("3 random");
  });

  it("shows the details of Torment IV", () => {
    renderAt("/torments/iv");
    expect(screen.getByRole("heading", { level: 1, name: "Torment IV" })).toBeInTheDocument();
    expect(screen.getByText("Regions: Irongate Castle · Witch Mountain")).toBeInTheDocument();
    expect(screen.getByText("First reward: Biting Tongue")).toBeInTheDocument();
    expect(screen.getByText("Needs Gnosis V")).toBeInTheDocument();
    const mods = screen.getByRole("heading", { name: "Modifiers" }).parentElement!;
    const items = within(mods).getAllByRole("listitem");
    expect(items).toHaveLength(iv.modifiers.length);
    iv.modifiers.forEach((m, i) => {
      expect(items[i]).toHaveTextContent(m.text);
      expect(items[i]).toHaveTextContent(HOOK_LABELS[m.hook]);
    });
    const tips = screen.getByRole("heading", { name: "Tips from the Witchfire wiki" }).parentElement!;
    expect(within(tips).getAllByRole("listitem")).toHaveLength(iv.tips.length);
    expect(within(tips).getByRole("link", { name: "Source: Witchfire Wiki" }))
      .toHaveAttribute("href", "https://witchfire.wiki.gg/wiki/Torments");
  });

  it("shows the Alpha picker with its rules and no first reward", async () => {
    const user = userEvent.setup();
    renderAt("/torments/alpha");
    expect(screen.getByText("Three random modifiers. Choose the ones you got.")).toBeInTheDocument();
    expect(screen.queryByText(/First reward/)).not.toBeInTheDocument();
    const boxes = screen.getAllByRole("checkbox");
    expect(boxes).toHaveLength(13);
    const [a, b] = gameData.game.torments.exclusivePairs[0]!;
    const textOf = (key: string) => {
      for (const t of gameData.torments) {
        const m = t.modifiers.find((x) => x.key === key);
        if (m) return m.text;
      }
      return key;
    };
    await user.click(screen.getByRole("checkbox", { name: textOf(a) }));
    expect(screen.getByRole("checkbox", { name: textOf(b) })).toBeDisabled();
    const free = boxes.filter((x) => !(x as HTMLInputElement).disabled && !(x as HTMLInputElement).checked);
    await user.click(free[0]!);
    await user.click(boxes.filter((x) => !(x as HTMLInputElement).disabled && !(x as HTMLInputElement).checked)[0]!);
    expect(boxes.filter((x) => (x as HTMLInputElement).checked)).toHaveLength(3);
    expect(boxes.filter((x) => !(x as HTMLInputElement).checked).every((x) => (x as HTMLInputElement).disabled)).toBe(true);
    expect(alpha.firstReward).toBeNull();
    // The third choice made the page ask for builds; the stub client never answers.
    expect(screen.getByText("Computing the best builds…")).toHaveAttribute("role", "status");
  });

  it("clears the chosen Alpha modifiers when the Torment changes", async () => {
    const user = userEvent.setup();
    renderAt("/torments/alpha");
    await user.click(screen.getAllByRole("checkbox")[0]!);
    const list = within(screen.getByRole("navigation", { name: "Torments" }));
    await user.click(list.getAllByRole("link")[0]!);
    await user.click(list.getByRole("link", { name: /Alpha/ }));
    expect(screen.getAllByRole("checkbox").filter((x) => (x as HTMLInputElement).checked)).toHaveLength(0);
  });

  it("shows the Style switch on Torment IV with its default style chosen and the tip bead locked", () => {
    renderAt("/torments/iv");
    const group = screen.getByRole("radiogroup", { name: "Style" });
    expect(within(group).getAllByRole("radio").map((r) => (r as HTMLInputElement).labels![0]!.textContent))
      .toEqual(["Long range", "Close range", "Hit and run"]);
    expect(within(group).getByRole("radio", { name: "Hit and run" })).toBeChecked();
    expect(screen.getByText("Default for Torment IV: Hit and run.")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Lock Ailment Immunity Bead (from tips)" })).toBeChecked();
    expect(screen.queryByText(/Computing/)).not.toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Best builds" })).toBeInTheDocument();
  });

  it("asks for new builds when another style is chosen", async () => {
    const user = userEvent.setup();
    renderAt("/torments/iv");
    await user.click(screen.getByRole("radio", { name: "Long range" }));
    expect(screen.getByRole("radio", { name: "Long range" })).toBeChecked();
    expect(screen.getByText("Computing the best builds…")).toBeInTheDocument();
    expect(screen.getByText("Default for Torment IV: Hit and run.")).toBeInTheDocument();
  });

  it("makes Alpha follow its modifiers until a style is chosen, then keeps the chosen style", async () => {
    const user = userEvent.setup();
    renderAt("/torments/alpha");
    const close = gameData.torments.flatMap((t) => t.modifiers).find((m) => m.key === "rangeRuleClose")!;
    expect(screen.getByRole("radio", { name: "Hit and run" })).toBeChecked();
    await user.click(screen.getByRole("checkbox", { name: close.text }));
    expect(screen.getByRole("radio", { name: "Close range" })).toBeChecked();
    const freeBox = () => screen.getAllByRole("checkbox")
      .filter((x) => !(x as HTMLInputElement).disabled && !(x as HTMLInputElement).checked)[0]!;
    await user.click(freeBox());
    await user.click(freeBox());
    expect(screen.getByRole("radio", { name: "Close range" })).toBeChecked();
    expect(screen.getByText("Default for Torment Alpha: Close range.")).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "Hit and run" }));
    // Another modifier goes: the chosen style stays, though the default for the rest is still Close range.
    await user.click(screen.getAllByRole("checkbox").filter((x) => (x as HTMLInputElement).checked && x.getAttribute("name") !== close.text
      && (x as HTMLInputElement).labels?.[0]?.textContent !== close.text)[0]!);
    expect(screen.getByRole("radio", { name: "Hit and run" })).toBeChecked();
    expect(screen.getByText("Default for Torment Alpha: Close range.")).toBeInTheDocument();
  });

  it("redirects an id in another case to the lowercase path", () => {
    renderAt("/torments/IV");
    expect(screen.getByTestId("path")).toHaveTextContent("/torments/iv");
    expect(screen.getByRole("heading", { level: 1, name: "Torment IV" })).toBeInTheDocument();
    const list = within(screen.getByRole("navigation", { name: "Torments" })).getAllByRole("link");
    const active = list.filter((l) => l.getAttribute("aria-current") === "page");
    expect(active).toHaveLength(1);
    expect(active[0]).toHaveTextContent("Torment IV");
  });

  it("redirects Alpha in another case too", () => {
    renderAt("/torments/Alpha");
    expect(screen.getByTestId("path")).toHaveTextContent("/torments/alpha");
    expect(screen.getByRole("heading", { level: 1, name: "Torment Alpha" })).toBeInTheDocument();
  });

  it("titles an unknown Torment", () => {
    renderAt("/torments/nope");
    expect(screen.getByRole("heading", { level: 1, name: "Unknown Torment" })).toBeInTheDocument();
  });

  it("explains an unknown Torment", () => {
    renderAt("/torments/x");
    expect(screen.getByRole("heading", { name: "Unknown Torment" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See all Torments" })).toHaveAttribute("href", "/torments");
  });
});

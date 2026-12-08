import { readFileSync } from "node:fs";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FigureView } from "./GuideFigure";
import { PHONE_MEDIA, type Manifest } from "./manifest";

// Read from disk (tests run from the repo root): vitest hands a CSS module imported with ?raw back as a style proxy, not as text.
const css = readFileSync("src/features/guide/GuideFigure.module.css", "utf8");

const entry: Manifest["gnosis"] = {
  desktop: {
    file: "x-desktop.webp",
    width: 800,
    height: 360,
    markers: [{ n: 1, x: 12.5, y: 20 }, { n: 2, x: 90, y: 80 }],
  },
  phone: {
    file: "x-phone.webp",
    width: 390,
    height: 600,
    markers: [{ n: 1, x: 50, y: 10 }, { n: 2, x: 85, y: 70 }],
  },
};
const urls = { "x-desktop.webp": "/a/x-desktop.webp", "x-phone.webp": "/a/x-phone.webp" };

const renderFigure = () =>
  render(<FigureView id="gnosis" entry={entry} urls={urls} alt="Alt" legend={["First", <strong key="b">Second</strong>]} />);

describe("FigureView", () => {
  it("draws the phone source and the desktop image with their sizes", () => {
    const { container } = renderFigure();
    const source = container.querySelector("source")!;
    expect(source.getAttribute("media")).toBe(PHONE_MEDIA);
    expect(source.getAttribute("srcset")).toBe("/a/x-phone.webp");
    expect(source.getAttribute("width")).toBe("390");
    expect(source.getAttribute("height")).toBe("600");
    const img = screen.getByRole("img", { name: "Alt" });
    expect(img.getAttribute("src")).toBe("/a/x-desktop.webp");
    expect(img.getAttribute("width")).toBe("800");
    expect(img.getAttribute("height")).toBe("360");
    expect(img.getAttribute("loading")).toBe("lazy");
  });
  it("draws the numbers at the manifest's percentages, hidden from assistive tech", () => {
    const { container } = renderFigure();
    const markers = [...container.querySelectorAll<HTMLElement>("[data-marker]")];
    expect(markers.map((m) => m.textContent)).toEqual(["1", "2"]);
    for (const m of markers) expect(m.getAttribute("aria-hidden")).toBe("true");
    const style = markers[0]!.style;
    expect(style.getPropertyValue("--dx")).toBe("12.5%");
    expect(style.getPropertyValue("--dy")).toBe("20%");
    expect(style.getPropertyValue("--px")).toBe("50%");
    expect(style.getPropertyValue("--py")).toBe("10%");
  });
  it("lists the legend in order", () => {
    renderFigure();
    // An explicit role: with list-style none, Safari and VoiceOver would not expose the list.
    expect(screen.getByRole("list")).toHaveAttribute("role", "list");
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("First");
    expect(within(items[1]!).getByText("Second").tagName).toBe("STRONG");
  });
  it("breaks at the same width as the picture", () => {
    expect(css).toContain(`@media ${PHONE_MEDIA}`);
  });
  it("shrinks the numbers with an image that shows smaller than its natural size", () => {
    expect(css).toContain("container-type: inline-size");
    expect(css).toContain("100cqw");
  });
});

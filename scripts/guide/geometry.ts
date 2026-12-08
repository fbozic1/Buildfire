export type Box = { x: number; y: number; width: number; height: number };
export type Anchor = "top-right" | "right" | "center";

export function unionBox(boxes: readonly Box[]): Box {
  if (boxes.length === 0) throw new Error("unionBox needs at least one box");
  const left = Math.min(...boxes.map((b) => b.x));
  const top = Math.min(...boxes.map((b) => b.y));
  const right = Math.max(...boxes.map((b) => b.x + b.width));
  const bottom = Math.max(...boxes.map((b) => b.y + b.height));
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/** Grows the box by `pad` on every side, limited to the document. */
export function padBox(box: Box, pad: number, page: { width: number; height: number }): Box {
  const left = Math.max(0, box.x - pad);
  const top = Math.max(0, box.y - pad);
  const right = Math.min(page.width, box.x + box.width + pad);
  const bottom = Math.min(page.height, box.y + box.height + pad);
  return { x: left, y: top, width: right - left, height: bottom - top };
}

export function anchorPoint(box: Box, anchor: Anchor): { x: number; y: number } {
  switch (anchor) {
    case "top-right":
      return { x: box.x + box.width, y: box.y };
    case "right":
      return { x: box.x + box.width, y: box.y + box.height / 2 };
    case "center":
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  }
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Point in document px to percent of the crop, kept `inset` px from the crop's edges. */
export function markerPercent(
  point: { x: number; y: number },
  crop: Box,
  inset = 14,
): { x: number; y: number } {
  const dx = point.x - crop.x;
  const dy = point.y - crop.y;
  if (dx < 0 || dy < 0 || dx > crop.width || dy > crop.height) {
    throw new Error(`marker point (${point.x}, ${point.y}) is outside its crop`);
  }
  const x = Math.min(Math.max(dx, inset), crop.width - inset);
  const y = Math.min(Math.max(dy, inset), crop.height - inset);
  return { x: round1((x / crop.width) * 100), y: round1((y / crop.height) * 100) };
}

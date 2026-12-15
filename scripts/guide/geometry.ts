export type Box = { x: number; y: number; width: number; height: number };
export type Anchor = "top-right" | "right" | "center" | "after" | "before";

/** How far the "after" and "before" anchors sit outside a box's side: far enough for a number to clear the box. */
const SIDE_GAP = 16;

export function unionBox(boxes: readonly Box[]): Box {
  if (boxes.length === 0) throw new Error("unionBox needs at least one box");
  const left = Math.min(...boxes.map((b) => b.x));
  const top = Math.min(...boxes.map((b) => b.y));
  const right = Math.max(...boxes.map((b) => b.x + b.width));
  const bottom = Math.max(...boxes.map((b) => b.y + b.height));
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/** Grows the box by `pad` on every side, or by `bottom` under it, limited to the document. */
export function padBox(box: Box, pad: number, page: { width: number; height: number }, bottom = pad): Box {
  const left = Math.max(0, box.x - pad);
  const top = Math.max(0, box.y - pad);
  const right = Math.min(page.width, box.x + box.width + pad);
  const end = Math.min(page.height, box.y + box.height + bottom);
  return { x: left, y: top, width: right - left, height: end - top };
}

export function anchorPoint(box: Box, anchor: Anchor): { x: number; y: number } {
  switch (anchor) {
    case "top-right":
      return { x: box.x + box.width, y: box.y };
    case "right":
      return { x: box.x + box.width, y: box.y + box.height / 2 };
    case "center":
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    case "after":
      return { x: box.x + box.width + SIDE_GAP, y: box.y + box.height / 2 };
    case "before":
      return { x: box.x - SIDE_GAP, y: box.y + box.height / 2 };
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

/** The two markers nearest each other and the distance between their centres in px of the crop; null for fewer than two. */
export function closestMarkers(
  markers: readonly { n: number; x: number; y: number }[],
  crop: { width: number; height: number },
): { a: number; b: number; distance: number } | null {
  let closest: { a: number; b: number; distance: number } | null = null;
  markers.forEach((p, i) => {
    for (const q of markers.slice(i + 1)) {
      const distance = Math.hypot(((p.x - q.x) * crop.width) / 100, ((p.y - q.y) * crop.height) / 100);
      if (closest === null || distance < closest.distance) closest = { a: p.n, b: q.n, distance };
    }
  });
  return closest;
}

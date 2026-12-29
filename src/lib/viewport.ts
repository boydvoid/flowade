// Where a canvas is looked at from. A point of the canvas shows at point * zoom + offset.
export type Viewport = { x: number; y: number; zoom: number };
export type Box = { x: number; y: number; width: number; height: number };

export const MIN_ZOOM = 0.05;
export const MAX_ZOOM = 4;

const clamp = (zoom: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));

/** Zooms with the point under the pointer staying where it is. */
export function zoomAt(view: Viewport, zoom: number, at: { x: number; y: number }): Viewport {
  const next = clamp(zoom);
  const k = next / view.zoom;
  return { zoom: next, x: at.x - (at.x - view.x) * k, y: at.y - (at.y - view.y) * k };
}

export function toScreen(view: Viewport, box: Box): Box {
  return { x: box.x * view.zoom + view.x, y: box.y * view.zoom + view.y, width: box.width * view.zoom, height: box.height * view.zoom };
}

export function toCanvas(view: Viewport, at: { x: number; y: number }) {
  return { x: (at.x - view.x) / view.zoom, y: (at.y - view.y) / view.zoom };
}

/** Shows all of the boxes, centered, never larger than they are. */
export function fit(boxes: Box[], size: { width: number; height: number }, margin = 40): Viewport {
  if (!boxes.length) return { x: size.width / 2, y: size.height / 2, zoom: 1 };
  const left = Math.min(...boxes.map((b) => b.x));
  const top = Math.min(...boxes.map((b) => b.y));
  const width = Math.max(...boxes.map((b) => b.x + b.width)) - left;
  const height = Math.max(...boxes.map((b) => b.y + b.height)) - top;
  const zoom = clamp(Math.min(1, (size.width - margin * 2) / width, (size.height - margin * 2) / height));
  return { zoom, x: (size.width - width * zoom) / 2 - left * zoom, y: (size.height - height * zoom) / 2 - top * zoom };
}

/** The box at a point. Later ones draw on top. */
export function boxAt<T extends Box>(boxes: T[], at: { x: number; y: number }): T | null {
  return boxes.findLast((b) => at.x >= b.x && at.x < b.x + b.width && at.y >= b.y && at.y < b.y + b.height) ?? null;
}

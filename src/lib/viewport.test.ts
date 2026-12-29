import { expect, test } from "bun:test";
import { boxAt, fit, toCanvas, toScreen, zoomAt } from "./viewport";

const box = (x: number, y: number, width = 100, height = 200) => ({ x, y, width, height });

test("zooming keeps the point under the pointer", () => {
  const at = { x: 300, y: 120 };
  const before = { x: 40, y: -10, zoom: 0.5 };
  const point = toCanvas(before, at);
  const after = zoomAt(before, 1.3, at);
  expect(toCanvas(after, at).x).toBeCloseTo(point.x);
  expect(toCanvas(after, at).y).toBeCloseTo(point.y);
  expect(zoomAt(before, 99, at).zoom).toBe(4);
});

test("fit shows every frame and doesn't enlarge", () => {
  const boxes = [box(-500, 0), box(900, 300, 1280, 800)];
  const view = fit(boxes, { width: 1000, height: 700 });
  for (const b of boxes) {
    const s = toScreen(view, b);
    expect(s.x).toBeGreaterThanOrEqual(0);
    expect(s.x + s.width).toBeLessThanOrEqual(1000);
  }
  expect(fit([box(0, 0)], { width: 1000, height: 700 }).zoom).toBe(1);
});

test("the frame on top is the one picked", () => {
  const a = { ...box(0, 0), id: "a" };
  const b = { ...box(50, 0), id: "b" };
  expect(boxAt([a, b], { x: 60, y: 10 })?.id).toBe("b");
  expect(boxAt([a, b], { x: 10, y: 10 })?.id).toBe("a");
  expect(boxAt([a, b], { x: 400, y: 10 })).toBeNull();
});

import { expect, test } from "bun:test";
import { boundsOf, nearestOn, parsePath, segments, splitAt, toggleSmooth, writePath } from "./path";

const again = (d: string) => writePath(parsePath(d)!);

test("paths are read whatever they are written with", () => {
  expect(again("M0 0L10 0L10 10Z")).toBe("M0 0L10 0L10 10Z");
  expect(again("m1,1 h9 v9 l-9 0z")).toBe("M1 1L10 1L10 10L1 10Z");
  expect(again("M0 0 10 0 10 10")).toBe("M0 0L10 0L10 10");
  expect(again("M0 0C1 1 2 2 3 0s2-1 3 0")).toBe("M0 0C1 1 2 2 3 0C4 -2 5 -1 6 0");
  expect(again("M0 0Q3 3 6 0")).toBe("M0 0C2 2 4 2 6 0");
  expect(again("M.5.5-1-1")).toBe("M0.5 0.5L-1 -1");
  expect(again("M1e1 0L2e1 0")).toBe("M10 0L20 0");
  // Two lines, the second from where the first closed.
  expect(again("M0 0h4v4zm10 0h1")).toBe("M0 0L4 0L4 4ZM10 0L11 0");
  // Ending on the start is one point, not two.
  expect(parsePath("M0 0L4 0L4 4L0 0Z")![0]!.points).toHaveLength(3);
});

test("arcs become curves that end where they should", () => {
  const [line] = parsePath("M0 5a5 5 0 0110 0a5 5 0 01-10 0z")!;
  expect(line!.points).toHaveLength(4);
  const box = boundsOf([line!]);
  expect([box.x, box.y, box.width, box.height].map((n) => Math.round(n * 100) / 100)).toEqual([0, 0, 10, 10]);
  expect(again("M0 0A0 5 0 0 1 9 9")).toBe("M0 0L9 9");
});

test("what can't be read is left alone", () => {
  for (const bad of ["", "none", "M", "M1", "L1 1", "M0 0C1 1", "M0 0X4"]) expect(parsePath(bad)).toBeNull();
});

test("points are added on the line, and corners made round and back", () => {
  const [square] = parsePath("M0 0H10V10H0Z")!;
  expect(segments(square!)).toHaveLength(4);
  expect(nearestOn(square!, 0, { x: 5, y: 3 })).toBeCloseTo(0.5, 1);
  expect(writePath([splitAt(square!, 3, 0.5)])).toBe("M0 0L10 0L10 10L0 10L0 5Z");
  const [curve] = parsePath("M0 0C0 10 10 10 10 0")!;
  expect(writePath([splitAt(curve!, 0, 0.5)])).toBe("M0 0C0 5 2.5 7.5 5 7.5C7.5 7.5 10 5 10 0");
  const round = toggleSmooth(square!, 1);
  expect(round.points[1]!.in).not.toBeNull();
  expect(writePath([toggleSmooth(round, 1)])).toBe(writePath([square!]));
});

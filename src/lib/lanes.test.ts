import { expect, test } from "bun:test";
import { LONGEST, scaleOf, stretchesOf } from "./lanes";

const now = new Date(2026, 11, 26, 12, 40).getTime();
const ago = (minutes: number) => new Date(now - minutes * 60_000).toISOString();
const run = (from: number, to: number | null, kind: "run" | "wait" = "run") => ({ threadId: "t", kind, startedAt: ago(from), endedAt: to === null ? null : ago(to) });

test("the lanes start a little before the first stretch, with a few even hours over them", () => {
  const scale = scaleOf([run(150, 100), run(20, null)], now);
  expect(scale.from).toBe(now - 150 * 60_000 * 1.04);
  expect(scale.ticks.map((t) => new Date(t.time).getMinutes() % 30)).toEqual(scale.ticks.map(() => 0));
  expect(scale.ticks.length).toBeGreaterThan(2);
  expect(scale.ticks.length).toBeLessThanOrEqual(6);
});

test("they show an hour when nothing ran, and never more than half a day", () => {
  expect(now - scaleOf([], now).from).toBe(60 * 60_000);
  expect(now - scaleOf([run(60 * 40, null)], now).from).toBe(LONGEST);
});

test("a stretch that is still going reaches now, and an old one is cut off", () => {
  const scale = { from: now - 100 * 60_000, to: now, ticks: [] };
  const [old, open] = stretchesOf([run(150, 50), run(25, null, "wait"), run(300, 200)], scale);
  expect(old).toMatchObject({ kind: "run", at: 0, for: 50 });
  expect(open).toMatchObject({ kind: "wait", at: 75, for: 25 });
  expect(stretchesOf([run(300, 200)], scale)).toEqual([]);
});

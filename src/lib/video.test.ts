// Which frames of a video an agent gets. Run with `bun test src/lib/video.test.ts`.
import { expect, test } from "bun:test";
import { isVideo, lookTimes, pickStills, videoTime, videoUrl } from "./video";

const plain = (...shades: number[]) => shades.map((shade) => Array.from({ length: 16 }, () => shade));

test("a video is looked at from its first frame to its last, and a long one no more often", () => {
  const short = lookTimes(3);
  expect([short.length, short[0]]).toEqual([7, 0]);
  expect(short.at(-1)).toBeCloseTo(2.95);
  expect(lookTimes(3600)).toHaveLength(60);
  expect(lookTimes(0)).toEqual([0]);
});

test("the stills are where the picture changes", () => {
  expect(pickStills(plain(10, 10, 10, 200, 200, 90, 90))).toEqual([0, 4, 6]);
  // Nothing happens in it, so one says it all.
  expect(pickStills(plain(10, 10, 10))).toEqual([0]);
  // It goes back to how it was, which is worth a still too.
  expect(pickStills(plain(10, 10, 200, 200, 10, 10))).toHaveLength(3);
  expect(pickStills([])).toEqual([]);
});

test("there are never too many, and they are spread out and in order", () => {
  const picked = pickStills(plain(...Array.from({ length: 60 }, (_, i) => i * 4)), 5);
  expect(picked).toHaveLength(5);
  expect(picked).toEqual(picked.toSorted((a, b) => a - b));
  expect([picked[0], picked.at(-1)]).toEqual([0, 59]);
});

test("names and times", () => {
  expect([isVideo("/a/Clip.MOV"), isVideo("/a/mp4"), isVideo("/a/b.png")]).toEqual([true, false, false]);
  expect(videoUrl("/data/attachments/x-1.mp4")).toBe("attachment://localhost/x-1.mp4");
  expect([videoTime(7.4), videoTime(59.8), videoTime(125)]).toEqual(["0:07", "1:00", "2:05"]);
});

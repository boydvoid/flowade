// The threads over the window, as lanes over time: which hours they show, and where each
// stretch of work or waiting goes, in percent of the width.
import type { ThreadRun } from "@shared/protocol";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
/** The most and the least the lanes look back. */
export const LONGEST = 12 * HOUR;
const SHORTEST = HOUR;
/** Minutes between the hours written over the lanes. */
const STEPS = [10, 15, 30, 60, 120, 180];
const MOST_TICKS = 6;

export type Scale = { from: number; to: number; ticks: { time: number; at: number }[] };
export type Stretch = { kind: ThreadRun["kind"]; at: number; for: number; from: number; to: number };

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** From a little before the first stretch until now. */
export function scaleOf(runs: ThreadRun[], now: number): Scale {
  const first = Math.min(now, ...runs.map((run) => Date.parse(run.startedAt)));
  const span = clamp((now - first) * 1.04, SHORTEST, LONGEST);
  const from = now - span;
  const step = (STEPS.find((minutes) => span / (minutes * MINUTE) <= MOST_TICKS) ?? STEPS.at(-1)!) * MINUTE;
  // On the hour here, whatever the time zone.
  const midnight = new Date(from).setHours(0, 0, 0, 0);
  const ticks: Scale["ticks"] = [];
  for (let time = midnight + Math.ceil((from - midnight) / step) * step; time < now; time += step) {
    const at = ((time - from) / span) * 100;
    // Not under the edge, or under the time it is now.
    if (at > 3 && at < 93) ticks.push({ time, at });
  }
  return { from, to: now, ticks };
}

/** One thread's stretches on the scale. What came before it is cut off. */
export function stretchesOf(runs: ThreadRun[], { from, to }: Scale): Stretch[] {
  return runs.flatMap((run) => {
    const start = Date.parse(run.startedAt);
    const end = run.endedAt ? Date.parse(run.endedAt) : to;
    if (end < from || start > to) return [];
    const at = ((Math.max(start, from) - from) / (to - from)) * 100;
    return [{ kind: run.kind, at, for: ((Math.min(end, to) - from) / (to - from)) * 100 - at, from: start, to: end }];
  });
}

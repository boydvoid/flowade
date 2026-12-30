// What happens to a message box, or to ⌘K, for its body to react to (./draw.ts). Kept outside React, since it
// changes with every key and sound.
/** What it does while it works, which its head turns into. `work` is when that isn't known. */
export type Doing = "think" | "read" | "search" | "draw" | "layout" | "paint" | "run" | "web" | "team";
export type Mood = "rest" | "sleep" | "listen" | "finish" | "work" | "ask" | "done" | "failed" | "lost" | Doing;

/** Places are in the box's own pixels, and times in seconds, as performance.now() counts. */
export type Feel = {
  is: Mood;
  /** The last keys. `push` is less than 0 when it took something away. */
  hits: { x: number; y: number; at: number; push: number }[];
  caret: [number, number];
  typedAt: number;
  sentAt: number;
  /** How quickly the person types, up to 10. */
  pace: number;
  focus: boolean;
  /** Pushes its sides and its top and bottom once. */
  push: [number, number] | null;
  /** How loud the person speaks, from 0 to 1. */
  loud: number;
  /** On a panel: awake although nothing goes on, as while the pointer is over it. */
  awake?: boolean;
  /** Its face isn't on it: it is on the box in its chat, or went inside as ⌘K closes. */
  away?: boolean;
  /** The box is put away under the edge of the screen, and only its head is over it. */
  tucked?: boolean;
  /** What it looks at in the box, when that is newer than the pointer: the row the arrow keys came to. */
  sees?: { x: number; y: number; at: number };
};

export const newFeel = (): Feel => ({ is: "rest", hits: [], caret: [54, 30], typedAt: -99, sentAt: -99, pace: 0, focus: false, push: null, loud: 0 });

const now = () => performance.now() / 1000;

/** It looks at a place in the box for a moment. */
export function looks(feel: Feel, x: number, y: number) {
  feel.sees = { x, y, at: now() };
}

/** A key, or several. Taking away pulls it in, and a word's end is a little more than a letter. `by` is less for a large box, whose sides move less. */
export function pressed(feel: Feel, change: "less" | "word" | "letter", by = 1) {
  const push = { less: -0.8, word: 1.3, letter: 0.8 }[change];
  const at = now();
  feel.pace = Math.min(10, feel.pace * Math.exp(-(at - feel.typedAt) * 2) + 1);
  feel.typedAt = at;
  feel.hits.push({ x: feel.caret[0], y: feel.caret[1], at, push });
  feel.push = [push * 22 * by, push * 26 * by];
}

export function sent(feel: Feel) {
  feel.sentAt = now();
  feel.push = [60, -120];
}

import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import { Listening, RATE, type Words } from "./listening";
import { speechTools } from "./speech-worker";

/** Sound where 1 is speech and 0 is silence, for a number of seconds. */
const sound = (seconds: number, is: 0 | 1) => new Float32Array(seconds * RATE).fill(is);
/** Writes a word for each half second of speech. */
const words = "one two three four five six seven eight nine ten".split(" ");
const pretend = (onWords: (words: Words) => void = () => {}) => {
  const lengths: number[] = [];
  const listening = new Listening({
    speaking: (step) => step[0] === 1,
    write: (speech) => {
      lengths.push(speech.length / RATE);
      return words.slice(0, Math.floor(speech.filter((one) => one).length / RATE / 0.5)).join(" ");
    },
    onWords,
  });
  return { listening, lengths };
};

test("silence is never written", () => {
  const { listening, lengths } = pretend();
  listening.hear(sound(3, 0));
  assert.equal(listening.finish(), "");
  assert.deepEqual(lengths, []);
});

test("words show while they are said, and are sure once two tries agree", () => {
  const seen: Words[] = [];
  const { listening } = pretend((now) => seen.push(now));
  for (let i = 0; i < 20; i++) listening.hear(sound(0.1, 1));
  assert.ok(seen.length >= 3);
  assert.ok(seen.some(({ sure, maybe }) => sure === "one" && maybe === "two"));
  assert.match(listening.finish(), /^one two three/);
});

test("stretches with a pause between them are joined, and keep a moment from before", () => {
  const { listening, lengths } = pretend();
  listening.hear(sound(2, 0));
  listening.hear(sound(1.02, 1));
  listening.hear(sound(1, 0));
  listening.hear(sound(0.52, 1));
  assert.equal(listening.finish(), "one two one");
  assert.ok(lengths.every((length) => length < 2), "silence isn't collected");
});

test("someone who doesn't pause is written in parts", () => {
  const { listening, lengths } = pretend();
  for (let i = 0; i < 45; i++) listening.hear(sound(1, 1));
  listening.finish();
  assert.ok(Math.max(...lengths) <= 20.1);
});

test("the model loads, and hears nothing in silence", () => {
  const tools = speechTools(join(process.cwd(), "dist-desktop/speech"));
  const listening = new Listening({ ...tools, onWords: () => {} });
  listening.hear(sound(1.5, 0));
  assert.equal(listening.finish(), "");
  assert.equal(typeof tools.write(sound(1, 0)), "string");
});

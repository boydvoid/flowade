// Turns sound into text while someone still speaks. The model only takes a whole stretch of
// speech, so the stretch being said is written again as it grows, and once more when it ends.

/** 16 kHz, one channel. */
export const RATE = 16_000;
/** What the voice detector takes at a time. */
const STEP = 512;
/** Kept from before speech is noticed, so its first sound isn't lost. */
const LEAD = 0.4 * RATE;
/** Written again after this much more. */
const AGAIN = 0.4 * RATE;
/** The model does well up to about this long. */
const LONGEST = 20 * RATE;

/** `sure` stays, but for its punctuation. `maybe` is the end of it, which may still change. */
export type Words = { sure: string; maybe: string };
type Tools = {
  /** Whether someone is speaking, after the next STEP samples. */
  speaking: (step: Float32Array) => boolean;
  write: (speech: Float32Array) => string;
  onWords: (words: Words) => void;
};

const join = (...parts: string[]) => parts.map((part) => part.trim()).filter(Boolean).join(" ");
const bare = (word: string) => word.toLowerCase().replace(/[^\p{L}\p{N}']/gu, "");

function together(parts: Float32Array[]): Float32Array {
  const all = new Float32Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) {
    all.set(part, at);
    at += part.length;
  }
  return all;
}

export class Listening {
  /** Sound that doesn't fill a step yet. */
  private rest = new Float32Array(0);
  /** What is being said, or before that, the last moment of silence. */
  private parts: Float32Array[] = [];
  private length = 0;
  private speaking = false;
  private written = 0;
  /** The stretches that ended. */
  private done = "";
  /** The last two tries at the stretch being said. */
  private last: string[] = [];

  constructor(private tools: Tools) {}

  hear(sound: Float32Array) {
    const all = together([this.rest, sound]);
    let at = 0;
    for (; at + STEP <= all.length; at += STEP) this.step(all.slice(at, at + STEP));
    this.rest = all.slice(at);
    if (this.speaking && this.length - this.written >= AGAIN) this.again();
  }

  /** Everything that was said. */
  finish(): string {
    if (this.speaking) {
      this.keep(this.rest);
      this.end();
    }
    return this.done;
  }

  private keep(step: Float32Array) {
    this.parts.push(step);
    this.length += step.length;
  }

  private step(step: Float32Array) {
    const now = this.tools.speaking(step);
    this.keep(step);
    if (this.speaking && (!now || this.length >= LONGEST)) this.end();
    if (now) this.speaking = true;
    else while (this.parts[0] && this.length - this.parts[0].length >= LEAD) this.length -= this.parts.shift()!.length;
  }

  /** Words that two tries in a row agree on are sure. The period at the end is only there because the sound stops. */
  private again() {
    this.written = this.length;
    const words = this.tools.write(together(this.parts)).trim().replace(/\.$/, "").split(/\s+/).filter(Boolean);
    let same = 0;
    while (same < words.length && bare(words[same]!) === bare(this.last[same] ?? "")) same++;
    this.last = words;
    this.tools.onWords({ sure: join(this.done, words.slice(0, same).join(" ")), maybe: words.slice(same).join(" ") });
  }

  private end() {
    this.done = join(this.done, this.tools.write(together(this.parts)));
    this.parts = [];
    this.length = this.written = 0;
    this.last = [];
    this.speaking = false;
    this.tools.onWords({ sure: this.done, maybe: "" });
  }
}

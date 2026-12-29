// How ⌘K matches what was typed, the same in the host, which finds things, and in the
// window, which marks them. A word matches inside longer words, but a small one such as
// "a" or "to" only by itself, or it would match nearly everything.

const SMALL = new Set(
  "an and are as at be but by can do for from has he i if in is it its me my no not of off on or our out she so than that the then they this to up us was we were with you your".split(" "),
);
/** Whether a word says too little to match inside others. */
export const isSmall = (word: string) => /^[a-z]$/.test(word) || SMALL.has(word);

const patterns = new Map<string, RegExp>();
/** What finds a word. The last one may still be being typed, so a small one there also starts longer words. */
function pattern(word: string, last: boolean): RegExp {
  const key = `${last ? 1 : 0}${word}`;
  let found = patterns.get(key);
  if (!found) {
    const plain = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    found = new RegExp(isSmall(word) ? `(?<![\\p{L}\\p{N}])${plain}${last ? "" : "(?![\\p{L}\\p{N}])"}` : plain, "giu");
    if (patterns.size > 500) patterns.clear();
    patterns.set(key, found);
  }
  return found;
}

const places = (text: string, words: string[]) =>
  words.map((word, i) => (word ? [...text.matchAll(pattern(word, i === words.length - 1))].map((m) => ({ from: m.index, to: m.index + m[0].length })) : []));

/** Whether every word is somewhere in the text. */
export const hasAll = (text: string, words: string[]) => words.every((word, i) => text.search(pattern(word, i === words.length - 1)) >= 0);

/** Where the first word that says something is, or the text's length when none is there. */
export function firstPlace(text: string, words: string[]): number {
  const found = places(text, words);
  const telling = found.filter((_, i) => !isSmall(words[i]!));
  return Math.min(...(telling.some((p) => p.length) ? telling : found).flatMap((p) => p.map(({ from }) => from)), text.length);
}

/** Wraps each place a word appears in \u0002 and \u0003. */
export function markPlaces(text: string, words: string[]): string {
  const sorted = places(text, words).flat().sort((a, b) => a.from - b.from);
  let out = "";
  let at = 0;
  for (let i = 0; i < sorted.length; ) {
    const { from } = sorted[i]!;
    let { to } = sorted[i]!;
    // Places that touch are one.
    while (++i < sorted.length && sorted[i]!.from <= to) to = Math.max(to, sorted[i]!.to);
    out += `${text.slice(at, from)}\u0002${text.slice(from, to)}\u0003`;
    at = to;
  }
  return out + text.slice(at);
}

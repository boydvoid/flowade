// Reads the hunks of a unified diff, for the host to commit or put back a part of a file and for the
// app to show it. A change is lines that changed together, and is known by its place in the file: 0, 1, 2…

export type DiffLine = { kind: " " | "+" | "-"; text: string; /** The file ends here, without a new line. */ open: boolean };
export type Hunk = { oldStart: number; newStart: number; lines: DiffLine[] };

export function parseHunks(patch: string): Hunk[] {
  const hunks: Hunk[] = [];
  for (const raw of patch.split("\n")) {
    const header = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(raw);
    if (header) {
      // With no lines on a side, Git gives the line before it.
      hunks.push({ oldStart: Number(header[1]) + (header[2] === "0" ? 1 : 0), newStart: Number(header[3]) + (header[4] === "0" ? 1 : 0), lines: [] });
      continue;
    }
    const lines = hunks.at(-1)?.lines;
    if (!lines) continue;
    if (raw.startsWith("\\")) {
      if (lines.length) lines.at(-1)!.open = true;
    } else if (raw[0] === "+" || raw[0] === "-" || raw[0] === " ") lines.push({ kind: raw[0], text: raw.slice(1), open: false });
  }
  return hunks;
}

export type Row = { is: "same" | "changed" | "added" | "removed"; was: string | null; now: string | null; n: number | null; m: number | null };
export type Block =
  | { kind: "same"; rows: Row[] }
  | { kind: "change"; index: number; rows: Row[] }
  /** Lines that are the same and aren't in the diff, from these numbers on. Null is up to the end of the file. */
  | { kind: "gap"; n: number; m: number; lines: number | null };

/** A file's diff as it is shown: what changed, the lines around it, and what is left out between. */
export function blocksOf(patch: string): Block[] {
  const blocks: Block[] = [];
  let index = 0;
  let [n, m] = [1, 1];
  for (const hunk of parseHunks(patch)) {
    if (hunk.oldStart > n) blocks.push({ kind: "gap", n, m, lines: hunk.oldStart - n });
    [n, m] = [hunk.oldStart, hunk.newStart];
    const { lines } = hunk;
    for (let i = 0; i < lines.length; ) {
      const rows: Row[] = [];
      if (lines[i]!.kind === " ") {
        for (; lines[i]?.kind === " "; i++) rows.push({ is: "same", was: lines[i]!.text, now: lines[i]!.text, n: n++, m: m++ });
        blocks.push({ kind: "same", rows });
        continue;
      }
      const [was, now]: string[][] = [[], []];
      for (; lines[i] && lines[i]!.kind !== " "; i++) (lines[i]!.kind === "-" ? was : now)!.push(lines[i]!.text);
      for (let at = 0; at < Math.max(was!.length, now!.length); at++) {
        const [before, after] = [was![at] ?? null, now![at] ?? null];
        rows.push({ is: before === null ? "added" : after === null ? "removed" : "changed", was: before, now: after, n: before === null ? null : n++, m: after === null ? null : m++ });
      }
      blocks.push({ kind: "change", index: index++, rows });
    }
  }
  if (blocks.length) blocks.push({ kind: "gap", n, m, lines: null });
  return blocks;
}

export const changeCount = (patch: string) => blocksOf(patch).filter((block) => block.kind === "change").length;

/** The lines of a text, each with the new line it ends in. */
export const linesOf = (text: string): string[] => text.match(/[^\n]*\n|[^\n]+$/g) ?? [];

/** The old text with only some of the diff's changes in it. Throws when the diff isn't of this text. */
export function withChanges(old: string, patch: string, keep: (index: number) => boolean): string {
  const from = linesOf(old);
  const out: string[] = [];
  let at = 0;
  let index = -1;
  let inside = false;
  for (const hunk of parseHunks(patch)) {
    const start = hunk.oldStart - 1;
    if (start < at || start > from.length) throw new Error("The file changed in the meantime");
    out.push(...from.slice(at, start));
    at = start;
    inside = false;
    for (const line of hunk.lines) {
      if (line.kind === " ") inside = false;
      else if (!inside) {
        inside = true;
        index++;
      }
      const text = line.open ? line.text : `${line.text}\n`;
      if (line.kind === "+") {
        if (keep(index)) out.push(text);
        continue;
      }
      if (from[at] !== text) throw new Error("The file changed in the meantime");
      at++;
      if (line.kind === " " || !keep(index)) out.push(text);
    }
  }
  return [...out, ...from.slice(at)].join("");
}

// Turns what each provider reports about a file change into one FileDiff shape:
// the hunks of a unified diff, without the ---/+++ header, plus line counts.
import { structuredPatch } from "diff";
import type { FileDiff } from "../../../shared/protocol";

/** Keeps only the hunks of a unified diff and counts its added and removed lines. */
export function fromUnified(path: string, unified: string): FileDiff {
  const lines = unified.replace(/\r\n/g, "\n").split("\n");
  const start = lines.findIndex((line) => line.startsWith("@@"));
  const hunks = start === -1 ? [] : lines.slice(start);
  while (hunks.length && hunks[hunks.length - 1] === "") hunks.pop();
  let added = 0;
  let removed = 0;
  for (const line of hunks) {
    if (line.startsWith("+")) added++;
    else if (line.startsWith("-")) removed++;
  }
  return { path, added, removed, patch: hunks.join("\n") };
}

/**
 * Diffs two versions of a span of a file. `startLine` is where the span begins in the
 * file (1-based), so the hunk headers carry real line numbers.
 */
export function fromStrings(path: string, before: string, after: string, startLine = 1): FileDiff {
  const patch = structuredPatch(path, path, before, after, "", "", { context: 3 });
  const offset = startLine - 1;
  const body: string[] = [];
  let added = 0;
  let removed = 0;
  for (const hunk of patch.hunks) {
    const oldStart = hunk.oldLines === 0 ? hunk.oldStart : hunk.oldStart + offset;
    const newStart = hunk.newLines === 0 ? hunk.newStart : hunk.newStart + offset;
    body.push(`@@ -${oldStart},${hunk.oldLines} +${newStart},${hunk.newLines} @@`);
    for (const line of hunk.lines) {
      if (line.startsWith("\\")) continue;
      if (line.startsWith("+")) added++;
      else if (line.startsWith("-")) removed++;
      body.push(line);
    }
  }
  return { path, added, removed, patch: body.join("\n") };
}

/** Finds the 1-based line where `needle` starts in `text`, or 1 when it isn't there. */
export function lineOf(text: string, needle: string): number {
  const at = needle ? text.indexOf(needle) : -1;
  if (at === -1) return 1;
  let line = 1;
  for (let i = 0; i < at; i++) if (text.charCodeAt(i) === 10) line++;
  return line;
}

/** The last lines of a tool's output, short enough to show under its row. */
export function tail(text: string | null | undefined, maxLines = 12, maxChars = 2000): string | null {
  if (!text) return null;
  const trimmed = text.replace(/\s+$/, "");
  if (!trimmed) return null;
  const lines = trimmed.split("\n");
  let out = lines.slice(-maxLines).join("\n");
  if (out.length > maxChars) out = out.slice(-maxChars);
  return lines.length > maxLines || out.length < trimmed.length ? `…\n${out}` : out;
}

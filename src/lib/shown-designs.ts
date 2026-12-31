// The designs an agent drew or linked in one answer, for the card at its end (design/components/ShownDesigns.html).
import type { Canvas, CanvasFrame, Item } from "@shared/protocol";
import { readLink } from "./read-link";
import type { Block } from "./steps";

/** A design file or a design's folder, as a path from the root of the disk. */
const DESIGN = /^(.*)\/(design\/(?:styles\.css|components(?:\/[^/]+\.html)?|[^/]+(?:\/pages\/[^/]+\.html)?))\/?$/;
const LINK = /\]\(\s*<?([^)>\s]+)>?(?:\s+"[^"]*")?\s*\)/g;

/** `linked` are the ones it pointed at in its text, and `drawn` those it changed. Whole paths, each once. */
export type Named = { linked: string[]; drawn: string[] };
export type ShownBlock = Block | { kind: "designs"; id: string; named: Named; latest: boolean };

const whole = (path: string, cwd: string) => (path.startsWith("/") ? path : `${cwd}/${path.replace(/^\.\//, "")}`);

/** The design files one answer is about. */
export function designsNamedIn(items: Item[], cwd: string): Named {
  const linked = new Set<string>();
  const drawn = new Set<string>();
  const add = (to: Set<string>, path: string) => void (DESIGN.test(whole(path, cwd)) && to.add(whole(path, cwd).replace(/\/$/, "")));
  for (const item of items) {
    if (item.type === "text")
      for (const [, href] of item.text.matchAll(LINK)) {
        const target = readLink(href!);
        if (target && "path" in target) add(linked, target.path);
      }
    if (item.type !== "tool" || item.status !== "done") continue;
    if (item.diff) add(drawn, item.diff.path);
    for (const file of item.files ?? []) add(drawn, file);
  }
  return { linked: [...linked], drawn: [...drawn].filter((path) => !linked.has(path)) };
}

/** Puts the designs of each answer after the last thing in it. The answer under way gets them when it ends. */
export function withDesigns(blocks: Block[], cwd: string | null, running: boolean): ShownBlock[] {
  if (!cwd) return blocks;
  const out: ShownBlock[] = [];
  let answer: Block[] = [];
  const end = (latest: boolean) => {
    const items = answer.flatMap((block): Item[] => (block.kind === "steps" ? block.steps : [block.item]));
    const named = latest && running ? null : designsNamedIn(items, cwd);
    // What comes after the answer, such as a commit, isn't part of it.
    const after = answer.findLastIndex((block) => block.kind === "steps" || block.item.type !== "notice") + 1;
    out.push(...answer.slice(0, after));
    if (named && named.linked.length + named.drawn.length) out.push({ kind: "designs", id: `designs:${items[0]!.id}`, named, latest });
    out.push(...answer.slice(after));
    answer = [];
  };
  for (const block of blocks) {
    if (block.kind === "item" && block.item.type === "user") {
      end(false);
      out.push(block);
    } else answer.push(block);
  }
  end(true);
  return out;
}

/** A design and what to show of it. `canvas` is null for the styles. `whole` is when it is the design that was linked, not a page. */
export type Shown = { key: string; root: string; canvas: Canvas | null; frames: CanvasFrame[]; whole: boolean };

/** The designs that are still there. Those that were linked are first, then the pages, and then the components and the styles. */
export function shownDesigns({ linked, drawn }: Named, canvases: Canvas[]): Shown[] {
  const all = new Map<string, Shown & { linked: boolean }>();
  for (const [paths, isLinked] of [[linked, true], [drawn, false]] as const)
    for (const path of paths) {
      const [, root, file] = DESIGN.exec(path) ?? [];
      if (root === undefined || !file) continue;
      const mine = canvases.filter((canvas) => canvas.root === root);
      const slug = file.split("/")[1]!;
      const canvas = file === "design/styles.css" ? null : mine.find((one) => one.slug === slug);
      if (canvas === undefined || !mine.length) continue;
      const rest = file.slice(`design/${slug}/`.length);
      const frame = canvas?.frames.find((one) => one.file === rest);
      if (canvas && rest && !frame) continue;
      const key = canvas?.id ?? `styles:${root}`;
      const shown = all.get(key) ?? { key, root, canvas, frames: [], whole: false, linked: isLinked };
      if (frame) shown.frames.push(frame);
      else if (canvas) shown.whole = true;
      all.set(key, shown);
    }
  const rank = (one: Shown & { linked: boolean }) => (one.linked ? 0 : one.canvas?.kind === "pages" ? 1 : one.canvas ? 2 : 3);
  return [...all.values()]
    .toSorted((a, b) => rank(a) - rank(b))
    .map((one) => ({
      ...one,
      // In the order they have in the design, not the one they were written in.
      frames: one.whole && !one.frames.length ? one.canvas!.frames : one.canvas !== null ? one.canvas.frames.filter((frame) => one.frames.includes(frame)) : [],
    }));
}

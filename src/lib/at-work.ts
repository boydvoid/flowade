// What each agent is doing right now, from the events its thread sends: the shape it has
// (components/blob.tsx), and the page or component of a design it is on.
import { create } from "zustand";
import type { FileDiff, Item, Thread, ThreadEvent, ToolKind } from "@shared/protocol";
import type { Piece } from "./places";
import type { Shape } from "./blob/shapes";

/** The part of a file that changed: the line, what the rule that changed is for, or what that rule says now when that is all there is to go by. */
export type Spot = { line: number } | { selector: string } | { said: string };
export type Work = {
  is: Shape;
  /** Such as "Editing". */
  says: string;
  /** The file, command or search it is about. */
  target: string | null;
  /** The design file it is on, and the last page and component it was on. Whole paths. */
  file: string | null;
  page: string | null;
  spot: Spot | null;
  /** The styles, while they are what it is on. A whole path. */
  styles: string | null;
  /** The steps it began, so the end of an earlier one doesn't look like a new one. */
  begun: string[];
  /** The kind of panel its work belongs on: the last one it changed something for, and the one before a command. */
  at: Piece | null;
  before: Piece | null;
  /** Which turn this is, among all of them. */
  turn: number;
};

const PAGE = /\/design\/[^/]+\/pages\/[^/]+\.html$/;
const COMPONENT = /\/design\/components\/[^/]+\.html$/;
const STYLES = /\/design\/styles\.css$/;

/** One line of a rule, or of what is around it, rather than of markup or a script. */
const isStyle = (line: string) => /^\s*(--)?[\w-]+\s*:[^;]*;?\s*$|^\s*[^<>;(){}]*(\([^)]*\)[^<>;(){}]*)*\{\s*([\w-]+\s*:.*)?\}?\s*$|^\s*\}?\s*$/.test(line);

/** Where the first change in a diff is, and whether all it changes is styles. */
export function changeIn(diff: FileDiff): { spot: Spot | null; styles: boolean } {
  const changed: string[] = [];
  let spot: Spot | null = null;
  let line = 0;
  let rule: string | null = null;
  for (const text of diff.patch.split("\n")) {
    const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)/.exec(text);
    if (hunk) {
      line = Number(hunk[1]);
      rule = null;
      continue;
    }
    if (!line || text.startsWith("\\")) continue;
    const said = text.slice(1);
    const selector = /^\s*([^{}@<>;]+?)\s*\{/.exec(said)?.[1];
    if (selector && isStyle(said)) rule = selector;
    if (/^[+-]/.test(text) && said.trim()) {
      changed.push(said);
      if (!spot) spot = !isStyle(said) ? { line } : rule ? { selector: rule } : text.startsWith("+") && said.includes(":") ? { said: said.trim() } : null;
    }
    if (/^\s*\}\s*$/.test(said)) rule = null;
    if (!text.startsWith("-")) line++;
  }
  return { spot, styles: changed.length > 0 && changed.every(isStyle) };
}

const LOOKS: Record<ToolKind, [Shape, string]> = {
  read: ["read", "Reading"],
  write: ["draw", "Writing"],
  edit: ["draw", "Editing"],
  run: ["run", "Running a command"],
  search: ["search", "Searching"],
  fetch: ["web", "On the web"],
  task: ["team", "Working with other agents"],
  other: ["think", "Working"],
};

type Begun = { kind: ToolKind; target: string | null; title?: string; diff?: FileDiff | null; files?: string[] };

/** A step's shape and words. */
export function lookOf({ kind, target, diff }: Begun): [Shape, string] {
  const file = diff?.path ?? target ?? "";
  if (kind === "write" && /(^|\/)design\/.*\.html$/.test(file)) return ["layout", "Laying out"];
  if ((kind === "edit" || kind === "write") && (/\.(css|scss|less)$/.test(file) || (diff && changeIn(diff).styles))) return ["paint", "Changing styles"];
  return LOOKS[kind];
}

let turns = 0;
const starting = (): Work => ({ is: "think", says: "Working", target: null, file: null, page: null, spot: null, styles: null, begun: [], at: null, before: null, turn: ++turns });

/** FlowADE's own tools for notes, which have a title and not a file. */
const isNote = ({ title }: Begun) => /^(Read|Created|Edited|Deleted|Listed) (a )?notes?$/.test(title ?? "");

/** And those for artifacts, which were called documents before. They are beside whatever is on the screen. */
const isDocument = ({ title }: Begun) => /^(Read|Wrote|Changed|Listed) (an? )?(artifact|document)s?$/.test(title ?? "");

/** Which panel a step is for. Reading, searching and thinking don't take it away from one it is on. */
function placed({ at, before }: Work, step: Begun): Pick<Work, "at" | "before"> {
  if (isDocument(step)) return { at, before };
  const file = step.diff?.path ?? step.target ?? "";
  const to: Piece | null = isNote(step)
    ? "note"
    : step.kind === "run"
      ? "terminal"
      : step.kind === "fetch"
        ? "web"
        : /^(read|edit|write)$/.test(step.kind) && /[./]/.test(file)
          ? /(^|\/)design\/.*\.(html|css|json)$/.test(file)
            ? "design"
            : "code"
          : null;
  if (!to || to === at || (at && step.kind === "read" && at !== "terminal")) return { at, before };
  // From a command it goes back to where it was, unless that was all it did.
  if (at === "terminal" && before && step.kind === "read") return { at: before, before };
  return { at: to, before: at === "terminal" ? before : at };
}

/** On the last of these files, which a command names or changed. */
function onFiles(work: Work, files: string[]): Work {
  return files.reduce((next, file) => {
    if (PAGE.test(file)) return { ...next, file, page: file, spot: null, styles: null };
    if (COMPONENT.test(file)) return { ...next, file, spot: null, styles: null };
    if (STYLES.test(file)) return { ...next, styles: file };
    return file.includes("/design/") ? next : { ...next, file: null, page: null, spot: null, styles: null };
  }, work);
}

/** What a command changed is known once it has run. What the agent does by then stays as it is. */
function ran(work: Work, files: string[]): Work {
  return { ...onFiles(work, files), at: files.at(-1)!.includes("/design/") ? "design" : "code" };
}

function begin(work: Work, step: Begun, cwd: string): Work {
  const [is, says] = lookOf(step);
  const next: Work = { ...work, is, says, target: step.target, ...placed(work, step) };
  if (isNote(step) || isDocument(step)) return next;
  if (step.files) return onFiles(next, step.files);
  const named = step.diff?.path ?? (/^(read|edit|write)$/.test(step.kind) ? step.target : null);
  if (!named) return next;
  const file = named.startsWith("/") ? named : `${cwd}/${named}`;
  if (STYLES.test(file)) return { ...next, styles: file };
  if (PAGE.test(file)) next.page = file;
  if (PAGE.test(file) || COMPONENT.test(file)) {
    const spot = step.diff ? changeIn(step.diff).spot : null;
    return { ...next, file, styles: null, spot: spot ?? (file === work.file ? work.spot : null) };
  }
  // Its work moved on to something else. Reading that, or changing the styles, is still for the design.
  if (step.kind !== "read" && !file.includes("/design/")) return { ...next, file: null, page: null, spot: null, styles: null };
  return next;
}

/** What an item in the thread changes about it. */
export function afterItem(work: Work, item: Item, cwd: string): Work {
  if (item.type === "tool") {
    const changed = item.status !== "running" && item.kind === "run" && item.files?.length ? item.files : null;
    if (work.begun.includes(item.id)) return changed ? ran(work, changed) : work;
    const next = { ...begin(work, item, cwd), begun: [...work.begun.slice(-40), item.id] };
    return changed ? ran(next, changed) : next;
  }
  if (item.type === "thinking") return item.startedAt && !item.endedAt ? { ...work, is: "think", says: "Thinking", target: null } : work;
  // It begins to write a message.
  if (item.type === "text") return item.text ? work : { ...work, is: "think", says: "Working", target: null };
  return work;
}

/** How it stands once its thread changes. Null when there is nothing to show. */
export function afterThread(work: Work | null, { status, attention }: Pick<Thread, "status" | "attention">): Work | null {
  const over = work?.is === "done" || work?.is === "failed";
  if (status === "running") return !work || over ? starting() : work.is === "ask" ? { ...work, is: "think", says: "Working", target: null } : work;
  if (attention?.kind === "approval" || attention?.kind === "choice" || attention?.kind === "trust") return { ...(work && !over ? work : starting()), is: "ask", says: "Needs you", target: null };
  if (!work || over) return work;
  if (attention?.kind === "problem") return { ...work, is: "failed", says: "Stopped", target: null };
  return status === "idle" ? null : { ...work, is: "done", says: "Done", target: null };
}

/** What a thread that already works is doing, from its transcript. */
export function workFrom(thread: Thread, items: Item[]): Work | null {
  const begun = afterThread(null, { status: "running", attention: null })!;
  const turn = items.slice(items.findLastIndex((item) => item.type === "user") + 1);
  return afterThread(turn.reduce((work, item) => afterItem(work, item, thread.cwd), begun), thread);
}

/** By thread, the ones that work, and for a moment the ones that just stopped. */
export const useAtWork = create<{ byThread: Record<string, Work> }>(() => ({ byThread: {} }));

/** How long the end stays on show. */
const LINGER: Partial<Record<Shape, number>> = { done: 2600, failed: 6000 };

export function setWork(id: string, work: Work | null) {
  const { byThread } = useAtWork.getState();
  if ((byThread[id] ?? null) === work) return;
  const { [id]: _, ...others } = byThread;
  useAtWork.setState({ byThread: work ? { ...byThread, [id]: work } : others });
  const linger = work && LINGER[work.is];
  if (linger) setTimeout(() => useAtWork.getState().byThread[id] === work && setWork(id, null), linger);
}

/** Follows a thread's event. `cwd` is where it works. */
export function followWork(id: string, event: ThreadEvent, cwd: string | undefined) {
  const work = useAtWork.getState().byThread[id] ?? null;
  if (event.type === "thread") return setWork(id, afterThread(work, event.thread));
  if (!work || cwd === undefined || LINGER[work.is] || work.is === "ask") return;
  if (event.type === "item") setWork(id, afterItem(work, event.item, cwd));
  if (event.type === "step") setWork(id, begin(work, event, cwd));
}

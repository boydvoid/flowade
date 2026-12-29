// The text of open files. It lives here rather than in a tab, so changes, undo and the
// place in the file are still there when another tab has been in front, and a file that
// an agent changes on disk changes here too.
import { create } from "zustand";
import type { FileContent } from "@shared/protocol";
import { dropDraft, draftOf, keepDraft, draftKeys } from "@/lib/drafts";
import { keepTab, openFile, setUnsaved, useUnsaved } from "@/lib/files";
import { hostCall } from "@/lib/host";
import { everyPanel, usePanels } from "@/lib/panels";
import { fileKey, fromKey, movedPath } from "@/lib/tree";
import { monaco } from "./monaco";

export type Buffer = {
  key: string;
  root: string;
  path: string;
  model: monaco.editor.ITextModel;
  /** The version on disk that the text was made from. Null when the file wasn't there. */
  version: string | null;
  /** The model's state that is the same as the disk. Null when none is. */
  savedAt: number | null;
  /** Counts looks at the disk, so an old answer that comes late is ignored. */
  look: number;
  saving: Promise<boolean> | null;
  /** The text is being brought in from disk, which isn't the person typing. */
  loading: boolean;
  view: monaco.editor.ICodeEditorViewState | null;
};

/** What the disk holds instead, when it changed under changes that aren't saved. */
export type Conflict = { kind: "changed"; text: string; version: string } | { kind: "gone" };
export const useConflicts = create<{ byFile: Record<string, Conflict> }>(() => ({ byFile: {} }));

function setConflict(key: string, conflict: Conflict | null) {
  const { [key]: old, ...rest } = useConflicts.getState().byFile;
  if (!old && !conflict) return;
  useConflicts.setState({ byFile: conflict ? { ...rest, [key]: conflict } : rest });
}

const open = new Map<string, Buffer>();
const opening = new Map<string, Promise<Buffer | FileContent>>();
/** How long to wait for a pause in the typing before keeping what was typed. */
const DRAFT_MS = 300;
const draftsDue = new Map<string, ReturnType<typeof setTimeout>>();

/** The file's text to edit, or what it is instead when it can't be. */
export function openBuffer(root: string, path: string): Promise<Buffer | FileContent> {
  const key = fileKey(root, path);
  const here = open.get(key);
  if (here) return Promise.resolve(here);
  const coming = opening.get(key) ?? load(root, path).finally(() => opening.delete(key));
  opening.set(key, coming);
  return coming;
}

async function load(root: string, path: string): Promise<Buffer | FileContent> {
  const key = fileKey(root, path);
  const [content, draft] = await Promise.all([hostCall("files.read", { root, path }), draftOf(key).catch(() => undefined)]);
  const disk = content.kind === "text" ? content : null;
  if (!draft || (disk && disk.text === draft.text)) {
    if (draft) clearDraft(key);
    setUnsaved(key, false);
    return disk ? add(root, path, disk.text, disk.version, true) : content;
  }
  if (disk && disk.version === draft.version) {
    // Brought back as one change, so undo goes to what is saved.
    const buffer = add(root, path, disk.text, disk.version, true);
    setText(buffer, draft.text);
    changed(buffer);
    return buffer;
  }
  const buffer = add(root, path, draft.text, draft.version, false);
  if (disk) setConflict(key, { kind: "changed", text: disk.text, version: disk.version });
  else if (draft.version) setConflict(key, { kind: "gone" });
  return buffer;
}

function add(root: string, path: string, text: string, version: string | null, saved: boolean): Buffer {
  const key = fileKey(root, path);
  const uri = monaco.Uri.file(`${root}/${path}`);
  monaco.editor.getModel(uri)?.dispose();
  const model = monaco.editor.createModel(text, undefined, uri);
  const buffer: Buffer = { key, root, path, model, version, savedAt: saved ? model.getAlternativeVersionId() : null, look: 0, saving: null, loading: false, view: null };
  open.set(key, buffer);
  model.onDidChangeContent(() => {
    if (!buffer.loading) changed(buffer);
  });
  setUnsaved(key, !saved);
  return buffer;
}

const isUnsaved = (buffer: Buffer) => buffer.model.getAlternativeVersionId() !== buffer.savedAt;
const textOf = (buffer: Buffer) => buffer.model.getValue(monaco.editor.EndOfLinePreference.TextDefined, true);

/** After typing, undoing or saving: whether there is something to save, and a copy of it for a restart. */
function changed(buffer: Buffer) {
  const { key } = buffer;
  const unsaved = isUnsaved(buffer);
  setUnsaved(key, unsaved);
  if (!unsaved) return clearDraft(key);
  keepTab(key);
  clearTimeout(draftsDue.get(key));
  draftsDue.set(
    key,
    setTimeout(() => {
      draftsDue.delete(key);
      if (open.get(key) === buffer && isUnsaved(buffer)) void keepDraft({ key, text: textOf(buffer), version: buffer.version }).catch(() => {});
    }, DRAFT_MS),
  );
}

function clearDraft(key: string) {
  clearTimeout(draftsDue.get(key));
  draftsDue.delete(key);
  void dropDraft(key).catch(() => {});
}

/** Puts text in as the smallest change that gives it, so the cursor and undo stay. */
function setText(buffer: Buffer, text: string) {
  const { model } = buffer;
  buffer.loading = true;
  try {
    const eol = text.includes("\r\n") ? "\r\n" : "\n";
    if (text.includes("\n") && model.getEOL() !== eol)
      model.pushEOL(eol === "\n" ? monaco.editor.EndOfLineSequence.LF : monaco.editor.EndOfLineSequence.CRLF);
    const was = model.getValue();
    const now = text.replace(/^\ufeff/, "").replaceAll(/\r\n|\r|\n/g, model.getEOL());
    if (was === now) return;
    let start = 0;
    while (start < was.length && start < now.length && was[start] === now[start]) start++;
    let end = 0;
    while (end < was.length - start && end < now.length - start && was[was.length - 1 - end] === now[now.length - 1 - end]) end++;
    // A line break of two characters isn't split.
    if (was[start - 1] === "\r") start--;
    if (end && was[was.length - end] === "\n" && was[was.length - end - 1] === "\r") end--;
    const range = monaco.Range.fromPositions(model.getPositionAt(start), model.getPositionAt(was.length - end));
    model.pushStackElement();
    model.pushEditOperations([], [{ range, text: now.slice(start, now.length - end) }], () => null);
    model.pushStackElement();
  } finally {
    buffer.loading = false;
  }
}

function settle(buffer: Buffer, version: string, savedAt: number) {
  buffer.version = version;
  buffer.savedAt = savedAt;
  setConflict(buffer.key, null);
  changed(buffer);
}

/** Looks at the disk again, and takes what it holds unless that would lose something typed. */
async function reload(buffer: Buffer) {
  if (buffer.saving) return;
  const look = ++buffer.look;
  const content = await hostCall("files.read", { root: buffer.root, path: buffer.path }).catch(() => null);
  if (!content || look !== buffer.look || buffer.saving || open.get(buffer.key) !== buffer) return;
  if (content.kind !== "text") {
    if (buffer.version !== null || !isUnsaved(buffer)) setConflict(buffer.key, { kind: "gone" });
    return;
  }
  if (content.version === buffer.version) return setConflict(buffer.key, null);
  if (content.text === textOf(buffer)) return settle(buffer, content.version, buffer.model.getAlternativeVersionId());
  if (isUnsaved(buffer)) return setConflict(buffer.key, { kind: "changed", text: content.text, version: content.version });
  setText(buffer, content.text);
  settle(buffer, content.version, buffer.model.getAlternativeVersionId());
}

/** Something changed in a project folder. No paths means anything may have. */
export function refresh(root: string, paths: string[] | null) {
  for (const buffer of open.values())
    if (buffer.root === root && (!paths || paths.some((path) => movedPath(buffer.path, path, path) !== null))) void reload(buffer);
}

/** Saves a file. False when the disk holds something else, which is then asked about in its tab. */
export async function save(root: string, path: string): Promise<boolean> {
  const buffer = await openBuffer(root, path);
  if (!("model" in buffer)) return true;
  // One save at a time, each with all that was typed by then.
  while (buffer.saving) await buffer.saving.catch(() => {});
  if (useConflicts.getState().byFile[buffer.key]?.kind === "changed") return false;
  if (useConflicts.getState().byFile[buffer.key]?.kind === "gone") buffer.version = null;
  else if (!isUnsaved(buffer)) return true;
  buffer.look++;
  const at = buffer.model.getAlternativeVersionId();
  const writing = hostCall("files.write", { root, path, text: textOf(buffer), version: buffer.version }).then(({ saved }) => {
    if (saved) settle(buffer, saved, at);
    return saved !== null;
  });
  buffer.saving = writing;
  try {
    return await writing;
  } finally {
    buffer.saving = null;
    // Anything that changed on disk meanwhile, or what stood in the way.
    await reload(buffer);
  }
}

/** Answers a file that changed on disk under changes that aren't saved. */
export async function resolve(root: string, path: string, keep: "mine" | "disk") {
  const buffer = open.get(fileKey(root, path));
  const conflict = buffer && useConflicts.getState().byFile[buffer.key];
  if (!buffer || conflict?.kind !== "changed") return;
  if (keep === "disk") {
    setText(buffer, conflict.text);
    return settle(buffer, conflict.version, buffer.model.getAlternativeVersionId());
  }
  buffer.version = conflict.version;
  buffer.savedAt = null;
  setConflict(buffer.key, null);
  await save(root, path);
}

/** Lets go of a file's changes that aren't saved. */
export async function forget(root: string, path: string) {
  const key = fileKey(root, path);
  clearDraft(key);
  const buffer = open.get(key);
  if (buffer) close(buffer);
  setUnsaved(key, false);
}

function close(buffer: Buffer) {
  open.delete(buffer.key);
  setConflict(buffer.key, null);
  // The editor showing it goes first.
  setTimeout(() => buffer.model.dispose(), 1000);
}

/** A file or folder has another path now. What isn't saved goes with it. */
export async function moved(root: string, from: string, to: string) {
  for (const old of Array.from(open.values())) {
    const path = old.root === root ? movedPath(old.path, from, to) : null;
    if (!path) continue;
    const unsaved = isUnsaved(old);
    const text = textOf(old);
    clearDraft(old.key);
    close(old);
    setUnsaved(old.key, false);
    const next = add(root, path, text, old.version, !unsaved);
    next.view = old.view;
    if (unsaved) changed(next);
  }
  // Left from before a restart, and not open yet.
  for (const key of await draftKeys().catch(() => [])) {
    const file = fromKey(key);
    const path = file.root === root ? movedPath(file.path, from, to) : null;
    const draft = path && (await draftOf(key));
    if (!path || !draft) continue;
    await keepDraft({ ...draft, key: fileKey(root, path) });
    clearDraft(key);
    setUnsaved(key, false);
    setUnsaved(fileKey(root, path), true);
  }
}

// A saved file that no tab shows any more is let go.
usePanels.subscribe((now, before) => {
  if (now.panels === before.panels && now.rooms === before.rooms) return;
  const shown = new Set(everyPanel(now).flatMap(({ content }) => (content.kind === "file" ? [fileKey(content.root, content.path)] : [])));
  for (const buffer of open.values()) if (!shown.has(buffer.key) && !useUnsaved.getState().keys[buffer.key]) close(buffer);
});

// Going to where something is defined in another open file opens that file's tab.
monaco.editor.registerEditorOpener({
  openCodeEditor: (_source, resource, at) => {
    const buffer = [...open.values()].find((b) => b.model.uri.toString() === resource.toString());
    if (!buffer) return false;
    const line = at && ("startLineNumber" in at ? { line: at.startLineNumber, column: at.startColumn } : { line: at.lineNumber, column: at.column });
    openFile({ root: buffer.root, path: buffer.path, ...line });
    return true;
  },
});

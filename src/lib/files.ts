// The Code section's side of a project's files: what the sidebar lists, opening one in a
// tab, and making, moving and deleting them. The editor and its text are in
// components/code, which loads when a file first opens.
import { useEffect } from "react";
import { useQueries, useQuery, type QueryClient } from "@tanstack/react-query";
import { create } from "zustand";
import { FilesChangedMessage, type FileEntry, type FileMark, type FilesChanged } from "@shared/protocol";
import { askConfirm, toast } from "@/components/overlays";
import { useBench } from "./bench";
import { draftKeys } from "./drafts";
import { hostCall } from "./host";
import { invoke } from "./native";
import { asks, usePanels, useProjectId, type OpenMode, type Panel, type PanelContent } from "./panels";
import { useProjects } from "./threads";
import { fileKey, foldersAbove, fromKey, movedPath, nameOf, parentOf, shownFolders } from "./tree";

export type FilePlace = { root: string; path: string; line?: number; column?: number };
type FileContent = Extract<PanelContent, { kind: "file" }>;

const listKey = (root: string, path: string) => ["files", "list", root, path] as const;
const marksKey = (root: string) => ["files", "marks", root] as const;
/** What a tab shows of a file. */
export const openKey = (root: string, path: string) => ["files", "open", root, path] as const;
export const committedKey = (root: string, path: string) => ["files", "committed", root, path] as const;

// ── What the sidebar lists ──

const STORED = "flowade.files.open";
const stored = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(STORED) ?? "[]") as string[];
  } catch {
    return [];
  }
};

/** The folders the person has opened, by fileKey. */
export const useOpenFolders = create<{ open: string[]; set: (keys: string[], open: boolean) => void }>((set, get) => ({
  open: stored(),
  set: (keys, open) => {
    const rest = get().open.filter((key) => !keys.includes(key));
    const next = open ? [...rest, ...keys] : rest;
    set({ open: next });
    localStorage.setItem(STORED, JSON.stringify(next));
  },
}));

/** What each folder that shows holds, by fileKey. */
export function useListing(roots: string[], open: string[]) {
  const folders = shownFolders(roots, open);
  return useQueries({
    queries: folders.map(({ root, path }) => ({
      queryKey: listKey(root, path),
      queryFn: async () => (await hostCall("files.list", { root, path })).entries,
    })),
    combine: (results) => ({
      entries: new Map<string, FileEntry[] | undefined>(folders.map(({ root, path }, i) => [fileKey(root, path), results[i]?.data])),
      loading: results.some((r) => r.isLoading),
      error: results.find((r) => r.error)?.error ?? null,
    }),
  });
}

/** What Git says changed in each project folder. */
export function useMarks(roots: string[]): { root: string; marks: FileMark[] }[] {
  return useQueries({
    queries: roots.map((root) => ({
      queryKey: marksKey(root),
      queryFn: async () => (await hostCall("files.marks", { root })).marks,
    })),
    combine: (results) => roots.map((root, i) => ({ root, marks: results[i]?.data ?? [] })),
  });
}

export function useFound(roots: string[], text: string) {
  return useQuery({
    queryKey: ["files", "find", ...roots, text],
    queryFn: async () => (await hostCall("files.find", { roots, text })).files,
    enabled: Boolean(text.trim()),
    // The last answer stays while the next is on its way, so the list doesn't blink.
    placeholderData: (last) => last,
  });
}

const NONE: string[] = [];
/** The folders of the project this is about. */
export function useProjectFolders(): string[] {
  const id = useProjectId();
  return useProjects().data?.find((p) => p.id === id)?.folders ?? NONE;
}

// ── Opening ──

/** Where to put the cursor in a file that is opening. The editor takes it from here, with the keyboard unless it is `quiet`. */
export const useReveal = create<{ key: string | null; line: number; column: number; quiet: boolean }>(() => ({ key: null, line: 1, column: 1, quiet: false }));

/**
 * Opens a file in a tab. Without `keep` it is only being looked at, so the next file looked
 * at takes its tab, until it is changed or its tab is double-clicked.
 */
export function openFile({ root, path, line, column = 1 }: FilePlace, { keep = true, mode = "tab" }: { keep?: boolean; mode?: OpenMode } = {}) {
  if (line) useReveal.setState({ key: fileKey(root, path), line, column, quiet: false });
  const { panels, focused, open } = usePanels.getState();
  const content: FileContent = { kind: "file", root, path };
  const existing = panels.find((p) => p.content.kind === "file" && p.content.root === root && p.content.path === path);
  if (existing) return open(keep ? content : existing.content, { mode: "tab" });
  if (!keep) content.preview = true;
  if (mode !== "tab") return open(content, { mode });
  const source = panels.find((p) => p.key === focused);
  const looking = panels.find((p) => p.pane === source?.pane && p.content.kind === "file" && p.content.preview);
  if (looking) open(content, { mode: "here", from: looking.key });
  else open(content, { mode: source && ["start", "code"].includes(source.content.kind) ? "here" : "tab" });
}

/** Keeps a file's tab from being taken by the next one looked at. */
export function keepTab(key: string) {
  for (const panel of usePanels.getState().panels)
    if (panel.content.kind === "file" && panel.content.preview && fileKey(panel.content.root, panel.content.path) === key)
      usePanels.getState().replace(panel.key, { kind: "file", root: panel.content.root, path: panel.content.path });
}

// ── Changes not saved yet ──

/** The files with changes that aren't saved, by fileKey. */
export const useUnsaved = create<{ keys: Record<string, true> }>(() => ({ keys: {} }));
export function setUnsaved(key: string, unsaved: boolean) {
  const { keys } = useUnsaved.getState();
  if (Boolean(keys[key]) === unsaved) return;
  const { [key]: _, ...rest } = keys;
  useUnsaved.setState({ keys: unsaved ? { ...rest, [key]: true } : rest });
}

/** What is selected in each open file, for the chat to tell the agent. */
export type CodeSelection = { from: number; to: number; text: string };
export const useCodeSelections = create<{ byFile: Record<string, CodeSelection | null> }>(() => ({ byFile: {} }));

let loaded = false;
const buffers = async () => {
  const found = await import("@/components/code/buffers");
  loaded = true;
  return found;
};

export const saveFile = async (root: string, path: string) => (await buffers()).save(root, path);

/** ⌘S: saves the file in the focused tab. False when that tab isn't a file. */
export function saveFocused(): boolean {
  const { panels, focused } = usePanels.getState();
  const content = panels.find((p) => p.key === focused)?.content;
  if (content?.kind !== "file") return false;
  void saveFile(content.root, content.path).catch((failure) => toast(messageOf(failure)));
  return true;
}

const messageOf = (failure: unknown) => (failure instanceof Error ? failure.message : String(failure));
const unsavedIn = (content: PanelContent) => content.kind === "file" && Boolean(useUnsaved.getState().keys[fileKey(content.root, content.path)]);

/** Tabs waiting for an answer about their changes, asked about one at a time. */
let waiting: Panel[] = [];
function askNext() {
  const panel = waiting[0];
  if (!panel || panel.content.kind !== "file") return;
  const { root, path } = panel.content;
  const close = () => usePanels.getState().close(panel.key, true);
  const next = () => {
    waiting = waiting.slice(1);
    askNext();
  };
  askConfirm({
    title: `Save the changes to ${nameOf(path)}?`,
    detail: "They are lost if you don't.",
    confirmLabel: "Save",
    run: async () => {
      if (!(await saveFile(root, path))) throw new Error("The file changed on disk. Close this to choose which version to keep.");
      close();
    },
    other: {
      label: "Don't save",
      run: async () => {
        await (await buffers()).forget(root, path);
        close();
      },
    },
    done: next,
    // Not closing this one means not closing the rest either.
    cancelled: () => (waiting = []),
  });
}

asks.unsaved = unsavedIn;
asks.toClose = (panel) => {
  if (waiting.some((p) => p.key === panel.key)) return;
  waiting = [...waiting, panel];
  if (waiting.length === 1) askNext();
};

// ── Making, moving and deleting ──

export async function createFile(root: string, path: string, folder: boolean) {
  await hostCall("files.create", { root, path, folder });
  useOpenFolders.getState().set([...foldersAbove(path), ...(folder ? [path] : [])].map((f) => fileKey(root, f)), true);
  if (!folder) openFile({ root, path });
}

/** Renames or moves a file or folder. Open tabs, and what isn't saved in them, go with it. */
export async function moveFile(root: string, from: string, to: string) {
  if (from === to) return;
  await hostCall("files.move", { root, from, to });
  await (await buffers()).moved(root, from, to);
  const { panels, replace } = usePanels.getState();
  for (const { key, content } of panels) {
    if (content.kind !== "file" || content.root !== root) continue;
    const path = movedPath(content.path, from, to);
    if (path) replace(key, { ...content, path });
  }
  const { open, set } = useOpenFolders.getState();
  const moving = open.map(fromKey).flatMap((f) => {
    const path = f.root === root ? movedPath(f.path, from, to) : null;
    return path ? [{ was: fileKey(root, f.path), now: fileKey(root, path) }] : [];
  });
  set(moving.map((m) => m.was), false);
  set(moving.map((m) => m.now), true);
}

/** Puts a file or folder in the Trash once the person agrees, and closes its tabs. */
export function deleteFile(root: string, path: string, folder: boolean) {
  const inside = (p: string) => movedPath(p, path, path) !== null;
  const unsaved = Object.keys(useUnsaved.getState().keys).map(fromKey).some((f) => f.root === root && inside(f.path));
  askConfirm({
    title: `Move ${nameOf(path)} to the Trash?`,
    detail: `${folder ? "Everything in the folder goes with it. " : ""}${unsaved ? "Changes that aren't saved are lost. " : ""}You can put it back from the Trash.`,
    confirmLabel: "Move to Trash",
    run: async () => {
      await invoke("trash", { root, path });
      const { forget } = await buffers();
      for (const key of Object.keys(useUnsaved.getState().keys)) {
        const file = fromKey(key);
        if (file.root === root && inside(file.path)) await forget(file.root, file.path);
      }
      for (const { key, content } of usePanels.getState().panels)
        if (content.kind === "file" && content.root === root && inside(content.path)) usePanels.getState().close(key, true);
    },
  });
}

// ── Keeping up with changes made elsewhere ──

/** Git is asked at most this often while files keep changing, as during a build. */
const MARKS_MS = 800;
const marksDue = new Map<string, ReturnType<typeof setTimeout>>();

function applyChange(client: QueryClient, { root, paths, git }: FilesChanged) {
  if (!paths) void client.invalidateQueries({ queryKey: ["files", "list", root] });
  else
    for (const folder of new Set(paths.flatMap((path) => [parentOf(path), path])))
      void client.invalidateQueries({ queryKey: listKey(root, folder), exact: true });
  if (!paths) void client.invalidateQueries({ queryKey: ["files", "open", root] });
  else for (const path of paths) void client.invalidateQueries({ queryKey: openKey(root, path), exact: true });
  if (git) void client.invalidateQueries({ queryKey: ["files", "committed", root] });
  if ((git || !paths || paths.some((path) => !/(^|\/)node_modules\//.test(path))) && !marksDue.has(root))
    marksDue.set(
      root,
      setTimeout(() => {
        marksDue.delete(root);
        void client.invalidateQueries({ queryKey: marksKey(root) });
      }, MARKS_MS),
    );
  if (loaded) void buffers().then(({ refresh }) => refresh(root, paths));
}

/** Applies a host event about files. True when it was one. */
export function handleFilesEvent(client: QueryClient, method: string | undefined, params: unknown): boolean {
  if (method !== "files.changed") return false;
  const parsed = FilesChangedMessage.safeParse(params);
  if (parsed.success) applyChange(client, parsed.data);
  return true;
}

/** Follows the project's folders while its files are on screen. Mounted once, at the root. */
export function useFileWatch(client: QueryClient) {
  const folders = useProjectFolders();
  // The files are beside the code while that is the mode.
  const listed = useBench((s) => (s.modes ? s.at === "code" : s.list === "code"));
  const wanted = usePanels((s) => (s.bench && listed) || s.area === "code" || s.panels.some((p) => p.content.kind === "file" || p.content.kind === "code"));
  const roots = wanted ? folders : NONE;
  useEffect(() => {
    void hostCall("files.watch", { roots }).catch(() => {});
    // Whatever changed while nobody was watching.
    const look = () => roots.forEach((root) => applyChange(client, { root, paths: null, git: true }));
    look();
    window.addEventListener("focus", look);
    return () => window.removeEventListener("focus", look);
  }, [client, roots]);
  useEffect(() => {
    // Typed before FlowADE was last closed, and still not saved.
    void draftKeys()
      .then((keys) => keys.forEach((key) => setUnsaved(key, true)))
      .catch(() => {});
  }, []);
}

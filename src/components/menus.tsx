// The entries of each kind of item's menu. Each hook
// returns a builder that ItemMenu and MoreButton call when the menu opens.
import {
  ArchiveRestore,
  Check,
  CheckCheck,
  CircleCheckBig,
  Code,
  Component,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Folder,
  FolderInput,
  FolderOpen,
  FolderPlus,
  FoldVertical,
  Frame,
  GitFork,
  History,
  MessageSquare,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Square,
  SquareTerminal,
  Trash2,
} from "lucide-react";
import { AgentIcon } from "@/components/agent-icon";
import { create } from "zustand";
import {
  canCompact,
  canFinish,
  canName,
  elsewhereApp,
  PERSONAL_PROJECT,
  type Canvas,
  type CanvasFrame,
  type Document,
  type InboxItem,
  type Note,
  type Project,
  type Thread,
} from "@shared/protocol";
import { useCompact } from "@/components/agents/context-meter";
import type { MenuEntry } from "@/components/item-menu";
import { useRemoveProject } from "@/components/project-pick";
import { openFile } from "@/lib/files";
import { askConfirm, editProject, toast } from "@/components/overlays";
import { useArrange, useDeleteCanvas, useDesignFolderActions, useDesignFolders, useRestoreCanvas } from "@/lib/designs";
import { hostCall } from "@/lib/host";
import { folderRows, useClosedFolders, useCreateFolder, useFolders, type AnyFolder } from "@/lib/folders";
import { useDeleteNote, useSetNote } from "@/lib/notes";
import {
  sameContent,
  usePanels,
  type PanelContent,
} from "@/lib/panels";
import { useApp } from "@/lib/store";
import {
  useDeleteThread,
  useFinishThread,
  useRenameThread,
  useSuggestName,
  useThreads,
} from "@/lib/threads";

/** The thread whose name is being edited in place. */
export const useRenaming = create<{
  key: string | null;
  set: (key: string | null) => void;
}>((set) => ({
  key: null,
  set: (key) => set({ key }),
}));

const mac = typeof navigator !== "undefined" && /Mac/.test(navigator.userAgent);
const REVEAL = mac ? "Reveal in Finder" : "Show in folder";

/** Closes every tab showing something that was just deleted. */
function closeShowing(content: PanelContent) {
  const panels = usePanels.getState();
  for (const panel of panels.panels.filter((p) =>
    sameContent(p.content, content),
  ))
    panels.close(panel.key);
}

async function copy(text: string, what: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast(`Copied ${what}`);
  } catch {
    toast(`Couldn't copy ${what}`);
  }
}

function openIn(path: string, where: "finder" | "terminal") {
  hostCall("system.open", { path, in: where }).catch((failure: unknown) =>
    toast(failure instanceof Error ? failure.message : String(failure)),
  );
}

const quote = (path: string) => `'${path.replace(/'/g, "'\\''")}'`;

/** The command that picks the session up in its own CLI, from the thread's folder. */
export function resumeCommand(thread: Thread): string | null {
  if (!thread.sessionId) return null;
  if (thread.providerId === "claude")
    return `cd ${quote(thread.cwd)} && claude --resume ${thread.sessionId}`;
  if (thread.providerId === "codex")
    return `cd ${quote(thread.cwd)} && codex resume ${thread.sessionId}`;
  if (thread.providerId === "antigravity")
    return `cd ${quote(thread.cwd)} && agy --conversation ${thread.sessionId}`;
  return null;
}

export function useThreadMenu() {
  const remove = useDeleteThread();
  const finish = useFinishThread();
  const compact = useCompact();
  const suggest = useSuggestName();
  const newSubThread = useApp((s) => s.newSubThread);
  const threads = useThreads().data;
  return (
    thread: Thread,
    { rename = true }: { rename?: boolean } = {},
  ): MenuEntry[] => {
    const content: PanelContent = { kind: "thread", id: thread.id };
    const resume = resumeCommand(thread);
    const subs = threads?.filter((t) => t.parentId === thread.id).length ?? 0;
    return [
      "-",
      // They go one level deep.
      !thread.parentId && { label: "New sub thread", icon: GitFork, onSelect: () => newSubThread(thread) },
      // Only rows that can show a name field offer Rename.
      rename && {
        label: "Rename",
        icon: Pencil,
        onSelect: () => useRenaming.getState().set(thread.id),
      },
      canName(thread.providerId) && {
        label: "Name with AI",
        icon: AgentIcon,
        onSelect: () => suggest.mutate({ id: thread.id, title: thread.title }),
      },
      thread.finishedAt
        ? { label: "Move out of Finished", icon: ArchiveRestore, onSelect: () => finish.mutate({ id: thread.id, finished: false }) }
        : canFinish(thread) && { label: "Finish", icon: CircleCheckBig, onSelect: () => finish.mutate({ id: thread.id, finished: true }) },
      canCompact(thread) && {
        label: "Compact context",
        icon: FoldVertical,
        onSelect: () => compact.mutate({ id: thread.id }),
      },
      (thread.status === "running" || thread.attention?.kind === "trust") && {
        label: "Stop",
        icon: Square,
        onSelect: () => void hostCall("threads.stop", { id: thread.id }),
      },
      resume && {
        label: "Copy resume command",
        icon: SquareTerminal,
        onSelect: () => void copy(resume, "resume command"),
      },
      {
        label: REVEAL,
        icon: FolderOpen,
        onSelect: () => openIn(thread.cwd, "finder"),
      },
      "-",
      {
        label: "Delete thread",
        icon: Trash2,
        danger: true,
        onSelect: () =>
          askConfirm({
            title: `Delete “${thread.title}”?`,
            detail: (thread.importedAt
              ? `The thread and its transcript are deleted. The original ${elsewhereApp(thread.providerId)} session stays, and Import offers it again.`
              : `The thread and its transcript are deleted.${thread.worktree ? " Its worktree folder and branch stay on disk." : ""}`) +
              (subs ? ` Its ${subs === 1 ? "sub thread stays, as a thread of its own" : `${subs} sub threads stay, as threads of their own`}. What its agent set to work there is stopped.` : ""),
            confirmLabel: "Delete thread",
            run: async () => {
              await remove.mutateAsync(thread.id);
              closeShowing(content);
            },
          }),
      },
    ];
  };
}

/** Makes a folder. Resolves to its id. */
function useNewFolder() {
  const make = useCreateFolder();
  return async (projectId: string, parentId: string | null = null) => {
    const folder = await make.mutateAsync({ projectId, name: "New folder", parentId });
    if (parentId) useClosedFolders.getState().setOpen(parentId, true);
    return folder.id;
  };
}

/** The folders something can move to, under "No folder". `skip` leaves out the ones it can't. */
function destinations(
  folders: AnyFolder[],
  projectId: string | null,
  /** Undefined when they aren't all in the same one. */
  current: string | null | undefined,
  move: (folderId: string | null) => void,
  skip?: Set<string>,
  Loose = FileText,
): MenuEntry[] {
  return [
    { label: "No folder", icon: Loose, checked: current === null, onSelect: () => move(null) },
    "-",
    ...folderRows(folders, projectId)
      .filter(({ folder }) => !skip?.has(folder.id))
      .map(({ folder, depth }) => ({
        key: folder.id,
        indent: depth,
        label: folder.name,
        icon: Folder,
        checked: folder.id === current,
        onSelect: () => move(folder.id),
      })),
  ];
}

/** Of a document, in the version that is on the screen or else its newest. */
export function useDocumentMenu() {
  const threads = useThreads().data;
  const openThread = useApp((s) => s.openThread);
  const failed = (failure: unknown) => toast(failure instanceof Error ? failure.message : String(failure));
  const read = async ({ id }: Document, version: number) => {
    const text = await hostCall("documents.get", { id, version });
    if (!text) throw new Error("This artifact isn't there any more.");
    return text.body;
  };
  return (document: Document, version = document.version): MenuEntry[] => {
    const html = document.format === "html";
    const thread = threads?.find((one) => one.id === document.threadId);
    return [
      { label: html ? "Copy its HTML" : "Copy as Markdown", icon: Copy, onSelect: () => void read(document, version).then((body) => copy(body, html ? "as HTML" : "as Markdown")).catch(failed) },
      { label: "Save as a file…", icon: Download, onSelect: () => void read(document, version).then((body) => saveAs(`${document.title.replace(/[\\/:*?"<>|]+/g, "-")}.${html ? "html" : "md"}`, body, html ? "text/html" : "text/markdown")).catch(failed) },
      thread && { label: "Go to its thread", icon: MessageSquare, onSelect: () => openThread(thread.id) },
      "-",
      {
        label: "Delete artifact",
        icon: Trash2,
        danger: true,
        onSelect: () =>
          void hostCall("documents.delete", { id: document.id })
            .then(() => toast(`Deleted “${document.title}”`, { label: "Undo", run: () => void hostCall("documents.undelete", { id: document.id }).catch(failed) }))
            .catch(failed),
      },
    ];
  };
}

/** Asks where to save a file, and saves it there. */
function saveAs(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function useNoteMenu() {
  const set = useSetNote();
  const folders = useFolders();
  const newFolder = useNewFolder();
  const remove = useDeleteNote();
  return (note: Note): MenuEntry[] => {
    const content: PanelContent = { kind: "note", id: note.id };
    const title = note.title || "Untitled";
    return [
      "-",
      {
        label: note.pinnedAt ? "Unpin" : "Pin",
        icon: note.pinnedAt ? PinOff : Pin,
        onSelect: () => set.mutate({ id: note.id, pinned: !note.pinnedAt }),
      },
      {
        label: "Move to folder",
        icon: FolderInput,
        items: [
          ...destinations(folders.data ?? [], note.projectId, note.folderId, (folderId) => set.mutate({ id: note.id, folderId })),
          "-",
          {
            label: "New folder…",
            icon: FolderPlus,
            onSelect: () =>
              void newFolder(note.projectId ?? PERSONAL_PROJECT).then((folderId) => set.mutate({ id: note.id, folderId })),
          },
        ],
      },
      {
        label: "Copy as Markdown",
        icon: Copy,
        onSelect: () =>
          void copy(
            note.title ? `# ${note.title}\n\n${note.body}` : note.body,
            "as Markdown",
          ),
      },
      {
        label: "Version history",
        icon: History,
        onSelect: () => {
          usePanels.getState().open(content);
          useApp.setState({ noteDetails: true });
        },
      },
      "-",
      {
        label: "Delete note",
        icon: Trash2,
        danger: true,
        // A deleted note keeps its history, so this asks nothing and offers Undo instead.
        onSelect: () =>
          void remove.mutateAsync(note.id).then(() => {
            closeShowing(content);
            toast(`Deleted “${title}”`, {
              label: "Undo",
              run: () => void hostCall("notes.undelete", { id: note.id }),
            });
          }),
      },
    ];
  };
}

/** The menu of a folder's styles. */
export const stylesMenu = (root: string): MenuEntry[] => {
  return [
    "-",
    { label: REVEAL, icon: FolderOpen, onSelect: () => openIn(`${root}/design`, "finder") },
  ];
};

/** Makes a folder for designs. Resolves to its id. */
function useNewDesignFolder() {
  const { create } = useDesignFolderActions();
  return async (projectId: string, root: string, parentId: string | null = null) => {
    const folder = await create.mutateAsync({ projectId, root, name: "New folder", parentId });
    if (parentId) useClosedFolders.getState().setOpen(parentId, true);
    return folder.id;
  };
}

/** A canvas's folders, as the menus list them. */
const canvasFolders = (canvas: Canvas) => canvas.folders.map((f) => ({ ...f, projectId: canvas.projectId }));

/** For one of the components, or a page of a design. */
export function useFrameMenu() {
  const arrange = useArrange();
  return (canvas: Canvas, frame: CanvasFrame): MenuEntry[] => {
    const inside = canvas.folders.some((f) => f.id === frame.folderId) ? frame.folderId! : null;
    return [
      "-",
      {
        label: "Move to folder",
        icon: FolderInput,
        items: [
          ...destinations(canvasFolders(canvas), canvas.projectId, inside, (to) => arrange.mutate({ id: canvas.id, put: { [frame.id]: to } }), undefined, canvas.kind === "components" ? Component : Frame),
          "-",
          {
            label: "New folder…",
            icon: FolderPlus,
            onSelect: () => {
              const id = crypto.randomUUID().slice(0, 8);
              void arrange
                .mutateAsync({ id: canvas.id, add: [{ id, name: "New folder", parentId: inside }], put: { [frame.id]: id } })
                .catch(() => {});
            },
          },
        ],
      },
      { label: "View code", icon: Code, onSelect: () => openFile({ root: canvas.root, path: `design/${canvas.slug}/${frame.file}` }) },
      { label: REVEAL, icon: FolderOpen, onSelect: () => openIn(`${canvas.folder}/${frame.file}`, "finder") },
    ];
  };
}

export function useCanvasMenu() {
  const folders = useDesignFolders();
  const newFolder = useNewDesignFolder();
  const { move } = useDesignFolderActions();
  const remove = useDeleteCanvas();
  const restore = useRestoreCanvas();
  return (canvas: Canvas): MenuEntry[] => {
    const content: PanelContent = { kind: "canvas", id: canvas.id };
    return [
      "-",
      canvas.kind === "pages" && {
        label: "Move to folder",
        icon: FolderInput,
        items: [
          ...destinations(
            (folders.data ?? []).filter((f) => f.root === canvas.root),
            canvas.projectId,
            canvas.folderId,
            (folderId) => move.mutate({ id: canvas.id, folderId }),
            undefined,
            Frame,
          ),
          "-",
          {
            label: "New folder…",
            icon: FolderPlus,
            onSelect: () =>
              void newFolder(canvas.projectId, canvas.root)
                .then((folderId) => move.mutate({ id: canvas.id, folderId }))
                .catch(() => {}),
          },
        ],
      },
      { label: REVEAL, icon: FolderOpen, onSelect: () => openIn(canvas.folder, "finder") },
      // Every design uses the components, so they stay.
      ...(canvas.kind === "components" ? [] : ["-" as const, {
        label: "Delete design",
        icon: Trash2,
        danger: true,
        // Its code is kept, so this asks nothing and offers Undo instead.
        onSelect: () =>
          void remove
            .mutateAsync(canvas.id)
            .then(() => {
              closeShowing(content);
              toast(`Deleted “${canvas.name}”`, {
                label: "Undo",
                run: () => restore.mutate(canvas.id, { onError: (failure) => toast(failure.message) }),
              });
            })
            .catch((failure: Error) => toast(failure.message)),
      }]),
    ];
  };
}

export function useInboxMenu() {
  return (item: InboxItem): MenuEntry[] => {
    const thread =
      item.source.kind === "thread" && item.source.id ? item.source.id : null;
    const content: PanelContent = thread
      ? { kind: "thread", id: thread }
      : { kind: "inbox" };
    return [
      {
        label: thread ? "Open thread" : "Open Inbox",
        icon: ExternalLink,
        onSelect: () => usePanels.getState().open(content),
      },
      "-",
      !item.readAt && {
        label: "Mark as read",
        icon: Check,
        onSelect: () => void hostCall("inbox.read", { ids: [item.id] }),
      },
      {
        label: "Mark all as read",
        icon: CheckCheck,
        onSelect: () => void hostCall("inbox.read", {}),
      },
    ];
  };
}

export function useProjectMenu() {
  const remove = useRemoveProject();
  const newThread = useApp((s) => s.newThread);
  return (project: Project, threads: number): MenuEntry[] => {
    const personal = project.id === PERSONAL_PROJECT;
    const folder = project.folders[0];
    return [
      {
        label: "New thread",
        icon: Plus,
        onSelect: () => newThread(project.id),
      },
      !personal && {
        label: "Edit project",
        icon: Pencil,
        onSelect: () => editProject(project),
      },
      folder && {
        label: REVEAL,
        icon: FolderOpen,
        onSelect: () => openIn(folder, "finder"),
      },
      folder && {
        label: "Open in Terminal",
        icon: SquareTerminal,
        onSelect: () => openIn(folder, "terminal"),
      },
      folder && {
        label: "Copy path",
        icon: Copy,
        onSelect: () => void copy(folder, "path"),
      },
      "-",
      !personal && {
        label: "Delete project",
        icon: Trash2,
        danger: true,
        onSelect: () =>
          askConfirm({
            title: `Delete ${project.name}?`,
            detail: threads
              ? `${threads === 1 ? "Its thread and its transcript are" : `Its ${threads} threads and their transcripts are`} deleted too. The folders, any worktrees and the original Claude Code or Codex sessions stay on disk.`
              : "The folders stay on disk.",
            confirmLabel: "Delete project",
            run: () => remove(project.id),
          }),
      },
    ];
  };
}

/** Saves a new name for a thread or note; an empty or unchanged one is dropped. */
/** Renames a thread, or leaves its name when there is nothing new in it. */
export function useRename() {
  const thread = useRenameThread();
  return (id: string, before: string, after: string) => {
    useRenaming.getState().set(null);
    const title = after.trim();
    if (title && title !== before) thread.mutate({ id, title });
  };
}

// The entries of each kind of item's menu (design/screens/context-menus.elyx). Each hook
// returns a builder that ItemMenu and MoreButton call when the menu opens.
import {
  ArchiveRestore,
  Check,
  CheckCheck,
  CircleCheckBig,
  Code,
  Component,
  Copy,
  ExternalLink,
  FileText,
  Folder,
  FolderInput,
  FolderOpen,
  FolderPlus,
  FoldVertical,
  Frame,
  History,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Columns2,
  Square,
  SquareTerminal,
  Trash2,
  Ungroup,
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
  type DesignFolder,
  type InboxItem,
  type Note,
  type NoteFolder,
  type Project,
  type Thread,
} from "@shared/protocol";
import { useCompact } from "@/components/agents/context-meter";
import type { MenuEntry } from "@/components/item-menu";
import { useRemoveProject } from "@/components/project-pick";
import { openFile } from "@/lib/files";
import { askConfirm, editProject, newDesign, toast } from "@/components/overlays";
import { openFromList } from "@/components/sidebar-list";
import { useArrange, useDeleteCanvas, useDesignFolderActions, useDesignFolders, useRenameCanvas, useRestoreCanvas } from "@/lib/designs";
import { hostCall } from "@/lib/host";
import { folderRows, useClosedFolders, useCreateFolder, useDeleteFolder, useFolders, useSetFolder, withInside, type AnyFolder } from "@/lib/folders";
import { useCreateNote, useDeleteNote, useSetNote } from "@/lib/notes";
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
} from "@/lib/threads";

/** The row whose name is being edited in place, as "thread:<id>", "note:<id>", "folder:<id>", "canvas:<id>", "designFolder:<id>" or "canvasFolder:<canvas>/<id>". */
export const useRenaming = create<{
  key: string | null;
  set: (key: string | null) => void;
}>((set) => ({
  key: null,
  set: (key) => set({ key }),
}));

const mac = typeof navigator !== "undefined" && /Mac/.test(navigator.userAgent);
const REVEAL = mac ? "Reveal in Finder" : "Show in folder";

function openTab(content: PanelContent) {
  usePanels.getState().open(content, { mode: "tab" });
}

/** On the bench, everything has one place to open in. */
const onBench = () => usePanels.getState().bench;

function openSplit(content: PanelContent) {
  usePanels.getState().open(content, { mode: "split" });
}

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
  return (
    thread: Thread,
    { rename = true }: { rename?: boolean } = {},
  ): MenuEntry[] => {
    const content: PanelContent = { kind: "thread", id: thread.id };
    const resume = resumeCommand(thread);
    return [
      !onBench() && {
        label: "Open in split",
        icon: Columns2,
        shortcut: "⌘ click",
        onSelect: () => openSplit(content),
      },
      "-",
      // Only rows that can show a name field offer Rename.
      rename && {
        label: "Rename",
        icon: Pencil,
        onSelect: () => useRenaming.getState().set(`thread:${thread.id}`),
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
      thread.status === "running" && {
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
            detail: thread.importedAt
              ? `The thread and its transcript are deleted. The original ${elsewhereApp(thread.providerId)} session stays, and Import offers it again.`
              : `The thread and its transcript are deleted.${thread.worktree ? " Its worktree folder and branch stay on disk." : ""}`,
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

/** Makes a folder and starts naming it. Resolves to its id. */
export function useNewFolder() {
  const make = useCreateFolder();
  return async (projectId: string, parentId: string | null = null) => {
    const folder = await make.mutateAsync({ projectId, name: "New folder", parentId });
    if (parentId) useClosedFolders.getState().setOpen(parentId, true);
    useRenaming.getState().set(`folder:${folder.id}`);
    return folder.id;
  };
}

/** The folders something can move to, under "No folder". `skip` leaves out the ones it can't. */
export function destinations(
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

export function useFolderMenu() {
  const folders = useFolders();
  const newFolder = useNewFolder();
  const newNote = useCreateNote();
  const set = useSetFolder();
  const remove = useDeleteFolder();
  return (folder: NoteFolder): MenuEntry[] => [
    {
      label: "New note here",
      icon: Plus,
      onSelect: () => {
        useClosedFolders.getState().setOpen(folder.id, true);
        void newNote
          .mutateAsync({ projectId: folder.projectId, title: "", folderId: folder.id })
          .then((note) => openFromList({ kind: "note", id: note.id }));
      },
    },
    { label: "New folder inside", icon: FolderPlus, onSelect: () => void newFolder(folder.projectId, folder.id) },
    "-",
    { label: "Rename", icon: Pencil, onSelect: () => useRenaming.getState().set(`folder:${folder.id}`) },
    {
      label: "Move to folder",
      icon: FolderInput,
      items: destinations(
        folders.data ?? [],
        folder.projectId,
        folder.parentId,
        (parentId) => set.mutate({ id: folder.id, parentId }),
        withInside(folders.data ?? [], folder.id),
      ),
    },
    "-",
    {
      label: "Delete folder",
      icon: Trash2,
      danger: true,
      onSelect: () =>
        askConfirm({
          title: `Delete the folder “${folder.name}”?`,
          detail: "Only the folder is deleted. The notes and folders in it move up to where it was.",
          confirmLabel: "Delete folder",
          run: async () => {
            await remove.mutateAsync(folder.id);
          },
        }),
    },
  ];
}

export function useNoteMenu() {
  const set = useSetNote();
  const folders = useFolders();
  const newFolder = useNewFolder();
  const remove = useDeleteNote();
  return (
    note: Note,
    { rename = true }: { rename?: boolean } = {},
  ): MenuEntry[] => {
    const content: PanelContent = { kind: "note", id: note.id };
    const title = note.title || "Untitled";
    return [
      !onBench() && {
        label: "Open in new tab",
        icon: Plus,
        onSelect: () => openTab(content),
      },
      !onBench() && {
        label: "Open in split",
        icon: Columns2,
        shortcut: "⌘ click",
        onSelect: () => openSplit(content),
      },
      "-",
      rename && {
        label: "Rename",
        icon: Pencil,
        onSelect: () => useRenaming.getState().set(`note:${note.id}`),
      },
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
          openFromList(content);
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
  const content: PanelContent = { kind: "styles", root };
  return [
    !onBench() && { label: "Open in new tab", icon: Plus, onSelect: () => openTab(content) },
    !onBench() && { label: "Open in split", icon: Columns2, shortcut: "⌘ click", onSelect: () => openSplit(content) },
    "-",
    { label: REVEAL, icon: FolderOpen, onSelect: () => openIn(`${root}/design`, "finder") },
  ];
};

/** Makes a folder for designs and opens its name for editing. */
export function useNewDesignFolder() {
  const { create } = useDesignFolderActions();
  return async (projectId: string, root: string, parentId: string | null = null) => {
    const folder = await create.mutateAsync({ projectId, root, name: "New folder", parentId });
    if (parentId) useClosedFolders.getState().setOpen(parentId, true);
    useRenaming.getState().set(`designFolder:${folder.id}`);
    return folder.id;
  };
}

export function useDesignFolderMenu() {
  const folders = useDesignFolders();
  const newFolder = useNewDesignFolder();
  const { set, remove } = useDesignFolderActions();
  return (folder: DesignFolder): MenuEntry[] => {
    const near = (folders.data ?? []).filter((f) => f.root === folder.root);
    return [
      { label: "New design here", icon: Plus, onSelect: () => newDesign(folder.projectId, folder) },
      { label: "New folder inside", icon: FolderPlus, onSelect: () => void newFolder(folder.projectId, folder.root, folder.id).catch(() => {}) },
      "-",
      { label: "Rename", icon: Pencil, onSelect: () => useRenaming.getState().set(`designFolder:${folder.id}`) },
      {
        label: "Move to folder",
        icon: FolderInput,
        items: destinations(near, folder.projectId, folder.parentId, (parentId) => set.mutate({ id: folder.id, parentId }), withInside(near, folder.id), Frame),
      },
      "-",
      {
        label: "Delete folder",
        icon: Trash2,
        danger: true,
        onSelect: () =>
          askConfirm({
            title: `Delete the folder “${folder.name}”?`,
            detail: "Only the folder is deleted. The designs and folders in it move up to where it was.",
            confirmLabel: "Delete folder",
            run: async () => {
              await remove.mutateAsync(folder.id);
            },
          }),
      },
    ];
  };
}

/** A canvas's folders, as the menus list them. */
const canvasFolders = (canvas: Canvas) => canvas.folders.map((f) => ({ ...f, projectId: canvas.projectId }));

/** For one of the components, or a page of a design. */
export function useFrameMenu() {
  const arrange = useArrange();
  return (canvas: Canvas, frame: CanvasFrame): MenuEntry[] => {
    const content: PanelContent = { kind: "canvas", id: canvas.id, component: frame.id };
    const alone = canvas.kind === "components" && !onBench();
    const inside = canvas.folders.some((f) => f.id === frame.folderId) ? frame.folderId! : null;
    return [
      alone && { label: "Open in new tab", icon: Plus, onSelect: () => openTab(content) },
      alone && { label: "Open in split", icon: Columns2, shortcut: "⌘ click", onSelect: () => openSplit(content) },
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
                .then(() => useRenaming.getState().set(`canvasFolder:${canvas.id}/${id}`))
                .catch(() => {});
            },
          },
        ],
      },
      { label: "View code", icon: Code, onSelect: () => openFile({ root: canvas.root, path: `design/${canvas.slug}/${frame.file}` }, { mode: "beside" }) },
      { label: REVEAL, icon: FolderOpen, onSelect: () => openIn(`${canvas.folder}/${frame.file}`, "finder") },
    ];
  };
}

/** For a folder of components, or of a design's pages. */
export function useCanvasFolderMenu() {
  const arrange = useArrange();
  return (canvas: Canvas, folder: Canvas["folders"][number]): MenuEntry[] => {
    const { id, name, parentId } = folder;
    return [
      {
        label: "New folder inside",
        icon: FolderPlus,
        onSelect: () => {
          const made = crypto.randomUUID().slice(0, 8);
          void arrange
            .mutateAsync({ id: canvas.id, add: [{ id: made, name: "New folder", parentId: id }] })
            .then(() => {
              useClosedFolders.getState().setOpen(`opened:${canvas.id}/${id}`, false);
              useRenaming.getState().set(`canvasFolder:${canvas.id}/${made}`);
            })
            .catch(() => {});
        },
      },
      "-",
      { label: "Rename", icon: Pencil, onSelect: () => useRenaming.getState().set(`canvasFolder:${canvas.id}/${id}`) },
      {
        label: "Move to folder",
        icon: FolderInput,
        items: destinations(canvasFolders(canvas), canvas.projectId, parentId, (to) => arrange.mutate({ id: canvas.id, set: [{ id, parentId: to }] }), withInside(canvasFolders(canvas), id), Component),
      },
      "-",
      {
        // Nothing is deleted, so this asks nothing and offers Undo instead.
        label: "Ungroup",
        icon: Ungroup,
        onSelect: () =>
          void arrange
            .mutateAsync({ id: canvas.id, remove: [id] })
            .then(() =>
              toast(`Ungrouped “${name}”`, {
                label: "Undo",
                run: () =>
                  arrange.mutate({
                    id: canvas.id,
                    add: [{ id, name, parentId }],
                    set: canvas.folders.filter((f) => f.parentId === id).map((f) => ({ id: f.id, parentId: id })),
                    put: Object.fromEntries(canvas.frames.filter((f) => f.folderId === id).map((f) => [f.id, id])),
                  }),
              }),
            )
            .catch(() => {}),
      },
    ];
  };
}

export function useCanvasMenu() {
  const folders = useDesignFolders();
  const newFolder = useNewDesignFolder();
  const { move } = useDesignFolderActions();
  const remove = useDeleteCanvas();
  const restore = useRestoreCanvas();
  return (canvas: Canvas, { rename = true }: { rename?: boolean } = {}): MenuEntry[] => {
    const content: PanelContent = { kind: "canvas", id: canvas.id };
    return [
      !onBench() && { label: "Open in new tab", icon: Plus, onSelect: () => openTab(content) },
      !onBench() && { label: "Open in split", icon: Columns2, shortcut: "⌘ click", onSelect: () => openSplit(content) },
      "-",
      rename && canvas.kind === "pages" && { label: "Rename", icon: Pencil, onSelect: () => useRenaming.getState().set(`canvas:${canvas.id}`) },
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
        onSelect: () => openFromList(content),
      },
      thread && !onBench() && {
        label: "Open in split",
        icon: Columns2,
        shortcut: "⌘ click",
        onSelect: () => openSplit(content),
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
export function useRename() {
  const thread = useRenameThread();
  const note = useSetNote();
  const folder = useSetFolder();
  const canvas = useRenameCanvas();
  const designFolder = useDesignFolderActions().set;
  const arrange = useArrange();
  return (key: string, before: string, after: string) => {
    useRenaming.getState().set(null);
    const title = after.trim();
    if (!title || title === before) return;
    const [kind, id] = key.split(":") as ["thread" | "note" | "folder" | "canvas" | "designFolder" | "canvasFolder", string];
    if (kind === "thread") thread.mutate({ id, title });
    else if (kind === "folder") folder.mutate({ id, name: title });
    else if (kind === "designFolder") designFolder.mutate({ id, name: title });
    else if (kind === "canvasFolder") {
      const at = id.lastIndexOf("/");
      arrange.mutate({ id: id.slice(0, at), set: [{ id: id.slice(at + 1), name: title }] });
    } else if (kind === "canvas") canvas.mutate({ id, name: title });
    else note.mutate({ id, title });
  };
}

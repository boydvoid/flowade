// Notes, from design/screens/notes-editor.elyx: the list of notes, the open note, and
// its details (project, artifacts, linked threads and history).
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronRight,
  CloudOff,
  Code2,
  FileText,
  Folder,
  MoreHorizontal,
  PanelRight,
  PenLine,
  Pin,
  PinOff,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { wordCount } from "@shared/note-schema";
import { isBuilt, PERSONAL_PROJECT, type Note, type Project } from "@shared/protocol";
import { StatusMark } from "@/components/agents/parts";
import { shortName, useRunnableProviders } from "@/components/agents/composer";
import { Menu, type MenuEntry } from "@/components/menu";
import { Button, ConfirmSheet, EmptyState } from "@/components/ui";
import {
  authorName,
  preview,
  useArtifacts,
  useCreateNote,
  useDeleteNote,
  useNoteHistory,
  useNoteLinks,
  useNotes,
  useRestoreNote,
  useSetNote,
} from "@/lib/notes";
import { folderLabel, folderRows, useFolders } from "@/lib/folders";
import { useApp } from "@/lib/store";
import { useOnlyProject, usePanelKey, usePanels, useOpenIds, useProjectId } from "@/lib/panels";
import { ago, projectColor, useProjects, useThreads } from "@/lib/threads";
import { ItemMenu } from "@/components/item-menu";
import { useNoteMenu } from "@/components/menus";
import { TileOf } from "@/components/project-pick";
import { NoteEditor, type SaveState } from "./editor";

/** One note, in a panel of its own. */
export function NotePanel({ id }: { id: string }) {
  const notes = useNotes();
  const noteDetails = useApp((s) => s.noteDetails);
  const open = notes.data?.find((n) => n.id === id);
  if (open) return <OpenNote note={open} details={noteDetails} />;
  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <header data-drag-region className="flex h-[44px] shrink-0 items-center border-b border-line pr-2 pl-4">
        <span className="flex-1 font-semibold">Note</span>
      </header>
      <div className="flex flex-1 items-center justify-center px-6 text-ink-3">
        {notes.isLoading ? null : "This note was deleted."}
      </div>
    </div>
  );
}

const sorted = (notes: Note[]) =>
  [...notes].sort(
    (a, b) => Number(Boolean(b.pinnedAt)) - Number(Boolean(a.pinnedAt)) || b.updatedAt.localeCompare(a.updatedAt),
  );

function useNewNote() {
  const create = useCreateNote();
  const openNote = useApp((s) => s.openNote);
  const current = useProjectId();
  return {
    pending: create.isPending,
    // New notes belong to the project that was last used.
    make: async (projectId: string | null = current) => {
      const note = await create.mutateAsync({ projectId, title: "" });
      openNote(note.id);
    },
  };
}

export function NoNotes() {
  const { make, pending } = useNewNote();
  return (
    <EmptyState
      icon={FileText}
      headline="No notes yet"
      detail="Notes type like Markdown. Link threads with @, and ask an agent to build a live artifact with /."
      action={
        <Button variant="primary" disabled={pending} onClick={() => void make()}>
          New note
        </Button>
      }
    />
  );
}

// ── List ──

export function NoteList() {
  const noteMenu = useNoteMenu();
  const notes = useNotes();
  const openNote = useApp((s) => s.openNote);
  const openIds = useOpenIds("note");
  const folders = useFolders();
  const { make, pending } = useNewNote();
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(timer);
  }, []);

  const q = query.trim().toLowerCase();
  const only = useOnlyProject();
  const visible = sorted(notes.data ?? []).filter(
    (n) => (!only || (n.projectId ?? PERSONAL_PROJECT) === only) && (!q || n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q)),
  );
  const now = Date.now();
  const age = (n: Note) => now - new Date(n.updatedAt).getTime();
  const groups = [
    { label: "Pinned", notes: visible.filter((n) => n.pinnedAt) },
    { label: "Today", notes: visible.filter((n) => !n.pinnedAt && age(n) < 86_400_000) },
    { label: "This week", notes: visible.filter((n) => !n.pinnedAt && age(n) >= 86_400_000 && age(n) < 7 * 86_400_000) },
    { label: "Earlier", notes: visible.filter((n) => !n.pinnedAt && age(n) >= 7 * 86_400_000) },
  ];

  return (
    <section className="flex min-w-0 flex-1 flex-col">
      <header data-drag-region className="flex h-[44px] shrink-0 items-center gap-1 border-b border-line pr-2 pl-4">
        {searching ? (
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setQuery("");
                setSearching(false);
              }
            }}
            placeholder="Search notes"
            className="h-7 min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none select-text placeholder:text-ink-3"
          />
        ) : (
          <span data-own-name className="flex-1 font-semibold">Notes</span>
        )}
        <button
          type="button"
          title={searching ? "Stop searching" : "Search notes"}
          onClick={() => {
            setSearching(!searching);
            setQuery("");
          }}
          className="flex size-6 items-center justify-center rounded-xs text-ink-3 hover:bg-fill hover:text-ink-2"
        >
          {searching ? <X size={14} strokeWidth={1.75} /> : <Search size={14} strokeWidth={1.75} />}
        </button>
        <button
          type="button"
          title="New note"
          disabled={pending}
          onClick={() => void make()}
          className="flex size-6 items-center justify-center rounded-xs text-ink-3 hover:bg-fill hover:text-ink-2"
        >
          <PenLine size={14} strokeWidth={1.75} />
        </button>
      </header>
      <div className="flex flex-1 flex-col overflow-y-auto px-2 pb-3">
        {notes.isSuccess && visible.length === 0 &&
          (q ? (
            <p className="m-0 px-2 py-6 text-center text-[12.5px] text-ink-3">No notes match “{query}”.</p>
          ) : (
            <div className="flex flex-1 items-center justify-center">
              <NoNotes />
            </div>
          ))}
        {groups
          .filter((group) => group.notes.length)
          .map((group) => (
            <div key={group.label} className="flex flex-col pt-3">
              <div className="flex h-6 items-center px-2 text-[11px] font-medium text-ink-2">{group.label}</div>
              {group.notes.map((note) => {
                const line = preview(note);
                const folder = folderLabel(folders.data ?? [], note.folderId);
                return (
                  <ItemMenu key={note.id} entries={() => noteMenu(note, { rename: false })}>
                  <button
                    type="button"
                    onClick={(event) => openNote(note.id, { mode: event.metaKey ? "split" : "beside" })}
                    className={`flex flex-col gap-0.5 rounded-control px-2 py-1.5 text-left ${
                      openIds.includes(note.id) ? "bg-fill-strong" : "hover:bg-fill data-[state=open]:bg-fill"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span className="min-w-0 flex-1 truncate text-ink">{note.title || "Untitled"}</span>
                      {!only && <TileOf id={note.projectId} size={14} />}
                      <span className="shrink-0 text-[11.5px] text-ink-3">{ago(note.updatedAt)}</span>
                    </span>
                    <span className="flex min-w-0 items-center gap-1.5 text-[12px] text-ink-3">
                      {folder && (
                        <span className="flex max-w-[45%] shrink-0 items-center gap-1 text-ink-2">
                          <Folder size={11} strokeWidth={1.75} className="shrink-0" />
                          <span className="truncate">{folder}</span>
                        </span>
                      )}
                      <span className="truncate">{line || "Empty"}</span>
                    </span>
                  </button>
                  </ItemMenu>
                );
              })}
            </div>
          ))}
      </div>
    </section>
  );
}

// ── The open note ──

function OpenNote({ note, details }: { note: Note; details: boolean }) {
  const projects = useProjects();
  const setNote = useSetNote();
  const remove = useDeleteNote();
  const toggleNoteDetails = useApp((s) => s.toggleNoteDetails);
  const panelKey = usePanelKey();
  const closePanel = usePanels((s) => s.close);
  const [save, setSave] = useState<SaveState>("saved");
  const [deleting, setDeleting] = useState(false);
  const [focusStart, setFocusStart] = useState(0);
  const folders = useFolders();
  const folder = folderLabel(folders.data ?? [], note.folderId);
  const project = projects.data?.find((p) => p.id === note.projectId);

  return (
    <div className="flex min-w-0 flex-1">
      <div className="flex min-w-0 flex-1 flex-col">
        <header data-drag-region className="flex h-[44px] shrink-0 items-center gap-2 border-b border-line px-4">
          <div data-mode-name className="flex min-w-0 flex-1 items-center gap-2">
            <ProjectMenu project={project} projects={projects.data ?? []} onPick={(id) => setNote.mutate({ id: note.id, projectId: id })}>
              <span className="flex items-center gap-2 text-ink-2">
                {project && <span className="size-2 rounded-[2px]" style={{ background: projectColor(project.color) }} />}
                {project?.name ?? "No project"}
              </span>
            </ProjectMenu>
            <ChevronRight size={13} strokeWidth={1.75} className="shrink-0 text-ink-3" />
            {folder && (
              <>
                <FolderMenu note={note} onPick={(folderId) => setNote.mutate({ id: note.id, folderId })}>
                  <span className="max-w-[200px] truncate text-ink-2">{folder}</span>
                </FolderMenu>
                <ChevronRight size={13} strokeWidth={1.75} className="shrink-0 text-ink-3" />
              </>
            )}
            <span className="min-w-0 truncate font-medium text-ink">{note.title || "Untitled"}</span>
          </div>
          <span className="text-[11.5px] text-ink-3">
            {save === "saving" ? "Editing" : save === "offline" ? "Not saved, retrying" : "Saved"}
          </span>
          <Menu
            align="right"
            width={200}
            entries={[
              note.pinnedAt
                ? { key: "unpin", label: "Unpin", icon: PinOff, onSelect: () => setNote.mutate({ id: note.id, pinned: false }) }
                : { key: "pin", label: "Pin to the top", icon: Pin, onSelect: () => setNote.mutate({ id: note.id, pinned: true }) },
              { kind: "divider" },
              { key: "delete", label: "Delete note…", icon: Trash2, onSelect: () => setDeleting(true) },
            ]}
            trigger={({ toggle }) => (
              <button type="button" title="More" onClick={toggle} className="flex size-6 items-center justify-center rounded-xs text-ink-3 hover:bg-fill">
                <MoreHorizontal size={15} strokeWidth={1.75} />
              </button>
            )}
          />
          <button
            type="button"
            title={details ? "Hide details" : "Show details"}
            onClick={toggleNoteDetails}
            className="flex size-6 items-center justify-center rounded-xs text-ink-3 hover:bg-fill"
          >
            <PanelRight size={15} strokeWidth={1.75} />
          </button>
        </header>
        <div className="flex flex-1 items-start justify-center overflow-y-auto px-10">
          <div className="w-full max-w-[680px] pt-10 pb-24">
            <TitleField
              note={note}
              onSave={(title) => setNote.mutate({ id: note.id, title })}
              onDone={() => setFocusStart((n) => n + 1)}
            />
            <NoteEditor note={note} onSaveState={setSave} focusStart={focusStart} />
          </div>
        </div>
      </div>
      {details && <NoteDetails note={note} project={project} />}
      {deleting && (
        <ConfirmSheet
          title={`Delete “${note.title || "Untitled"}”?`}
          detail="The note and its artifacts leave the list. Its history is kept, so it can be brought back."
          confirmLabel="Delete note"
          onConfirm={async () => {
            await remove.mutateAsync(note.id);
            if (panelKey) closePanel(panelKey);
          }}
          onClose={() => setDeleting(false)}
        />
      )}
    </div>
  );
}

function ProjectMenu({
  project,
  projects,
  onPick,
  children,
}: {
  project: Project | undefined;
  projects: Project[];
  onPick: (id: string | null) => void;
  children: React.ReactNode;
}) {
  const entries: MenuEntry[] = [
    { kind: "header", label: "Project" },
    ...projects.map((p) => ({ key: p.id, label: p.name, checked: p.id === project?.id, onSelect: () => onPick(p.id) })),
  ];
  return (
    <Menu
      entries={entries}
      width={220}
      trigger={({ toggle }) => (
        <button type="button" onClick={toggle} className="flex h-6 items-center rounded-xs px-1 hover:bg-fill">
          {children}
        </button>
      )}
    />
  );
}

/** Picks the note's folder, from its project's. */
function FolderMenu({ note, onPick, children }: { note: Note; onPick: (id: string | null) => void; children: React.ReactNode }) {
  const folders = useFolders();
  const entries: MenuEntry[] = [
    { kind: "header", label: "Folder" },
    { key: "none", label: "No folder", checked: !note.folderId, onSelect: () => onPick(null) },
    ...folderRows(folders.data ?? [], note.projectId).map(({ folder }) => ({
      key: folder.id,
      label: folderLabel(folders.data ?? [], folder.id),
      checked: folder.id === note.folderId,
      onSelect: () => onPick(folder.id),
    })),
  ];
  return (
    <Menu
      entries={entries}
      width={240}
      trigger={({ toggle }) => (
        <button type="button" onClick={toggle} className="flex h-6 min-w-0 items-center rounded-xs px-1 hover:bg-fill">
          {children}
        </button>
      )}
    />
  );
}

/** The title, as the page's heading. Saved a moment after typing stops. */
function TitleField({ note, onSave, onDone }: { note: Note; onSave: (title: string) => void; onDone: () => void }) {
  const [value, setValue] = useState(note.title);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const latest = useRef({ value, saved: note.title });
  latest.current.value = value;

  // An agent renaming the note shows here unless the person is typing a title.
  useEffect(() => {
    if (document.activeElement !== field.current) setValue(note.title);
    latest.current.saved = note.title;
  }, [note.title]);
  useEffect(() => {
    if (!note.title) field.current?.focus();
    return () => {
      if (timer.current) clearTimeout(timer.current);
      if (latest.current.value.trim() !== latest.current.saved) onSave(latest.current.value.trim());
    };
    // Mount and unmount only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const el = field.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  const schedule = (next: string) => {
    setValue(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      if (next.trim() !== latest.current.saved) onSave(next.trim());
    }, 400);
  };

  return (
    <textarea
      ref={field}
      rows={1}
      value={value}
      placeholder="Untitled"
      onChange={(event) => schedule(event.target.value.replace(/\n/g, ""))}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === "ArrowDown") {
          event.preventDefault();
          onDone();
        }
      }}
      className="mb-3 block w-full resize-none overflow-hidden bg-transparent text-[26px] leading-[1.25] font-semibold tracking-[-0.015em] text-ink outline-none select-text placeholder:text-ink-3"
    />
  );
}

// ── Details ──

function NoteDetails({ note, project }: { note: Note; project: Project | undefined }) {
  const artifacts = useArtifacts(note.id);
  const links = useNoteLinks(note.id);
  const history = useNoteHistory(note.id);
  const threads = useThreads();
  const projects = useProjects();
  const setNote = useSetNote();
  const restore = useRestoreNote();
  const allFolders = useFolders();
  const { list } = useRunnableProviders();
  const openThread = useApp((s) => s.openThread);
  const words = useMemo(() => wordCount(note.body), [note.body]);
  const ready = (artifacts.data ?? []).filter(isBuilt);

  const linked = (links.data ?? [])
    .map((link) => threads.data?.find((t) => t.id === link.threadId))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  const rows: [string, React.ReactNode][] = [
    [
      "Project",
      <ProjectMenu project={project} projects={projects.data ?? []} onPick={(id) => setNote.mutate({ id: note.id, projectId: id })}>
        <span className="flex items-center gap-2 text-ink">
          {project && <span className="size-2 rounded-[2px]" style={{ background: projectColor(project.color) }} />}
          {project?.name ?? <span className="text-ink-3">None</span>}
        </span>
      </ProjectMenu>,
    ],
    [
      "Folder",
      <FolderMenu note={note} onPick={(folderId) => setNote.mutate({ id: note.id, folderId })}>
        <span className={`truncate ${note.folderId ? "text-ink" : "text-ink-3"}`}>
          {folderLabel(allFolders.data ?? [], note.folderId) ?? "None"}
        </span>
      </FolderMenu>,
    ],
    [
      "Artifacts",
      ready.length ? (
        <span className="flex min-w-0 flex-col gap-1">
          {ready.map((a) => (
            <span key={a.id} className="flex min-w-0 items-center gap-1.5">
              <Code2 size={12} strokeWidth={1.75} className="shrink-0 text-ink-3" />
              <span className="truncate">{a.title}</span>
            </span>
          ))}
        </span>
      ) : (
        <span className="text-ink-3">None</span>
      ),
    ],
    ["Words", words.toLocaleString("en-US")],
  ];

  return (
    <aside className="flex w-[272px] shrink-0 flex-col border-l border-line">
      <header data-drag-region className="flex h-[44px] shrink-0 items-center border-b border-line px-4 font-semibold">
        Details
      </header>
      <div className="flex flex-col gap-3 border-b border-line px-4 py-4">
        {rows.map(([label, value]) => (
          <div key={label} className="flex min-h-5 items-start">
            <span className="w-[82px] shrink-0 pt-px text-[12.5px] text-ink-3">{label}</span>
            <span className="-ml-1 min-w-0 text-[12.5px] text-ink">{value}</span>
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-1 border-b border-line px-4 py-4">
        <span className="pb-1 font-semibold">Linked</span>
        {linked.length === 0 && (
          <p className="m-0 text-[12.5px] leading-[1.5] text-ink-3">
            Threads that read or write this note show here. Type @ in the note to link one.
          </p>
        )}
        {linked.map((thread) => (
          <button
            key={thread.id}
            type="button"
            onClick={() => openThread(thread.id)}
            className="-mx-1.5 flex h-7 min-w-0 items-center gap-2 rounded-xs px-1.5 text-left hover:bg-fill"
          >
            <StatusMark status={thread.status} />
            <span className="min-w-0 flex-1 truncate text-[12.5px] text-ink">{thread.title}</span>
            <span className="shrink-0 text-[11.5px] text-ink-3">
              {shortName(list.find((p) => p.id === thread.providerId), thread.providerId)}
            </span>
          </button>
        ))}
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-4 py-4">
        <div className="flex items-center pb-1">
          <span className="flex-1 font-semibold">History</span>
          <span className="text-[11.5px] text-ink-3">
            {history.data?.length ?? 0} {history.data?.length === 1 ? "version" : "versions"}
          </span>
        </div>
        {history.data?.length === 0 && (
          <p className="m-0 text-[12.5px] leading-[1.5] text-ink-3">
            Earlier versions show here: yours after a pause, and the version before each agent edit.
          </p>
        )}
        {history.data?.map((version) => {
          const who = authorName(version.author);
          return (
            <div key={version.id} className="group -mx-1.5 flex min-w-0 items-start gap-2 rounded-xs px-1.5 py-1 hover:bg-fill">
              <span className="mt-px flex size-[18px] shrink-0 items-center justify-center rounded-[4px] bg-fill-strong text-[10px] font-semibold text-ink-2">
                {who === "You" ? "Y" : who.slice(0, 2).replace(/\s/, "")}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-[12.5px] text-ink">
                  {who === "You" ? "Your version" : `${who}'s version`}
                </span>
                <span className="truncate text-[11.5px] text-ink-3">
                  Replaced {ago(version.createdAt) === "now" ? "just now" : `${ago(version.createdAt)} ago`}{version.title !== note.title ? ` · “${version.title || "Untitled"}”` : ""}
                </span>
              </span>
              <button
                type="button"
                title="Restore this version"
                disabled={restore.isPending}
                onClick={() => restore.mutate({ id: note.id, versionId: version.id })}
                className="invisible flex h-6 shrink-0 items-center gap-1 rounded-xs px-1.5 text-[11.5px] text-ink-2 group-hover:visible hover:bg-fill-strong"
              >
                <RotateCcw size={11} strokeWidth={1.75} />
                Restore
              </button>
            </div>
          );
        })}
      </div>
      <div className="flex h-10 shrink-0 items-center gap-2 border-t border-line px-4 text-[12px] text-ink-3">
        <CloudOff size={12} strokeWidth={1.75} />
        On this device only, until Sync
      </div>
    </aside>
  );
}

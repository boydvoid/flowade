// Projects: a name, a color and
// the repo folders its threads may work in.
import { useEffect, useState } from "react";
import { Folder, FolderOpen, Pencil, Plus, Trash2, X } from "lucide-react";
import { openDialog } from "@/lib/native";
import { PERSONAL_PROJECT, type FoundSession, type ImportFolder, type Project, type Thread } from "@shared/protocol";
import { Button, ConfirmSheet, EmptyState, Spinner } from "@/components/ui";
import { useRemoveProject } from "@/components/project-pick";
import { useApp } from "@/lib/store";
import {
  PROJECT_COLORS,
  projectColor,
  useBranches,
  useCreateProject,
  useImportScan,
  useProjects,
  useRunImport,
  useThreads,
  useUpdateProject,
} from "@/lib/threads";

/** "~/Documents/Github/flowade" for a folder in the home directory. */
export function tildePath(path: string) {
  return path.replace(/^\/Users\/[^/]+/, "~").replace(/^\/home\/[^/]+/, "~");
}

/** "now", "5 minutes ago", "2 days ago", as the Projects list says it. */
export function agoLong(iso: string | null, now = Date.now()) {
  if (!iso) return "";
  const minutes = Math.floor(Math.max(0, now - new Date(iso).getTime()) / 60_000);
  const say = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"} ago`;
  if (minutes < 1) return "now";
  if (minutes < 60) return say(minutes, "minute");
  if (minutes < 60 * 24) return say(Math.floor(minutes / 60), "hour");
  if (minutes < 60 * 24 * 7) return say(Math.floor(minutes / (60 * 24)), "day");
  if (minutes < 60 * 24 * 60) return say(Math.floor(minutes / (60 * 24 * 7)), "week");
  return say(Math.floor(minutes / (60 * 24 * 30)), "month");
}

function threadSummary(threads: Thread[]) {
  if (threads.length === 0) return "No threads";
  const waiting = threads.filter((t) => t.status === "needsYou").length;
  const count = `${threads.length} ${threads.length === 1 ? "thread" : "threads"}`;
  return waiting ? `${count} · ${waiting} ${waiting === 1 ? "needs" : "need"} you` : count;
}

type Editing = { kind: "new" } | { kind: "edit"; project: Project } | null;

export function Projects() {
  const projects = useProjects();
  const threads = useThreads();
  const newThread = useApp((s) => s.newThread);
  const [editing, setEditing] = useState<Editing>(null);
  const list = projects.data ?? [];

  return (
    <div className="relative flex min-w-0 flex-1 flex-col">
      <header data-drag-region className="flex h-[44px] shrink-0 items-center border-b border-line pr-2 pl-4">
        <span className="flex-1 font-semibold">Projects</span>
        <Button variant="primary" icon={Plus} onClick={() => setEditing({ kind: "new" })}>
          New project
        </Button>
      </header>
      {list.length === 0 ? (
        <div className="flex flex-1 items-center justify-center px-6">
          <EmptyState
            icon={Folder}
            headline="No projects yet"
            detail="A project groups threads, notes and designs around one or more repo folders."
            action={
              <Button variant="primary" onClick={() => setEditing({ kind: "new" })}>
                New project
              </Button>
            }
          />
        </div>
      ) : (
        <div className="flex flex-1 flex-col overflow-y-auto">
          <div className="grid h-8 shrink-0 grid-cols-[minmax(160px,1.1fr)_minmax(200px,2.6fr)_minmax(150px,1fr)_120px_32px] items-center border-b border-line px-4 text-[11.5px] text-ink-3">
            <span>Name</span>
            <span>Folders</span>
            <span>Threads</span>
            <span className="text-right">Last activity</span>
            <span />
          </div>
          {list.map((project) => {
            const own = (threads.data ?? []).filter((t) => t.projectId === project.id);
            const last = own.reduce<string | null>((max, t) => (!max || t.updatedAt > max ? t.updatedAt : max), null);
            return (
              <div
                key={project.id}
                role="button"
                tabIndex={0}
                title={`New thread in ${project.name}`}
                onClick={() => newThread(project.id)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") newThread(project.id);
                }}
                className="group grid h-11 shrink-0 grid-cols-[minmax(160px,1.1fr)_minmax(200px,2.6fr)_minmax(150px,1fr)_120px_32px] items-center border-b border-line px-4 hover:bg-sunken"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="size-2 shrink-0 rounded-[2px]" style={{ background: projectColor(project.color) }} />
                  <span className="truncate text-ink">{project.name}</span>
                </span>
                <span className="flex min-w-0 items-center gap-3 font-mono text-[11.5px] text-ink-2">
                  <span className="truncate" title={project.folders[0]}>
                    {tildePath(project.folders[0] ?? "")}
                  </span>
                  {project.folders.length > 1 && (
                    <span className="shrink-0 text-ink-3">
                      +{project.folders.length - 1} {project.folders.length === 2 ? "folder" : "folders"}
                    </span>
                  )}
                </span>
                <span className={`truncate text-[12.5px] ${own.length ? "text-ink-2" : "text-ink-3"}`}>
                  {threadSummary(own)}
                </span>
                <span className="text-right text-[12.5px] text-ink-2">{agoLong(last ?? project.updatedAt)}</span>
                <button
                  type="button"
                  title={`Edit ${project.name}`}
                  onClick={(event) => {
                    event.stopPropagation();
                    setEditing({ kind: "edit", project });
                  }}
                  className="ml-auto flex size-6 items-center justify-center rounded-xs text-ink-3 opacity-0 group-hover:opacity-100 hover:bg-fill focus:opacity-100"
                >
                  <Pencil size={13} strokeWidth={1.75} />
                </button>
              </div>
            );
          })}
        </div>
      )}
      {editing && (
        <ProjectSheet
          project={editing.kind === "edit" ? editing.project : null}
          suggestedColor={Object.keys(PROJECT_COLORS)[list.length % Object.keys(PROJECT_COLORS).length]!}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function FolderRow({ path, onRemove }: { path: string; onRemove: (() => void) | null }) {
  const git = useBranches(path);
  return (
    <div className="flex h-10 items-center gap-3 border-b border-line px-3 last:border-b-0">
      <Folder size={14} strokeWidth={1.75} className="shrink-0 text-ink-3" />
      <span className="min-w-0 flex-1 truncate font-mono text-[12px] text-ink" title={path}>
        {tildePath(path)}
      </span>
      {git.data?.current && <span className="shrink-0 font-mono text-[11px] text-ink-3">{git.data.current}</span>}
      {onRemove && (
        <button
          type="button"
          title="Remove folder"
          onClick={onRemove}
          className="reach relative flex size-5 items-center justify-center rounded-xs text-ink-3 hover:bg-fill"
        >
          <X size={12} strokeWidth={1.75} />
        </button>
      )}
    </div>
  );
}

/** Found sessions that ran in one of these folders, or below them. */
function sessionsIn(folders: string[], scan: ImportFolder[] | undefined): FoundSession[] {
  const inside = (path: string) => folders.some((folder) => path === folder || path.startsWith(`${folder.replace(/\/$/, "")}/`));
  return (scan ?? []).filter((folder) => inside(folder.path)).flatMap((folder) => folder.sessions);
}

/** The New project sheet, also used to edit one. */
export function ProjectSheet({
  project,
  suggestedColor,
  initialFolders = [],
  offerImport = true,
  onSaved,
  onClose,
}: {
  project: Project | null;
  suggestedColor: string;
  /** Folders a new project starts with, such as one Import found sessions in. */
  initialFolders?: string[];
  /** Show the option to import the folders' sessions. Off where Import itself opened the sheet. */
  offerImport?: boolean;
  onSaved?: (project: Project) => void;
  onClose: () => void;
}) {
  const create = useCreateProject();
  const update = useUpdateProject();
  const runImport = useRunImport();
  const [name, setName] = useState(project?.name ?? initialFolders[0]?.split("/").filter(Boolean).pop() ?? "");
  const [color, setColor] = useState(project?.color ?? suggestedColor);
  const [folders, setFolders] = useState<string[]>(project?.folders ?? initialFolders);
  const [error, setError] = useState<string | null>(null);
  const [importSessions, setImportSessions] = useState(true);
  // Set the moment Create is pressed, so the spinner shows before any request starts.
  const [saving, setSaving] = useState<null | "saving" | "importing">(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const remove = useRemoveProject();
  const threads = useThreads();
  const personal = project?.id === PERSONAL_PROJECT;
  const asksImport = !project && offerImport;
  const scan = useImportScan(asksImport && folders.length > 0);
  const found = asksImport ? sessionsIn(folders, scan.data?.folders) : [];
  const busy = saving !== null;
  const close = () => !busy && onClose();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && !busy && !confirmDelete && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, busy, confirmDelete]);

  const addFolder = async () => {
    const path = await openDialog({ directory: true, title: "Add a repo folder" });
    if (typeof path !== "string" || folders.includes(path)) return;
    setFolders([...folders, path]);
    // A new project is named after its first folder until the person names it.
    if (!name.trim()) setName(path.split("/").filter(Boolean).pop() ?? "");
  };

  const save = async () => {
    setError(null);
    setSaving("saving");
    try {
      const saved = project
        ? await update.mutateAsync({ id: project.id, name: name.trim(), color, folders })
        : await create.mutateAsync({ name: name.trim(), color, folders });
      if (asksImport && importSessions) {
        // Pressed before the folder's sessions were found: wait for them rather than skip the import.
        const scanned = scan.data ?? (await scan.refetch({ cancelRefetch: false })).data;
        const sessions = sessionsIn(folders, scanned?.folders);
        if (sessions.length) {
          setSaving("importing");
          await runImport.mutateAsync({ sessions });
        }
      }
      onSaved?.(saved);
      setSaving(null);
      onClose();
    } catch (failure) {
      setError(String(failure instanceof Error ? failure.message : failure));
      setSaving(null);
    }
  };

  const own = project ? (threads.data ?? []).filter((t) => t.projectId === project.id).length : 0;

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-scrim p-6" onMouseDown={close}>
      <form
        onMouseDown={(event) => event.stopPropagation()}
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
        className="flex w-full max-w-[540px] flex-col overflow-hidden rounded-sheet border border-line bg-lifted shadow-sheet"
      >
        <div className="flex flex-col gap-4 p-5">
          <div className="flex flex-col gap-1">
            <h2 className="m-0 text-[15px] font-semibold text-ink">{project ? `Edit ${project.name}` : "New project"}</h2>
            <p className="m-0 text-ink-2">A project groups threads, notes and designs around one or more repo folders.</p>
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="text-[12.5px] font-medium text-ink-2">Name</span>
            <input
              autoFocus
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="h-control rounded-control border border-line-control bg-surface px-3 text-ink outline-none select-text focus:border-accent focus:ring-1 focus:ring-accent"
            />
          </label>
          <div className="flex flex-col gap-1.5">
            <span className="text-[12.5px] font-medium text-ink-2">Color</span>
            <div className="flex items-center gap-2">
              {Object.entries(PROJECT_COLORS).map(([key, value]) => (
                <button
                  key={key}
                  type="button"
                  title={key}
                  onClick={() => setColor(key)}
                  className={`reach relative flex size-[22px] items-center justify-center rounded-full ${color === key ? "ring-2 ring-offset-2 ring-offset-surface" : ""}`}
                  style={{ ["--tw-ring-color" as string]: value }}
                >
                  <span className="size-[14px] rounded-full" style={{ background: value }} />
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-[12.5px] font-medium text-ink-2">Folders</span>
            <div className="flex flex-col rounded-card border border-line">
              {folders.map((folder) => (
                <FolderRow
                  key={folder}
                  path={folder}
                  onRemove={folders.length > 1 || !project ? () => setFolders(folders.filter((f) => f !== folder)) : null}
                />
              ))}
              <button
                type="button"
                onClick={() => void addFolder()}
                className="flex h-10 items-center gap-3 px-3 text-left text-ink-2 hover:bg-fill"
              >
                {folders.length ? <Plus size={14} strokeWidth={1.75} /> : <FolderOpen size={14} strokeWidth={1.75} />}
                {folders.length ? "Add folder" : "Choose a folder"}
              </button>
            </div>
            {folders.length > 1 && (
              <span className="text-[12px] text-ink-3">New threads start in the first folder.</span>
            )}
          </div>
          {asksImport && folders.length > 0 && (
            <label className={`flex items-start gap-2.5 ${found.length ? "" : "text-ink-3"}`}>
              <input
                type="checkbox"
                checked={found.length > 0 && importSessions}
                disabled={found.length === 0}
                onChange={(event) => setImportSessions(event.target.checked)}
                className="mt-0.5 size-3.5 shrink-0 accent-[var(--accent)]"
              />
              <span className="flex flex-col gap-0.5">
                <span className={found.length ? "text-ink" : ""}>
                  {scan.isLoading
                    ? "Looking for sessions in this folder…"
                    : found.length
                      ? `Import ${folders.length > 1 ? "these folders'" : "this folder's"} ${found.length} ${found.length === 1 ? "session" : "sessions"}`
                      : "No Claude Code or Codex sessions to import here"}
                </span>
                {found.length > 0 && (
                  <span className="text-[12px] text-ink-3">Each becomes a thread that resumes the original session.</span>
                )}
              </span>
            </label>
          )}
          {error && <p className="m-0 text-[12.5px] text-bad select-text">{error}</p>}
        </div>
        <div className="flex items-center gap-2 border-t border-line bg-sunken px-5 py-3">
          {project && !personal && (
            <Button variant="ghost" className="!text-bad hover:!text-bad" disabled={busy} onClick={() => setConfirmDelete(true)}>
              <Trash2 size={14} strokeWidth={1.75} />
              Delete project
            </Button>
          )}
          <span className="flex-1" />
          <Button onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            variant="primary"
            type="submit"
            disabled={busy || !name.trim() || (folders.length === 0 && !personal)}
            aria-busy={busy}
          >
            {busy && <Spinner />}
            {saving === "importing"
              ? "Importing sessions…"
              : saving
                ? project
                  ? "Saving…"
                  : "Creating…"
                : project
                  ? "Save"
                  : "Create project"}
          </Button>
        </div>
      </form>
      {confirmDelete && project && (
        <ConfirmSheet
          title={`Delete ${project.name}?`}
          detail={
            own
              ? `${own === 1 ? "Its thread and its transcript are" : `Its ${own} threads and their transcripts are`} deleted too. The folders, any worktrees and the original Claude Code or Codex sessions stay on disk.`
              : "The folders stay on disk."
          }
          confirmLabel="Delete project"
          onConfirm={async () => {
            await remove(project.id);
            onClose();
          }}
          onClose={() => setConfirmDelete(false)}
        />
      )}
    </div>
  );
}

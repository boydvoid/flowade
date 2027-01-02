// Import threads: sessions the CLIs ran on this
// device, grouped by folder. A folder joins the project that has it. One with no project,
// including another app's folder such as Raycast's, joins the project the person picks
// and its sessions continue in that project's folder.
import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Download, Folder, Loader2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import type { FoundSession, ImportFolder, Project } from "@shared/protocol";
import { ProjectSheet, tildePath } from "@/components/projects";
import { Button, EmptyState } from "@/components/ui";
import { hostCall } from "@/lib/host";
import { useProviders } from "@/lib/providers";
import { useApp } from "@/lib/store";
import { usePanelKey, usePanels } from "@/lib/panels";
import { importKey, inboxKey, PROJECT_COLORS, projectColor, useImportScan, useProjects, useRunImport } from "@/lib/threads";
import { shortName } from "./composer";

/** A folder shows this many sessions until the person asks for the rest. */
const SHOWN = 8;

const where = navigator.userAgent.includes("Mac") ? "this Mac" : "this computer";

export function sizeLabel(bytes: number | null) {
  if (bytes === null) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`;
}

/** "Today", "Yesterday", "Dec 16", or "Dec 16, 2025" from another year. */
export function dayLabel(iso: string, now = new Date()) {
  const date = new Date(iso);
  const start = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((start(now) - start(date)) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(date.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  });
}

const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

export function ImportPage() {
  const client = useQueryClient();
  const scan = useImportScan();
  const projects = useProjects();
  const providers = useProviders();
  const run = useRunImport();
  const { closeImport } = useApp();
  const panelKey = usePanelKey();
  const [filter, setFilter] = useState("");
  // Nothing starts ticked: only what the person picks is imported.
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [creating, setCreating] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** The project picked for a folder no project has, by folder path. */
  const [targets, setTargets] = useState<Record<string, string>>({});

  // Looking here is what the Inbox row asked for.
  useEffect(() => {
    void hostCall("import.seen", {}).then(() => client.invalidateQueries({ queryKey: inboxKey }));
  }, [client]);

  useEffect(() => {
    // Escape closes Import only while its panel is the focused one.
    const onKey = (event: KeyboardEvent) =>
      event.key === "Escape" && !creating && usePanels.getState().focused === panelKey && closeImport();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeImport, creating, panelKey]);

  const folders = useMemo(() => scan.data?.folders ?? [], [scan.data]);
  const projectOf = (folder: ImportFolder) => folder.projectId ?? targets[folder.path] ?? null;
  const importable = useMemo(
    () =>
      new Map(
        folders
          .filter((f) => f.projectId ?? targets[f.path])
          .flatMap((f) => f.sessions.map((s) => [s.id, s] as const)),
      ),
    [folders, targets],
  );
  // A later scan or a folder losing its project drops picks that can't import anymore.
  useEffect(() => {
    setPicked((current) => {
      const kept = [...current].filter((id) => importable.has(id));
      return kept.length === current.size ? current : new Set(kept);
    });
  }, [importable]);

  const chosen = [...picked].map((id) => importable.get(id)!).filter(Boolean);
  const chosenProjects = new Set(
    folders.filter((f) => f.sessions.some((s) => picked.has(s.id))).map((f) => projectOf(f)),
  ).size;
  // Sessions joining a picked project, rather than the one that has their folder.
  const into = Object.fromEntries(
    folders
      .filter((f) => !f.projectId && targets[f.path])
      .flatMap((f) => f.sessions.filter((s) => picked.has(s.id)).map((s) => [s.id, targets[f.path]!])),
  );

  const query = filter.trim().toLowerCase();
  const shown = folders
    .map((folder) => ({
      ...folder,
      sessions:
        !query || folder.path.toLowerCase().includes(query)
          ? folder.sessions
          : folder.sessions.filter((s) => s.title.toLowerCase().includes(query)),
    }))
    .filter((folder) => folder.sessions.length > 0);

  const toggle = (ids: string[], on: boolean) =>
    setPicked((current) => {
      const next = new Set(current);
      for (const id of ids) {
        if (on) next.add(id);
        else next.delete(id);
      }
      return next;
    });

  const doImport = async () => {
    setError(null);
    try {
      await run.mutateAsync({ sessions: chosen, into });
      closeImport();
    } catch (failure) {
      setError(String(failure instanceof Error ? failure.message : failure));
    }
  };

  const name = (id: string) => shortName(providers.data?.providers.find((p) => p.id === id), id);
  const found = scan.data?.found.filter((f) => f.count > 0) ?? [];

  return (
    <div className="relative flex min-w-0 flex-1 flex-col">
      <header data-drag-region className="flex h-[44px] shrink-0 items-center gap-3 border-b border-line pr-2 pl-4">
        <span className="flex-1 font-semibold">Import threads</span>
        <input
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          placeholder="Filter by title or folder"
          className="h-control w-[240px] rounded-control border border-line-control bg-surface px-2.5 text-[12.5px] text-ink outline-none select-text placeholder:text-ink-3 focus:border-accent focus:ring-1 focus:ring-accent"
        />
      </header>

      {scan.isLoading ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-ink-2">
          <Loader2 size={18} strokeWidth={1.75} className="animate-spin text-ink-3" />
          Looking for Claude Code and Codex sessions on {where}…
        </div>
      ) : scan.isError ? (
        <div className="flex flex-1 items-center justify-center px-6">
          <EmptyState
            icon={Download}
            headline="Couldn't look for sessions"
            detail={String(scan.error instanceof Error ? scan.error.message : scan.error)}
            action={<Button onClick={() => void scan.refetch()}>Try again</Button>}
          />
        </div>
      ) : folders.length === 0 ? (
        <div className="flex flex-1 items-center justify-center px-6">
          <EmptyState
            icon={Download}
            headline="Nothing to import"
            detail={
              scan.data?.alreadyIn
                ? `Every Claude Code and Codex session on ${where} is already a thread.`
                : `No Claude Code or Codex sessions were found on ${where}.`
            }
            action={<Button onClick={closeImport}>Back to threads</Button>}
          />
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center overflow-y-auto px-8 pt-8 pb-8">
          <div className="flex w-full max-w-[860px] flex-col gap-6">
            <p className="m-0 leading-[1.5] text-ink-2">
              {found.map((f) => `${plural(f.count, `${name(f.providerId)} session`)}`).join(" and ")}{" "}
              {found.length === 1 && found[0]!.count === 1 ? "was" : "were"} found on {where}
              {scan.data?.alreadyIn ? `, ${plural(scan.data.alreadyIn, "is", "are")} already threads` : ""}. Pick the
              ones worth keeping. An imported thread points at the original session and resumes it, so it keeps working
              in its own app.
            </p>
            {shown.map((folder, i) => (
              <div key={folder.path} className="flex flex-col gap-6">
                {folder.elsewhere && !shown[i - 1]?.elsewhere && (
                  <div className="flex flex-col gap-1 pt-2">
                    <span className="font-semibold">In other apps</span>
                    <p className="m-0 leading-[1.5] text-ink-2">
                      Sessions that apps such as Raycast ran in their own folders. Pick a project and they continue in
                      its folder. A Claude Code session continues as a copy, and the original stays in its app.
                    </p>
                  </div>
                )}
                <FolderCard
                  folder={folder}
                  project={projects.data?.find((p) => p.id === projectOf(folder))}
                  projects={projects.data ?? []}
                  onPickProject={(id) => {
                    setTargets((current) => {
                      const next = { ...current };
                      if (id) next[folder.path] = id;
                      else delete next[folder.path];
                      return next;
                    });
                    if (!id) toggle(folder.sessions.map((s) => s.id), false);
                  }}
                  picked={picked}
                  expanded={expanded.has(folder.path) || Boolean(query)}
                  onExpand={() => setExpanded(new Set([...expanded, folder.path]))}
                  onToggle={toggle}
                  onCreateProject={() => setCreating(folder.path)}
                  providerName={name}
                />
              </div>
            ))}
            {shown.length === 0 && <p className="m-0 py-6 text-center text-ink-3">No sessions match “{filter}”.</p>}
          </div>
        </div>
      )}

      <footer className="flex h-14 shrink-0 items-center gap-3 border-t border-line px-6">
        <span className={`flex-1 truncate text-[12.5px] ${error ? "text-bad select-text" : "text-ink-2"}`}>
          {error ??
            (chosen.length
              ? `${plural(chosen.length, "session")} selected in ${plural(chosenProjects, "project")}`
              : "No sessions selected")}
        </span>
        <Button onClick={closeImport}>Cancel</Button>
        <Button variant="primary" disabled={!chosen.length || run.isPending} onClick={() => void doImport()}>
          {run.isPending ? "Importing…" : `Import ${plural(chosen.length, "thread")}`}
        </Button>
      </footer>

      {creating && (
        <ProjectSheet
          project={null}
          suggestedColor={Object.keys(PROJECT_COLORS)[(projects.data?.length ?? 0) % Object.keys(PROJECT_COLORS).length]!}
          initialFolders={[creating]}
          offerImport={false}
          onSaved={() => void client.invalidateQueries({ queryKey: importKey })}
          onClose={() => setCreating(null)}
        />
      )}
    </div>
  );
}

function FolderCard({
  folder,
  project,
  projects,
  onPickProject,
  picked,
  expanded,
  onExpand,
  onToggle,
  onCreateProject,
  providerName,
}: {
  folder: ImportFolder;
  project: Project | undefined;
  projects: Project[];
  onPickProject: (id: string | null) => void;
  picked: Set<string>;
  expanded: boolean;
  onExpand: () => void;
  onToggle: (ids: string[], on: boolean) => void;
  onCreateProject: () => void;
  providerName: (id: string) => string;
}) {
  const blocked = !project;
  const ids = folder.sessions.map((s) => s.id);
  const count = ids.filter((id) => picked.has(id)).length;
  const visible = expanded ? folder.sessions : folder.sessions.slice(0, SHOWN);
  const hidden = folder.sessions.length - visible.length;

  return (
    <section className="flex flex-col overflow-hidden rounded-card border border-line">
      <div className="flex h-11 items-center gap-3 border-b border-line bg-sunken px-3.5">
        <input
          type="checkbox"
          aria-label={`Import every session in ${folder.path}`}
          disabled={blocked}
          checked={!blocked && count === ids.length}
          ref={(el) => {
            if (el) el.indeterminate = !blocked && count > 0 && count < ids.length;
          }}
          onChange={(event) => onToggle(ids, event.target.checked)}
          className="size-3.5 shrink-0 accent-[var(--accent)]"
        />
        <Folder size={14} strokeWidth={1.75} className="shrink-0 text-ink-3" />
        <span className="min-w-0 truncate font-mono text-[12px] text-ink" title={folder.path}>
          {tildePath(folder.path)}
        </span>
        <span className="flex-1 shrink-0 text-[12px] whitespace-nowrap text-ink-3">
          {plural(folder.sessions.length, "session")}
        </span>
        {!folder.projectId ? (
          <>
            {blocked && !folder.elsewhere && <span className="shrink-0 text-[12px] text-warn">No project yet</span>}
            <span className="shrink-0 text-[12px] text-ink-3">{folder.elsewhere ? "continue in" : project ? "joins" : "or join"}</span>
            <span className="relative flex h-6 shrink-0 items-center gap-2 rounded-control border border-line-control bg-lifted pr-6 pl-2 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent">
              {project && <span className="size-2 rounded-[2px]" style={{ background: projectColor(project.color) }} />}
              <span className={`text-[12px] font-medium ${project ? "text-ink" : "text-ink-3"}`}>
                {project?.name ?? "Pick a project"}
              </span>
              <ChevronDown size={12} strokeWidth={1.75} className="pointer-events-none absolute right-1.5 text-ink-3" />
              <select
                aria-label={`Project for the sessions in ${folder.path}`}
                value={project?.id ?? ""}
                onChange={(event) => onPickProject(event.target.value || null)}
                className="absolute inset-0 cursor-default opacity-0"
              >
                <option value="">Pick a project</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </span>
            {!folder.elsewhere && !project && (
              <Button size="small" onClick={onCreateProject}>
                Create project
              </Button>
            )}
          </>
        ) : (
          <>
            <span className="shrink-0 text-[12px] text-ink-3">joins</span>
            <span className="flex h-6 shrink-0 items-center gap-2 rounded-control border border-line-strong bg-lifted pr-2.5 pl-2">
              <span className="size-2 rounded-[2px]" style={{ background: projectColor(project?.color) }} />
              <span className="text-[12px] font-medium text-ink">{project?.name ?? "…"}</span>
            </span>
          </>
        )}
      </div>
      {visible.map((session) => (
        <SessionRow
          key={session.id}
          session={session}
          blocked={blocked}
          checked={!blocked && picked.has(session.id)}
          onToggle={(on) => onToggle([session.id], on)}
          provider={providerName(session.providerId)}
        />
      ))}
      {hidden > 0 && (
        <button
          type="button"
          onClick={onExpand}
          className="flex h-[34px] items-center px-3.5 pl-[38px] text-left text-[12px] text-ink-2 hover:bg-fill"
        >
          Show {plural(hidden, "more session")}
        </button>
      )}
    </section>
  );
}

function SessionRow({
  session,
  blocked,
  checked,
  onToggle,
  provider,
}: {
  session: FoundSession;
  blocked: boolean;
  checked: boolean;
  onToggle: (on: boolean) => void;
  provider: string;
}) {
  return (
    <label
      className={`flex h-[38px] items-center gap-3 border-b border-line px-3.5 last:border-b-0 ${
        blocked ? "text-ink-3" : "cursor-default hover:bg-fill"
      }`}
    >
      <input
        type="checkbox"
        disabled={blocked}
        checked={checked}
        onChange={(event) => onToggle(event.target.checked)}
        className="size-3.5 shrink-0 accent-[var(--accent)]"
      />
      <span className={`min-w-0 flex-1 truncate ${blocked ? "" : "text-ink"}`} title={session.title}>
        {session.title}
      </span>
      <span className="w-14 shrink-0 truncate text-[12px] text-ink-3">{provider}</span>
      <span className="w-[72px] shrink-0 text-right text-[12px] text-ink-3">{sizeLabel(session.bytes)}</span>
      <span className="w-[76px] shrink-0 text-right text-[12px] text-ink-3">{dayLabel(session.updatedAt)}</span>
    </label>
  );
}

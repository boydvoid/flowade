// Adding a project: the folder of one, a repository to clone, or an empty one. The project's menu on
// the box you write in has these, and so does "Add a project" over the lists (design/components/ProjectPick.html
// and ProjectsSidebar.html).
import { useEffect, useState } from "react";
import { Download, FolderOpen, FolderPlus, Plus, type LucideIcon } from "lucide-react";
import { create } from "zustand";
import { PERSONAL_PROJECT, type Project } from "@shared/protocol";
import { Menu } from "@/components/menu";
import { toast, useOverlays } from "@/components/overlays";
import { tildePath } from "@/components/projects";
import { Button, Spinner } from "@/components/ui";
import { openDialog } from "@/lib/native";
import { useApp } from "@/lib/store";
import { useMakeProject, useOpenFolder, useProjects } from "@/lib/threads";

export type AddWay = "folder" | "clone" | "new";
export type MakeProject = { way: "clone" | "new"; onAdded: (project: Project) => void };

export const ADD_WAYS: { way: AddWay; label: string; icon: LucideIcon }[] = [
  { way: "folder", label: "Add a folder…", icon: FolderOpen },
  { way: "clone", label: "Clone a repository…", icon: Download },
  { way: "new", label: "Start an empty project…", icon: Plus },
];

/** The project that was added last, which lights up in the lists for a moment. */
export const useFresh = create<{ id: string | null }>(() => ({ id: null }));
const FRESH = 2200;

export function useAddProject() {
  const openFolder = useOpenFolder();
  return async (way: AddWay, then: (project: Project) => void) => {
    const onAdded = (project: Project) => {
      useFresh.setState({ id: project.id });
      setTimeout(() => useFresh.getState().id === project.id && useFresh.setState({ id: null }), FRESH);
      then(project);
    };
    if (way !== "folder") return useOverlays.setState({ make: { way, onAdded } });
    const path = await openDialog({ directory: true, title: "Add a folder as a project" });
    if (typeof path !== "string") return;
    try {
      onAdded(await openFolder.mutateAsync(path));
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : String(failure));
    }
  };
}

/** Over the lists, where it stays as they scroll. A project added here has the next thread. */
export function AddProject() {
  const add = useAddProject();
  const newThread = useApp((s) => s.newThread);
  return (
    <Menu
      width={240}
      entries={ADD_WAYS.map(({ way, label, icon }) => ({ key: way, label, icon, onSelect: () => void add(way, (project) => newThread(project.id)) }))}
      trigger={({ open, toggle }) => (
        <button
          type="button"
          aria-expanded={open}
          onClick={toggle}
          className={`flex h-8 w-full items-center gap-2 rounded-control px-2 text-left text-ink-2 outline-none hover:bg-fill hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/40 ${open ? "bg-fill text-ink" : ""}`}
        >
          <span className="flex w-[18px] justify-center text-ink-3">
            <FolderPlus size={14} strokeWidth={1.75} />
          </span>
          Add a project
        </button>
      )}
    />
  );
}

const FIELD = "h-8 min-w-0 rounded-control border border-line-strong bg-surface px-3 text-ink outline-none select-text focus:border-accent";

/** Asks for a repository's address, or the name of an empty project, and which folder to put it in. */
export function MakeProjectSheet({ way, onAdded, onClose }: MakeProject & { onClose: () => void }) {
  const projects = useProjects().data;
  const make = useMakeProject();
  const [what, setWhat] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  // Beside the project that was added last, as people keep them together.
  const last = projects?.findLast((p) => p.id !== PERSONAL_PROJECT)?.folders[0];
  const into = picked ?? last?.replace(/\/[^/]+\/?$/, "") ?? null;
  const busy = make.isPending;
  const clone = way === "clone";

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, busy]);

  const choose = async () => {
    const path = await openDialog({ directory: true, title: "Choose where it goes" });
    if (typeof path === "string") setPicked(path);
  };
  const save = async () => {
    const text = what.trim();
    if (!into || !text || busy) return;
    const project = await make.mutateAsync({ from: clone ? { url: text } : { name: text }, into }).catch(() => null);
    if (!project) return;
    onClose();
    onAdded(project);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-scrim p-6" onMouseDown={() => !busy && onClose()}>
      <form
        role="dialog"
        aria-label={clone ? "Clone a repository" : "Start an empty project"}
        onMouseDown={(event) => event.stopPropagation()}
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
        className="flex w-full max-w-[480px] flex-col overflow-hidden rounded-sheet border border-line bg-lifted shadow-sheet"
      >
        <div className="flex flex-col gap-4 p-5">
          <h2 className="m-0 text-[15px] font-semibold text-ink">{clone ? "Clone a repository" : "Start an empty project"}</h2>
          <label className="flex flex-col gap-1.5">
            <span className="text-[12.5px] font-medium text-ink-2">{clone ? "Address" : "Name"}</span>
            <input autoFocus value={what} disabled={busy} spellCheck={false} placeholder={clone ? "https://github.com/someone/something" : undefined} onChange={(event) => setWhat(event.target.value)} className={`${FIELD} placeholder:text-ink-3`} />
          </label>
          <div className="flex flex-col gap-1.5">
            <span className="text-[12.5px] font-medium text-ink-2">In this folder</span>
            <div className="flex items-center gap-2">
              <span title={into ?? undefined} className="min-w-0 flex-1 truncate text-ink">
                {into ? tildePath(into) : <span className="text-ink-3">None chosen</span>}
              </span>
              <Button disabled={busy} onClick={() => void choose()}>
                Choose…
              </Button>
            </div>
          </div>
          {make.error && <p className="m-0 text-[12.5px] text-bad select-text">{make.error.message}</p>}
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-line bg-sunken px-5 py-3">
          <Button onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={busy || !what.trim() || !into} aria-busy={busy}>
            {busy && <Spinner />}
            {clone ? (busy ? "Cloning…" : "Clone") : busy ? "Starting…" : "Start"}
          </Button>
        </div>
      </form>
    </div>
  );
}

// The screen: what the mode shows, and the box over it. Settings, the Inbox and the like
// have it to themselves until they are closed.
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, FilePlus, FileText, FolderPlus, Frame, Globe, Palette, Plus, ScrollText, Search, X } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import type { Project } from "@shared/protocol";
import { Files, startNew } from "@/components/code/files";
import { DesignFinder } from "@/components/design/finder";
import { MoreButton, type MenuEntry } from "@/components/item-menu";
import { newDesign } from "@/components/overlays";
import { useDescribe } from "@/components/panels/describe";
import { contentKey, PanelBody } from "@/components/panels/body";
import { TerminalPanel } from "@/components/terminal/panel";
import { designIcon, useCanvases } from "@/lib/designs";
import { documentIcon, useDocuments } from "@/lib/documents";
import { openFile } from "@/lib/files";
import { useMode } from "@/lib/modes";
import { useCreateNote, useNotes } from "@/lib/notes";
import { PanelKeyContext, ProjectContext, tabsOf, usePanels, type Panel, type PanelContent } from "@/lib/panels";
import type { Piece, Tool } from "@/lib/places";
import { useProjects } from "@/lib/threads";
import { ModesBox } from "./box";

export function Stage() {
  const mode = useMode();
  const project = usePanels((s) => s.project);
  return (
    <main className="stage">
      {mode === null ? <Page /> : mode !== "thread" && <ModeView key={`${project}:${mode}`} mode={mode} />}
      <ModesBox />
    </main>
  );
}

/** What a place shows. */
function useFront(place: string) {
  const held = usePanels(useShallow((s) => tabsOf(s.panels, place)));
  const front = usePanels((s) => s.panes.find((p) => p.id === place)?.active);
  return { held, panel: held.find((p) => p.key === front) ?? held[0] };
}

function ModeView({ mode }: { mode: Piece }) {
  const project = usePanels((s) => s.project);
  const { held, panel } = useFront(mode);
  // Something always shows: the list of designs, notes or documents until one is picked.
  useEffect(() => {
    if (mode !== "terminal" && !panel) usePanels.getState().fill(mode);
  }, [mode, panel]);
  if (mode === "terminal")
    return (
      <section className="mode" aria-label="Terminal">
        <TerminalPanel />
      </section>
    );
  if (!panel) return null;
  return (
    <section
      className="mode"
      onPointerDownCapture={() => usePanels.getState().focus(panel.key)}
      onFocusCapture={() => usePanels.getState().focus(panel.key)}
    >
      {mode === "web" && <PageTabs held={held} front={panel} />}
      <div className="flex min-h-0 min-w-0 flex-1">
        {mode === "code" && <Tree />}
        {mode === "design" && project !== null && <DesignFinder projectId={project} content={panel.content} />}
        <div className="relative flex min-h-0 min-w-0 flex-1">
          {(mode === "design" || mode === "note" || mode === "documents") && <Name mode={mode} held={held} panel={panel} />}
          <PanelKeyContext.Provider value={panel.key}>
            <div key={`${panel.key}:${contentKey(panel.content)}`} className="flex min-h-0 min-w-0 flex-1">
              <PanelBody content={panel.content} projectId={project} />
            </div>
          </PanelKeyContext.Provider>
        </div>
      </div>
    </section>
  );
}

/** What is open, over the start of its header. It lists what else there is in this project. */
function Name({ mode, held, panel }: { mode: Tool; held: Panel[]; panel: Panel }) {
  const describe = useDescribe();
  const project = usePanels((s) => s.project);
  const canvases = useCanvases().data;
  const notes = useNotes().data;
  const documents = useDocuments().data;
  const create = useCreateNote();
  const { open, focus } = usePanels.getState();
  const { label, unsaved } = describe(panel);
  // The lists of everything have a name too, which is the mode's.
  const name = panel.content.kind === "design" ? "All designs" : panel.content.kind === "notes" ? "All notes" : panel.content.kind === "documents" ? "All artifacts" : label;
  const mine = <T extends { projectId: string | null; updatedAt: string }>(list: T[] | undefined) =>
    (list ?? []).filter((one) => one.projectId === project).toSorted((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 14);
  const entries = (): MenuEntry[] => {
    const { content } = panel;
    if (mode === "note")
      return [
        ...mine(notes).map((n) => ({ key: n.id, label: n.title || "Untitled", icon: FileText, checked: content.kind === "note" && content.id === n.id, onSelect: () => open({ kind: "note", id: n.id }) })),
        "-",
        { label: "All notes", icon: FileText, checked: content.kind === "notes", onSelect: () => open({ kind: "notes" }) },
        project !== null && { label: "New note", icon: Plus, onSelect: () => void create.mutateAsync({ projectId: project, title: "" }).then((note) => open({ kind: "note", id: note.id })) },
      ];
    if (mode === "documents")
      return [
        ...mine(documents).map((d) => ({ key: d.id, label: d.title, icon: documentIcon(d.format), checked: content.kind === "document" && content.id === d.id, onSelect: () => open({ kind: "document", id: d.id }) })),
        "-",
        { label: "All artifacts", icon: ScrollText, checked: content.kind === "documents", onSelect: () => open({ kind: "documents" }) },
      ];
    const shared = (canvases ?? []).filter((c) => c.projectId === project && c.kind === "components");
    const waits = held.filter((p) => p !== panel && describe(p).unsaved);
    return [
      ...waits.map((p) => ({ key: p.key, label: describe(p).label, icon: Frame, onSelect: () => focus(p.key) })),
      ...mine(canvases?.filter((c) => c.kind === "pages")).map((c) => ({ key: c.id, label: c.name, icon: designIcon(c), checked: content.kind === "canvas" && content.id === c.id, onSelect: () => open({ kind: "canvas", id: c.id }) })),
      "-",
      ...shared.flatMap((c) => [
        { key: `styles:${c.id}`, label: "Styles", icon: Palette, checked: content.kind === "styles" && content.root === c.root, onSelect: () => open({ kind: "styles", root: c.root }) },
        { key: c.id, label: "Components", icon: designIcon(c), checked: content.kind === "canvas" && content.id === c.id, onSelect: () => open({ kind: "canvas", id: c.id }) },
      ]),
      "-",
      { label: "All designs", icon: Frame, checked: content.kind === "design", onSelect: () => open({ kind: "design" }) },
      project !== null && { label: "New design", icon: Plus, onSelect: () => newDesign(project) },
    ];
  };
  return (
    <span className="mode-name">
      <MoreButton
        entries={entries}
        trigger={
          <button type="button" title={`The ${mode === "note" ? "notes" : mode === "documents" ? "artifacts" : "designs"} of this project`}>
            <span>{name}</span>
            {unsaved && <i title="Not saved" />}
            <ChevronDown size={12} strokeWidth={1.75} className="shrink-0 text-ink-3" />
          </button>
        }
      />
    </span>
  );
}

/** The project's files, beside the one that is open. */
function Tree() {
  const id = usePanels((s) => s.project);
  const project = useProjects().data?.find((p) => p.id === id);
  const [query, setQuery] = useState("");
  // Kept in a ref, as drawing the tree again makes its list again.
  const first = useRef<PanelContent | null>(null);
  const told = useCallback((items: PanelContent[]) => void (first.current = items[0] ?? null), []);
  if (!project?.folders.length) return null;
  return (
    <nav className="tree" aria-label="Files">
      <TreeHead project={project} query={query} onQuery={setQuery} onEnter={() => query && first.current?.kind === "file" && openFile(first.current, { keep: false })} />
      <div data-list className="flex min-h-0 flex-1 flex-col overflow-y-auto px-2 [scrollbar-width:none]" style={{ "--start": "24px" } as React.CSSProperties}>
        <ProjectContext.Provider value={project.id}>
          <div data-groups className="pb-[max(8px,var(--over-box,0px))]">
            <Files query={query} onList={told} />
          </div>
        </ProjectContext.Provider>
      </div>
    </nav>
  );
}

function TreeHead({ project, query, onQuery, onEnter }: { project: Project; query: string; onQuery: (text: string) => void; onEnter: () => void }) {
  return (
    <div className="flex h-11 shrink-0 items-center gap-0.5 pr-1 pl-2.5">
      <label className="flex h-7 min-w-0 flex-1 items-center gap-2 rounded-control bg-fill px-2 text-ink-3 focus-within:ring-2 focus-within:ring-accent/40">
        <Search size={13} strokeWidth={1.75} className="shrink-0" />
        <input
          value={query}
          placeholder="Find a file"
          aria-label="Find a file"
          onChange={(event) => onQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") onEnter();
            if (event.key !== "Escape") return;
            event.preventDefault();
            onQuery("");
            event.currentTarget.blur();
          }}
          className="h-full min-w-0 flex-1 bg-transparent text-[12.5px] text-ink outline-none placeholder:text-ink-3"
        />
      </label>
      <MoreButton
        title="New"
        className="size-7 rounded-control"
        entries={() => [
          { label: "New file", icon: FilePlus, onSelect: () => startNew(project.folders, "file") },
          { label: "New folder", icon: FolderPlus, onSelect: () => startNew(project.folders, "folder") },
        ]}
      />
    </div>
  );
}

/** The web pages that are open in this project. */
function PageTabs({ held, front }: { held: Panel[]; front: Panel }) {
  const describe = useDescribe();
  const { focus, close, newTab } = usePanels.getState();
  return (
    <div className="page-tabs" role="tablist" aria-label="Web pages">
      {held.map((panel) => {
        const { label } = describe(panel);
        return (
          <span key={panel.key} role="tab" tabIndex={0} aria-selected={panel === front} title={label} onClick={() => focus(panel.key)} onKeyDown={(event) => event.key === "Enter" && focus(panel.key)} onAuxClick={(event) => event.button === 1 && close(panel.key)}>
            <Globe size={13} strokeWidth={1.75} className="shrink-0 text-ink-3" />
            <b>{label}</b>
            <button type="button" title="Close (⌘W)" onClick={(event) => (event.stopPropagation(), close(panel.key))}>
              <X size={12} strokeWidth={1.75} />
            </button>
          </span>
        );
      })}
      <button type="button" title="New page (⌘T)" onClick={() => newTab()} className="flex size-[26px] shrink-0 items-center justify-center rounded-control text-ink-3 hover:bg-fill hover:text-ink">
        <Plus size={14} strokeWidth={1.75} />
      </button>
    </div>
  );
}

/** Settings, the Inbox and the like. */
function Page() {
  const { panel } = useFront("page");
  const describe = useDescribe();
  if (!panel) return null;
  const { icon: Icon, label } = describe(panel);
  const { focus, close } = usePanels.getState();
  // These have a header of their own, or none.
  const bare = panel.content.kind === "settings" || panel.content.kind === "projects";
  const shut = (
    <button type="button" title="Close (Esc)" aria-label="Close" onClick={() => close(panel.key)} className="flex size-7 shrink-0 items-center justify-center rounded-control text-ink-3 outline-none hover:bg-fill hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/40">
      <X size={15} strokeWidth={1.75} />
    </button>
  );
  const body: ReactNode = (
    <PanelKeyContext.Provider value={panel.key}>
      <div className="flex min-h-0 min-w-0 flex-1">
        <PanelBody content={panel.content} projectId={null} />
      </div>
    </PanelKeyContext.Provider>
  );
  return (
    <section className="mode page" data-bare={bare || undefined} aria-label={label} onPointerDownCapture={() => focus(panel.key)} onFocusCapture={() => focus(panel.key)}>
      {bare ? (
        <span className="absolute top-2 right-3 z-10">{shut}</span>
      ) : (
        <header className="flex h-12 shrink-0 items-center gap-2 pr-3 pl-5">
          <Icon size={14} strokeWidth={1.75} className="shrink-0 text-ink-3" />
          <span className="min-w-0 flex-1 truncate font-semibold">{label}</span>
          {shut}
        </header>
      )}
      {body}
    </section>
  );
}

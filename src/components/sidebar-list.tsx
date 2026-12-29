// The sidebar's list, under the nav (design/screens/sidebar-context.elyx), or the panel at the
// left of a window with a top bar (./window/list-panel.tsx): what the
// selected Area holds. Threads for Agents, notes for Notes, items for Inbox, design
// files for Design. Every project is in it, one under the other, with what is in it under its
// name (design/components/ProjectsSidebar.html and ProjectGroup.html). Picking one opens it in the focused split; ⌘-click opens it in a
// split of its own; ⌥⌘↑ and ⌥⌘↓ step through the list from anywhere.
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArchiveRestore, Check, ChevronRight, Download, FileText, Folder, FolderPlus, Pin, Plus, Search, X, type LucideIcon } from "lucide-react";
import { create } from "zustand";
import { canFinish, PERSONAL_PROJECT, type InboxItem, type Note, type Project, type Thread } from "@shared/protocol";
import { StatusMark } from "@/components/agents/parts";
import { ItemMenu, MoreButton, useFocusAfterMenu, type MenuEntry } from "@/components/item-menu";
import { AddProject, useFresh } from "@/components/add-project";
import { Needs, projectName, ProjectTile, TileOf, useInOrder, useWaitingByProject } from "@/components/project-pick";
import { useDescribe } from "@/components/panels/describe";
import { DragLabel, DROP_ATTR, pressToDrag, useFolderDrag } from "@/components/folder-drag";
import {
  useFolderMenu,
  useInboxMenu,
  useNewFolder,
  useNoteMenu,
  useProjectMenu,
  useRename,
  useRenaming,
  useThreadMenu,
} from "@/components/menus";
import { Files, startNew } from "@/components/code/files";
import { newDesign } from "@/components/overlays";
import { openFile } from "@/lib/files";
import { useCanvases, useDesignFolders } from "@/lib/designs";
import { DesignTree } from "@/components/design/tree";
import { fly, useHops } from "@/lib/finish-hop";
import { ease, spring } from "@/lib/motion";
import { folderTree, useClosedFolders, useFolders, useSetFolder, withInside, type AnyFolder } from "@/lib/folders";
import { useNotes, useCreateNote, useSetNote } from "@/lib/notes";
import {
  areaOf,
  ProjectContext,
  sameContent,
  useInSight,
  usePanels,
  useProjectId,
  type PanelContent,
} from "@/lib/panels";
import type { SectionId } from "@/lib/sections";
import { useApp } from "@/lib/store";
import { useWindow } from "@/lib/window";
import {
  ago,
  continuedUnseen,
  needsAnswer,
  useFinishedOpen,
  useFinishThread,
  useInbox,
  useThreads,
} from "@/lib/threads";

/**
 * Opens what a list row points at. ⌘-click: a split of its own. Otherwise it takes the
 * focused tab's place when that tab shows the same kind of thing, or a fresh tab, so
 * moving between threads (or notes) swaps them in place. Anything already open is focused.
 */
export function openFromList(content: PanelContent, split = false) {
  if (content.kind === "file") return openFile(content, { keep: false, mode: split ? "split" : "tab" });
  const panels = usePanels.getState();
  if (split) {
    panels.open(content, { mode: "split" });
    return;
  }
  const focused = panels.panels.find((p) => p.key === panels.focused)?.content;
  const swappable =
    !focused ||
    focused.kind === "start" ||
    focused.kind === content.kind ||
    (content.kind === "thread" && focused.kind === "agents") ||
    (content.kind === "note" && focused.kind === "notes") ||
    // Styles, components and pages swap in place, like threads do.
    (["canvas", "styles"].includes(content.kind) && ["design", "canvas", "styles"].includes(focused.kind));
  panels.open(content, { mode: swappable ? "here" : "tab" });
}

/** The list as shown, in order, for ⌥⌘↑ and ⌥⌘↓. */
export const useListOrder = create<{
  items: PanelContent[];
  set: (items: PanelContent[]) => void;
}>((set) => ({
  items: [],
  set: (items) => set({ items }),
}));

const setListOrder = useListOrder.getState().set;

/** Says what a list shows. `count` is how many rows that is, when some of them don't open anything. */
type Tell = (items: PanelContent[], count?: number) => void;

/** Where a list says what it shows. In the bench's sidebar there are several, and the arrows step through the threads. */
const TellOrder = createContext<Tell>(setListOrder);

/** Opens the item before or after the one in the focused tab, or in the chat of a workbench. */
export function stepList(step: -1 | 1) {
  const { items } = useListOrder.getState();
  if (!items.length) return;
  const panels = usePanels.getState();
  const focused: PanelContent | undefined = panels.bench
    ? { kind: "thread", id: panels.chat.threadId }
    : panels.panels.find((p) => p.key === panels.focused)?.content;
  const at = focused
    ? items.findIndex((item) => sameContent(item, focused))
    : -1;
  const next =
    items[
      at === -1
        ? step === 1
          ? 0
          : items.length - 1
        : (at + step + items.length) % items.length
    ];
  if (next) openFromList(next);
}

/** Keeps relative times fresh. */
export function useTick() {
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(timer);
  }, []);
}

const LABELS: Record<SectionId, string> = {
  inbox: "Inbox",
  agents: "Threads",
  notes: "Notes",
  design: "Design",
  code: "Files",
};

/** `panel`: in a panel of its own, where the window has no sidebar. `tab`: under the names of the lists, with its filter always out. */
export function AreaList({ area, panel = false, tab = false }: { area: SectionId; panel?: boolean; tab?: boolean }) {
  const [query, setQuery] = useState<string | null>(null);
  const openImport = useApp((s) => s.openImport);
  const shown = useRef<PanelContent[]>([]);
  // On a bench the arrows step through the threads, whichever list shows.
  const tell = useRef((items: PanelContent[]) => {
    shown.current = items;
    if (!tab || area === "agents") setListOrder(items);
  }).current;
  // A different Area starts unfiltered.
  useEffect(() => setQuery(null), [area]);
  const filter = area === "design" ? "Find a design, page or component" : `Filter ${LABELS[area].toLowerCase()}`;
  const field = (
    <input
      autoFocus={!tab}
      value={query ?? ""}
      placeholder={filter}
      aria-label={filter}
      onChange={(event) => setQuery(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setQuery(null);
          event.currentTarget.blur();
          event.preventDefault();
        }
        const first = shown.current[0];
        if (event.key === "Enter" && (area === "code" || area === "design") && query && first) openFromList(first, event.metaKey);
      }}
      className={`min-w-0 flex-1 text-ink outline-none placeholder:text-ink-3 ${tab ? "h-full bg-transparent text-[12.5px]" : "h-6 rounded-xs bg-fill px-1.5 text-[12px]"}`}
    />
  );
  const buttons = panel && area === "agents" && (
    <HeadButton title="Import threads" onClick={openImport}>
      <Download size={14} strokeWidth={1.75} />
    </HeadButton>
  );

  return (
    <TellOrder.Provider value={tell}>
    <div className={`flex min-h-0 flex-1 flex-col ${panel || tab ? "" : "mt-2 border-t border-line pt-1.5"}`}>
      {tab ? (
        <div className="flex shrink-0 items-center px-2 pt-2 pb-1.5">
          <label className="flex h-7 min-w-0 flex-1 items-center gap-2 rounded-control bg-fill px-2 text-ink-3 focus-within:ring-2 focus-within:ring-accent/40">
            <Search size={14} strokeWidth={1.75} className="shrink-0" />
            {field}
            {query && (
              <button type="button" title="Stop filtering" aria-label="Stop filtering" onClick={() => setQuery(null)} className="shrink-0 hover:text-ink-2">
                <X size={13} strokeWidth={1.75} />
              </button>
            )}
          </label>
          {buttons}
        </div>
      ) : (
        <div className={`flex shrink-0 items-center gap-1 pr-3 pl-4 ${panel ? "mb-1 h-[42px] border-b border-line" : "h-[30px]"}`}>
          {query === null ? (
            <span className={`flex-1 font-semibold ${panel ? "text-ink" : "text-[11.5px] text-ink-3"}`}>{LABELS[area]}</span>
          ) : (
            field
          )}
          <HeadButton title={query === null ? "Filter" : "Stop filtering"} onClick={() => setQuery(query === null ? "" : null)}>
            {query === null ? <Search size={13} strokeWidth={1.75} /> : <X size={13} strokeWidth={1.75} />}
          </HeadButton>
          {buttons}
        </div>
      )}
      {area !== "inbox" && (
        <div className="shrink-0 px-2 pb-1">
          <AddProject />
        </div>
      )}
      <DragLabel />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={area}
          data-list
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -2 }}
          transition={ease}
          className={`flex min-h-0 flex-1 flex-col overflow-y-auto px-2 pb-2 ${tab ? "[scrollbar-width:none]" : ""}`}
        >
          {area === "inbox" ? <InboxItems query={query ?? ""} /> : <Groups area={area} query={query ?? ""} panel={panel} />}
        </motion.div>
      </AnimatePresence>
      {area === "agents" && <Finished query={query ?? ""} plain={tab} />}
    </div>
    </TellOrder.Provider>
  );
}

function HeadButton({
  title,
  onClick,
  children,
}: {
  title: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className="flex size-6 shrink-0 items-center justify-center rounded-xs text-ink-3 transition-colors hover:bg-fill hover:text-ink-2"
    >
      {children}
    </button>
  );
}

function useNewNote() {
  const create = useCreateNote();
  return (projectId: string) => {
    if (create.isPending) return;
    void create
      .mutateAsync({ projectId, title: "" })
      .then((note) => openFromList({ kind: "note", id: note.id }));
  };
}

// ── Projects ──

const foldKey = (area: SectionId, projectId: string) => `project:${area}:${projectId}`;
const sameItems = (a: PanelContent[], b: PanelContent[]) => a.length === b.length && a.every((item, i) => sameContent(item, b[i]!));

/** The project of what the person is at in an Area, by what it is. */
function useFront(area: SectionId): string | null {
  const describe = useDescribe();
  const front = usePanels((s) => {
    if (s.bench && area === "agents") return null;
    const at = s.bench ? s.panes.find((p) => p.id === ({ design: "design", code: "code", notes: "note" } as Record<string, string>)[area])?.active : s.focused;
    return s.panels.find((p) => p.key === at) ?? null;
  });
  const chat = usePanels((s) => (s.bench && area === "agents" ? s.chat.threadId : null));
  const threads = useThreads().data;
  if (chat) return `${chat}|${threads?.find((t) => t.id === chat)?.projectId ?? ""}`;
  if (!front || areaOf(front.content) !== area) return null;
  return `${JSON.stringify(front.content)}|${describe(front).projectId ?? ""}`;
}

/** Every project, one under the other. What is in none is last, and only there when there is something. */
export function Groups({ area, query, panel, Group = ProjectGroup, always }: { area: SectionId; query: string; panel: boolean; Group?: React.ComponentType<GroupProps>; /** A project that shows though it has nothing. */ always?: (id: string) => boolean }) {
  const projects = useInOrder();
  const closed = useClosedFolders((s) => s.closed);
  const setOpen = useClosedFolders((s) => s.setOpen);
  const setOrder = useContext(TellOrder);
  const threads = useThreads().data;
  const notes = useNotes().data;
  const folders = useFolders().data;
  const canvases = useCanvases().data;
  const designFolders = useDesignFolders().data;
  const filtering = query.trim() !== "";

  /** What each one shows, which it says itself. */
  const [shown, setShown] = useState<Record<string, { items: PanelContent[]; count: number }>>({});
  const tells = useRef(new Map<string, Tell>());
  const tellOf = useCallback((id: string) => {
    const known = tells.current.get(id);
    if (known) return known;
    const tell: Tell = (items, count = items.length) =>
      setShown((now) => (now[id] && now[id].count === count && sameItems(now[id].items, items) ? now : { ...now, [id]: { items, count } }));
    tells.current.set(id, tell);
    return tell;
  }, []);

  const loose = {
    agents: threads?.some((t) => t.projectId === PERSONAL_PROJECT && !t.finishedAt),
    notes: notes?.some((n) => n.projectId === PERSONAL_PROJECT) || folders?.some((f) => f.projectId === PERSONAL_PROJECT),
    design: canvases?.some((c) => c.projectId === PERSONAL_PROJECT),
    code: projects.some((p) => p.id === PERSONAL_PROJECT && p.folders.length > 0),
    inbox: false,
  }[area];
  const listed = projects.filter((p) => p.id !== PERSONAL_PROJECT || loose || always?.(p.id));
  const isOpen = (id: string) => filtering || !closed.includes(foldKey(area, id));
  const order = listed.filter((p) => isOpen(p.id)).flatMap((p) => shown[p.id]?.items ?? []);
  const said = JSON.stringify(order);
  useEffect(() => setOrder(JSON.parse(said) as PanelContent[]), [said, setOrder]);

  // What the person goes to is brought out of a project that is folded.
  const front = useFront(area);
  const at = front?.slice(0, front.lastIndexOf("|")) ?? null;
  const was = useRef(at);
  const goingTo = useRef(false);
  useEffect(() => {
    if (was.current !== at) goingTo.current = at !== null;
    was.current = at;
    // Which project it is in can take a moment to know.
    const id = front?.slice(front.lastIndexOf("|") + 1);
    if (!goingTo.current || !id) return;
    goingTo.current = false;
    setOpen(foldKey(area, id), true);
  }, [at, front, area, setOpen]);
  // So is what is being named.
  const naming = useRenaming((s) => s.key);
  useEffect(() => {
    const id = naming?.slice(naming.indexOf(":") + 1);
    const named = id && [threads, notes, folders, canvases, designFolders].flatMap((list): { id: string; projectId: string | null }[] => list ?? []).find((one) => one.id === id);
    if (named && named.projectId) setOpen(foldKey(area, named.projectId), true);
  }, [naming]); // eslint-disable-line react-hooks/exhaustive-deps

  const nothing = filtering && listed.length > 0 && listed.every((p) => shown[p.id]?.count === 0);
  return (
    <div data-groups className="flex flex-col">
      {projects.length > 0 && !projects.some((p) => p.id !== PERSONAL_PROJECT) && !filtering && (
        <p className="m-0 px-2 pt-1.5 pb-2.5 leading-[1.5] text-ink-2">Your projects show here, all at once. Add the folder of one to start.</p>
      )}
      {nothing && <Empty>Nothing matches.</Empty>}
      {listed.map((project) => (
        <Group
          key={project.id}
          project={project}
          area={area}
          panel={panel}
          open={isOpen(project.id)}
          hidden={filtering && shown[project.id]?.count === 0}
          onOpen={(open) => setOpen(foldKey(area, project.id), open)}
        >
          <ProjectContext.Provider value={project.id}>
            <TellOrder.Provider value={tellOf(project.id)}>
              {area === "agents" ? (
                <Threads query={query} />
              ) : area === "notes" ? (
                <Notes query={query} />
              ) : area === "design" ? (
                <DesignTree query={query} panel={panel} onList={tellOf(project.id)} />
              ) : (
                <Files query={query} onList={tellOf(project.id)} />
              )}
            </TellOrder.Provider>
          </ProjectContext.Provider>
        </Group>
      ))}
    </div>
  );
}

const NEW: Record<SectionId, string> = { agents: "New thread", design: "New design", code: "New file", notes: "New note", inbox: "" };

export type GroupProps = { project: Project; area: SectionId; panel: boolean; open: boolean; hidden: boolean; onOpen: (open: boolean) => void; children: ReactNode };

/** One project in a list. A click folds it. Its buttons show while the pointer is over it. */
function ProjectGroup({ project, area, panel, open, hidden, onOpen, children }: GroupProps) {
  const newThread = useApp((s) => s.newThread);
  const newNote = useNewNote();
  const newFolder = useNewFolder();
  const projectMenu = useProjectMenu();
  const threads = useThreads().data;
  const waiting = useWaitingByProject()[project.id] ?? 0;
  const fresh = useFresh((s) => s.id === project.id);
  const heading = useRef<HTMLElement>(null);
  useEffect(() => {
    if (fresh) heading.current?.scrollIntoView({ block: "nearest" });
  }, [fresh]);
  const name = projectName(project);
  const make = () => {
    onOpen(true);
    if (area === "agents") newThread(project.id);
    else if (area === "notes") newNote(project.id);
    else if (area === "design") newDesign(project.id);
    else startNew(project.folders, "file");
  };
  const menu = (): MenuEntry[] => [
    area === "notes" && { label: "New folder", icon: FolderPlus, onSelect: () => (onOpen(true), void newFolder(project.id)) },
    area === "code" && project.folders.length > 0 && { label: "New folder", icon: FolderPlus, onSelect: () => (onOpen(true), startNew(project.folders, "folder")) },
    "-",
    ...projectMenu(project, (threads ?? []).filter((t) => t.projectId === project.id).length),
  ];
  const makes = (area !== "code" && area !== "design") || project.folders.length > 0;
  return (
    <section ref={heading} hidden={hidden} aria-label={name} className="mb-1.5 scroll-mt-1">
      <ItemMenu entries={menu}>
        <div
          role="button"
          tabIndex={0}
          aria-label={name}
          aria-expanded={open}
          onClick={() => onOpen(!open)}
          onKeyDown={(event) => {
            if (event.target !== event.currentTarget) return;
            if (event.key === "Enter" || event.key === " ") onOpen(!open);
            else if (event.key === "ArrowRight") onOpen(true);
            else if (event.key === "ArrowLeft") onOpen(false);
            else return;
            event.preventDefault();
          }}
          // What scrolls under it doesn't show through.
          className={`group/project sticky top-0 z-[11] rounded-control outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${panel ? "bg-surface" : "bg-chrome"}`}
        >
          <div className={`flex h-8 cursor-default items-center gap-2 rounded-control pr-1 pl-2 text-ink group-hover/project:bg-fill group-data-[state=open]/project:bg-fill ${fresh ? "project-fresh" : ""}`}>
            <ProjectTile project={project} />
            <span className="min-w-0 truncate font-semibold">{name}</span>
            <ChevronRight size={11} strokeWidth={2} className={`shrink-0 text-ink-3 transition-transform duration-150 ${open ? "rotate-90 opacity-0 group-hover/project:opacity-100 group-focus-visible/project:opacity-100" : ""}`} />
            <span className="flex-1" />
            {!open && waiting > 0 && (
              <span className="flex group-hover/project:hidden group-focus-visible/project:hidden group-has-[:focus-visible]/project:hidden">
                <Needs count={waiting} />
              </span>
            )}
            <span className="hidden gap-0.5 group-hover/project:flex group-focus-visible/project:flex group-has-[:focus-visible]/project:flex group-has-[[data-state=open]]/project:flex" onClick={(event) => event.stopPropagation()}>
              <MoreButton entries={menu} className="size-6" />
              {makes && (
                <HeadButton title={`${NEW[area]} in ${name}`} onClick={make}>
                  <Plus size={14} strokeWidth={1.75} />
                </HeadButton>
              )}
            </span>
          </div>
        </div>
      </ItemMenu>
      {/* What is in it starts where its name does. */}
      {open && <div style={{ "--start": "34px" } as React.CSSProperties}>{children}</div>}
    </section>
  );
}

/** What a project says when it has nothing to list. */
const Nothing = ({ children }: { children: ReactNode }) => <p className="m-0 pt-1 pr-2 pb-1.5 pl-[34px] text-[12.5px] text-ink-3">{children}</p>;

function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="m-0 px-2 py-3 text-[12px] leading-[1.5] text-ink-3">
      {children}
    </p>
  );
}

/** How rows move to a new place. The gap a finished thread leaves closes once its name has faded. */
const useGlide = () => (useHops((hops) => Object.keys(hops).length > 0) ? { ...spring, delay: 0.1 } : spring);

/** One row: a mark, the name, and how long ago it moved. Right-click, or the … that
 * takes the time's place on hover, opens its menu. */
function Row({
  content,
  mark,
  title,
  meta,
  time,
  strong,
  menu,
  quick,
  renameKey,
  depth = 0,
  onPress,
}: {
  content: PanelContent;
  mark: ReactNode;
  title: string;
  meta?: ReactNode;
  time: string;
  strong?: boolean;
  menu: () => MenuEntry[];
  /** A button beside the … on hover, for what is done most. */
  quick?: { title: string; icon: LucideIcon; run: () => void } | null;
  /** "thread:<id>" or "note:<id>" for rows that can be renamed in place. */
  renameKey?: string;
  /** How many folders it sits in. */
  depth?: number;
  onPress?: (event: React.PointerEvent) => void;
}) {
  const inSight = useInSight(content);
  // On a workbench the chat's thread is the one that is lit, and what is on the bench has its icon colored.
  const out = usePanels((s) => s.bench) && content.kind !== "thread";
  const glide = useGlide();
  // With the threads open over the window, a thread is named there.
  const elsewhere = useWindow((s) => s.threads) && content.kind === "thread";
  const renaming = useRenaming((s) => s.key !== null && s.key === renameKey) && !elsewhere;
  // Inbox items without a thread all open the Inbox, so none of them is marked.
  const current = inSight && content.kind !== "inbox";
  return (
    <ItemMenu entries={menu}>
      {/* Rows glide to their new place when a thread moves between groups. */}
      <motion.div
        layout="position"
        transition={glide}
        data-row={renameKey}
        data-current={current || undefined}
        role="button"
        tabIndex={0}
        style={{ paddingLeft: startOf(depth) }}
        onPointerDown={renaming ? undefined : onPress}
        onClick={(event) => !renaming && openFromList(content, event.metaKey)}
        onKeyDown={(event) => {
          if (!renaming && event.key === "Enter")
            openFromList(content, event.metaKey);
        }}
        className={`group/row relative flex h-7 shrink-0 cursor-default items-center gap-2 rounded-control px-2 text-left transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
          current
            ? "text-ink"
            : "text-ink-2 hover:bg-fill data-[state=open]:bg-fill"
        }`}
      >
        {/* One highlight that slides to the open item. */}
        {current && !out && (
          <motion.span
            data-lit
            layoutId="sidebar-list-current"
            transition={ease}
            className="absolute inset-0 rounded-control bg-fill-strong"
          />
        )}
        <span data-mark className={`relative flex shrink-0 scale-[0.87] ${current && out ? "[&_svg]:text-accent" : ""}`}>{mark}</span>
        {renaming && renameKey ? (
          <RenameField renameKey={renameKey} title={title} />
        ) : (
          <span
            className={`relative min-w-0 flex-1 truncate text-[12.5px] ${strong || (current && out) ? "font-medium text-ink" : ""}`}
          >
            {title}
          </span>
        )}
        {meta && <span className="relative shrink-0">{meta}</span>}
        {!renaming && (
          <span className="relative flex min-w-7 shrink-0 justify-end gap-0.5">
            <span data-time className="text-[11px] text-ink-3 group-hover/row:hidden group-has-[[data-state=open]]/row:hidden">
              {time}
            </span>
            {quick && (
              <button
                type="button"
                title={quick.title}
                aria-label={quick.title}
                onPointerDown={(event) => event.stopPropagation()}
                onKeyDown={(event) => event.stopPropagation()}
                onClick={(event) => {
                  event.stopPropagation();
                  quick.run();
                }}
                className="hidden size-5 shrink-0 items-center justify-center rounded-xs text-ink-3 transition-colors group-hover/row:flex group-has-[[data-state=open]]/row:flex hover:bg-fill-strong hover:text-ink-2"
              >
                <quick.icon size={13} strokeWidth={2} />
              </button>
            )}
            <MoreButton
              entries={menu}
              className="hidden group-hover/row:flex data-[state=open]:flex"
            />
          </span>
        )}
      </motion.div>
    </ItemMenu>
  );
}

/** The name, editable. Return or leaving the field saves; Esc puts it back. */
export function RenameField({
  renameKey,
  title,
}: {
  renameKey: string;
  title: string;
}) {
  const rename = useRename();
  const [value, setValue] = useState(title);
  const done = useRef(false);
  const field = useRef<HTMLInputElement>(null);
  useFocusAfterMenu(field);
  const finish = (save: boolean) => {
    if (done.current) return;
    done.current = true;
    if (save) rename(renameKey, title, value);
    else useRenaming.getState().set(null);
  };
  return (
    <input
      ref={field}
      autoFocus
      value={value}
      aria-label="Name"
      onFocus={(event) => event.currentTarget.select()}
      onChange={(event) => setValue(event.target.value)}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Enter") finish(true);
        else if (event.key === "Escape") finish(false);
      }}
      onBlur={() => finish(true)}
      className="relative h-[22px] min-w-0 flex-1 rounded-xs border border-accent/60 bg-surface px-1.5 text-[12.5px] text-ink outline-none"
    />
  );
}

/** How far each folder pushes in what it holds. */
const INDENT = 14;
const startOf = (depth: number) => `calc(var(--start, 8px) + ${depth * INDENT}px)`;

const matches = (query: string, ...texts: string[]) => {
  const q = query.trim().toLowerCase();
  return !q || texts.some((text) => text.toLowerCase().includes(q));
};

// ── Agents ──

export const RANK: Record<Thread["status"], number> = {
  needsYou: 0,
  running: 1,
  idle: 2,
  done: 3,
};

/** The threads that match, of one project or of all, split into the ones in the list and the finished ones. */
function useMatching(query: string, projectId: string | null) {
  const threads = useThreads();
  const mine = (threads.data ?? []).filter((t) => (!projectId || t.projectId === projectId) && matches(query, t.title));
  return {
    loading: threads.isLoading,
    // Waiting on you, working, not started yet, and done at the bottom.
    current: mine
      .filter((t) => !t.finishedAt)
      .sort((a, b) => RANK[a.status] - RANK[b.status] || b.updatedAt.localeCompare(a.updatedAt)),
    finished: mine.filter((t) => t.finishedAt).sort((a, b) => b.finishedAt!.localeCompare(a.finishedAt!)),
  };
}

/** Filtering looks through the finished ones too, so a match there shows. */
const useShowsFinished = (query: string) => useFinishedOpen((s) => s.open) || Boolean(query.trim());

function Threads({ query }: { query: string }) {
  useTick();
  const { loading, current } = useMatching(query, useProjectId());
  const setOrder = useContext(TellOrder);
  const order = current.map((t) => t.id).join(",");
  useEffect(
    () => setOrder(current.map((t) => ({ kind: "thread", id: t.id }))),
    [order, setOrder],
  ); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) return null;
  if (!current.length) return <Nothing>No threads yet</Nothing>;
  return current.map((thread) => <ThreadRow key={thread.id} thread={thread} />);
}

/** `of`: whether it says which project it is in, where that isn't over it. */
function ThreadRow({ thread, of = false }: { thread: Thread; of?: boolean }) {
  const threadMenu = useThreadMenu();
  const finish = useFinishThread();
  return (
    <Row
      content={{ kind: "thread", id: thread.id }}
      mark={<StatusMark status={thread.status} />}
      title={thread.title}
      strong={thread.status === "needsYou"}
      // Work came in from Claude Code or Codex since it was last opened.
      meta={
        of || continuedUnseen(thread) ? (
          <span className="flex items-center gap-1.5">
            {continuedUnseen(thread) && <span title="Continued elsewhere" className="block size-1.5 rounded-full bg-accent" />}
            {of && <TileOf id={thread.projectId} size={14} />}
          </span>
        ) : null
      }
      time={ago(thread.updatedAt)}
      menu={() => threadMenu(thread)}
      quick={
        thread.finishedAt
          ? { title: "Move out of Finished", icon: ArchiveRestore, run: () => finish.mutate({ id: thread.id, finished: false }) }
          : canFinish(thread)
            ? { title: "Finish", icon: Check, run: () => finish.mutate({ id: thread.id, finished: true }) }
            : null
      }
      renameKey={`thread:${thread.id}`}
    />
  );
}

/** Threads the person has put away, in a section of their own at the bottom of the sidebar. */
export function Finished({ query, plain }: { query: string; plain: boolean }) {
  const { finished } = useMatching(query, null);
  const toggle = useFinishedOpen((s) => s.toggle);
  const open = useShowsFinished(query);
  const hops = useHops();
  // On their way here. They count once they have landed.
  const flying = finished.filter((t) => t.id in hops);
  const count = finished.length - flying.length;
  if (!finished.length) return null;
  return (
    <div className={`flex max-h-[45%] shrink-0 flex-col px-2 ${plain ? "pb-1" : "border-t border-line py-1.5"}`}>
      <button
        type="button"
        aria-expanded={open}
        onClick={toggle}
        className="flex h-7 shrink-0 items-center gap-1.5 rounded-control px-2 text-left text-[11.5px] font-semibold text-ink-3 transition-colors outline-none hover:bg-fill hover:text-ink-2 focus-visible:ring-2 focus-visible:ring-accent/40"
      >
        <ChevronRight size={12} strokeWidth={2} className={`shrink-0 transition-transform duration-150 ${open ? "rotate-90" : ""}`} />
        <span className="flex-1">Finished threads</span>
        <span data-count className="relative flex overflow-hidden font-normal tabular-nums">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={count}
              initial={{ y: "100%", opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "-100%", opacity: 0 }}
              transition={ease}
            >
              {count}
            </motion.span>
          </AnimatePresence>
        </span>
      </button>
      {open && (
        <div className="flex min-h-0 flex-col overflow-y-auto pt-0.5">
          {finished.map((thread) => (
            <ThreadRow key={thread.id} thread={thread} of />
          ))}
        </div>
      )}
      {flying.map((thread) => (
        <Flight key={thread.id} id={thread.id} first={finished.length === 1} />
      ))}
    </div>
  );
}

/** A thread's mark on its way to the section. It is drawn over the window, and this only says which section. */
function Flight({ id, first }: { id: string; first: boolean }) {
  const here = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => fly(id, here.current!.parentElement!, first), [id]); // eslint-disable-line react-hooks/exhaustive-deps
  return <span ref={here} hidden />;
}

// ── Notes ──

function Notes({ query }: { query: string }) {
  useTick();
  const notes = useNotes();
  const projectId = useProjectId();
  const setOrder = useContext(TellOrder);
  const noteMenu = useNoteMenu();
  const folderMenu = useFolderMenu();
  const visible = (notes.data ?? []).filter(
    (n) => n.projectId === projectId && matches(query, n.title, n.body),
  );
  const folders = useFolders();
  const closed = useClosedFolders((s) => s.closed);
  const setNote = useSetNote();
  const setFolder = useSetFolder();
  const own = new Set((folders.data ?? []).filter((f) => f.projectId === projectId).map((f) => f.id));
  // The top of this project, which is a place to drop as well.
  const top = `top:${projectId}`;
  const overTop = useFolderDrag((s) => s.over === top);
  const mine = (key: string | null) => key === top || own.has(key ?? "");
  const folderAt = (key: string | null) => (key === top ? null : key);
  // A filter looks in every folder and lists what it finds flat.
  const filtering = query.trim() !== "";
  const all = folders.data ?? [];
  const pinned = visible.filter((n) => n.pinnedAt);
  const unpinned = visible
    .filter((n) => !n.pinnedAt)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const { branches, loose: recent } = filtering
    ? { branches: [], loose: unpinned }
    : folderTree(all, projectId, (id) => !closed.includes(id), unpinned);
  const ordered = [...pinned, ...branches.flatMap((b) => ("item" in b ? [b.item] : [])), ...recent];
  const order = ordered.map((n) => n.id).join(",");
  useEffect(
    () => setOrder(ordered.map((n) => ({ kind: "note", id: n.id }))),
    [order, setOrder],
  ); // eslint-disable-line react-hooks/exhaustive-deps

  if (notes.isLoading || folders.isLoading) return null;
  if (!visible.length && !branches.length) return <Nothing>No notes yet</Nothing>;
  const row = (note: Note, Icon: typeof FileText, depth = 0) => (
    <Row
      key={note.id}
      content={{ kind: "note", id: note.id }}
      mark={<Icon size={14} strokeWidth={1.75} className="text-ink-3" />}
      title={note.title || "Untitled"}
      time={ago(note.updatedAt)}
      menu={() => noteMenu(note)}
      renameKey={`note:${note.id}`}
      depth={depth}
      onPress={(event) =>
        pressToDrag(
          event,
          { kind: "note", id: note.id, label: note.title || "Untitled" },
          (key) => mine(key) && folderAt(key) !== note.folderId,
          (key) => setNote.mutate({ id: note.id, folderId: folderAt(key) }),
        )
      }
    />
  );
  return (
    <>
      {pinned.map((note) => row(note, Pin))}
      {branches.map((branch) =>
        "item" in branch ? (
          row(branch.item, FileText, branch.depth)
        ) : (
          <FolderItem
            key={branch.folder.id}
            folder={branch.folder}
            renameKey={`folder:${branch.folder.id}`}
            menu={() => folderMenu(branch.folder)}
            depth={branch.depth}
            open={!closed.includes(branch.folder.id)}
            onPress={(event) => {
              const inside = withInside(all, branch.folder.id);
              pressToDrag(
                event,
                { kind: "folder", id: branch.folder.id, label: branch.folder.name },
                (key) => mine(key) && folderAt(key) !== branch.folder.parentId && !(key && inside.has(key)),
                (key) => setFolder.mutate({ id: branch.folder.id, parentId: folderAt(key) }),
              );
            }}
          />
        ),
      )}
      {/* Everything below the folders is the top of the project, and takes a drop as that. */}
      <div
        {...{ [DROP_ATTR]: top }}
        className={`flex min-h-1.5 flex-col rounded-control transition-colors ${overTop ? "bg-accent/10" : ""}`}
      >
        {recent.map((note) => row(note, FileText))}
      </div>
    </>
  );
}

/** A folder in the list. Clicking opens or closes it; what is listed and other folders can be dropped on it. */
function FolderItem({
  folder,
  renameKey,
  menu,
  depth,
  open,
  onPress,
}: {
  folder: AnyFolder;
  renameKey: string;
  menu: () => MenuEntry[];
  depth: number;
  open: boolean;
  onPress: (event: React.PointerEvent) => void;
}) {
  const setOpen = useClosedFolders((s) => s.setOpen);
  const over = useFolderDrag((s) => s.over === folder.id);
  const renaming = useRenaming((s) => s.key === renameKey);
  const toggle = () => !renaming && setOpen(folder.id, !open);
  return (
    <ItemMenu entries={menu}>
      <motion.div
        layout="position"
        transition={spring}
        role="button"
        tabIndex={0}
        aria-expanded={open}
        {...{ [DROP_ATTR]: folder.id }}
        style={{ paddingLeft: startOf(depth) }}
        onPointerDown={renaming ? undefined : onPress}
        onClick={toggle}
        onKeyDown={(event) => {
          if (renaming) return;
          if (event.key === "Enter") toggle();
          else if (event.key === "ArrowRight") setOpen(folder.id, true);
          else if (event.key === "ArrowLeft") setOpen(folder.id, false);
        }}
        className={`group/row relative flex h-7 shrink-0 cursor-default items-center gap-1.5 rounded-control pr-2 text-left text-ink-2 transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
          over ? "bg-accent/15 text-ink" : "hover:bg-fill data-[state=open]:bg-fill"
        }`}
      >
        <ChevronRight
          size={12}
          strokeWidth={2}
          className={`-ml-0.5 shrink-0 text-ink-3 transition-transform duration-150 ${open ? "rotate-90" : ""}`}
        />
        <Folder size={13} strokeWidth={1.75} className="shrink-0 text-ink-3" />
        {renaming ? (
          <RenameField renameKey={renameKey} title={folder.name} />
        ) : (
          <>
            <span className="min-w-0 flex-1 truncate text-[12.5px]">{folder.name}</span>
            <MoreButton entries={menu} className="hidden group-hover/row:flex data-[state=open]:flex" />
          </>
        )}
      </motion.div>
    </ItemMenu>
  );
}

// ── Inbox ──

function InboxItems({ query }: { query: string }) {
  useTick();
  const inbox = useInbox();
  const setOrder = useContext(TellOrder);
  const threads = useThreads();
  const inboxMenu = useInboxMenu();
  // Open ones first.
  const visible = (inbox.data ?? [])
    .filter(
      (item) =>
        matches(query, item.title, item.detail),
    )
    .sort(
      (a, b) =>
        Number(Boolean(a.resolvedAt)) - Number(Boolean(b.resolvedAt)) ||
        Number(needsAnswer(b)) - Number(needsAnswer(a)) ||
        b.updatedAt.localeCompare(a.updatedAt),
    );
  const target = (item: InboxItem): PanelContent =>
    item.source.kind === "thread" && item.source.id
      ? { kind: "thread", id: item.source.id }
      : { kind: "inbox" };
  const order = visible.map((i) => i.id).join(",");
  useEffect(
    () =>
      setOrder(visible.filter((i) => i.source.kind === "thread").map(target)),
    [order], // eslint-disable-line react-hooks/exhaustive-deps
  );

  if (inbox.isLoading) return null;
  if (!visible.length)
    return <Empty>{query ? "Nothing matches." : "Nothing to review."}</Empty>;
  return (
    <>
      {visible.map((item) => {
        const thread =
          item.source.kind === "thread"
            ? threads.data?.find((t) => t.id === item.source.id)
            : undefined;
        return (
          <Row
            key={item.id}
            content={target(item)}
            mark={
              thread ? (
                <StatusMark status={thread.status} />
              ) : (
                <span
                  className={`m-[4px] block size-[7px] rounded-full ${item.readAt ? "bg-line-strong" : "bg-accent"}`}
                />
              )
            }
            title={item.title}
            meta={<TileOf id={item.projectId ?? null} size={14} />}
            strong={!item.readAt && !item.resolvedAt}
            time={ago(item.updatedAt)}
            menu={() => inboxMenu(item)}
          />
        );
      })}
    </>
  );
}

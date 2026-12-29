// The splits: side by side, each a stack of tabs, with a draggable edge between them.
// Splits fill the window and never scroll sideways.
import { lazy, Suspense, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeftToLine, ArrowRightToLine, Columns2, Plus, X } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { viewKey } from "@/lib/designs";
import { ease, spring } from "@/lib/motion";
import {
  isThread,
  MIN_PANE_WIDTH,
  PanelKeyContext,
  ProjectContext,
  room,
  tabsOf,
  usePanelKey,
  usePanels,
  type Pane,
  type Panel,
  type PanelContent,
} from "@/lib/panels";
import { BrowserPanel } from "@/components/browser/browser-panel";
import { NewThread, ThreadList, ThreadView } from "@/components/agents/agents";
import { ImportPage } from "@/components/agents/import";
import { Inbox } from "@/components/inbox";
import { Projects } from "@/components/projects";
import { Settings } from "@/components/settings/settings";
import { ItemMenu, type MenuEntry } from "@/components/item-menu";
import { CanvasPanel } from "@/components/design/canvas";
import { DesignIndex } from "@/components/design/design-index";
import { StylesPanel } from "@/components/design/styles";
import { CodeIndex } from "@/components/code/code-index";
import { keepTab } from "@/lib/files";
import { fileKey } from "@/lib/tree";
import { useDescribe, type Described } from "./describe";
import { TileOf } from "@/components/project-pick";
import { StartPage } from "./start-page";

// The editor and its Tiptap and Yjs code load when a note first opens.
const ChangesPanel = lazy(() => import("@/components/changes/changes-panel").then((m) => ({ default: m.ChangesPanel })));
const NoteList = lazy(() => import("@/components/notes/notes").then((m) => ({ default: m.NoteList })));
const NotePanel = lazy(() => import("@/components/notes/notes").then((m) => ({ default: m.NotePanel })));

// So does Monaco, when a file first opens.
const CodePanel = lazy(() => import("@/components/code/code-panel").then((m) => ({ default: m.CodePanel })));

/** The gap between splits, which is also the handle that drags their shared edge. The theme says how wide (window.css). */
const gapOf = (el: HTMLElement) => parseFloat(getComputedStyle(el).getPropertyValue("--gap")) || 0;
const TAB_DRAG = "application/x-flowade-tab";

room.toSplit = (pane) => (document.querySelector(`[data-pane="${pane}"]`)?.clientWidth ?? 0) >= 640;

/** What makes a tab's content a different thing, so it fades in when it changes. */
export function contentKey(content: PanelContent) {
  switch (content.kind) {
    case "thread":
    case "note":
    case "browser":
      return `${content.kind}:${content.id}`;
    case "canvas":
      return `canvas:${viewKey(content.id, content.component)}`;
    case "styles":
      return `styles:${content.root}`;
    case "file":
      return `file:${content.root}/${content.path}`;
    case "changes":
      return `changes:${content.threadId}:${content.root ?? ""}:${content.all ? "all" : (content.pull ?? "")}`;
    default:
      return content.kind;
  }
}

export function Splits() {
  const panes = usePanels((s) => s.panes);
  const setSizes = usePanels((s) => s.setSizes);
  const row = useRef<HTMLDivElement>(null);
  // While an edge is dragged the splits follow the pointer exactly; otherwise they spring.
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ x: number; left: Pane; right: Pane; perWeight: number } | null>(null);

  const startDrag = (index: number, event: React.PointerEvent) => {
    const el = row.current;
    const left = panes[index - 1];
    const right = panes[index];
    if (!el || !left || !right) return;
    const total = panes.reduce((sum, p) => sum + p.size, 0);
    const usable = el.clientWidth - gapOf(el) * (panes.length - 1);
    drag.current = { x: event.clientX, left, right, perWeight: usable / total };
    setDragging(true);
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  };

  const moveDrag = (event: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const pair = d.left.size + d.right.size;
    const min = MIN_PANE_WIDTH / d.perWeight;
    const left = Math.min(pair - min, Math.max(min, d.left.size + (event.clientX - d.x) / d.perWeight));
    setSizes({ [d.left.id]: left, [d.right.id]: pair - left });
  };

  const endDrag = () => {
    drag.current = null;
    setDragging(false);
  };

  return (
    <div ref={row} className={`flex min-h-0 min-w-0 flex-1 ${dragging ? "cursor-col-resize select-none" : ""}`}>
      <AnimatePresence initial={false}>
        {panes.map((pane, index) => (
          <motion.div
            key={pane.id}
            className="flex min-w-0"
            style={{ flexBasis: 0 }}
            initial={{ flexGrow: 0.0001, opacity: 0 }}
            animate={{ flexGrow: pane.size, opacity: 1 }}
            exit={{ flexGrow: 0.0001, opacity: 0 }}
            transition={dragging ? { duration: 0 } : spring}
          >
            {index > 0 && (
              <div
                role="separator"
                aria-orientation="vertical"
                title="Drag to resize. Double-click to even out."
                onPointerDown={(event) => startDrag(index, event)}
                onPointerMove={moveDrag}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                onDoubleClick={() => {
                  const left = panes[index - 1]!;
                  const half = (left.size + pane.size) / 2;
                  setSizes({ [left.id]: half, [pane.id]: half });
                }}
                className="group relative z-10 flex w-(--gap) shrink-0 cursor-col-resize justify-center"
              >
                {/* Wide enough to grab where the splits touch. */}
                <span className="absolute inset-y-0 left-1/2 w-2 -translate-x-1/2" />
                <span className="my-3 w-[2px] rounded-full bg-transparent transition-colors duration-150 group-hover:bg-accent/60 group-active:bg-accent" />
              </div>
            )}
            <PaneView pane={pane} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

function PaneView({ pane }: { pane: Pane }) {
  const held = usePanels(useShallow((s) => tabsOf(s.panels, pane.id)));
  const isFocused = usePanels((s) => s.panels.find((p) => p.key === s.focused)?.pane === pane.id);
  const several = usePanels((s) => s.panes.length > 1);
  const focus = usePanels((s) => s.focus);
  const place = usePanels((s) => s.place);
  const active = held.find((t) => t.key === pane.active) ?? held[0];
  const describe = useDescribe();
  // The sidebar has the threads. With nothing else open there is no row of tabs.
  const tabs = held.filter((t) => !isThread(t.content));

  return (
    <section
      data-pane={pane.id}
      data-panel
      data-focused={(isFocused && several) || undefined}
      // Focus first, so whatever a click opens goes beside this split.
      onPointerDownCapture={() => active && focus(active.key)}
      onFocusCapture={() => active && focus(active.key)}
      // Anywhere on a split without a row of tabs takes a tab.
      onDragOver={(event) => {
        if (!tabs.length && event.dataTransfer.types.includes(TAB_DRAG)) event.preventDefault();
      }}
      onDrop={(event) => {
        const key = !tabs.length && event.dataTransfer.getData(TAB_DRAG);
        if (key) place(key, pane.id, null);
      }}
      className={`relative flex min-w-0 flex-1 flex-col overflow-hidden rounded-panel border bg-surface shadow-panel transition-[border-color] duration-200 ${
        isFocused && several ? "border-accent/70" : "border-line"
      }`}
    >
      {tabs.length > 0 && <TabBar pane={pane} tabs={tabs} />}
      {active && (
        <PanelKeyContext.Provider value={active.key}>
          <motion.div
            key={`${active.key}:${contentKey(active.content)}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={ease}
            className="flex min-h-0 min-w-0 flex-1"
          >
            <PanelBody content={active.content} projectId={describe(active).projectId} />
          </motion.div>
        </PanelKeyContext.Provider>
      )}
    </section>
  );
}

function TabBar({ pane, tabs }: { pane: Pane; tabs: Panel[] }) {
  const newTab = usePanels((s) => s.newTab);
  const place = usePanels((s) => s.place);
  const describe = useDescribe();
  const [over, setOver] = useState(false);

  return (
    <div
      data-tabs
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes(TAB_DRAG)) return;
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        setOver(false);
        const key = event.dataTransfer.getData(TAB_DRAG);
        if (key) place(key, pane.id, null);
      }}
      className={`flex h-9 shrink-0 items-center gap-0.5 border-b border-line px-1.5 transition-colors ${over ? "bg-accent/5" : "bg-sunken"}`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto [scrollbar-width:none]">
        <AnimatePresence initial={false}>
          {tabs.map((tab) => (
            <Tab
              key={tab.key}
              tab={tab}
              pane={pane}
              active={tab.key === pane.active}
              label={describe(tab)}
            />
          ))}
        </AnimatePresence>
      </div>
      <button
        type="button"
        title="New tab (⌘T)"
        onClick={() => newTab(pane.id)}
        className="flex size-6 shrink-0 items-center justify-center rounded-xs text-ink-3 hover:bg-fill hover:text-ink-2"
      >
        <Plus size={14} strokeWidth={1.75} />
      </button>
    </div>
  );
}

function Tab({
  tab,
  pane,
  active,
  label,
}: {
  tab: Panel;
  pane: Pane;
  active: boolean;
  label: Described;
}) {
  const focus = usePanels((s) => s.focus);
  const close = usePanels((s) => s.close);
  const place = usePanels((s) => s.place);
  const Icon = label.icon;

  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={ease}
      className="flex shrink-0"
    >
    <ItemMenu entries={() => tabMenu(tab.key)}>
    <div
      draggable
      data-tab={active ? "active" : ""}
      onDragStart={(event) => {
        event.dataTransfer.setData(TAB_DRAG, tab.key);
        event.dataTransfer.effectAllowed = "move";
      }}
      onDragOver={(event) => {
        if (event.dataTransfer.types.includes(TAB_DRAG)) event.preventDefault();
      }}
      onDrop={(event) => {
        event.stopPropagation();
        const key = event.dataTransfer.getData(TAB_DRAG);
        if (key) place(key, pane.id, tab.key);
      }}
      onClick={() => focus(tab.key)}
      onDoubleClick={() => tab.content.kind === "file" && keepTab(fileKey(tab.content.root, tab.content.path))}
      onAuxClick={(event) => event.button === 1 && close(tab.key)}
      title={label.label}
      className={`group relative flex h-7 max-w-[220px] min-w-[96px] shrink-0 cursor-default items-center gap-1.5 rounded-control pr-1 pl-2.5 ${
        active ? "text-ink" : "text-ink-3 hover:text-ink-2"
      }`}
    >
      {active && (
        <motion.span
          data-tab-mark
          layoutId={`tab-active-${pane.id}`}
          transition={spring}
          className="absolute inset-0 rounded-control border border-line bg-lifted shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
        />
      )}
      <Icon size={13} strokeWidth={1.75} className="relative shrink-0" />
      <span className="relative flex empty:hidden">
        <TileOf id={label.projectId} size={14} />
      </span>
      <span className={`relative min-w-0 flex-1 truncate text-[12.5px] ${label.preview ? "italic" : ""}`}>{label.label}</span>
      <button
        type="button"
        title={label.unsaved ? "Not saved. Close tab (⌘W)" : "Close tab (⌘W)"}
        onClick={(event) => {
          event.stopPropagation();
          close(tab.key);
        }}
        className={`relative flex size-5 shrink-0 items-center justify-center rounded-xs text-ink-3 hover:bg-fill hover:text-ink-2 ${
          active || label.unsaved ? "opacity-100" : "opacity-0 group-hover:opacity-100"
        }`}
      >
        {/* A dot for changes that aren't saved, until the pointer is there to close it. */}
        {label.unsaved && <span className="size-2 rounded-full bg-ink-2 group-hover:hidden" />}
        <X size={12} strokeWidth={1.75} className={label.unsaved ? "hidden group-hover:block" : ""} />
      </button>
    </div>
    </ItemMenu>
    </motion.div>
  );
}

/** A tab's menu: closing it and its neighbours, and moving it between splits. */
function tabMenu(key: string): MenuEntry[] {
  const state = usePanels.getState();
  const tab = state.panels.find((p) => p.key === key);
  if (!tab) return [];
  const held = tabsOf(state.panels, tab.pane);
  const siblings = held.filter((p) => !isThread(p.content));
  const index = siblings.findIndex((p) => p.key === key);
  const at = state.panes.findIndex((p) => p.id === tab.pane);
  const alone = held.length === 1;
  const hasRight = at < state.panes.length - 1;
  const closeAll = (keys: string[]) => keys.forEach((k) => usePanels.getState().close(k));
  return [
    { label: "Close tab", icon: X, shortcut: "⌘W", onSelect: () => state.close(key) },
    siblings.length > 1 && {
      label: "Close other tabs",
      icon: X,
      onSelect: () => closeAll(siblings.filter((p) => p.key !== key).map((p) => p.key)),
    },
    index < siblings.length - 1 && {
      label: "Close tabs to the right",
      icon: X,
      onSelect: () => closeAll(siblings.slice(index + 1).map((p) => p.key)),
    },
    "-",
    (hasRight || !alone) && {
      label: hasRight ? "Move to next split" : "Move to new split",
      icon: hasRight ? ArrowRightToLine : Columns2,
      shortcut: "⇧⌥⌘→",
      onSelect: () => state.move(1, key),
    },
    at > 0 && {
      label: "Move to previous split",
      icon: ArrowLeftToLine,
      shortcut: "⇧⌥⌘←",
      onSelect: () => state.move(-1, key),
    },
  ];
}

/** What a panel shows. Everything in it is about the project that is from, if it is from one. */
export function PanelBody({ content, projectId }: { content: PanelContent; projectId: string | null }) {
  return (
    <ProjectContext.Provider value={projectId}>
      <Body content={content} />
    </ProjectContext.Provider>
  );
}

function Body({ content }: { content: PanelContent }): ReactNode {
  const key = usePanelKey()!;
  switch (content.kind) {
    case "start":
      return <StartPage />;
    case "agents":
      return <ThreadList />;
    case "thread":
      return content.id ? <ThreadView key={content.id} id={content.id} /> : <NewThread />;
    case "changes":
      return (
        <Suspense fallback={null}>
          <ChangesPanel content={content} />
        </Suspense>
      );
    case "notes":
      return (
        <Suspense fallback={null}>
          <NoteList />
        </Suspense>
      );
    case "note":
      return (
        <Suspense fallback={null}>
          <NotePanel key={content.id} id={content.id} />
        </Suspense>
      );
    case "inbox":
      return <Inbox />;
    case "projects":
      return <Projects />;
    case "import":
      return <ImportPage />;
    case "settings":
      return <Settings tab={content.tab} />;
    case "design":
      return <DesignIndex />;
    case "canvas":
      return <CanvasPanel key={viewKey(content.id, content.component)} id={content.id} component={content.component} />;
    case "code":
      return <CodeIndex />;
    case "file":
      return (
        <Suspense fallback={null}>
          <CodePanel key={`${content.root}/${content.path}`} root={content.root} path={content.path} panelKey={key} />
        </Suspense>
      );
    case "browser":
      return <BrowserPanel key={content.id} id={content.id} url={content.url} />;
    case "styles":
      return <StylesPanel key={content.root} root={content.root} />;
  }
}

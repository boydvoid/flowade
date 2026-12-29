// The terminal dock, from design/screens/terminal.elyx: under the splits, with a strip of
// terminals and the front one's shells in splits.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Columns2, Copy, Eraser, Plus, Rows2, SquareTerminal, X, type LucideIcon } from "lucide-react";
import { ItemMenu, type MenuEntry } from "@/components/item-menu";
import { toast } from "@/components/overlays";
import { ease, spring } from "@/lib/motion";
import { usePanels } from "@/lib/panels";
import { layoutOf, shellIds, type Edge } from "@/lib/terminal-layout";
import {
  attach,
  clearShell,
  closeShells,
  DOCK_ATTR,
  focusShell,
  newTerminal,
  refreshInfo,
  selectionOf,
  setFolderSource,
  splitTerminal,
  toggleDock,
  useShellInfo,
} from "@/lib/terminal-sessions";
import { MIN_DOCK_HEIGHT, useTerminals, type TerminalTab } from "@/lib/terminals";
import { useProjects, useThreads } from "@/lib/threads";

/** The gap above the dock, which is also the handle that resizes it. */
const HANDLE = 8;
/** What the splits above always keep. */
const MIN_ABOVE = 160;
const MIN_SHELL = 80;
const INFO_MS = 1500;

/** New terminals open where the focused thread works, or in the folder of the project last used. */
export function useFolderSource() {
  const threads = useThreads().data;
  const projects = useProjects().data;
  useEffect(() => {
    setFolderSource(() => {
      const { panels, focused, project, bench, chat } = usePanels.getState();
      const content = panels.find((p) => p.key === focused)?.content;
      const id = bench ? chat.threadId : content?.kind === "thread" ? content.id : content?.kind === "changes" ? content.threadId : null;
      const thread = id ? threads?.find((t) => t.id === id) : null;
      return thread?.cwd ?? projects?.find((p) => p.id === project)?.folders[0] ?? null;
    });
  }, [threads, projects]);
}

/** The height of the column the dock shares with the splits. */
function useColumnHeight(ref: React.RefObject<HTMLElement | null>) {
  const [height, setHeight] = useState(Infinity);
  useEffect(() => {
    const column = ref.current?.parentElement;
    if (!column) return;
    const watch = new ResizeObserver(() => setHeight(column.clientHeight));
    watch.observe(column);
    return () => watch.disconnect();
  }, [ref]);
  return height;
}

/** Keeps a terminal there while they show, and their names on what each shell is doing. */
function useShells(open: boolean, tabs: TerminalTab[]) {
  useEffect(() => {
    if (open && !useTerminals.getState().tabs.length) useTerminals.getState().add();
  }, [open]);

  // Names follow what each shell is doing.
  const shells = tabs.flatMap((t) => shellIds(t.root)).join(" ");
  useEffect(() => {
    if (!open || !shells) return;
    const look = () => void refreshInfo(shells.split(" ")).catch(() => {});
    const soon = setTimeout(look, 300);
    const timer = setInterval(look, INFO_MS);
    return () => {
      clearTimeout(soon);
      clearInterval(timer);
    };
  }, [open, shells]);
}

/** The terminals as a panel on the bench, which has its own header and close button. */
export function TerminalPanel() {
  const tabs = useTerminals((s) => s.tabs);
  const active = useTerminals((s) => s.active);
  useShells(true, tabs);
  const front = tabs.find((t) => t.id === active);
  return (
    <section {...{ [DOCK_ATTR]: "" }} aria-label="Terminal" className="flex min-h-0 min-w-0 flex-1 flex-col bg-terminal">
      <Strip tabs={tabs} active={active} inPanel />
      {front && <Shells key={front.id} tab={front} />}
    </section>
  );
}

export function TerminalDock() {
  useFolderSource();
  const open = useTerminals((s) => s.open);
  const wanted = useTerminals((s) => s.height);
  const setHeight = useTerminals((s) => s.setHeight);
  const tabs = useTerminals((s) => s.tabs);
  const active = useTerminals((s) => s.active);
  const front = tabs.find((t) => t.id === active);
  useShells(open, tabs);
  const drag = useRef<{ y: number; height: number } | null>(null);
  const marker = useRef<HTMLSpanElement>(null);
  const column = useColumnHeight(marker);
  const max = column - MIN_ABOVE - HANDLE;
  // A smaller window shrinks the dock without forgetting the height it was given.
  const height = Math.max(MIN_DOCK_HEIGHT, Math.min(max, wanted));
  const [resizing, setResizing] = useState(false);

  const endDrag = () => {
    drag.current = null;
    setResizing(false);
  };

  return (
    <>
    <span ref={marker} hidden />
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          key="dock"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: height + HANDLE, opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={resizing ? { duration: 0 } : spring}
          className="shrink-0 overflow-hidden"
        >
          {/* Full height while it slides, so the shells don't resize on every frame. */}
          <div className="flex flex-col" style={{ height: height + HANDLE }}>
          <div
            role="separator"
            aria-orientation="horizontal"
            title="Drag to resize"
            onPointerDown={(event) => {
              drag.current = { y: event.clientY, height };
              setResizing(true);
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={(event) => {
              const d = drag.current;
              if (!d) return;
              setHeight(Math.round(Math.max(MIN_DOCK_HEIGHT, Math.min(max, d.height + d.y - event.clientY))));
            }}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            className="group flex shrink-0 cursor-row-resize flex-col justify-center"
            style={{ height: HANDLE }}
          >
            <span className="mx-3 h-[2px] rounded-full bg-transparent transition-colors duration-150 group-hover:bg-accent/60 group-active:bg-accent" />
          </div>
          <section
            {...{ [DOCK_ATTR]: "" }}
            aria-label="Terminal"
            className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-panel border border-line bg-terminal shadow-panel"
          >
            <Strip tabs={tabs} active={active} />
            {front && <Shells key={front.id} tab={front} />}
          </section>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
    </>
  );
}

function Strip({ tabs, active, inPanel = false }: { tabs: TerminalTab[]; active: string | null; inPanel?: boolean }) {
  const show = useTerminals((s) => s.show);
  return (
    // Buttons here leave the keyboard in the shell.
    <div
      onMouseDown={(event) => event.preventDefault()}
      className="flex h-9 shrink-0 items-center gap-0.5 border-b border-terminal-line px-1.5"
    >
      <div className="flex min-w-0 items-center gap-0.5 overflow-x-auto [scrollbar-width:none]">
        {tabs.map((tab) => (
          <TabButton
            key={tab.id}
            tab={tab}
            active={tab.id === active}
            onShow={() => {
              show(tab.id);
              focusShell();
            }}
          />
        ))}
      </div>
      <StripButton title="New terminal (⌃⇧`)" icon={Plus} onClick={newTerminal} />
      <span className="flex-1" />
      <StripButton title="Split right (⌘D)" icon={Columns2} onClick={() => void splitTerminal("row")} />
      <StripButton title="Split down (⇧⌘D)" icon={Rows2} onClick={() => void splitTerminal("column")} />
      {!inPanel && <StripButton title="Hide the terminal (⌃`)" icon={ChevronDown} onClick={() => toggleDock({ focusFirst: false })} />}
    </div>
  );
}

function TabButton({ tab, active, onShow }: { tab: TerminalTab; active: boolean; onShow: () => void }) {
  const info = useShellInfo((s) => s[tab.active]);
  const shells = shellIds(tab.root);
  const busy = useShellInfo((s) => shells.some((id) => s[id]?.running));
  // The program in front, or the folder the shell is in.
  const label = info?.running ?? info?.cwd?.split("/").findLast(Boolean) ?? "Terminal";
  return (
    <div
      role="tab"
      aria-selected={active}
      onClick={onShow}
      onAuxClick={(event) => event.button === 1 && void closeShells(shells)}
      title={info?.cwd ?? undefined}
      className={`group flex h-[26px] max-w-[200px] shrink-0 items-center gap-1.5 rounded-control pr-1 pl-2 transition-colors ${
        active ? "bg-terminal-raised text-terminal-ink" : "text-terminal-dim hover:text-terminal-ink"
      }`}
    >
      <SquareTerminal size={13} strokeWidth={1.75} className="shrink-0 text-terminal-dim" />
      <span className="min-w-0 truncate text-[12px]">{label}</span>
      {busy && <span title="Running" className="size-1.5 shrink-0 rounded-full bg-terminal-green" />}
      <button
        type="button"
        title="Close terminal"
        onClick={(event) => {
          event.stopPropagation();
          void closeShells(shells);
        }}
        className={`flex size-5 shrink-0 items-center justify-center rounded-xs text-terminal-dim hover:text-terminal-ink ${
          active ? "" : "opacity-0 group-hover:opacity-100"
        }`}
      >
        <X size={12} strokeWidth={1.75} />
      </button>
    </div>
  );
}

function StripButton({ title, icon: Icon, onClick }: { title: string; icon: LucideIcon; onClick: () => void }) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className="flex size-[26px] shrink-0 items-center justify-center rounded-control text-terminal-dim transition-colors hover:bg-terminal-raised hover:text-terminal-ink"
    >
      <Icon size={14} strokeWidth={1.75} />
    </button>
  );
}

const percent = (n: number) => `${n * 100}%`;

function Shells({ tab }: { tab: TerminalTab }) {
  const area = useRef<HTMLDivElement>(null);
  const { shells, edges } = layoutOf(tab.root);
  return (
    <motion.div
      ref={area}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={ease}
      className="relative min-h-0 flex-1"
    >
      {shells.map((shell) => (
        <div
          key={shell.id}
          className="absolute flex"
          style={{ left: percent(shell.x), top: percent(shell.y), width: percent(shell.w), height: percent(shell.h) }}
        >
          <ItemMenu entries={() => shellMenu(shell.id)}>
            <Shell id={shell.id} dimmed={shells.length > 1 && shell.id !== tab.active} />
          </ItemMenu>
        </div>
      ))}
      {edges.map((edge) => (
        <EdgeHandle key={edge.id} edge={edge} area={area} />
      ))}
    </motion.div>
  );
}

function Shell({ id, dimmed, ...props }: { id: string; dimmed: boolean; children?: ReactNode }) {
  const pane = useRef<HTMLDivElement>(null);
  const activate = useTerminals((s) => s.activate);
  useEffect(() => attach(id, pane.current!), [id]);
  return (
    <div
      {...props}
      onFocusCapture={() => activate(id)}
      className={`min-w-0 flex-1 py-2 pr-1 pl-3 transition-opacity duration-150 ${dimmed ? "opacity-60" : ""}`}
    >
      <div ref={pane} className="h-full w-full overflow-hidden" />
    </div>
  );
}

/** The hairline between two sides of a split. Drag it to resize; double-click evens them out. */
function EdgeHandle({ edge, area }: { edge: Edge; area: React.RefObject<HTMLDivElement | null> }) {
  const resize = useTerminals((s) => s.resize);
  const row = edge.direction === "row";
  const at = row ? edge.area.x + edge.area.w * edge.ratio : edge.area.y + edge.area.h * edge.ratio;
  return (
    <div
      role="separator"
      aria-orientation={row ? "vertical" : "horizontal"}
      onMouseDown={(event) => event.preventDefault()}
      onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
      onPointerMove={(event) => {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
        const whole = area.current!.getBoundingClientRect();
        const start = row ? whole.left + whole.width * edge.area.x : whole.top + whole.height * edge.area.y;
        const length = row ? whole.width * edge.area.w : whole.height * edge.area.h;
        const least = Math.min(0.5, MIN_SHELL / length);
        const ratio = ((row ? event.clientX : event.clientY) - start) / length;
        resize(edge.id, Math.max(least, Math.min(1 - least, ratio)));
      }}
      onDoubleClick={() => resize(edge.id, 0.5)}
      className={`group absolute z-10 flex justify-center ${row ? "-ml-[4px] w-[9px] cursor-col-resize" : "-mt-[4px] h-[9px] cursor-row-resize flex-col"}`}
      style={
        row
          ? { left: percent(at), top: percent(edge.area.y), height: percent(edge.area.h) }
          : { top: percent(at), left: percent(edge.area.x), width: percent(edge.area.w) }
      }
    >
      <span
        className={`bg-terminal-line transition-colors group-hover:bg-accent group-active:bg-accent ${row ? "w-px" : "h-px"}`}
      />
    </div>
  );
}

function shellMenu(id: string): MenuEntry[] {
  const selected = selectionOf(id);
  return [
    selected && {
      label: "Copy",
      icon: Copy,
      shortcut: "⌘C",
      onSelect: () => void navigator.clipboard.writeText(selected).then(() => toast("Copied")),
    },
    "-",
    { label: "Split right", icon: Columns2, shortcut: "⌘D", onSelect: () => void splitTerminal("row", id) },
    { label: "Split down", icon: Rows2, shortcut: "⇧⌘D", onSelect: () => void splitTerminal("column", id) },
    "-",
    { label: "Clear", icon: Eraser, shortcut: "⌘K", onSelect: () => clearShell(id) },
    { label: "Close", icon: X, shortcut: "⌘W", onSelect: () => void closeShells([id]) },
  ];
}

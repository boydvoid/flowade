// The window as a workbench (design/components/AgentBench.html): a strip of panels with an agent on each,
// which you talk to over the panel. The chat can also have a place at the side, at the right.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { FolderPlus } from "lucide-react";
import { PERSONAL_PROJECT } from "@shared/protocol";
import { EmptyState } from "@/components/ui";
import { useFolderSource } from "@/components/terminal/dock";
import { ConnectProvider } from "@/components/agents/agents";
import { ChatThread } from "@/components/panels/chat-column";
import { MIN_CHAT, MIN_PIECE, useBench, useStrip } from "@/lib/bench";
import { usePanels, type PanelKind } from "@/lib/panels";
import { hasConnectedProvider, useProviders } from "@/lib/providers";
import { useAgents, useHomes } from "@/lib/standing";
import { useProjects } from "@/lib/threads";
import { useWindow } from "@/lib/window";
import { FromThread } from "./from-thread";
import { BenchList } from "./list";
import { Pieces } from "./pieces";
import { Strip } from "./strip";
import { focusChat } from "./tools";

const LISTS = new Set<PanelKind>(["design", "code", "notes"]);

export function BenchWindow() {
  const list = useWindow((s) => s.list);
  const page = useBench((s) => s.page);
  const pieces = useStrip();
  const out = pieces.length > 0 || page;
  const projects = useProjects();
  // Without a project, the lists of designs, files and notes have nothing in them, so they don't count.
  const listed = usePanels((s) => s.panels.every((p) => LISTS.has(p.content.kind)));
  const none = !page && listed && pieces.every((id) => id !== "web" && id !== "terminal") && projects.isSuccess && !projects.data.some((p) => p.id !== PERSONAL_PROJECT);
  const bench = out || none;
  const agents = useAgents();
  useHomes();
  // New terminals open where the thread works, also while there is none to see.
  useFolderSource();
  const wanted = useBench((s) => s.chat);
  const floor = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(Infinity);
  useEscape();

  useLayoutEffect(() => {
    const el = floor.current!;
    const measure = () => setWidth(el.offsetWidth);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  // A smaller window takes from the chat first, without forgetting the width it was given.
  const most = Math.max(MIN_CHAT, width - MIN_PIECE - 8);
  const chat = Math.max(MIN_CHAT, Math.min(wanted, most));
  const open = usePanels((s) => s.chat.open);
  const hidden = out && !none && !open;
  // Taking the last thing off the bench brings the chat back, and it stays.
  useEffect(() => {
    if ((!out || none) && !open) usePanels.getState().setChat({ open: true });
  }, [out, none, open]);
  const was = useRef(open);
  useEffect(() => {
    if (open && !was.current) focusChat();
    was.current = open;
  }, [open]);

  return (
    <div className="flex h-full bg-chrome">
      <BenchList />
      <main className={`flex min-w-0 flex-1 flex-col pr-2 pb-2 ${list ? "" : "pl-2"}`}>
        <Strip chat={hidden ? null : chat} agents={agents} />
        <div ref={floor} className="flex min-h-0 flex-1 gap-(--gap)">
          {/* Without the chat, the strip goes on to the edge of the window. */}
          <div className={`min-h-0 min-w-0 flex-1 ${bench ? "flex" : "hidden"} ${hidden && !page ? "-mr-2" : ""}`}>
            {none ? <NoProjects /> : <Pieces agents={agents} />}
          </div>
          {!hidden && (
            <div className={`relative flex ${bench ? "shrink-0" : "min-w-0 flex-1"}`} style={bench ? { width: chat } : undefined}>
              <Chat />
              {bench && <ChatEdge most={most} />}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

/** The bench before there is a project. */
const NoProjects = () => (
  <div className="flex min-w-0 flex-1 items-center justify-center p-6">
    <EmptyState
      icon={FolderPlus}
      headline="Nothing open yet"
      detail="Add a project, and its designs, files and notes can be open here. Those of several projects can be side by side."
    />
  </div>
);

function Chat() {
  const providers = useProviders();
  return (
    <section data-panel data-bench-chat aria-label="Chat" className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-panel border border-line bg-surface shadow-panel">
      {providers.isSuccess && !hasConnectedProvider(providers.data) ? <ConnectProvider /> : <ChatThread above={<FromThread />} />}
    </section>
  );
}

/** The edge between the bench and the chat. */
function ChatEdge({ most }: { most: number }) {
  const set = useBench((s) => s.set);
  const drag = useRef<{ x: number; width: number } | null>(null);
  const end = () => (drag.current = null);
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      title="Drag to resize the chat"
      onPointerDown={(event) => {
        drag.current = { x: event.clientX, width: event.currentTarget.parentElement!.offsetWidth };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const from = drag.current;
        if (from) set({ chat: Math.round(Math.min(most, Math.max(MIN_CHAT, from.width + from.x - event.clientX))) });
      }}
      onPointerUp={end}
      onPointerCancel={end}
      className="group absolute inset-y-0 -left-(--gap) z-10 flex w-(--gap) min-w-1.5 cursor-col-resize justify-center"
    >
      <span className="my-3 w-[2px] rounded-full transition-colors duration-150 group-hover:bg-accent/60 group-active:bg-accent" />
    </div>
  );
}

const TYPING = "input, textarea, select, [contenteditable=true], .xterm";
const OVER = "[role=dialog], [role=alertdialog], [role=menu], [data-menu]";

/** Esc closes Settings and the like, then the chat over a panel, and then makes a panel as wide as the window what it was. */
export function useEscape() {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      const target = event.target as Element | null;
      const typing = target?.closest?.(TYPING) && !target.closest("[data-composer]");
      if (typing || document.querySelector(OVER)) return;
      // After whatever else listens, such as a canvas that lets go of its selection first.
      setTimeout(() => {
        if (event.defaultPrevented) return;
        const { page, talk, full, fill } = useBench.getState();
        const { panes, close } = usePanels.getState();
        const open = page && panes.find((p) => p.id === "page");
        if (open) close(open.active);
        else if (talk) useBench.setState({ talk: null });
        else if (full) fill(null);
      });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

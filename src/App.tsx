import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Columns2, MessageSquare, PanelRightClose, SquareTerminal } from "lucide-react";
import { BenchWindow } from "@/components/bench/bench-window";
import { goTo, RACK, stepPiece, stepWidth, toggleChat } from "@/components/bench/tools";
import { useBench } from "@/lib/bench";
import { ChatColumn } from "@/components/panels/chat-column";
import { Jump, useJump } from "@/components/panels/jump";
import { Overlays, toast } from "@/components/overlays";
import { Splits } from "@/components/panels/splits";
import { Sidebar } from "@/components/sidebar";
import { stepList } from "@/components/sidebar-list";
import { TerminalDock } from "@/components/terminal/dock";
import { askProject, useLastProject } from "@/components/project-pick";
import { SIDEBAR_STORAGE_KEY, SidebarProvider, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { closeSettings } from "@/components/modes/list";
import { ModesWindow } from "@/components/modes/modes-window";
import { ListPanel } from "@/components/window/list-panel";
import { ThreadsBand } from "@/components/window/threads-band";
import { TopBar } from "@/components/window/top-bar";
import { useAppearance } from "@/lib/appearance";
import { useBrowserEvents } from "@/lib/browser";
import { saveFocused, useFileWatch } from "@/lib/files";
import { focusBox, goMode, modesNow, stepMode, useOwners } from "@/lib/modes";
import { ease } from "@/lib/motion";
import { useArea, usePanels } from "@/lib/panels";
import { sections } from "@/lib/sections";
import { settingsTell, useSettingsFile } from "@/lib/settings";
import { useApp } from "@/lib/store";
import { terminalKey, toggleDock } from "@/lib/terminal-sessions";
import { useTerminals } from "@/lib/terminals";
import { useThreadEvents } from "@/lib/threads";
import { useWindow } from "@/lib/window";

settingsTell.problem = (text) => toast(text);
// What is open is kept for the window that shows it: in the modes of a project, in places on a bench, or in splits of tabs.
const follow = () => {
  const { window } = useAppearance.getState();
  usePanels.getState().setBench(window === "bench" || window === "modes", window === "modes");
};
follow();
useAppearance.subscribe((now, before) => now.window !== before.window && follow());

/**
 * The app window, with one mode of a project on the screen at a time. The windows from before can be chosen in Settings: a
 * workbench, which is a strip with every kind of thing side by side and an agent on each, and two with
 * splits of tabs and the chat at the right, under a top bar or beside a sidebar.
 */
export function App() {
  useSettingsFile();
  useThreadEvents();
  useLastProject();
  usePanelKeys();
  useBrowserEvents();
  useFileWatch(useQueryClient());
  const kind = useAppearance((s) => s.window);

  return (
    // Motion follows the system's Reduce motion setting.
    <MotionConfig reducedMotion="user">
      <div className="app-window relative h-full" data-window={kind}>
        <Owners />
        {kind === "modes" ? <ModesWindow /> : kind === "bench" ? <BenchWindow /> : kind === "bar" ? <BarWindow /> : <SidebarWindow />}
        <Jump />
        <Overlays />
      </div>
    </MotionConfig>
  );
}

/** By itself, as what it follows changes often. */
function Owners() {
  useOwners();
  return null;
}

/** The Areas across the top, with the Area's list at the left and the threads over it when they are wanted (design/new-flowade). */
function BarWindow() {
  useArea();
  return (
    <div className="flex h-full flex-col">
      <TopBar />
      <div data-body className="flex min-h-0 flex-1 gap-(--gap) p-(--gap)">
        <ListPanel />
        <Work />
      </div>
      <ThreadsBand />
    </div>
  );
}

function SidebarWindow() {
  return (
    <SidebarProvider
      defaultOpen={localStorage.getItem(SIDEBAR_STORAGE_KEY) !== "false"}
      className="h-full min-h-0 bg-chrome"
      style={{ "--sidebar-width": "232px" } as React.CSSProperties}
    >
      <Sidebar />
      <Main>
        <Toolbar />
        <div className="flex min-h-0 flex-1 gap-(--gap)">
          <Work />
        </div>
      </Main>
    </SidebarProvider>
  );
}

/** What is open, the same in both windows: the splits with the terminal under them, and the chat. */
function Work() {
  return (
    <>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="flex min-h-0 min-w-0 flex-1">
          <Splits />
        </div>
        <TerminalDock />
      </div>
      <ChatColumn />
    </>
  );
}

/** Everything right of the sidebar. It gains a gutter on the left once the sidebar is hidden. */
function Main({ children }: { children: React.ReactNode }) {
  const { open } = useSidebar();
  return (
    <div
      className={`flex min-w-0 flex-1 flex-col pr-2 pb-2 transition-[padding] duration-200 ease-[cubic-bezier(0.2,0,0,1)] ${
        open ? "pl-0" : "pl-2"
      }`}
    >
      {children}
    </div>
  );
}

function Toolbar() {
  const split = usePanels((s) => s.split);
  const chatOpen = usePanels((s) => s.chat.open);
  const setChat = usePanels((s) => s.setChat);
  const terminalOpen = useTerminals((s) => s.open);
  const { open: sidebarOpen } = useSidebar();
  return (
    <div data-drag-region className="flex h-10 shrink-0 items-center justify-end gap-1">
      {/* With the sidebar hidden: room for the traffic lights, and the toggle to bring it back. */}
      <AnimatePresence initial={false}>
        {!sidebarOpen && (
          <motion.div
            data-drag-region
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={ease}
            className="mr-auto flex items-center gap-1 pl-[70px]"
          >
            <SidebarTrigger title="Show the sidebar (⌘B)" className="text-ink-3 hover:text-ink-2" />
          </motion.div>
        )}
      </AnimatePresence>
      <ToolButton title="New split (⌘\)" onClick={split}>
        <Columns2 size={15} strokeWidth={1.75} />
        <span>Split</span>
      </ToolButton>
      <ToolButton
        title={terminalOpen ? "Hide the terminal (⌃`)" : "Show the terminal (⌃`)"}
        onClick={() => toggleDock({ focusFirst: false })}
        pressed={terminalOpen}
      >
        <SquareTerminal size={15} strokeWidth={1.75} />
        <span>Terminal</span>
      </ToolButton>
      <ToolButton
        title={chatOpen ? "Hide the chat (⌘J)" : "Show the chat (⌘J)"}
        onClick={() => setChat({ open: !chatOpen })}
        pressed={chatOpen}
      >
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            key={chatOpen ? "hide" : "show"}
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.7 }}
            transition={ease}
            className="flex"
          >
            {chatOpen ? (
              <PanelRightClose size={15} strokeWidth={1.75} />
            ) : (
              <MessageSquare size={15} strokeWidth={1.75} />
            )}
          </motion.span>
        </AnimatePresence>
        <span>Chat</span>
      </ToolButton>
    </div>
  );
}

function ToolButton({
  title,
  onClick,
  pressed,
  children,
}: {
  title: string;
  onClick: () => void;
  pressed?: boolean;
  children: React.ReactNode;
}) {
  return (
    <motion.button
      type="button"
      title={title}
      aria-pressed={pressed}
      onClick={onClick}
      whileTap={{ scale: 0.96 }}
      className="flex h-7 items-center gap-1.5 rounded-control px-2 text-[12.5px] font-medium text-ink-2 hover:bg-fill hover:text-ink"
    >
      {children}
    </motion.button>
  );
}

/**
 * Keys that work anywhere. With modes ⌘1 to ⌘7 go to one, ⌥⌘← and ⌥⌘→ to the one beside, ⌘J puts the keyboard in the box,
 * ⌘T opens a web page, ⌘W closes one, and ⌘, opens and closes Settings. On a workbench ⌘1 to ⌘5 go to its panels, ⌥⌘← and ⌥⌘→ to the one beside, ⇧⌥⌘← and
 * ⇧⌥⌘→ carry the current one along, ⇧⌥⌘↑ and ⇧⌥⌘↓ make it wider and narrower, ⌘J puts the chat at the side or
 * hides it, ⌘T opens a web page and ⌘W takes the current panel off. Otherwise: ⌘N new thread, ⌘K jump, ⌘O choose the project of a new thread, ⌘1 to ⌘5 the Areas, ⌘P find a file, ⌘S save the open one, ⌥⌘↑ and
 * ⌥⌘↓ the item before or after in the Area's list, ⌘B that list, ⌘, Settings,
 * ⌘T new tab, ⌘W close the tab, ⌘\ new split, ⇧⌘[ and ⇧⌘] switch tabs, ⌥⌘← and ⌥⌘→
 * focus the split beside, ⇧⌥⌘← and ⇧⌥⌘→ move the tab to it, and ⌘J the chat column.
 * The terminal takes its keys first: ⌃` anywhere, and the ones in terminalKey while a shell
 * has the keyboard.
 */
function usePanelKeys() {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (terminalKey(event)) {
        event.preventDefault();
        return;
      }
      const panels = usePanels.getState();
      // ⌃Tab and ⌃⇧Tab switch tabs too.
      if (event.ctrlKey && event.key === "Tab") {
        event.preventDefault();
        panels.tabStep(event.shiftKey ? -1 : 1);
        return;
      }
      if (!event.metaKey || event.ctrlKey) return;
      const app = useApp.getState();
      const key = event.key.toLowerCase();
      const { modes } = useBench.getState();
      if (modes && !event.altKey && !event.shiftKey) {
        const mode = /^[1-9]$/.test(key) ? modesNow()[Number(key) - 1] : undefined;
        if (mode || key === "j" || (key === "," && closeSettings())) {
          event.preventDefault();
          if (mode) goMode(mode);
          else if (key === "j") focusBox();
          return;
        }
      }
      if (panels.bench && !modes && !event.altKey && !event.shiftKey) {
        const tool = /^[1-9]$/.test(key) ? RACK[Number(key) - 1] : undefined;
        const { at, page, hide } = useBench.getState();
        // The terminal isn't one of the panels that close() knows.
        const closes = key === "w" && at === "terminal" && !page;
        if (tool || closes || key === "j") {
          event.preventDefault();
          if (tool) goTo(tool.id);
          else if (closes) hide("terminal");
          else toggleChat();
          return;
        }
      }
      const arrow = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
      const vertical = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
      let handled = true;
      if (modes && event.altKey && arrow && !event.shiftKey) stepMode(arrow);
      else if (panels.bench && !modes && event.altKey && (arrow || (vertical && event.shiftKey))) {
        if (arrow) stepPiece(arrow, event.shiftKey);
        else stepWidth(vertical === -1 ? 1 : -1);
      } else if (vertical && event.altKey && !event.shiftKey) {
        // The item before or after in the sidebar's list.
        stepList(vertical);
      } else if (arrow && event.altKey) {
        if (event.shiftKey) panels.move(arrow);
        else panels.focusStep(arrow);
      } else if (event.shiftKey && (event.code === "BracketLeft" || event.code === "BracketRight")) {
        panels.tabStep(event.code === "BracketLeft" ? -1 : 1);
      } else if (event.altKey || event.shiftKey) {
        handled = false;
      } else if (key === "n") app.newThread();
      else if (key === "k") useJump.getState().set(!useJump.getState().open);
      else if (key === "p") useJump.getState().set(true, "file");
      else if (key === "s") handled = saveFocused();
      else if (key === "o") askProject();
      else if (key === "t") panels.newTab();
      else if (key === "w") panels.close();
      else if (key === "\\") panels.split();
      else if (key === "b" && useAppearance.getState().window !== "sidebar") useWindow.getState().setList(!useWindow.getState().list);
      else if (key === "j") panels.setChat({ open: !panels.chat.open });
      else if (key === ",") app.openSettings(modes ? "appearance" : undefined);
      else if (/^[1-9]$/.test(key) && !panels.bench && sections[Number(key) - 1]) app.openSection(sections[Number(key) - 1]!.id);
      else handled = false;
      if (handled) event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

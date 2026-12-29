// The top of the window (design/components/TopBar.html): the Areas, how the
// threads stand, search, and what else shows in the window.
import { Columns2, MessageCircle, PanelLeft, Plus, Search, SlidersHorizontal, SquareTerminal, type LucideIcon } from "lucide-react";
import { StatusMark } from "@/components/agents/parts";
import { useJump } from "@/components/panels/jump";
import { useWaiting } from "@/components/project-pick";
import { ThemeMenu } from "@/components/theme-menu";
import { usePanels } from "@/lib/panels";
import { sections } from "@/lib/sections";
import { useApp } from "@/lib/store";
import { toggleDock } from "@/lib/terminal-sessions";
import { useTerminals } from "@/lib/terminals";
import { useThreads } from "@/lib/threads";
import { useWindow } from "@/lib/window";
import { OPENER } from "./threads-band";

export function TopBar() {
  const area = usePanels((s) => s.area);
  const split = usePanels((s) => s.split);
  const chat = usePanels((s) => s.chat.open);
  const setChat = usePanels((s) => s.setChat);
  const terminal = useTerminals((s) => s.open);
  const { list, setList } = useWindow();
  const { openSection, openSettings, newThread } = useApp();
  const inSettings = usePanels((s) => s.panels.find((p) => p.key === s.focused)?.content.kind === "settings");
  const waiting = useWaiting();

  return (
    <header data-drag-region className="top-bar">
      <Square title={list ? "Hide the list (⌘B)" : "Show the list (⌘B)"} icon={PanelLeft} pressed={list} onClick={() => setList(!list)} />
      <nav aria-label="Areas">
        {sections.map(({ id, label, icon: Icon }, i) => (
          <button
            key={id}
            type="button"
            title={`${label} (⌘${i + 1})`}
            aria-label={label}
            aria-current={area === id ? "true" : undefined}
            onClick={() => openSection(id)}
            className="bar-button place"
          >
            <Icon size={14} strokeWidth={1.75} />
            <span>{label}</span>
            {id === "inbox" && waiting > 0 && <b>{waiting}</b>}
          </button>
        ))}
      </nav>
      <ThreadsButton />
      <button type="button" title="Search (⌘K)" onClick={() => useJump.getState().set(true)} className="bar-button find">
        <Search size={14} strokeWidth={1.75} />
        <span>Search</span>
        <kbd>⌘K</kbd>
      </button>
      <span className="views">
        <Square title="New split (⌘\)" icon={Columns2} onClick={split} />
        <Square title={terminal ? "Hide the terminal (⌃`)" : "Show the terminal (⌃`)"} icon={SquareTerminal} pressed={terminal} onClick={() => toggleDock({ focusFirst: false })} />
        <Square title={chat ? "Hide the chat (⌘J)" : "Show the chat (⌘J)"} icon={MessageCircle} pressed={chat} onClick={() => setChat({ open: !chat })} />
      </span>
      <ThemeMenu bar />
      <Square title="Settings (⌘,)" icon={SlidersHorizontal} pressed={inSettings} onClick={() => openSettings()} />
      <button type="button" title="New thread (⌘N)" onClick={() => newThread()} className="bar-button start">
        <Plus size={14} strokeWidth={2} />
        <span>New thread</span>
      </button>
    </header>
  );
}

function Square({ title, icon: Icon, pressed, onClick }: { title: string; icon: LucideIcon; pressed?: boolean; onClick: () => void }) {
  return (
    <button type="button" title={title} aria-label={title} aria-pressed={pressed} onClick={onClick} className="bar-button square">
      <Icon size={14} strokeWidth={1.75} />
    </button>
  );
}

/** How the threads stand. Opens and closes them over the window. */
function ThreadsButton() {
  const { threads: open, setThreads } = useWindow();
  const threads = useThreads();
  const mine = (threads.data ?? []).filter((t) => !t.finishedAt);
  const waiting = mine.filter((t) => t.status === "needsYou").length;
  const working = mine.filter((t) => t.status === "running").length;
  const says =
    [waiting > 0 && `${waiting} need${waiting === 1 ? "s" : ""} you`, working > 0 && `${working} working`].filter(Boolean).join(", ") || "Threads";
  return (
    <button
      type="button"
      {...{ [OPENER]: "" }}
      title={open ? "Hide the threads" : `Show the threads${says === "Threads" ? "" : `: ${says}`}`}
      aria-expanded={open}
      onClick={() => setThreads(!open)}
      className="bar-button threads"
    >
      <span className="flex scale-[0.87]">
        <StatusMark status={waiting ? "needsYou" : working ? "running" : "idle"} />
      </span>
      <span className="says">{says}</span>
      {waiting + working > 0 && <b className="count">{waiting + working}</b>}
    </button>
  );
}

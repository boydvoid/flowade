// The thread's name in the small chat. Pressing it lists the project's threads, and picking one changes the chat
// while the mode stays on the screen (design/components/ThreadMenu.html).
import { useEffect, useRef, useState } from "react";
import { ChevronsUpDown, Plus, Search } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { StatusMark } from "@/components/agents/parts";
import { useToggle } from "@/components/menu";
import { familiesIn } from "@/components/sidebar-list";
import { focusBox } from "@/lib/modes";
import { pop } from "@/lib/motion";
import { bringChat, usePanels } from "@/lib/panels";
import { useApp } from "@/lib/store";
import { ago, useThread, useThreads } from "@/lib/threads";

/** `onPick`: another thread is on its way to the chat. */
export function ThreadName({ onPick }: { onPick: () => void }) {
  const id = usePanels((s) => s.chat.threadId);
  const title = useThreads().data?.find((t) => t.id === id)?.title;
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, [open]);

  // A thread has no box to write in until it has loaded.
  const going = useRef(false);
  const ready = useThread(id).data !== undefined || id === null;
  useEffect(() => {
    if (!going.current || !ready) return;
    going.current = false;
    focusBox();
  }, [id, ready]);

  const close = () => {
    setOpen(false);
    focusBox();
  };
  const toggle = useToggle(open, (on) => (on ? setOpen(true) : close()));
  const pick = (to: string | null) => {
    if (to !== id) {
      going.current = true;
      onPick();
      bringChat(to);
    }
    // A new thread from here is no sub thread.
    if (to === null) useApp.setState({ subOf: null });
    close();
  };
  return (
    <div
      ref={ref}
      className="thread-name"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        // Only the list closes, and the chat stays.
        event.preventDefault();
        event.stopPropagation();
        close();
      }}
    >
      <button type="button" title="Change the thread" aria-haspopup="dialog" aria-expanded={open} onMouseDown={(event) => event.preventDefault()} onClick={toggle}>
        <strong>{title ?? "New thread"}</strong>
        <ChevronsUpDown size={13} strokeWidth={1.75} />
      </button>
      <AnimatePresence>{open && <ThreadMenu current={id} onPick={pick} />}</AnimatePresence>
    </div>
  );
}

function ThreadMenu({ current, onPick }: { current: string | null; onPick: (id: string | null) => void }) {
  const project = usePanels((s) => s.project);
  const threads = useThreads().data;
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(-1);
  const list = useRef<HTMLDivElement>(null);
  const typed = query.trim().toLowerCase();
  // In the order of the sidebar.
  const rows = (project === null ? [] : familiesIn(threads, project))
    .flatMap(({ thread, subs }) => [{ thread, sub: false }, ...subs.map((sub) => ({ thread: sub, sub: true }))])
    .filter(({ thread }) => thread.title.toLowerCase().includes(typed));
  useEffect(() => {
    list.current?.querySelector("[data-active]")?.scrollIntoView({ block: "nearest" });
  }, [active]);
  // It opens with the thread of the chat in sight.
  useEffect(() => {
    list.current?.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest" });
  }, []);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.nativeEvent.isComposing || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === "ArrowDown") setActive(Math.min(active + 1, rows.length - 1));
    else if (event.key === "ArrowUp") setActive(active < 0 ? rows.length - 1 : Math.max(active - 1, 0));
    else if (event.key === "Enter") {
      const row = rows[active];
      if (row) onPick(row.thread.id);
    } else return;
    event.preventDefault();
  };
  return (
    <motion.div {...pop} initial={{ ...pop.initial, opacity: 1 }} role="dialog" aria-label="Change the thread" className="thread-menu">
      <label>
        <Search size={14} strokeWidth={1.75} />
        <input
          autoFocus
          value={query}
          placeholder="Find a thread"
          aria-label="Find a thread"
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(event.target.value.trim() ? 0 : -1);
          }}
          onKeyDown={onKeyDown}
        />
      </label>
      <div ref={list} className="rows">
        {rows.map(({ thread, sub }, index) => (
          <button
            key={thread.id}
            type="button"
            aria-current={thread.id === current || undefined}
            data-active={index === active || undefined}
            data-sub={(sub && !typed) || undefined}
            data-asks={thread.status === "needsYou" || undefined}
            onClick={() => onPick(thread.id)}
          >
            <span className="flex shrink-0 scale-[0.87]">
              <StatusMark status={thread.status} agent={thread.providerId} />
            </span>
            <span className="min-w-0 flex-1 truncate">{thread.title}</span>
            <time>{ago(thread.updatedAt)}</time>
          </button>
        ))}
        {rows.length === 0 && <p>{typed ? "No thread is called that" : "No threads yet"}</p>}
      </div>
      <div className="new">
        <button type="button" onClick={() => onPick(null)}>
          <Plus size={14} strokeWidth={1.75} />
          New thread
        </button>
      </div>
    </motion.div>
  );
}

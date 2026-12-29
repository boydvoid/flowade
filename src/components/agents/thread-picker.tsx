// Switch threads from a header: a search box, threads grouped by Needs you, Running and
// Recent, and a way to start a new one, as in design/screens/panels-chat.elyx. The chat
// column and every thread panel use it.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown, Plus, Search } from "lucide-react";
import type { Thread } from "@shared/protocol";
import { StatusMark } from "@/components/agents/parts";
import { pop } from "@/lib/motion";
import { TileOf } from "@/components/project-pick";
import { ago, useThreads } from "@/lib/threads";

type Row = { kind: "header"; label: string } | { kind: "thread"; thread: Thread } | { kind: "new" };

export function ThreadPicker({
  current,
  onPick,
  onNew,
  newLabel = "New thread",
  emptyTitle = "New thread",
  align = "left",
}: {
  current: Thread | null;
  onPick: (thread: Thread) => void;
  /** Leave out where a new thread is what's already showing. */
  onNew?: () => void;
  newLabel?: string;
  /** What the button says when no thread is open yet. */
  emptyTitle?: string;
  align?: "left" | "right";
}): ReactNode {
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

  return (
    <div ref={ref} className="relative min-w-0">
      <button
        type="button"
        title="Switch thread"
        onClick={() => setOpen(!open)}
        className={`flex h-7 min-w-0 max-w-full items-center gap-2 rounded-control px-1.5 hover:bg-fill ${open ? "bg-fill" : ""}`}
      >
        {current && <StatusMark status={current.status} />}
        <span className="min-w-0 truncate font-medium text-ink">{current?.title ?? emptyTitle}</span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.18 }} className="flex shrink-0">
          <ChevronDown size={12} strokeWidth={1.75} className="text-ink-3" />
        </motion.span>
      </button>
      <AnimatePresence>
        {open && (
          <Sheet
            current={current}
            align={align}
            newLabel={newLabel}
            close={() => setOpen(false)}
            onPick={(thread) => {
              setOpen(false);
              onPick(thread);
            }}
            onNew={
              onNew &&
              (() => {
                setOpen(false);
                onNew();
              })
            }
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function Sheet({
  current,
  align,
  newLabel,
  close,
  onPick,
  onNew,
}: {
  current: Thread | null;
  align: "left" | "right";
  newLabel: string;
  close: () => void;
  onPick: (thread: Thread) => void;
  onNew?: () => void;
}) {
  const threads = useThreads();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const list = useRef<HTMLDivElement>(null);

  const rows = useMemo<Row[]>(() => {
    const q = query.trim().toLowerCase();
    const all = (threads.data ?? [])
      .filter((t) => !q || t.title.toLowerCase().includes(q))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    const waiting = all.filter((t) => t.status === "needsYou");
    const running = all.filter((t) => t.status === "running");
    const recent = all.filter((t) => t.status !== "needsYou" && t.status !== "running").slice(0, q ? 30 : 12);
    const group = (label: string, items: Thread[]): Row[] =>
      items.length ? [{ kind: "header", label }, ...items.map((thread) => ({ kind: "thread" as const, thread }))] : [];
    return [
      ...group("Needs you", waiting),
      ...group("Running", running),
      ...group("Recent", recent),
      ...(onNew ? [{ kind: "new" } as const] : []),
    ];
  }, [threads.data, query, onNew]);

  const choices = rows.filter((r) => r.kind !== "header");
  useEffect(() => setActive(0), [query]);
  useEffect(() => {
    list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const choose = (row: Row | undefined) => {
    if (!row) return;
    if (row.kind === "thread") onPick(row.thread);
    else if (row.kind === "new") onNew?.();
  };

  let index = -1;
  return (
    <motion.div
      initial={pop.initial}
      animate={pop.animate}
      exit={pop.exit}
      transition={pop.transition}
      style={{ transformOrigin: `top ${align}` }}
      className={`absolute top-full z-30 mt-1.5 flex w-[320px] flex-col overflow-hidden rounded-card border border-line bg-lifted shadow-sheet ${
        align === "left" ? "left-0" : "right-0"
      }`}
    >
      <div className="flex items-center gap-2 border-b border-line px-3">
        <Search size={14} strokeWidth={1.75} className="shrink-0 text-ink-3" />
        <input
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Find a thread"
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setActive((a) => Math.min(choices.length - 1, a + 1));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setActive((a) => Math.max(0, a - 1));
            } else if (event.key === "Enter") {
              event.preventDefault();
              choose(choices[active]);
            } else if (event.key === "Escape") {
              event.preventDefault();
              event.stopPropagation();
              close();
            }
          }}
          className="h-10 min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-ink-3"
        />
      </div>
      <div ref={list} className="flex max-h-[380px] flex-col overflow-y-auto p-1">
        {rows.map((row, i) => {
          if (row.kind === "header") {
            return (
              <div key={`h${i}`} className="px-2.5 pt-2 pb-1 text-[11.5px] font-medium text-ink-3">
                {row.label}
              </div>
            );
          }
          index += 1;
          const mine = index;
          const isActive = mine === active;
          const highlight = isActive && (
            <motion.span
              layoutId="thread-picker-highlight"
              transition={{ type: "spring", stiffness: 600, damping: 45 }}
              className="absolute inset-0 rounded-control bg-fill"
            />
          );
          if (row.kind === "new") {
            return (
              <div key="new" className="mt-1 border-t border-line pt-1">
                <button
                  type="button"
                  data-index={mine}
                  onMouseEnter={() => setActive(mine)}
                  onClick={onNew}
                  className="relative flex h-8 w-full items-center gap-2 rounded-control px-2.5 text-left text-ink-2"
                >
                  {highlight}
                  <Plus size={14} strokeWidth={1.75} className="relative shrink-0 text-ink-3" />
                  <span className="relative">{newLabel}</span>
                </button>
              </div>
            );
          }
          const { thread } = row;
          return (
            <button
              key={thread.id}
              type="button"
              data-index={mine}
              onMouseEnter={() => setActive(mine)}
              onClick={() => onPick(thread)}
              className="relative flex h-8 w-full shrink-0 items-center gap-2 rounded-control px-2.5 text-left"
            >
              {highlight}
              <span className="relative flex shrink-0">
                <StatusMark status={thread.status} />
              </span>
              <span className="relative min-w-0 flex-1 truncate text-ink">{thread.title}</span>
              <span className="relative flex">
                <TileOf id={thread.projectId} size={14} />
              </span>
              <span className="relative w-7 shrink-0 text-right text-[11.5px] text-ink-3">{ago(thread.updatedAt)}</span>
              <span className="relative flex w-3 shrink-0 justify-center text-accent">
                {thread.id === current?.id && <Check size={12} strokeWidth={2} />}
              </span>
            </button>
          );
        })}
        {choices.length === (onNew ? 1 : 0) && (
          <p className="m-0 px-2.5 py-2 text-[12.5px] text-ink-3">
            {query ? `No thread matches “${query}”.` : "No threads yet."}
          </p>
        )}
      </div>
    </motion.div>
  );
}

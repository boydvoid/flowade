// A thread and its sub threads: the list at the top of the parent's chat, the way back from
// a sub thread, its brief, and what one says to the other (design/components/ChildThreads.html,
// ParentThread.html and Brief.html).
import { useEffect, useState, type RefObject } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, GitFork, NotebookText, Plus } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { elsewhereApp, type ItemOf, type Thread } from "@shared/protocol";
import { ItemMenu, MoreButton } from "@/components/item-menu";
import { useThreadMenu } from "@/components/menus";
import { useClosedFolders } from "@/lib/folders";
import { hostCall } from "@/lib/host";
import { ease } from "@/lib/motion";
import { useApp } from "@/lib/store";
import { ago, useThreads } from "@/lib/threads";
import { StatusMark } from "./parts";
import { AgentText } from "./transcript";

const openThread = (id: string) => useApp.getState().openThread(id);

/** What is over a thread's transcript: its sub threads, or the way back to its parent. */
export function Family({ thread }: { thread: Thread }) {
  const threads = useThreads().data ?? [];
  const parent = thread.parentId ? threads.find((t) => t.id === thread.parentId) : null;
  const subs = threads.filter((t) => t.parentId === thread.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  if (!parent && !subs.length) return null;
  return (
    <div data-said className="shrink-0 border-b border-line px-2 py-[5px]">
      {parent ? (
        <button type="button" title="Go to the parent thread" onClick={() => openThread(parent.id)} className="flex h-[30px] w-full min-w-0 items-center gap-2 rounded-control px-2.5 text-ink-2 hover:bg-fill">
          <ChevronLeft size={13} strokeWidth={1.75} className="shrink-0 text-ink-3" />
          <span className="shrink-0">Sub thread of</span>
          <b className="truncate font-semibold text-ink">{parent.title}</b>
        </button>
      ) : (
        <SubThreads parent={thread} subs={subs} />
      )}
    </div>
  );
}

function tally(subs: Thread[]) {
  const waiting = subs.filter((t) => t.status === "needsYou").length;
  const done = subs.filter((t) => t.status === "done").length;
  return [waiting && `${waiting} ${waiting === 1 ? "needs" : "need"} you`, `${done} of ${subs.length} done`].filter(Boolean).join(", ");
}

function SubThreads({ parent, subs }: { parent: Thread; subs: Thread[] }) {
  const key = `subs:${parent.id}`;
  const open = !useClosedFolders((s) => s.closed.includes(key));
  const setOpen = useClosedFolders((s) => s.setOpen);
  const newSubThread = useApp((s) => s.newSubThread);
  return (
    <div className="flex w-full min-w-0 flex-col">
      <div className="flex h-[30px] items-center rounded-control pr-[3px] hover:bg-fill">
        <button type="button" aria-expanded={open} onClick={() => setOpen(key, !open)} className="flex h-full min-w-0 flex-1 items-center gap-2 pl-2.5 text-left">
          <ChevronRight size={11} strokeWidth={2} className={`shrink-0 text-ink-3 transition-transform duration-150 ${open ? "rotate-90" : ""}`} />
          <b className="shrink-0 font-semibold">Sub threads</b>
          <span className="truncate text-ink-2">{tally(subs)}</span>
        </button>
        <button type="button" title="New sub thread" aria-label="New sub thread" onClick={() => newSubThread(parent)} className="flex size-6 shrink-0 items-center justify-center rounded-xs text-ink-3 hover:bg-fill-strong hover:text-ink-2">
          <Plus size={14} strokeWidth={1.75} />
        </button>
      </div>
      {open && (
        <div className="max-h-[172px] overflow-y-auto">
          {subs.map((sub) => (
            <SubRow key={sub.id} thread={sub} agent={sub.providerId === parent.providerId ? null : elsewhereApp(sub.providerId)} />
          ))}
        </div>
      )}
    </div>
  );
}

/** `agent` is its name when that isn't the parent's. */
function SubRow({ thread, agent }: { thread: Thread; agent: string | null }) {
  const threadMenu = useThreadMenu();
  const menu = () => threadMenu(thread, { rename: false });
  return (
    <ItemMenu entries={menu}>
      <div className="group/row flex h-7 items-center rounded-control pr-2 hover:bg-fill data-[state=open]:bg-fill">
        <button type="button" onClick={() => openThread(thread.id)} className="flex h-full min-w-0 flex-1 items-center gap-2 pl-7 text-left">
          <span className="flex shrink-0 scale-[0.87]">
            <StatusMark status={thread.status} agent={thread.providerId} />
          </span>
          <span className={`min-w-0 flex-1 truncate text-[12.5px] ${thread.status === "needsYou" ? "font-medium" : ""}`}>{thread.title}</span>
          {agent && <span className="shrink-0 pr-2 text-[11px] text-ink-3">{agent}</span>}
        </button>
        <span className="text-[11px] text-ink-3 group-hover/row:hidden group-has-[[data-state=open]]/row:hidden">{ago(thread.updatedAt)}</span>
        <MoreButton entries={menu} className="hidden group-hover/row:flex data-[state=open]:flex" />
      </div>
    </ItemMenu>
  );
}

// ── The brief ──

/** What a sub thread was told of its parent, folded to one line. */
export function Brief({ text, parentId }: { text: string; parentId: string | null }) {
  const [open, setOpen] = useState(false);
  const parent = useThreads().data?.find((t) => t.id === parentId);
  return (
    <div className="mb-3.5 rounded-card border border-line bg-lifted">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex h-8 w-full items-center gap-[7px] px-[11px] text-left text-ink-2">
        <BriefHead parent={parent} />
        <ChevronRight size={11} strokeWidth={2} className={`shrink-0 text-ink-3 transition-transform duration-150 ${open ? "rotate-90" : ""}`} />
      </button>
      {open && <p className="m-0 px-[11px] pb-2.5 leading-[1.5] whitespace-pre-line select-text">{text}</p>}
    </div>
  );
}

function BriefHead({ parent }: { parent: Thread | undefined }) {
  return (
    <>
      <NotebookText size={13} strokeWidth={1.75} className="shrink-0 text-ink-3" />
      <span className="min-w-0 flex-1 truncate">
        {parent ? (
          <>
            Brief from <b className="font-semibold text-ink">{parent.title}</b>
          </>
        ) : (
          "Brief"
        )}
      </span>
    </>
  );
}

/** The brief before the sub thread starts, written from the parent's conversation and the person's to change. `value` has what is sent. */
export function BriefField({ parent, value }: { parent: Thread; value: RefObject<string> }) {
  const brief = useQuery({
    // A new one each time, as the conversation goes on.
    queryKey: ["brief", parent.id, parent.updatedAt],
    queryFn: async () => (await hostCall("threads.brief", { id: parent.id })).brief,
    enabled: parent.status !== "idle",
    staleTime: Infinity,
    retry: false,
  });
  const [own, setOwn] = useState<string | null>(null);
  const text = own ?? brief.data ?? "";
  useEffect(() => {
    value.current = text;
  }, [value, text]);
  return (
    <div className="my-3 rounded-card border border-line bg-lifted">
      <div className="flex h-8 items-center gap-[7px] px-[11px] text-ink-2">
        <BriefHead parent={parent} />
      </div>
      <textarea
        aria-label="Brief"
        value={text}
        placeholder={brief.isLoading ? "Reading the thread…" : "What it should know from there. You can leave this empty."}
        onChange={(event) => setOwn(event.target.value)}
        className="mx-[3px] mb-[3px] field-sizing-content max-h-[160px] min-h-9 w-[calc(100%-6px)] resize-none rounded-control bg-transparent px-2 pt-1 pb-2 leading-[1.5] text-ink outline-none placeholder:text-ink-3 hover:bg-fill focus:bg-fill focus:shadow-[inset_0_0_0_1px_var(--accent)]"
      />
    </div>
  );
}

// ── In the transcript ──

/** Over a message that another thread's agent wrote. */
export function FromThread({ from }: { from: NonNullable<ItemOf<"user">["from"]> }) {
  const there = useThreads().data?.find((t) => t.id === from.threadId);
  const name = there?.title ?? from.title;
  return (
    <span className="flex min-w-0 items-center gap-1.5 text-[11.5px] text-ink-3">
      <GitFork size={12} strokeWidth={1.75} className="shrink-0" />
      <span className="shrink-0">Written by the agent in</span>
      {there ? (
        <button type="button" onClick={() => openThread(from.threadId)} className="truncate font-medium text-ink-2 hover:underline">
          {name}
        </button>
      ) : (
        <span className="truncate">{name}</span>
      )}
    </span>
  );
}

/** How a turn of a sub thread ended, with what it said last. */
export function SubThreadNews({ item }: { item: ItemOf<"notice"> }) {
  const [open, setOpen] = useState(false);
  const there = useThreads().data?.some((t) => t.id === item.threadId);
  const text = (
    <>
      <GitFork size={13} strokeWidth={1.75} className="mt-[2px] shrink-0" />
      <span>
        <span className="text-ink-2">{item.title}.</span> {item.detail}
      </span>
    </>
  );
  return (
    <div className="flex flex-col text-[12.5px] leading-[1.45] text-ink-3">
      <div className="flex items-start gap-3 py-1">
        {item.body ? (
          <button type="button" aria-expanded={open} title={open ? "Hide what it said" : "Show what it said last"} onClick={() => setOpen(!open)} className="flex min-w-0 items-start gap-2 text-left hover:text-ink-2">
            {text}
            <ChevronRight size={12} strokeWidth={2} className={`mt-[3px] shrink-0 transition-transform duration-150 ${open ? "rotate-90" : ""}`} />
          </button>
        ) : (
          <span className="flex min-w-0 items-start gap-2">{text}</span>
        )}
        {there && (
          <button type="button" onClick={() => openThread(item.threadId!)} className="shrink-0 text-accent hover:underline">
            Go to it
          </button>
        )}
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={ease} className="overflow-hidden">
            <div className="mt-1 max-h-[360px] overflow-y-auto rounded-card bg-sunken px-3.5 py-3 text-ink-2 select-text">
              <AgentText text={item.body!} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

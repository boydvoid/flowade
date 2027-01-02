// The threads in the sidebar, under the project each is in, and the finished ones at the bottom
// (design/components/ProjectGroup.html). Picking one shows it in the chat; ⌥⌘↑ and ⌥⌘↓ step through them from anywhere.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArchiveRestore, Check, ChevronRight } from "lucide-react";
import { create } from "zustand";
import { canFinish, PERSONAL_PROJECT, type Project, type Thread } from "@shared/protocol";
import { modelName, shortName } from "@/components/agents/composer";
import { StatusMark } from "@/components/agents/parts";
import { ItemMenu, MoreButton, useFocusAfterMenu } from "@/components/item-menu";
import { TileOf, useInOrder } from "@/components/project-pick";
import { useRename, useRenaming, useThreadMenu } from "@/components/menus";
import { fly, useHops } from "@/lib/finish-hop";
import { useClosedFolders } from "@/lib/folders";
import { ease, spring } from "@/lib/motion";
import { usePanels } from "@/lib/panels";
import { useApp } from "@/lib/store";
import { useProviders } from "@/lib/providers";
import { ago, continuedUnseen, useFinishedOpen, useFinishThread, useModels, useThreads } from "@/lib/threads";

/** The threads as shown, in order, for ⌥⌘↑ and ⌥⌘↓. */
const useListOrder = create<{ ids: string[] }>(() => ({ ids: [] }));

const openThread = (id: string) => usePanels.getState().open({ kind: "thread", id });

/** Opens the thread before or after the one in the chat. */
export function stepList(step: -1 | 1) {
  const { ids } = useListOrder.getState();
  if (!ids.length) return;
  const at = ids.indexOf(usePanels.getState().chat.threadId ?? "");
  openThread(ids[at === -1 ? (step === 1 ? 0 : ids.length - 1) : (at + step + ids.length) % ids.length]!);
}

/** Keeps relative times fresh. */
export function useTick() {
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(timer);
  }, []);
}

// ── Projects ──

// The start is from when there were other lists too, and keeps what was folded folded.
const foldKey = (projectId: string) => `project:agents:${projectId}`;

export type GroupProps = { project: Project; open: boolean; onOpen: (open: boolean) => void; children: ReactNode };

/** Every project, one under the other. What is in none is last, and only there when there is something. */
export function Groups({ Group, always }: { Group: React.ComponentType<GroupProps>; /** A project that shows though it has no threads. */ always: (id: string) => boolean }) {
  const projects = useInOrder();
  const closed = useClosedFolders((s) => s.closed);
  const setOpen = useClosedFolders((s) => s.setOpen);
  const threads = useThreads().data;
  const isOpen = (id: string) => !closed.includes(foldKey(id));
  const listed = projects.filter((p) => p.id !== PERSONAL_PROJECT || always(p.id) || threads?.some((t) => t.projectId === PERSONAL_PROJECT && !t.finishedAt));
  const order = listed
    .filter((p) => isOpen(p.id))
    .flatMap((p) => familiesIn(threads, p.id).flatMap(({ thread, subs }) => [thread.id, ...(isOpen(thread.id) ? subs.map((t) => t.id) : [])]))
    .join(",");
  useEffect(() => useListOrder.setState({ ids: order ? order.split(",") : [] }), [order]);

  // The thread the person goes to is brought out of a project that is folded.
  const at = usePanels((s) => s.chat.threadId);
  const was = useRef(at);
  const goingTo = useRef(false);
  const shown = threads?.find((t) => t.id === at);
  const owner = shown?.projectId;
  const parent = shown?.parentId;
  useEffect(() => {
    if (was.current !== at) goingTo.current = at !== null;
    was.current = at;
    // Which project it is in can take a moment to know.
    if (!goingTo.current || !owner) return;
    goingTo.current = false;
    setOpen(foldKey(owner), true);
    if (parent) setOpen(foldKey(parent), true);
  }, [at, owner, parent, setOpen]);
  // So is one that is being named.
  const naming = useRenaming((s) => s.key);
  useEffect(() => {
    const named = threads?.find((t) => naming === t.id);
    if (named) setOpen(foldKey(named.projectId), true);
  }, [naming]); // eslint-disable-line react-hooks/exhaustive-deps

  const onOpen = useCallback((id: string, open: boolean) => setOpen(foldKey(id), open), [setOpen]);
  return (
    <div data-groups className="flex flex-col">
      {projects.length > 0 && !projects.some((p) => p.id !== PERSONAL_PROJECT) && (
        <p className="m-0 px-2 pt-1.5 pb-2.5 leading-[1.5] text-ink-2">Your projects show here, all at once. Add the folder of one to start.</p>
      )}
      {listed.map((project) => (
        <Group key={project.id} project={project} open={isOpen(project.id)} onOpen={(open) => onOpen(project.id, open)}>
          <Threads projectId={project.id} />
        </Group>
      ))}
    </div>
  );
}

// ── Threads ──

export const RANK: Record<Thread["status"], number> = {
  needsYou: 0,
  running: 1,
  idle: 2,
  done: 3,
};

/** Waiting on you, working, not started yet, and done at the bottom. */
const currentIn = (threads: Thread[] | undefined, projectId: string) =>
  (threads ?? []).filter((t) => t.projectId === projectId && !t.finishedAt).sort((a, b) => RANK[a.status] - RANK[b.status] || b.updatedAt.localeCompare(a.updatedAt));

/** The same, each with its sub threads. One whose parent isn't listed, such as a finished one, stands on its own. */
export function familiesIn(threads: Thread[] | undefined, projectId: string) {
  const current = currentIn(threads, projectId);
  const ids = new Set(current.map((t) => t.id));
  const isSub = (t: Thread) => t.parentId !== null && ids.has(t.parentId);
  return current.filter((t) => !isSub(t)).map((thread) => ({ thread, subs: current.filter((t) => t.parentId === thread.id) }));
}

function Threads({ projectId }: { projectId: string }) {
  useTick();
  const threads = useThreads();
  const current = familiesIn(threads.data, projectId);
  if (threads.isLoading) return null;
  if (!current.length) return <p className="m-0 pt-1 pr-2 pb-1.5 pl-[34px] text-[12.5px] text-ink-3">No threads yet</p>;
  return current.map(({ thread, subs }) => <ThreadFamily key={thread.id} thread={thread} subs={subs} />);
}

/** A thread with its sub threads under it, which its arrow folds (design/components/ThreadFamily.html). */
function ThreadFamily({ thread, subs }: { thread: Thread; subs: Thread[] }) {
  const open = !useClosedFolders((s) => s.closed.includes(foldKey(thread.id)));
  const setOpen = useClosedFolders((s) => s.setOpen);
  const chatIsNew = usePanels((s) => s.chat.threadId === null && s.project === thread.projectId);
  const begins = useApp((s) => s.subOf === thread.id) && chatIsNew;
  if (!subs.length && !begins) return <ThreadRow thread={thread} />;
  const shown = open || begins;
  const asks = subs.filter((t) => t.status === "needsYou").length;
  const many = `${subs.length} sub thread${subs.length === 1 ? "" : "s"}`;
  return (
    <div className="thread-family">
      <button type="button" className="family-fold" aria-expanded={shown} aria-label={`Sub threads of ${thread.title}`} title={shown ? "Fold its sub threads" : "Show its sub threads"} onClick={() => setOpen(foldKey(thread.id), !open)}>
        <ChevronRight size={11} strokeWidth={2} />
      </button>
      <ThreadRow
        thread={thread}
        count={
          !shown && (
            <span className="family-count" data-asks={asks > 0 || undefined} title={asks ? `${asks} of its sub threads need${asks === 1 ? "s" : ""} you` : many}>
              {asks || subs.length}
            </span>
          )
        }
      />
      {shown && (
        <div className="family-children" role="group" aria-label="Sub threads">
          {begins && (
            <div data-row data-current className="beginning flex items-center gap-2">
              <span className="relative flex shrink-0 scale-[0.87]">
                <StatusMark status="idle" />
              </span>
              <span className="min-w-0 flex-1 truncate text-[12.5px]">New sub thread</span>
            </div>
          )}
          {subs.map((sub) => (
            <ThreadRow key={sub.id} thread={sub} />
          ))}
        </div>
      )}
    </div>
  );
}

/** How rows move to a new place. The gap a finished thread leaves closes once its name has faded. */
const useGlide = () => (useHops((hops) => Object.keys(hops).length > 0) ? { ...spring, delay: 0.1 } : spring);

/** "Claude Opus 5.6", as the box you write in has it, and who is next when another agent takes over. */
function useAgentOf({ providerId, model, next }: Thread): string {
  const providers = useProviders().data?.providers;
  const named = (id: string) => providers?.find((p) => p.id === id);
  const provider = named(providerId);
  const models = useModels(provider?.state === "connected" || provider?.state === "unknown" ? providerId : null).data;
  const agent = [shortName(provider, providerId), modelName(models, model)].filter(Boolean).join(" ");
  return next ? `${agent}, then ${shortName(named(next.providerId), next.providerId)}` : agent;
}

/**
 * One thread: its mark, its name with the model it is on, and how long ago it moved. Right-click, or the … that takes the time's
 * place on hover, opens its menu. `of`: whether it says which project it is in, where that isn't over it.
 */
function ThreadRow({ thread, of = false, count }: { thread: Thread; of?: boolean; /** Its folded sub threads. */ count?: ReactNode }) {
  const threadMenu = useThreadMenu();
  const finish = useFinishThread();
  const glide = useGlide();
  const renaming = useRenaming((s) => s.key === thread.id);
  const current = usePanels((s) => s.chat.threadId === thread.id);
  const agent = useAgentOf(thread);
  const menu = () => threadMenu(thread);
  const quick = thread.finishedAt
    ? { title: "Move out of Finished", icon: ArchiveRestore, run: () => finish.mutate({ id: thread.id, finished: false }) }
    : canFinish(thread)
      ? { title: "Finish", icon: Check, run: () => finish.mutate({ id: thread.id, finished: true }) }
      : null;
  return (
    <ItemMenu entries={menu}>
      {/* Rows glide to their new place when a thread moves between groups. */}
      <motion.div
        layout="position"
        transition={glide}
        data-row={`thread:${thread.id}`}
        data-current={current || undefined}
        data-tall={!of || undefined}
        title={of ? agent : undefined}
        role="button"
        tabIndex={0}
        style={{ paddingLeft: "var(--start, 8px)" }}
        onClick={() => !renaming && openThread(thread.id)}
        onKeyDown={(event) => {
          if (!renaming && event.key === "Enter") openThread(thread.id);
        }}
        className={`group/row relative flex h-7 shrink-0 cursor-default items-center gap-2 rounded-control px-2 text-left transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-accent ${
          current ? "text-ink" : "text-ink-2 hover:bg-fill data-[state=open]:bg-fill"
        }`}
      >
        {/* One highlight that slides to the open thread. */}
        {current && <motion.span data-lit layoutId="sidebar-list-current" transition={ease} className="absolute inset-0 rounded-control bg-fill-strong" />}
        <span data-mark className="relative flex shrink-0 scale-[0.87]">
          <StatusMark status={thread.status} agent={thread.providerId} />
        </span>
        {renaming ? (
          <RenameField id={thread.id} title={thread.title} />
        ) : (
          <span className="relative flex min-w-0 flex-1 flex-col">
            <span className={`truncate text-[12.5px] leading-[1.35] ${thread.status === "needsYou" ? "font-medium text-ink" : ""}`}>{thread.title}</span>
            {!of && (
              <span title={agent} className="truncate text-[11px] leading-[1.3] font-normal text-ink-3">
                {agent}
              </span>
            )}
          </span>
        )}
        {count}
        {(of || continuedUnseen(thread)) && (
          <span className="relative flex shrink-0 items-center gap-1.5">
            {/* Work came in from Claude Code or Codex since it was last opened. */}
            {continuedUnseen(thread) && <span title="Continued elsewhere" className="block size-1.5 rounded-full bg-accent" />}
            {of && <TileOf id={thread.projectId} size={14} />}
          </span>
        )}
        {!renaming && (
          <span className="relative flex min-w-7 shrink-0 justify-end gap-0.5">
            <span data-time className="text-[11px] text-ink-3 group-hover/row:hidden group-has-[[data-state=open]]/row:hidden">
              {ago(thread.updatedAt)}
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
                className="reach relative hidden size-5 shrink-0 items-center justify-center rounded-xs text-ink-3 transition-colors group-hover/row:flex group-has-[[data-state=open]]/row:flex hover:bg-fill-strong hover:text-ink-2"
              >
                <quick.icon size={13} strokeWidth={2} />
              </button>
            )}
            <MoreButton entries={menu} className="hidden group-hover/row:flex data-[state=open]:flex" />
          </span>
        )}
      </motion.div>
    </ItemMenu>
  );
}

/** The name, editable. Return or leaving the field saves; Esc puts it back. */
export function RenameField({
  id,
  title,
}: {
  id: string;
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
    if (save) rename(id, title, value);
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

/** Threads the person has put away, in a section of their own at the bottom of the sidebar. */
export function Finished() {
  const finished = (useThreads().data ?? []).filter((t) => t.finishedAt).sort((a, b) => b.finishedAt!.localeCompare(a.finishedAt!));
  const toggle = useFinishedOpen((s) => s.toggle);
  const open = useFinishedOpen((s) => s.open);
  const hops = useHops();
  // On their way here. They count once they have landed.
  const flying = finished.filter((t) => t.id in hops);
  const count = finished.length - flying.length;
  if (!finished.length) return null;
  return (
    <div className="flex max-h-[45%] shrink-0 flex-col px-2 pb-1">
      <button
        type="button"
        aria-expanded={open}
        onClick={toggle}
        className="flex h-7 shrink-0 items-center gap-1.5 rounded-control px-2 text-left text-[11.5px] font-semibold text-ink-3 transition-colors outline-none hover:bg-fill hover:text-ink-2 focus-visible:ring-2 focus-visible:ring-accent"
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

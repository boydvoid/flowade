// The threads as lanes over time, with now at the right (design/components/FlowBand.html
// and Lane.html). They lie over the window and take no room in it. Escape, a click outside and
// opening one close them. Those put away, and those done before today, are under the lanes.
import { useEffect, useRef, useState } from "react";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { ArchiveRestore, Check, ChevronRight, X } from "lucide-react";
import { canFinish, type Thread, type ThreadRun } from "@shared/protocol";
import { StatusMark } from "@/components/agents/parts";
import { ItemMenu, MENU_ATTR, MoreButton } from "@/components/item-menu";
import { useRenaming, useThreadMenu } from "@/components/menus";
import { RANK, RenameField, openFromList } from "@/components/sidebar-list";
import { hostCall } from "@/lib/host";
import { LONGEST, scaleOf, stretchesOf, type Scale } from "@/lib/lanes";
import { pop } from "@/lib/motion";
import { TileOf } from "@/components/project-pick";
import { usePanels } from "@/lib/panels";
import { ago, continuedUnseen, useFinishThread, useThreads } from "@/lib/threads";
import { useWindow } from "@/lib/window";

/** Marks the button that opens the threads, so pressing it again isn't a click outside them. */
export const OPENER = "data-threads-opener";
const HUES = 6;

const clock = (time: number) => new Date(time).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

export function ThreadsBand() {
  const open = useWindow((s) => s.threads);
  return <AnimatePresence>{open && <Band />}</AnimatePresence>;
}

/** What the threads of these projects did lately, and what each is doing. */
function useRuns(projects: string[]) {
  return useQueries({
    queries: projects.map((projectId) => ({
      queryKey: ["runs", projectId],
      queryFn: () => hostCall("threads.runs", { projectId, since: new Date(Date.now() - LONGEST).toISOString() }),
      // Says what each is doing too, which has no event of its own.
      refetchInterval: 4_000,
    })),
    combine: (results) => ({
      runs: results.flatMap((r) => r.data?.runs ?? []),
      doing: Object.assign({}, ...results.map((r) => r.data?.doing)) as Record<string, string>,
    }),
  });
}

function Band() {
  const close = () => useWindow.getState().setThreads(false);
  const box = useRef<HTMLElement>(null);
  const threads = useThreads();
  const runs = useRuns([...new Set((threads.data ?? []).map((t) => t.projectId))]);
  const client = useQueryClient();
  const [more, setMore] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  // Time goes on, and a thread that moved on has a new stretch.
  useEffect(() => {
    setNow(Date.now());
    void client.invalidateQueries({ queryKey: ["runs"] });
  }, [threads.data, client]);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const onDown = (event: PointerEvent) => {
      const target = event.target as Element;
      // A thread's menu and what it asks are drawn elsewhere, and belong to the threads.
      if (box.current?.contains(target) || target.closest?.(`[${OPENER}], [${MENU_ATTR}], [role="dialog"], [role="alertdialog"]`)) return;
      close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || document.querySelector(`[${MENU_ATTR}], [role="dialog"], [role="alertdialog"]`)) return;
      event.preventDefault();
      close();
      document.querySelector<HTMLElement>(`[${OPENER}]`)?.focus();
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    // Something else was opened, from a thread's menu or by a key.
    const stop = usePanels.subscribe((state, before) => state.focused !== before.focused && close());
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
      stop();
    };
  }, []);

  const mine = threads.data ?? [];
  const today = new Date(now).setHours(0, 0, 0, 0);
  const byThread = new Map<string, ThreadRun[]>();
  for (const run of runs.runs) byThread.set(run.threadId, [...(byThread.get(run.threadId) ?? []), run]);
  const isEarlier = (t: Thread) => t.status === "done" && Date.parse(t.updatedAt) < today && !byThread.has(t.id);
  const latest = (a: Thread, b: Thread) => b.updatedAt.localeCompare(a.updatedAt);
  const current = mine.filter((t) => !t.finishedAt);
  const lanes = current.filter((t) => !isEarlier(t)).sort((a, b) => RANK[a.status] - RANK[b.status] || latest(a, b));
  const earlier = current.filter(isEarlier).sort(latest);
  const finished = mine.filter((t) => t.finishedAt).sort((a, b) => b.finishedAt!.localeCompare(a.finishedAt!));
  const scale = scaleOf(lanes.flatMap((t) => byThread.get(t.id) ?? []), now);
  const under = earlier.length + finished.length;

  return (
    <motion.section
      ref={box}
      aria-label="Threads"
      className="band"
      initial={pop.initial}
      animate={pop.animate}
      exit={pop.exit}
      transition={pop.transition}
      style={{ transformOrigin: "top right" }}
    >
      <div className="hours">
        <h2>Threads today</h2>
        <span className="scale">
          {scale.ticks.map(({ time, at }) => (
            <span key={time} style={{ "--at": `${at}%` } as React.CSSProperties}>
              {clock(time)}
            </span>
          ))}
          <span className="is-now" style={{ "--at": "100%" } as React.CSSProperties}>
            {clock(now)}
          </span>
        </span>
        <span className="end">
          {under > 0 && (
            <button type="button" aria-expanded={more} onClick={() => setMore(!more)} className="show-more">
              <ChevronRight size={12} strokeWidth={2} />
              {earlier.length ? `${under} more` : `${under} finished`}
            </button>
          )}
          <button type="button" title="Close (esc)" aria-label="Close" onClick={close} className="icon">
            <X size={14} strokeWidth={1.75} />
          </button>
        </span>
      </div>
      {lanes.length > 0 ? (
        <div className="lanes">
          <div className="grid-lines" aria-hidden>
            {scale.ticks.map(({ time, at }) => (
              <i key={time} style={{ "--at": `${at}%` } as React.CSSProperties} />
            ))}
            <i className="is-now" style={{ "--at": "100%" } as React.CSSProperties} />
          </div>
          {lanes.map((thread, i) => (
            <Lane key={thread.id} thread={thread} runs={byThread.get(thread.id) ?? []} doing={runs.doing[thread.id]} scale={scale} now={now} hue={(i % HUES) + 1} />
          ))}
        </div>
      ) : (
        threads.isSuccess && <p className="none">No threads today. Start one with ⌘N.</p>
      )}
      {more && under > 0 && (
        <div className="put-away">
          {earlier.length > 0 && <h3>Done before today</h3>}
          <div>
            {earlier.map((thread) => (
              <Away key={thread.id} thread={thread} />
            ))}
          </div>
          {earlier.length > 0 && finished.length > 0 && <h3>Finished</h3>}
          <div>
            {finished.map((thread) => (
              <Away key={thread.id} thread={thread} />
            ))}
          </div>
        </div>
      )}
    </motion.section>
  );
}

/** What opening, naming and finishing a thread share, for a lane and for a row under them. */
function useLane(thread: Thread) {
  const threadMenu = useThreadMenu();
  const finish = useFinishThread();
  const renameKey = `thread:${thread.id}`;
  const renaming = useRenaming((s) => s.key === renameKey);
  const current = usePanels((s) => {
    const content = s.panels.find((p) => p.key === s.focused)?.content;
    return content?.kind === "thread" && content.id === thread.id;
  });
  const go = (split: boolean) => {
    if (renaming) return;
    openFromList({ kind: "thread", id: thread.id }, split);
    useWindow.getState().setThreads(false);
  };
  return {
    current,
    menu: () => threadMenu(thread),
    finish: (finished: boolean) => finish.mutate({ id: thread.id, finished }),
    title: renaming ? <RenameField renameKey={renameKey} title={thread.title} /> : <span className="title min-w-0 flex-1 truncate">{thread.title}</span>,
    press: {
      role: "button",
      tabIndex: 0,
      onClick: (event: React.MouseEvent) => go(event.metaKey),
      onKeyDown: (event: React.KeyboardEvent) => {
        if (event.key === "Enter" && event.target === event.currentTarget) go(event.metaKey);
      },
    },
  };
}

function Lane({ thread, runs, doing, scale, now, hue }: { thread: Thread; runs: ThreadRun[]; doing?: string; scale: Scale; now: number; hue: number }) {
  const { current, menu, finish, title, press } = useLane(thread);
  const since = runs.findLast((run) => run.kind === "wait" && !run.endedAt)?.startedAt ?? thread.updatedAt;
  const says = {
    needsYou: `Waiting ${ago(since, now).replace("now", "since now")}`,
    running: doing ?? "Working",
    idle: "Not started",
    done: `Done ${clock(Date.parse(runs.at(-1)?.endedAt ?? thread.updatedAt))}`,
  }[thread.status];
  const going = thread.status === "running" || thread.status === "needsYou";
  return (
    <ItemMenu entries={menu}>
      <div
        {...press}
        className={`lane ${current ? "current" : ""} ${thread.status === "needsYou" ? "strong" : ""} ${going ? "" : "over"}`}
        style={{ "--hue": `var(--hue-${hue})` } as React.CSSProperties}
      >
        <span className="name">
          <span className="flex shrink-0 scale-[0.87]">
            <StatusMark status={thread.status} />
          </span>
          {title}
          <TileOf id={thread.projectId} size={14} />
          {continuedUnseen(thread) && <span title="Continued elsewhere" className="size-1.5 shrink-0 rounded-full bg-accent" />}
        </span>
        <span className="track">
          {stretchesOf(runs, scale).map((s) => (
            <i
              key={s.from}
              className={`run ${s.kind === "wait" ? "wait" : ""}`}
              title={`${s.kind === "wait" ? "Waited on you" : "Worked"}, ${clock(s.from)} to ${s.to === scale.to ? "now" : clock(s.to)}`}
              style={{ "--at": `${s.at}%`, "--for": `${s.for}%` } as React.CSSProperties}
            />
          ))}
          {going && <i className="head" />}
        </span>
        <span className="now">
          <span className="doing" title={says}>
            {says}
          </span>
          <Acts>
            {canFinish(thread) && (
              <button type="button" title="Finish" aria-label="Finish" onClick={() => finish(true)} className="icon">
                <Check size={14} strokeWidth={1.75} />
              </button>
            )}
            <MoreButton entries={menu} className="flex" />
          </Acts>
        </span>
      </div>
    </ItemMenu>
  );
}

/** Buttons on a lane, which don't open its thread. */
function Acts({ children }: { children: React.ReactNode }) {
  return (
    <span className="acts" onClick={(event) => event.stopPropagation()}>
      {children}
    </span>
  );
}

/** A thread that isn't on the lanes: done before today, or put away. */
function Away({ thread }: { thread: Thread }) {
  const { current, menu, finish, title, press } = useLane(thread);
  const quick = thread.finishedAt ? { title: "Move out of Finished", icon: ArchiveRestore, to: false } : canFinish(thread) ? { title: "Finish", icon: Check, to: true } : null;
  return (
    <ItemMenu entries={menu}>
      <div
        {...press}
        className={`group/away flex h-7 min-w-0 items-center gap-2 rounded-control px-2 text-[12.5px] outline-none hover:bg-fill focus-visible:bg-fill data-[state=open]:bg-fill ${current ? "bg-fill text-ink" : "text-ink-2"}`}
      >
        <span className="flex shrink-0 scale-[0.87]">
          <StatusMark status={thread.status} />
        </span>
        {title}
        <TileOf id={thread.projectId} size={14} />
        <span className="text-[11px] group-hover/away:hidden group-has-[[data-state=open]]/away:hidden">{ago(thread.finishedAt ?? thread.updatedAt)}</span>
        <span className="hidden gap-0.5 group-hover/away:flex group-has-[[data-state=open]]/away:flex" onClick={(event) => event.stopPropagation()}>
          {quick && (
            <button type="button" title={quick.title} aria-label={quick.title} onClick={() => finish(quick.to)} className="flex size-5 items-center justify-center rounded-xs hover:bg-fill hover:text-ink">
              <quick.icon size={13} strokeWidth={2} />
            </button>
          )}
          <MoreButton entries={menu} className="flex" />
        </span>
      </div>
    </ItemMenu>
  );
}

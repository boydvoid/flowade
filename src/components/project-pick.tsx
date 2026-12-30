// Projects in the window. They are all in it at once, and nothing is switched: the box you write in says
// which one a new thread is for (design/components/ProjectPick.html). ⌘O opens that. Once a thread has
// started it stays in its project.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown, Folder, Search, User } from "lucide-react";
import { PERSONAL_PROJECT, type Project } from "@shared/protocol";
import { ADD_WAYS, useAddProject } from "@/components/add-project";
import { REACH, usePopShift, useToggle } from "@/components/menu";
import { useDescribe } from "@/components/panels/describe";
import { useBench } from "@/lib/bench";
import { pop } from "@/lib/motion";
import { usePanels } from "@/lib/panels";
import { useApp } from "@/lib/store";
import { needsAnswer, projectColor, useDeleteProject, useInbox, useProjects, useThreads } from "@/lib/threads";

/** Threads waiting on an answer, by project. */
export function useWaitingByProject(): Record<string, number> {
  const inbox = useInbox();
  return useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of inbox.data ?? []) {
      if (needsAnswer(item) && item.projectId) counts[item.projectId] = (counts[item.projectId] ?? 0) + 1;
    }
    return counts;
  }, [inbox.data]);
}

/** Everything in the Inbox that waits on an answer. */
export function useWaiting(): number {
  return (useInbox().data ?? []).filter(needsAnswer).length;
}

/** Keeps track of the project that was last used: the one of the thread that was opened last, unless another is chosen. */
export function useLastProject() {
  const projects = useProjects().data;
  const threads = useThreads().data;
  const last = usePanels((s) => s.project);
  const chat = usePanels((s) => s.chat.threadId);
  const panel = usePanels((s) => {
    const content = s.panels.find((p) => p.key === s.focused)?.content;
    return content?.kind === "thread" ? content.id : null;
  });
  const over = useBench((s) => s.talk?.threadId ?? null);
  const used = (id: string | null) => threads?.find((t) => t.id === id)?.projectId ?? null;
  const [ofChat, ofPanel, ofOver] = [used(chat), used(panel), used(over)];
  const { setProject } = usePanels.getState();
  useEffect(() => void (ofChat && setProject(ofChat, { threadId: chat! })), [chat, ofChat, setProject]);
  useEffect(() => void (ofPanel && setProject(ofPanel)), [panel, ofPanel, setProject]);
  useEffect(() => void (ofOver && setProject(ofOver)), [over, ofOver, setProject]);
  useEffect(() => {
    if (!projects || (last && projects.some((p) => p.id === last))) return;
    setProject(projects.find((p) => p.id !== PERSONAL_PROJECT)?.id ?? null);
  }, [projects, last, setProject]);
}

/** Deletes a project, and closes what was open from it. */
export function useRemoveProject() {
  const remove = useDeleteProject();
  const describe = useDescribe();
  const threads = useThreads().data;
  const others = useProjects().data ?? [];
  return async (id: string) => {
    const mine = new Set((threads ?? []).filter((t) => t.projectId === id).map((t) => t.id));
    // Its notes are kept, so those stay open.
    const gone = usePanels.getState().panels.filter((p) => p.content.kind !== "note" && describe(p).projectId === id);
    await remove.mutateAsync(id);
    // With modes, on to another project first, so that what this one had isn't kept.
    if (usePanels.getState().project === id) usePanels.getState().setProject(others.find((p) => p.id !== id && p.id !== PERSONAL_PROJECT)?.id ?? null);
    usePanels.getState().forget(id);
    for (const { key } of gone) usePanels.getState().close(key, true);
    const { chat, setChat } = usePanels.getState();
    if (chat.threadId && mine.has(chat.threadId)) setChat({ threadId: null });
    useBench.setState(({ talk }) => (talk?.threadId && mine.has(talk.threadId) ? { talk: { ...talk, threadId: null } } : {}));
  };
}

export function shortPath(path: string | undefined) {
  if (!path) return "";
  return path.replace(/^\/Users\/[^/]+/, "~").replace(/^~\/Documents\//, "~/");
}

/** What a project is called. The one without a folder is there for talking and for loose notes. */
export const projectName = (project: Project) => (project.id === PERSONAL_PROJECT ? "No project" : project.name);

/** The projects in the order they were added, and what is in none of them last. */
export function useInOrder(): Project[] {
  const projects = useProjects().data;
  return useMemo(() => [...(projects ?? [])].sort((a, b) => Number(a.id === PERSONAL_PROJECT) - Number(b.id === PERSONAL_PROJECT)), [projects]);
}

/** The tile that stands for a project: its color and first letter, or a person for none. */
export function ProjectTile({ project, size = 18 }: { project: Project | undefined; size?: number }) {
  const personal = project?.id === PERSONAL_PROJECT;
  return (
    <span
      title={project && projectName(project)}
      className="flex shrink-0 items-center justify-center font-semibold text-white"
      style={{
        width: size,
        height: size,
        borderRadius: `min(${Math.round(size / 3.6)}px, var(--corner-control))`,
        background: personal ? "var(--color-ink)" : projectColor(project?.color),
        fontSize: size * 0.55,
      }}
    >
      {personal ? <User size={size * 0.6} strokeWidth={2} className="text-surface" /> : (project?.name[0] ?? "·").toLowerCase()}
    </span>
  );
}

/** The tile of a project by its id, or nothing when it is in none that is known. */
export function TileOf({ id, size = 16 }: { id: string | null; size?: number }) {
  const project = useProjects().data?.find((p) => p.id === id);
  return project ? <ProjectTile project={project} size={size} /> : null;
}

const PICK = "data-project-pick";

/** Opens the project's menu on the box in sight. A thread that has started keeps its project, so then a new one starts. */
export function askProject() {
  const find = () => {
    const all = [...document.querySelectorAll<HTMLButtonElement>(`[${PICK}]:enabled`)].filter((el) => el.checkVisibility() && !el.closest("[inert]"));
    return all.find((el) => el.closest("[data-composer]")?.contains(document.activeElement)) ?? all[0];
  };
  const here = find();
  if (here) return here.click();
  useApp.getState().newThread();
  let left = 40;
  const look = () => {
    const button = find();
    if (button) button.click();
    else if (left--) requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
}

/** `fixed`: its thread has started, and works there. */
export function ProjectPick({ projectId, onPick = () => {}, fixed = false, placement = "above" }: { projectId: string | null; onPick?: (id: string) => void; fixed?: boolean; placement?: "above" | "below" }) {
  const project = useProjects().data?.find((p) => p.id === projectId);
  const [open, setOpen] = useState(false);
  const toggle = useToggle(open, setOpen);
  const ref = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const shift = usePopShift(ref, open, "left", WIDE);
  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => !ref.current?.contains(event.target as Node) && setOpen(false);
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, [open]);
  /** The keyboard goes to the text once one is chosen, and back to the button otherwise. */
  const close = (chose: boolean) => {
    setOpen(false);
    const text = chose && ref.current?.closest("[data-composer]")?.querySelector("textarea");
    (text || button.current)?.focus({ preventScroll: true });
  };
  return (
    <div ref={ref} className="relative min-w-0">
      <button
        ref={button}
        type="button"
        {...{ [PICK]: "" }}
        disabled={fixed}
        aria-haspopup="listbox"
        aria-expanded={open}
        title={fixed ? "This thread works here. Start a new one for another project" : "Choose the project (⌘O)"}
        // The keyboard stays in the search of the open menu.
        onMouseDown={(event) => open && event.preventDefault()}
        onClick={toggle}
        className={`${REACH} flex h-[26px] max-w-full min-w-0 items-center gap-[7px] rounded-control pr-[7px] pl-1 font-semibold text-ink outline-none enabled:hover:bg-fill-strong focus-visible:ring-2 focus-visible:ring-accent/40 ${open ? "bg-fill-strong" : ""}`}
      >
        {project ? <ProjectTile project={project} /> : <Folder size={14} strokeWidth={1.75} className="ml-[3px] shrink-0 text-ink-3" />}
        <span className="max-w-[220px] min-w-0 truncate">{project ? projectName(project) : "Choose a project"}</span>
        {!fixed && <ChevronDown size={11} strokeWidth={2} className="shrink-0 text-ink-3" />}
      </button>
      <AnimatePresence>
        {open && <PickMenu projectId={projectId} placement={placement} shift={shift} onPick={onPick} close={close} />}
      </AnimatePresence>
    </div>
  );
}

const WIDE = 324;

function PickMenu({ projectId, placement, shift, onPick, close }: { projectId: string | null; placement: "above" | "below"; shift: number; onPick: (id: string) => void; close: (chose: boolean) => void }) {
  const projects = useInOrder();
  const waiting = useWaitingByProject();
  const add = useAddProject();
  const [query, setQuery] = useState("");
  const words = query.trim();
  const found = useMemo(() => {
    const says = words.toLowerCase();
    return projects.filter((p) => !says || projectName(p).toLowerCase().includes(says) || p.folders.some((f) => f.toLowerCase().includes(says)));
  }, [projects, words]);
  const [active, setActive] = useState(() => Math.max(0, projects.findIndex((p) => p.id === projectId)));
  const count = found.length + ADD_WAYS.length;
  const list = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);

  // It never goes on past what holds it, such as the chat. Then its projects scroll.
  const [most, setMost] = useState<number>();
  useLayoutEffect(() => {
    const el = box.current!;
    const own = el.getBoundingClientRect();
    let [top, bottom] = [0, window.innerHeight];
    for (let at = el.parentElement; at; at = at.parentElement) {
      if (getComputedStyle(at).overflowY === "visible") continue;
      const holds = at.getBoundingClientRect();
      top = Math.max(top, holds.top);
      bottom = Math.min(bottom, holds.bottom);
    }
    setMost(Math.max(200, (placement === "above" ? own.bottom - top : bottom - own.top) - 8));
  }, [placement]);
  useEffect(() => {
    list.current?.querySelector(`[data-row="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const choose = (at: number) => {
    const project = found[at];
    const way = ADD_WAYS[at - found.length];
    if (project) onPick(project.id);
    else if (way) void add(way.way, (added) => onPick(added.id));
    close(Boolean(project));
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    if (step) setActive((at) => (at + step + count) % count);
    else if (event.key === "Enter") choose(active);
    else if (event.key === "Escape") close(false);
    else return;
    event.preventDefault();
    event.stopPropagation();
  };
  const row = (at: number) => ({ "data-row": at, onMouseMove: () => setActive(at), onClick: () => choose(at) });
  const lit = (at: number) => (at === active ? "bg-fill-strong" : "");
  const focus = useCallback((field: HTMLInputElement | null) => field?.focus({ preventScroll: true }), []);

  return (
    <motion.div
      ref={box}
      data-menu
      // There at once, and only its size moves.
      initial={{ scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={pop.transition}
      onKeyDown={onKeyDown}
      style={{ width: WIDE, marginLeft: shift, maxHeight: most, transformOrigin: placement === "above" ? "40px 100%" : "40px 0" }}
      className={`absolute left-0 z-40 flex flex-col overflow-hidden rounded-card border border-line-strong bg-lifted text-ink shadow-sheet ${
        // Over the head, which looks up at it.
        placement === "above" ? "bottom-[calc(100%+54px)] in-data-[plain]:bottom-[calc(100%+6px)]" : "top-[calc(100%+6px)]"
      }`}
    >
      <label className="flex h-[38px] shrink-0 items-center gap-2.5 border-b border-line px-3 text-ink-3">
        <Search size={14} strokeWidth={1.75} className="shrink-0" />
        <input
          ref={focus}
          value={query}
          placeholder="Find a project"
          aria-label="Find a project"
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          className="min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-ink-3"
        />
        <kbd className="flex h-[18px] items-center rounded-xs bg-fill px-1.5 font-sans text-[11px]">⌘O</kbd>
      </label>
      <div ref={list} role="listbox" aria-label="Projects" className="flex max-h-[320px] min-h-0 shrink flex-col overflow-y-auto p-1">
        {found.map((project, at) => {
          const needs = waiting[project.id] ?? 0;
          return (
            <button key={project.id} type="button" role="option" aria-selected={project.id === projectId} {...row(at)} className={`flex h-11 shrink-0 items-center gap-2.5 rounded-control px-2 text-left ${lit(at)}`}>
              <ProjectTile project={project} size={24} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-medium">{projectName(project)}</span>
                <span className="truncate text-[11.5px] text-ink-3">{project.id === PERSONAL_PROJECT ? "Just talk, without a folder" : shortPath(project.folders[0])}</span>
              </span>
              {needs > 0 && <Needs count={needs} />}
              {project.id === projectId && <Check size={14} strokeWidth={2} className="shrink-0 text-accent" />}
            </button>
          );
        })}
        {!found.length && <p className="m-0 px-2 py-[9px] text-ink-2">No project called “{words}”. Add its folder?</p>}
      </div>
      <div className="flex shrink-0 flex-col border-t border-line p-1">
        {ADD_WAYS.map(({ way, label, icon: Icon }, i) => (
          <button key={way} type="button" {...row(found.length + i)} className={`flex h-8 items-center gap-2.5 rounded-control px-2 text-left ${lit(found.length + i)}`}>
            <Icon size={14} strokeWidth={1.75} className="shrink-0 text-ink-3" />
            {label}
          </button>
        ))}
      </div>
    </motion.div>
  );
}

/** How many of a project's threads need the person. */
export function Needs({ count }: { count: number }) {
  return (
    <span title={count === 1 ? "One needs you" : `${count} need you`} className="flex h-5 shrink-0 items-center gap-1 rounded-full bg-warn-soft pr-[7px] pl-[5px] text-[11px] font-semibold text-warn tabular-nums">
      <span className="size-2 rounded-full bg-warn" />
      {count}
    </span>
  );
}

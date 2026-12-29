// What is on the bench: a design, a file, a note, a web page and the terminal, one of each, side by side at
// full height on a strip that goes on past the sides of the window (design/components/Reel.html). A new one
// makes the strip longer and never the others smaller. Drag a header to carry one along, and its right edge
// to size it. Nothing else moves them.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { motion } from "motion/react";
import { ChevronDown, Columns2, Files, FileText, Frame, GitBranch, Maximize2, Plus, SquareTerminal, X, type LucideIcon } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { MoreButton, type MenuEntry } from "@/components/item-menu";
import { useDescribe } from "@/components/panels/describe";
import { contentKey, PanelBody } from "@/components/panels/splits";
import { TerminalPanel } from "@/components/terminal/dock";
import { MIN_PIECE, useBench, useStrip, WIDTHS, type Piece as PieceId, type Tool } from "@/lib/bench";
import { useCanvases, useSelections, viewKey } from "@/lib/designs";
import { useReveal } from "@/lib/files";
import { ease } from "@/lib/motion";
import { PanelKeyContext, ProjectContext, tabsOf, usePanels } from "@/lib/panels";
import type { Agent } from "@/lib/standing";
import { fileKey } from "@/lib/tree";
import { TileOf } from "@/components/project-pick";
import { Perches } from "./perch";

const calm = matchMedia("(prefers-reduced-motion: reduce)");
/** How much of the next one stays in sight, so you know it is there. */
const PEEK = 44;

export function Pieces({ agents }: { agents: Agent[] }) {
  const pieces = useStrip();
  const { page, at, asked, full, widths, order, go, fill: fillWidth, widen, carry } = useBench();
  const panes = usePanels((s) => s.panes);
  const fill = usePanels((s) => s.fill);
  const reel = useRef<HTMLDivElement>(null);
  /** Which way it is going now, so that a new way ends the last one. */
  const moving = useRef(0);
  /** Where each one was, to glide from. */
  const lefts = useRef(new Map<string, number>());
  /** What is held by its header or its edge. */
  const held = useRef<PieceId | null>(null);
  const [carried, setCarried] = useState<PieceId | null>(null);

  // Something always shows: the list of designs, files or notes until one is picked.
  const missing = pieces.filter((id): id is Tool => id !== "terminal" && !panes.some((p) => p.id === id)).join(" ");
  useEffect(() => {
    if (missing) missing.split(" ").forEach((id) => fill(id as Tool));
  }, [missing, fill]);
  useFollowSelection(pieces.includes("design") && pieces.includes("code"));

  const find = useCallback((id: string | null) => reel.current?.querySelector<HTMLElement>(`:scope > [data-piece="${id}"]`) ?? null, []);

  /** Notes which ones are in sight, for the tools to light up. */
  const look = useCallback(() => {
    const el = reel.current;
    if (!el?.clientWidth) return;
    const seen = [...el.querySelectorAll<HTMLElement>(":scope > [data-piece]")]
      .filter((piece) => {
        // Where it is going to be, not where it glides from.
        const left = piece.offsetLeft - el.scrollLeft;
        return Math.min(left + piece.offsetWidth, el.clientWidth) - Math.max(left, 0) > Math.min(piece.offsetWidth, el.clientWidth) * 0.5;
      })
      .map((piece) => piece.dataset.piece as PieceId);
    if (seen.join() !== useBench.getState().seen.join()) useBench.setState({ seen });
  }, []);

  /** Moves the strip as little as it can for one to be all in sight. */
  const bringIn = useCallback(
    (id: string | null, now = false) => {
      const el = reel.current;
      if (!el || !find(id)) return;
      const spot = () => {
        const piece = find(id);
        if (!piece) return el.scrollLeft;
        const [left, wide, room] = [piece.offsetLeft, piece.offsetWidth, el.clientWidth];
        const peek = Math.max(0, Math.min(PEEK, (room - wide) / 2));
        const to = Math.max(left + wide + peek - room, Math.min(left - peek, el.scrollLeft));
        return Math.max(0, Math.min(el.scrollWidth - room, to));
      };
      const mine = ++moving.current;
      if (now || calm.matches) return void (el.scrollLeft = spot());
      const from = el.scrollLeft;
      const start = performance.now();
      const step = (time: number) => {
        if (mine !== moving.current) return;
        const part = Math.min(1, Math.max(0, time - start) / 420);
        // Asked again each time, since a panel may be getting wider on the way.
        el.scrollLeft = from + (spot() - from) * (1 - (1 - part) ** 4);
        if (part < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },
    [find],
  );

  // Whatever changed their places, they glide to the new ones. One that is held is where the pointer has it.
  const arrangement = `${pieces.join()}|${full}|${pieces.map((id) => widths[id]).join()}`;
  useLayoutEffect(() => {
    const el = reel.current!;
    if (!el.clientWidth) return;
    const was = lefts.current;
    lefts.current = new Map();
    for (const piece of el.querySelectorAll<HTMLElement>(":scope > [data-piece]")) {
      const id = piece.dataset.piece!;
      const left = piece.offsetLeft;
      lefts.current.set(id, left);
      const before = was.get(id);
      if (before === undefined || before === left || id === held.current || calm.matches) continue;
      piece.animate([{ translate: `${before - left}px` }, { translate: 0 }], { duration: 260, easing: "cubic-bezier(0.2, 0.9, 0.3, 1)" });
    }
    look();
  }, [arrangement, look]);

  // It moves when it is asked to, and is there at once when the window opens or Settings closes.
  const known = useRef({ asked: -1, page });
  useLayoutEffect(() => {
    const { asked: last, page: covered } = known.current;
    known.current = { asked, page };
    if (page || (last === asked && !covered)) return;
    bringIn(at, last < 0 || covered);
    look();
  }, [asked, page, at, bringIn, look]);
  useEffect(() => {
    if (!pieces.length || (at && pieces.includes(at))) return;
    useBench.setState({ at: pieces[0] });
  }, [pieces, at]);

  useEffect(() => {
    const el = reel.current!;
    let due = 0;
    const soon = () => (due ||= requestAnimationFrame(() => ((due = 0), look())));
    // Up and down is the panel's own, except over its header, where there is nothing to scroll.
    const onWheel = (event: WheelEvent) => {
      moving.current++;
      const over = event.target as Element;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY) || !over.closest("[data-piece-header]") || over.closest(".perch[data-open]")) return;
      event.preventDefault();
      el.scrollLeft += event.deltaY;
    };
    // With another size of the window nothing glides.
    const size = new ResizeObserver(() => {
      for (const piece of el.querySelectorAll<HTMLElement>(":scope > [data-piece]")) lefts.current.set(piece.dataset.piece!, piece.offsetLeft);
      soon();
    });
    size.observe(el);
    el.addEventListener("scroll", soon);
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      cancelAnimationFrame(due);
      size.disconnect();
      el.removeEventListener("scroll", soon);
      el.removeEventListener("wheel", onWheel);
    };
  }, [look]);

  /** Drags the right edge of a piece. It holds on to the usual widths. */
  const size = (id: PieceId, down: React.PointerEvent) => {
    if (down.button !== 0) return;
    const el = reel.current!;
    const wide = find(id)!.offsetWidth;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    const room = el.clientWidth + gap;
    const start = { width: widths[id], full };
    held.current = id;
    moving.current++;
    follow(down, {
      move: ({ clientX }) => {
        const share = (Math.max(MIN_PIECE, wide + clientX - down.clientX) + gap) / room;
        widen(id, WIDTHS.find((w) => Math.abs(w - share) * room < 14) ?? Math.min(1, share));
      },
      end: (kept) => {
        held.current = null;
        if (!kept) useBench.setState({ widths: { ...useBench.getState().widths, [id]: start.width }, full: start.full });
        else go(id);
      },
    });
  };

  /** Drags a piece by its header. The others go around it, and the strip goes along near its sides. */
  const lift = (id: PieceId, down: React.PointerEvent) => {
    if (down.button !== 0) return;
    const el = reel.current!;
    const piece = find(id)!;
    const [left, wide, start, before] = [piece.offsetLeft, piece.offsetWidth, el.scrollLeft, order];
    let x = down.clientX;
    let frame = 0;
    moving.current++;
    const along = () => {
      const box = el.getBoundingClientRect();
      const push = x > box.right - 60 ? (x - box.right + 60) / 5 : x < box.left + 60 ? (x - box.left - 60) / 5 : 0;
      el.scrollLeft += Math.max(-14, Math.min(14, push));
      const by = x - down.clientX + el.scrollLeft - start;
      const all = [...el.querySelectorAll<HTMLElement>(":scope > [data-piece]")].sort((a, b) => a.offsetLeft - b.offsetLeft);
      const i = all.indexOf(piece);
      const [prior, next] = [all[i - 1], all[i + 1]];
      if (next && left + by + wide > next.offsetLeft + next.offsetWidth / 2) flushSync(() => carry(id, 1));
      else if (prior && left + by < prior.offsetLeft + prior.offsetWidth / 2) flushSync(() => carry(id, -1));
      piece.style.translate = `${left + by - piece.offsetLeft}px`;
      frame = requestAnimationFrame(along);
    };
    follow(down, {
      move: ({ clientX }) => {
        x = clientX;
        if (frame || Math.abs(x - down.clientX) < 5) return;
        held.current = id;
        setCarried(id);
        along();
      },
      end: (kept) => {
        if (!frame) return;
        cancelAnimationFrame(frame);
        const by = piece.style.translate;
        piece.style.translate = "";
        held.current = null;
        setCarried(null);
        if (!calm.matches) piece.animate([{ translate: by }, { translate: 0 }], { duration: 220, easing: "ease-out" });
        if (!kept) useBench.setState({ order: before });
        go(id);
      },
    });
  };

  /** A click on one that is partly out of sight brings it in. */
  const press = (id: PieceId) => {
    const [el, piece] = [reel.current!, find(id)];
    if (!piece) return;
    const left = piece.offsetLeft - el.scrollLeft;
    if (left < -1 || left + piece.offsetWidth > el.clientWidth + 1) go(id);
  };

  const around = { full, alone: pieces.length < 2, carried, onLift: lift, onSize: size, onFill: fillWidth, onPress: press };
  return (
    <>
      <div ref={reel} className={`bench-pieces reel ${page ? "!hidden" : ""} ${carried ? "select-none" : ""}`}>
        {pieces.map((id) => (
          <Piece key={id} id={id} place={order.indexOf(id)} grow={full === id ? 1 : widths[id]} current={at === id} agents={agents.filter((one) => one.at === id)} {...around} />
        ))}
      </div>
      {page && <Page />}
    </>
  );
}

/** Follows the pointer from a press to its release. Esc puts things back. */
function follow(down: React.PointerEvent, on: { move: (event: PointerEvent) => void; end: (kept: boolean) => void }) {
  const el = down.currentTarget as HTMLElement;
  el.setPointerCapture(down.pointerId);
  const stop = (kept: boolean) => {
    el.removeEventListener("pointermove", on.move);
    el.removeEventListener("pointerup", up);
    el.removeEventListener("pointercancel", cancel);
    window.removeEventListener("keydown", key, true);
    if (el.hasPointerCapture(down.pointerId)) el.releasePointerCapture(down.pointerId);
    on.end(kept);
  };
  const up = () => stop(true);
  const cancel = () => stop(false);
  const key = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    stop(false);
  };
  el.addEventListener("pointermove", on.move);
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", cancel);
  window.addEventListener("keydown", key, true);
}

/** On the header, and not on a button or in a menu that opened from it. React sends it what happens in those too. */
const onItself = ({ target, currentTarget }: React.SyntheticEvent) => currentTarget.contains(target as Element) && !(target as Element).closest("button");

const FRAME = "flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-panel border border-line bg-surface shadow-panel";
const HEADER = "flex h-[38px] shrink-0 touch-none items-center gap-[7px] border-b border-line pr-[7px] pl-[13px] select-none";
/** What an agent calls what a panel shows, when that has no name of its own. */
const LISTS: Record<string, string> = { design: "the designs", code: "the code", changes: "the changes", notes: "the notes" };

type PieceProps = {
  id: PieceId;
  place: number;
  grow: number;
  current: boolean;
  agents: Agent[];
  full: PieceId | null;
  alone: boolean;
  carried: PieceId | null;
  onLift: (id: PieceId, event: React.PointerEvent) => void;
  onSize: (id: PieceId, event: React.PointerEvent) => void;
  onFill: (id: PieceId | null) => void;
  onPress: (id: PieceId) => void;
};

function Piece({ id, place, grow, current, agents, full, alone, carried, onLift, onSize, onFill, onPress }: PieceProps) {
  const section = useRef<HTMLElement>(null);
  const held = usePanels(useShallow((s) => tabsOf(s.panels, id)));
  const front = usePanels((s) => s.panes.find((p) => p.id === id)?.active);
  const describe = useDescribe();
  const panel = held.find((p) => p.key === front) ?? held[0];
  if (id !== "terminal" && !panel) return null;
  const { icon: Icon, label, unsaved, text, projectId }: { icon: LucideIcon; label: string; unsaved?: boolean; text: string | null; projectId: string | null } = panel
    ? describe(panel)
    : { icon: SquareTerminal, label: "Terminal", text: "FlowADE's terminal", projectId: null };
  const about = !panel ? "the terminal" : panel.content.kind === "browser" && !panel.content.url ? "the web" : (LISTS[panel.content.kind] ?? label);
  // What was touched last is what the keys go to, and what the chat works on.
  const touched = () => {
    if (panel) usePanels.getState().focus(panel.key);
    if (useBench.getState().at !== id) useBench.setState({ at: id });
  };
  const wide = full === id;

  return (
    <section
      ref={section}
      data-piece={id}
      aria-label={label}
      data-current={current || undefined}
      style={{ order: place, "--grow": grow } as React.CSSProperties}
      className={`piece ${carried === id ? "carried" : ""}`}
      onPointerDownCapture={touched}
      onFocusCapture={touched}
      onClick={(event) => event.currentTarget.contains(event.target as Element) && onPress(id)}
    >
      <motion.div data-panel initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={ease} className={FRAME}>
        <header
          data-piece-header
          onPointerDown={(event) => onItself(event) && onLift(id, event)}
          onDoubleClick={(event) => onItself(event) && onFill(wide ? null : id)}
          className={`${HEADER} ${alone ? "" : "cursor-grab active:cursor-grabbing"}`}
        >
          <Icon size={14} strokeWidth={1.75} className="shrink-0 text-ink-3" />
          <TileOf id={projectId} />
          <span data-piece-name className="flex min-w-0 max-w-[calc(50%-70px)] items-center">
            {id === "terminal" ? (
              <span className="min-w-0 truncate font-semibold text-ink">{label}</span>
            ) : (
              <MoreButton
                entries={() => pieceMenu(id, held.filter((p) => p !== panel).map((p) => ({ key: p.key, ...describe(p) })))}
                trigger={
                  <button type="button" title={unsaved ? `${label}. Not saved` : label} className="-ml-1 flex h-7 min-w-0 items-center gap-1 rounded-control px-1 font-semibold text-ink outline-none hover:bg-fill focus-visible:ring-2 focus-visible:ring-accent/40 data-[state=open]:bg-fill">
                    <span className="min-w-0 truncate">{label}</span>
                    {unsaved && <span className="size-2 shrink-0 rounded-full bg-ink-2" />}
                    <ChevronDown size={12} strokeWidth={1.75} className="shrink-0 text-ink-3" />
                  </button>
                }
              />
            )}
          </span>
          <span className="flex-1" />
          <HeadButton title={wide ? "As wide as it was (Esc)" : "As wide as the window"} onClick={() => onFill(wide ? null : id)}>
            {wide ? <Columns2 size={14} strokeWidth={1.75} /> : <Maximize2 size={13} strokeWidth={1.75} />}
          </HeadButton>
          <HeadButton title="Take it off the bench" onClick={() => useBench.getState().hide(id)}>
            <X size={14} strokeWidth={1.75} />
          </HeadButton>
        </header>
        {panel ? (
          <PanelKeyContext.Provider value={panel.key}>
            <motion.div key={`${panel.key}:${contentKey(panel.content)}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={ease} className="flex min-h-0 min-w-0 flex-1">
              <PanelBody content={panel.content} projectId={projectId} />
            </motion.div>
          </PanelKeyContext.Provider>
        ) : (
          <TerminalPanel />
        )}
      </motion.div>
      <div role="separator" aria-orientation="vertical" title="Drag to resize" className="edge" onPointerDown={(event) => onSize(id, event)} />
      <ProjectContext.Provider value={projectId}>
        <Perches piece={id} room={section} about={about} name={label} text={text} agents={agents} />
      </ProjectContext.Provider>
    </section>
  );
}

/** Settings, the Inbox and the like, over the whole strip. */
function Page() {
  const panel = usePanels((s) => s.panels.find((p) => p.key === s.panes.find((pane) => pane.id === "page")?.active));
  const describe = useDescribe();
  if (!panel) return null;
  const { icon: Icon, label } = describe(panel);
  const { focus, close } = usePanels.getState();
  return (
    <div className="bench-pieces flex min-h-0 min-w-0 flex-1">
      <motion.div
        data-panel
        aria-label={label}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={ease}
        onPointerDownCapture={() => focus(panel.key)}
        onFocusCapture={() => focus(panel.key)}
        className={FRAME}
      >
        <header className={HEADER}>
          <Icon size={14} strokeWidth={1.75} className="shrink-0 text-ink-3" />
          <span className="min-w-0 truncate font-semibold text-ink">{label}</span>
          <span className="flex-1" />
          <HeadButton title="Close (Esc)" onClick={() => close(panel.key)}>
            <X size={14} strokeWidth={1.75} />
          </HeadButton>
        </header>
        <PanelKeyContext.Provider value={panel.key}>
          <div className="flex min-h-0 min-w-0 flex-1">
            <PanelBody content={panel.content} projectId={null} />
          </div>
        </PanelKeyContext.Provider>
      </motion.div>
    </div>
  );
}

function HeadButton({ title, onClick, children }: { title: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className="flex size-[26px] shrink-0 items-center justify-center rounded-control text-ink-3 outline-none hover:bg-fill hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/40"
    >
      {children}
    </button>
  );
}

/** What else can go in this place: anything still open in it, and everything there is. */
function pieceMenu(tool: Tool, others: { key: string; label: string; icon: MenuIcon }[]): MenuEntry[] {
  const { open, focus, close, newTab } = usePanels.getState();
  return [
    ...others.map(({ key, label, icon }) => ({ key, label, icon, onSelect: () => focus(key) })),
    "-",
    tool === "design" && { label: "All designs", icon: Frame, onSelect: () => open({ kind: "design" }) },
    tool === "code" && { label: "All code", icon: Files, onSelect: () => open({ kind: "code" }) },
    tool === "changes" && { label: "What the thread in the chat changed", icon: GitBranch, onSelect: () => open({ kind: "changes", threadId: null, root: null, file: null }) },
    tool === "note" && { label: "All notes", icon: FileText, onSelect: () => open({ kind: "notes" }) },
    tool === "web" && { label: "New page", icon: Plus, shortcut: "⌘T", onSelect: () => newTab() },
    tool === "web" && { label: "Close this page", icon: X, shortcut: "⌘W", onSelect: () => close() },
  ];
}
type MenuIcon = Extract<MenuEntry, { label: string }>["icon"];

/** With a design and its own file both out, the file follows what is selected in the design. */
function useFollowSelection(both: boolean) {
  const selections = useSelections((s) => s.byCanvas);
  const canvases = useCanvases().data;
  const [design, code] = usePanels(
    useShallow((s) => ["design", "code"].map((id) => s.panels.find((p) => p.key === s.panes.find((pane) => pane.id === id)?.active)?.content)),
  );
  const canvas = design?.kind === "canvas" ? canvases?.find((c) => c.id === design.id) : undefined;
  const at = design?.kind === "canvas" ? selections[viewKey(design.id, design.component)]?.hit?.at : null;
  const place = both && canvas && at && code?.kind === "file" && code.root === canvas.root && code.path === `design/${at.file}` ? `${at.line}` : null;
  useEffect(() => {
    if (place && code?.kind === "file") useReveal.setState({ key: fileKey(code.root, code.path), line: Number(place), column: 1, quiet: true });
  }, [place]); // eslint-disable-line react-hooks/exhaustive-deps
}

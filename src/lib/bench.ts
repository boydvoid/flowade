// The workbench (design/components/AgentBench.html): one place each for a design, a file, a note, a
// web page and the terminal, side by side on a strip that goes on past the sides of the window. Here is
// which of them are on it, in what order and how wide. That is the same in every thread and project, and
// only the person changes it. What each one shows is in ./panels, where a place is a pane with one of these ids.
// The window with modes (design/components/ModesWindow.html) has the same places, one at a time on the whole
// screen: `at` is the one that shows, or null for the thread, and each project has its own (Room in ./panels).
import { useMemo } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { PanelContent } from "./panels";
import { useTerminals } from "./terminals";

/** Where a piece goes. "page" is for Settings, the Inbox and the like, which have the bench to themselves until they are closed. */
export type Place = "design" | "code" | "changes" | "note" | "web" | "page";
/** The places that show what is in ./panels. */
export type Tool = Exclude<Place, "page">;
export const TOOLS: Tool[] = ["design", "code", "changes", "note", "web"];
/** Everything on the strip. Whether the terminal is there is in ./terminals, as every window has one. */
export type Piece = Tool | "terminal";
export const PIECES: Piece[] = [...TOOLS, "terminal"];

/** The narrowest a piece gets. */
export const MIN_PIECE = 340;
export const MIN_CHAT = 320;
/** The shares of the room an edge holds on to when it is dragged, and that the keys go through. */
export const WIDTHS = [1 / 3, 1 / 2, 2 / 3, 1];

/** Where something goes on the bench. Threads go in the chat, and a fresh tab has no place. */
export function placeOf(content: PanelContent): Place | null {
  switch (content.kind) {
    case "design":
    case "canvas":
    case "styles":
      return "design";
    case "code":
    case "file":
      return "code";
    case "changes":
      return "changes";
    case "notes":
    case "note":
      return "note";
    case "browser":
      return "web";
    case "inbox":
    case "settings":
    case "projects":
    case "import":
      return "page";
    default:
      return null;
  }
}

/** What a place shows until something is picked for it. */
export function emptyOf(tool: Tool): PanelContent {
  if (tool === "design") return { kind: "design" };
  if (tool === "code") return { kind: "code" };
  if (tool === "changes") return { kind: "changes", threadId: null, root: null, file: null };
  if (tool === "note") return { kind: "notes" };
  return { kind: "browser", id: crypto.randomUUID(), url: "", title: "" };
}

/** The lists the sidebar has, of which it shows one. */
export const LISTS = ["agents", "design", "code", "notes"] as const;
export type ListId = (typeof LISTS)[number];

type Arrangement = {
  /** What is out, but for the terminal. */
  on: Tool[];
  order: Piece[];
  /** How much of what is in sight each one takes. 1 is all of it. */
  widths: Record<Piece, number>;
  /** The one that is as wide as the window for now, if one is. */
  full: Piece | null;
  /** The one the keys go to. */
  at: Piece | null;
  /** The width of the chat at the side. */
  chat: number;
  /** The list the sidebar shows. */
  list: ListId;
  /** Whether it was used before. The first time, it takes over what was open. */
  used: boolean;
  /** Whether it was a strip before. The first time, the chat goes from the side to the panels. */
  strip: boolean;
};

/** The chat over a piece, with a thread, a new one, or the list of them. */
export type Talk = {
  over: Piece;
  threadId: string | null;
  view: "chat" | "list";
  /** The project a new thread is for, when it was asked for. Otherwise it is the one of what the panel shows. */
  projectId?: string;
};

type BenchState = Arrangement & {
  /** One place at a time, each a mode of the project the person is in. Set with the window (./panels). */
  modes: boolean;
  /** Whether the page is out. It isn't remembered. */
  page: boolean;
  /** Counts up when the strip has to move to `at`. */
  asked: number;
  /** The pieces that are in sight, for the tools to light up. */
  seen: Piece[];
  talk: Talk | null;
  /** The thread that was last talked to on each piece. */
  last: Partial<Record<Piece, string>>;
  /** Where each agent was last, by thread. */
  homes: Record<string, Piece>;
  set: (patch: Partial<Arrangement>) => void;
  /** Goes to a piece, and puts it on the strip when it isn't. */
  go: (piece: Piece) => void;
  show: (place: Place) => void;
  /** Takes one off, and goes on to the one after it. */
  hide: (place: Place | "terminal") => void;
  /** Takes a mode away from the project. What it shows is kept for when it comes back. */
  drop: (piece: Piece) => void;
  /** Makes one as wide as the window, or as wide as it was. */
  fill: (piece: Piece | null) => void;
  widen: (piece: Piece, share: number) => void;
  /** Wider or narrower, by a step. */
  step: (piece: Piece, by: -1 | 1) => void;
  /** Puts a piece on the other side of the one beside it. */
  carry: (piece: Piece, by: -1 | 1) => void;
};

export const useBench = create<BenchState>()(
  persist(
    (set, get) => ({
      on: ["design", "code"],
      order: PIECES,
      widths: { design: 0.62, code: 0.56, changes: 0.7, note: 0.5, web: 0.6, terminal: 0.5 },
      full: null,
      at: null,
      chat: 380,
      list: "agents",
      used: false,
      strip: false,
      modes: false,
      page: false,
      asked: 0,
      seen: [],
      talk: null,
      last: {},
      homes: {},
      set: (patch) => set(patch),
      go: (piece) => {
        const { on, talk } = get();
        if (piece === "terminal") useTerminals.getState().setOpen(true);
        set({
          page: false,
          on: piece === "terminal" || on.includes(piece) ? on : [...on, piece],
          at: piece,
          asked: get().asked + 1,
          // The chat is over one piece, and doesn't come along.
          talk: talk?.over === piece ? talk : null,
        });
      },
      show: (place) => (place === "page" ? set({ page: true, talk: null }) : get().go(place)),
      hide: (place) => {
        if (place === "page") return set({ page: false });
        // A mode stays one, and the thread comes back.
        if (get().modes) return void (get().at === place && set({ at: null }));
        const { on, full, talk } = get();
        const before = strip(get());
        const i = before.indexOf(place);
        const next = i < 0 ? null : (before[i + 1] ?? before[i - 1] ?? null);
        if (place === "terminal") useTerminals.getState().setOpen(false);
        set({ on: on.filter((tool) => tool !== place), full: full === place ? null : full, talk: talk?.over === place ? null : talk, ...(i < 0 ? {} : { at: next, asked: get().asked + 1 }) });
      },
      drop: (piece) => {
        if (piece === "terminal") useTerminals.getState().setOpen(false);
        set({ on: get().on.filter((tool) => tool !== piece), at: get().at === piece ? null : get().at });
      },
      fill: (full) => {
        const at = full ?? get().full;
        set({ full, ...(at && { at, asked: get().asked + 1 }) });
      },
      widen: (piece, share) => set({ widths: { ...get().widths, [piece]: share }, full: get().full === piece ? null : get().full }),
      step: (piece, by) => {
        const wide = get().full === piece ? 1 : get().widths[piece];
        const next = by > 0 ? WIDTHS.find((w) => w > wide + 0.01) : WIDTHS.findLast((w) => w < wide - 0.01);
        if (!next) return;
        get().widen(piece, next);
        set({ at: piece, asked: get().asked + 1 });
      },
      carry: (piece, by) => {
        const pieces = strip(get());
        const beside = pieces[pieces.indexOf(piece) + by];
        if (!beside) return;
        const order = get().order.filter((other) => other !== piece);
        order.splice(order.indexOf(beside) + (by > 0 ? 1 : 0), 0, piece);
        set({ order });
      },
    }),
    {
      name: "flowade.bench",
      version: 3,
      migrate: (saved, version) => {
        // Before version 3 the changes were in the place of the code. They go beside it.
        const beside = (before: Partial<Arrangement>) => {
          const order: Piece[] = (before.order ?? PIECES).filter((id) => id !== "changes");
          order.splice(order.indexOf("code") + 1, 0, "changes");
          return { ...before, order, ...(before.widths && { widths: { ...before.widths, changes: 0.7 } }) } as BenchState;
        };
        if (version === 2) return beside(saved as Arrangement);
        // Before version 2 the lists were under each other, each open or not.
        if (version === 1) {
          const { lists: _, ...kept } = saved as Partial<Arrangement> & { lists?: unknown };
          return beside(kept);
        }
        // Before version 1 the pieces shared the window. Their order stays, and they get the width a strip gives them.
        const { on, order, chat, used } = saved as Partial<Arrangement>;
        const known = (order ?? []).filter((id) => PIECES.includes(id));
        return {
          ...(on && { on }),
          order: [...known, ...PIECES.filter((id) => !known.includes(id))],
          ...(chat && { chat }),
          used: used ?? false,
        } as BenchState;
      },
      partialize: ({ on, order, widths, full, at, chat, list, used, strip }) => ({ on, order, widths, full, at, chat, list, used, strip }),
    },
  ),
);

/** What is on the strip, from left to right. */
export function strip({ on, order }: Pick<BenchState, "on" | "order">, terminal = useTerminals.getState().open): Piece[] {
  return order.filter((id) => (id === "terminal" ? terminal : on.includes(id)));
}

export function useStrip(): Piece[] {
  const on = useBench((s) => s.on);
  const order = useBench((s) => s.order);
  const terminal = useTerminals((s) => s.open);
  return useMemo(() => strip({ on, order }, terminal), [on, order, terminal]);
}

/** The places that are out, but for the terminal. The strip may have to move for one to be in sight. Of modes it is the one that shows. */
export function inSight({ on, order, page, modes, at }: Pick<BenchState, "on" | "order" | "page"> & Partial<Pick<BenchState, "modes" | "at">>): Place[] {
  if (page) return ["page"];
  if (modes) return at && at !== "terminal" ? [at] : [];
  return order.filter((id): id is Tool => id !== "terminal" && on.includes(id));
}

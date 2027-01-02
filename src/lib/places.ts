// Where things go in the window (design/components/ModesWindow.html): one place each for the board, a design, a file, the
// changes, a note, a document, a web page and the terminal, one at a time on the whole screen. `at` is the one that shows, or
// null for the thread. Here is which of them the project has. Each project has its own (Room in ./panels), and what
// each one shows is in ./panels too, where a place is a pane with one of these ids.
import { useMemo } from "react";
import { create } from "zustand";
import type { PanelContent } from "./panels";
import { useTerminals } from "./terminals";

/** Where something goes. "page" is for Settings, the Inbox and the like, which have the screen to themselves until they are closed. */
export type Place = "board" | "design" | "code" | "changes" | "note" | "documents" | "web" | "page";
/** The places that show what is in ./panels. */
export type Tool = Exclude<Place, "page">;
export const TOOLS: Tool[] = ["board", "design", "code", "changes", "note", "documents", "web"];
/** Every mode but the thread, from left to right. Whether the terminal is one is in ./terminals. */
export type Piece = Tool | "terminal";
export const PIECES: Piece[] = [...TOOLS, "terminal"];

/** Where something goes. Threads go in the chat. */
export function placeOf(content: PanelContent): Place | null {
  switch (content.kind) {
    case "board":
      return "board";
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
    case "documents":
    case "document":
      return "documents";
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
  if (tool === "board") return { kind: "board" };
  if (tool === "design") return { kind: "design" };
  if (tool === "code") return { kind: "code" };
  if (tool === "changes") return { kind: "changes", threadId: null, root: null, file: null };
  if (tool === "note") return { kind: "notes" };
  if (tool === "documents") return { kind: "documents" };
  return { kind: "browser", id: crypto.randomUUID(), url: "", title: "" };
}

type PlacesState = {
  /** What the project has, but for the terminal. */
  on: Tool[];
  /** The one on the screen. Null is the thread. */
  at: Piece | null;
  /** Whether the page is out. */
  page: boolean;
  /** Goes to a place, and adds it to the project when it isn't there. */
  go: (piece: Piece) => void;
  show: (place: Place) => void;
  /** Leaves a place for the thread, or puts the page away. The project keeps the place. */
  hide: (place: Place | "terminal") => void;
  /** Takes a place away from the project. What it shows is kept for when it comes back. */
  drop: (piece: Piece) => void;
};

export const usePlaces = create<PlacesState>()((set, get) => ({
  on: ["design", "code"],
  at: null,
  page: false,
  go: (piece) => {
    const { on } = get();
    if (piece === "terminal") useTerminals.getState().setOpen(true);
    set({ page: false, on: piece === "terminal" || on.includes(piece) ? on : [...on, piece], at: piece });
  },
  show: (place) => (place === "page" ? set({ page: true }) : get().go(place)),
  hide: (place) => {
    if (place === "page") set({ page: false });
    else if (get().at === place) set({ at: null });
  },
  drop: (piece) => {
    if (piece === "terminal") useTerminals.getState().setOpen(false);
    set({ on: get().on.filter((tool) => tool !== piece), at: get().at === piece ? null : get().at });
  },
}));

/** What the project has, from left to right. */
export function placesOn({ on }: Pick<PlacesState, "on">, terminal = useTerminals.getState().open): Piece[] {
  return PIECES.filter((id) => (id === "terminal" ? terminal : on.includes(id)));
}

export function usePlacesOn(): Piece[] {
  const on = usePlaces((s) => s.on);
  const terminal = useTerminals((s) => s.open);
  return useMemo(() => placesOn({ on }, terminal), [on, terminal]);
}

/** The place on the screen that ./panels has something for. */
export function inSight({ page, at }: Pick<PlacesState, "page" | "at">): Place | null {
  if (page) return "page";
  return at === "terminal" ? null : at;
}

// Splits and tabs. The window holds one or more splits side by side, each a stack of
// tabs, with a draggable edge between them. Every tab is a panel: a note, a design, a
// list. A thread is a panel without a tab, since the sidebar lists threads: a split holds
// one at most, and opening another takes its place. The agent chat column on the right (design/screens/panels-chat.elyx) keeps its
// state here too.
import { createContext, useContext, useEffect } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";
import { PERSONAL_PROJECT } from "@shared/protocol";
import { emptyOf, inSight, PIECES, placeOf, strip, TOOLS, useBench, type Piece, type Place, type Tool } from "./bench";
import type { SectionId } from "./sections";
import { useTerminals, type TerminalTab } from "./terminals";

export type SettingsTab = "appearance" | "providers" | "device" | "sync" | "artifacts" | "external" | "file" | `project:${string}`;

export type PanelContent =
  /** A fresh tab: pick what to open. */
  | { kind: "start" }
  | { kind: "inbox" }
  | { kind: "agents" }
  /** A thread, or the new thread composer when id is null. */
  | { kind: "thread"; id: string | null }
  /** Of a thread, or of a project's folder. With neither they are of the thread in the chat. `pull` is someone's pull request there. */
  | { kind: "changes"; threadId: string | null; root?: string | null; file: string | null; pull?: number | null; all?: boolean }
  | { kind: "notes" }
  | { kind: "note"; id: string }
  | { kind: "projects" }
  | { kind: "design" }
  /** A design open on its canvas. */
  /** A design's pages. For the components: the list of them, or one by its file, such as "Button.html". */
  | { kind: "canvas"; id: string; component?: string }
  /** The tokens the designs in a project folder share. */
  | { kind: "styles"; root: string }
  /** The files changed since the last commit. */
  | { kind: "code" }
  /** A file in the editor. `root` is one of the project's folders. A preview gives its tab to the next file looked at. */
  | { kind: "file"; root: string; path: string; preview?: boolean }
  /** A web page. Its address and title are kept here, so the tab comes back after a restart. */
  | { kind: "browser"; id: string; url: string; title: string }
  | { kind: "import" }
  | { kind: "settings"; tab: SettingsTab };

export type PanelKind = PanelContent["kind"];

/** One tab, or a split's thread. */
export type Panel = {
  key: string;
  content: PanelContent;
  /** The split it sits in. */
  pane: string;
  /** The tab this one was opened from. Opening again from there replaces it. */
  openedBy: string | null;
};

/** One split. Its tabs are the panels whose pane is this id, in list order. */
export type Pane = {
  id: string;
  /** The tab it shows. */
  active: string;
  /** Its share of the width, relative to the other splits. */
  size: number;
};

/** Where open() puts the content. */
export type OpenMode =
  /** In the next split to the right, or a new tab here when there is none. Replaces what the source opened before. */
  | "beside"
  /** A new tab in the source's split. */
  | "tab"
  /** A new split to the right of the source's. */
  | "split"
  /** In the source tab itself. */
  | "here";

/** Each Area's own tab, which opens when nothing else of that Area is. */
export const AREA_ROOT: Record<SectionId, PanelContent> = {
  inbox: { kind: "inbox" },
  agents: { kind: "agents" },
  notes: { kind: "notes" },
  design: { kind: "design" },
  code: { kind: "code" },
};

/** Set by lib/files.ts, so a tab with changes that aren't saved is never lost by accident. `project` says which one something is of, and is set by lib/modes.ts. */
export const asks: { unsaved: (content: PanelContent) => boolean; toClose: (panel: Panel) => void; project: (content: PanelContent) => string | null } = {
  unsaved: () => false,
  toClose: () => {},
  project: () => null,
};

/** Set by the splits: whether one is wide enough to make two of. */
export const room: { toSplit: (pane: string) => boolean } = { toSplit: () => true };

/** A thread, a new one, or the list of them. These have no tab. */
export const isThread = (content: PanelContent) => content.kind === "thread" || content.kind === "agents";

/** Which Area a panel belongs to, for the sidebar. Settings, Import and Projects belong to none. */
export function areaOf(content: PanelContent): SectionId | null {
  switch (content.kind) {
    case "inbox":
      return "inbox";
    case "agents":
    case "thread":
    case "changes":
      return "agents";
    case "notes":
    case "note":
      return "notes";
    case "design":
    case "canvas":
    case "styles":
      return "design";
    case "code":
    case "file":
      return "code";
    default:
      return null;
  }
}

export function sameContent(a: PanelContent, b: PanelContent): boolean {
  if (a.kind !== b.kind) return false;
  switch (a.kind) {
    case "start":
      // Every fresh tab is its own.
      return false;
    case "thread":
      return a.id === (b as typeof a).id;
    case "canvas":
      return a.id === (b as typeof a).id && a.component === (b as typeof a).component;
    case "note":
    case "browser":
      return a.id === (b as typeof a).id;
    case "styles":
      return a.root === (b as typeof a).root;
    case "file":
      return a.root === (b as typeof a).root && a.path === (b as typeof a).path;
    case "changes":
      return a.threadId === (b as typeof a).threadId && (a.root ?? null) === ((b as typeof a).root ?? null) && (a.pull ?? null) === ((b as typeof a).pull ?? null) && Boolean(a.all) === Boolean((b as typeof a).all);
    default:
      // One Settings tab: switching its page happens inside it.
      return true;
  }
}

/** The narrowest a split gets while dragging its edge. */
export const MIN_PANE_WIDTH = 280;

const newKey = () => crypto.randomUUID();

/** What is open: the splits and tabs, and the chat. */
type Layout = { panels: Panel[]; panes: Pane[]; focused: string | null; chatThreadId: string | null };

/** What a project has open while the person is in another one: its modes, what each shows, and its thread. */
export type Room = Omit<Layout, "chatThreadId"> & {
  threadId: string | null;
  on: Tool[];
  order: Piece[];
  at: Piece | null;
  terminal: { open: boolean; tabs: TerminalTab[]; active: string | null };
};

type PanelsState = {
  /** In the window with modes, the projects the person isn't in. */
  rooms: Record<string, Room>;
  /** Puts what is open in the project it is of. What came from another window can be from any. */
  sort: () => void;
  /** Lets go of what a project had open. */
  forget: (project: string) => void;
  /** The window is a workbench (./bench.ts): each pane is one of its places, and the threads are in the chat. */
  bench: boolean;
  /** Turns the layouts into the bench's, or back into splits. */
  setBench: (bench: boolean, modes?: boolean) => void;
  /** Gives a place on the bench something to show, when it has nothing yet. */
  fill: (tool: Tool) => void;
  /** The project that was last used, which a new thread is for unless another is chosen. What is open can be from any project, but with modes it is all of this one. */
  project: string | null;
  /** With modes this goes to the project, as it was left. `keep` has the page that is out, such as Settings, stay, or another thread come. */
  setProject: (id: string | null, keep?: { page?: boolean; threadId?: string }) => void;
  panels: Panel[];
  panes: Pane[];
  focused: string | null;
  /** The Area the sidebar lists under its nav. It follows the focused tab's Area. */
  area: SectionId;
  setArea: (area: SectionId) => void;
  /** The chat on the right, beside the splits or the bench. */
  chat: {
    open: boolean;
    width: number;
    /** The chat it shows. Null starts a new one. */
    threadId: string | null;
    /** The panel the chat works on when pinned; otherwise it follows focus. */
    pinned: string | null;
    /** Other open panels added to what the chat works on. */
    extra: string[];
  };
  open: (content: PanelContent, options?: { mode?: OpenMode; from?: string | null }) => void;
  focus: (key: string) => void;
  /** Focus the split to the left or right. */
  focusStep: (step: -1 | 1) => void;
  /** Show the tab before or after in the focused split. */
  tabStep: (step: -1 | 1) => void;
  /** Close a tab, by default the focused one. A file with changes asks first, unless `sure`. */
  close: (key?: string, sure?: boolean) => void;
  /** Move a tab to the split beside it, making one at the edge. */
  move: (step: -1 | 1, key?: string) => void;
  /** A new split to the right of the focused one, holding a fresh tab. */
  split: () => void;
  /** A fresh tab in a split. */
  newTab: (pane?: string) => void;
  /** Put a tab before another, in that tab's split, or at the end of a split. */
  place: (key: string, pane: string, before: string | null) => void;
  setSizes: (sizes: Record<string, number>) => void;
  /** Go to an Area: stay if the focused tab is in it, else show one of its tabs, else open its own. */
  focusArea: (area: SectionId) => void;
  /** Changes what a panel shows without moving it, such as the file in Changes. */
  replace: (key: string, content: PanelContent) => void;
  /** Show a page an agent opened, in view beside its thread, leaving the keyboard where it is. */
  openForAgent: (content: PanelContent, threadId: string) => void;
  /** Close a page's tab. */
  closePage: (page: string) => void;
  setChat: (patch: Partial<PanelsState["chat"]>) => void;
};

/** A fresh window: one split with a new thread. The threads themselves are listed in the sidebar. */
const start = (): Pick<PanelsState, "panels" | "panes" | "focused"> => {
  const pane = newKey();
  const fresh: Panel = { key: newKey(), content: { kind: "thread", id: null }, pane, openedBy: null };
  return { panels: [fresh], panes: [{ id: pane, active: fresh.key, size: 1 }], focused: fresh.key };
};

/** Tabs of a split, in order. */
export const tabsOf = (panels: Panel[], pane: string) => panels.filter((p) => p.pane === pane);

const isPage = (panel: Panel, id: string) => panel.content.kind === "browser" && panel.content.id === id;

/** Insert a tab right after another, or at the end. */
function insertAfter(panels: Panel[], panel: Panel, after: string | null): Panel[] {
  const at = after ? panels.findIndex((p) => p.key === after) : -1;
  if (at < 0) return [...panels, panel];
  return [...panels.slice(0, at + 1), panel, ...panels.slice(at + 1)];
}

/** A window with nothing open. The bench can be clear. */
const clear = (bench: boolean) => (bench ? { panels: [], panes: [], focused: null } : start());

const places: Place[] = [...TOOLS, "page"];

/** A layout as the bench has it: a pane for each place, and the thread in the chat. */
export function benched(layout: Layout): Layout {
  const { panels, panes, focused } = layout;
  const shown = (p: Panel) => panes.some((pane) => pane.active === p.key);
  const threads = panels.filter((p) => p.content.kind === "thread" && p.content.id);
  const thread = threads.find((p) => p.key === focused) ?? threads.find(shown) ?? threads.at(-1);
  const kept = panels.flatMap((p) => {
    const place = placeOf(p.content);
    return place ? [{ ...p, pane: place }] : [];
  });
  const next = places.flatMap((id) => {
    const held = tabsOf(kept, id);
    const active = held.find((p) => p.key === focused) ?? held.find(shown) ?? held.at(-1);
    return active ? [{ id, active: active.key, size: 1 }] : [];
  });
  return {
    panels: kept,
    panes: next,
    focused: kept.some((p) => p.key === focused) ? focused : (next[0]?.active ?? null),
    chatThreadId: thread?.content.kind === "thread" ? thread.content.id : layout.chatThreadId,
  };
}

/** A bench's layout as splits: what is in sight, with the rest behind the first. */
function unbenched(layout: Layout): Layout {
  const sight = inSight(useBench.getState());
  const seen = layout.panes.filter((p) => sight.includes(p.id as Place));
  const panes = seen.length ? seen : layout.panes.slice(0, 1);
  if (!panes[0]) return { ...start(), chatThreadId: layout.chatThreadId };
  const panels = layout.panels.map((p) => (panes.some((pane) => pane.id === p.pane) ? p : { ...p, pane: panes[0]!.id }));
  return { ...layout, panels, panes, focused: panes.some((p) => p.active === layout.focused) ? layout.focused : panes[0].active };
}

/** The modes a project starts with. One without a folder is for talking and loose notes. */
const freshRoom = (project: string | null): Room => ({
  panels: [],
  panes: [],
  focused: null,
  threadId: null,
  on: project === PERSONAL_PROJECT ? ["note"] : ["design", "code", "changes", "note"],
  order: PIECES,
  at: null,
  terminal: { open: false, tabs: [], active: null },
});

/** A layout with one more page on the web, in front unless the person looks at another. */
function withPage<T extends Omit<Layout, "chatThreadId">>(layout: T, content: PanelContent, front = true): T {
  const panel: Panel = { key: newKey(), content, pane: "web", openedBy: null };
  const has = layout.panes.some((p) => p.id === "web");
  return {
    ...layout,
    panels: [...layout.panels, panel],
    panes: !has ? [...layout.panes, { id: "web", active: panel.key, size: 1 }] : front ? layout.panes.map((p) => (p.id === "web" ? { ...p, active: panel.key } : p)) : layout.panes,
  };
}

/** Everything open, in every project. */
export const everyPanel = ({ panels, rooms }: Pick<PanelsState, "panels" | "rooms">): Panel[] => [...panels, ...Object.values(rooms).flatMap((room) => room.panels)];

/** Lists and the like, of which one is enough, and which need no keeping. */
const PLAIN = new Set<PanelKind>(["start", "inbox", "agents", "thread", "notes", "design", "code", "projects", "import", "settings"]);

/** One layout with what was open in others behind it: in the same places on a bench, or in the first split. */
export function together(front: Layout, others: Layout[]): Omit<Layout, "chatThreadId"> {
  let { panels, panes } = front;
  for (const panel of others.flatMap((layout) => layout.panels)) {
    if (PLAIN.has(panel.content.kind) || panels.some((p) => sameContent(p.content, panel.content))) continue;
    const place = (places as string[]).includes(panel.pane) ? panel.pane : panes[0]?.id;
    if (!place) continue;
    panels = [...panels, { ...panel, pane: place, openedBy: null }];
    if (!panes.some((p) => p.id === place)) panes = [...panes, { id: place, active: panel.key, size: 1 }];
  }
  return { panels, panes, focused: front.focused ?? panes[0]?.active ?? null };
}

/** Drop splits with no tabs, and point each split at a tab it holds. */
function tidy(panels: Panel[], panes: Pane[]): Pane[] {
  return panes.flatMap((pane) => {
    const tabs = tabsOf(panels, pane.id);
    if (!tabs.length) return [];
    return [tabs.some((t) => t.key === pane.active) ? pane : { ...pane, active: tabs[0]!.key }];
  });
}

/** A split keeps one thread: the one it shows, or else the last. */
function oneThread(panels: Panel[], panes: Pane[]): Panel[] {
  const keep = new Set(
    panes.map((pane) => {
      const threads = tabsOf(panels, pane.id).filter((p) => isThread(p.content));
      return (threads.find((p) => p.key === pane.active) ?? threads.at(-1))?.key;
    }),
  );
  return panels.filter((p) => !isThread(p.content) || keep.has(p.key));
}

/** What the chat works on, without panels that are gone. */
const chatOn = <T extends { pinned: string | null; extra: string[] }>(chat: T, panels: Panel[]): T => {
  const has = (key: string) => panels.some((p) => p.key === key);
  return { ...chat, pinned: chat.pinned && has(chat.pinned) ? chat.pinned : null, extra: chat.extra.filter(has) };
};

export const usePanels = create<PanelsState>()(
  persist(
    (set, get) => {
      /** Show a tab in its split and focus it, applying any other changes in the same update. */
      const activate = (key: string, patch: Partial<PanelsState> = {}) => {
        const panels = patch.panels ?? get().panels;
        const panes = patch.panes ?? get().panes;
        const pane = panels.find((p) => p.key === key)?.pane;
        set({ ...patch, panels, panes: panes.map((p) => (p.id === pane ? { ...p, active: key } : p)), focused: key });
      };

      /** On the bench, everything has its place, whichever way it was opened. */
      const put = (content: PanelContent) => {
        if (content.kind === "thread") {
          talkTo(content.id);
          return;
        }
        const place = placeOf(content);
        if (!place) return;
        const owner = useBench.getState().modes ? asks.project(content) : null;
        if (owner) get().setProject(owner);
        const { panels, panes } = get();
        const held = tabsOf(panels, place);
        const existing = held.find((p) => sameContent(p.content, content));
        const active = held.find((p) => p.key === panes.find((pane) => pane.id === place)?.active);
        // It takes the place of what is there. A page keeps running, and changes that aren't saved are kept, so those wait behind it.
        const swap = existing ?? (active && place !== "web" && !asks.unsaved(active.content) ? active : null);
        const panel: Panel = swap ? { ...swap, content } : { key: newKey(), content, pane: place, openedBy: null };
        set({
          panels: swap ? panels.map((p) => (p.key === swap.key ? panel : p)) : [...panels, panel],
          panes: panes.some((p) => p.id === place)
            ? panes.map((p) => (p.id === place ? { ...p, active: panel.key } : p))
            : [...panes, { id: place, active: panel.key, size: 1 }],
          focused: panel.key,
        });
        useBench.getState().show(place);
      };

      return {
        ...start(),
        bench: false,
        rooms: {},
        setBench: (bench, modes = false) => {
          if (!bench && !get().bench) return;
          const had = useBench.getState().modes;
          if (had && !modes) {
            // The other windows show every project at once.
            const { rooms, chat, ...now } = get();
            const all = together({ panels: now.panels, panes: now.panes, focused: now.focused, chatThreadId: null }, Object.values(rooms).map((room) => ({ ...room, chatThreadId: null })));
            const { tabs, active } = useTerminals.getState();
            useTerminals.setState({ isMode: false, open: false, tabs: [...tabs, ...Object.values(rooms).flatMap((room) => room.terminal.tabs)], active });
            const left = Object.entries(rooms).map(([id, room]) => [id, { ...room, panels: [], panes: [], focused: null, terminal: { ...room.terminal, tabs: [], active: null } }]);
            set({ ...all, rooms: Object.fromEntries(left), chat: chatOn(chat, all.panels) });
          }
          useBench.setState({ modes, talk: null, page: false });
          const { panels, panes, focused, chat } = get();
          const turn = bench ? benched : unbenched;
          // Taking over from splits for the first time, what was in sight stays in sight.
          if (bench && !useBench.getState().used) {
            const seen = panes.flatMap((pane) => {
              const place = placeOf(panels.find((p) => p.key === pane.active)?.content ?? { kind: "start" });
              return place && place !== "page" ? [place] : [];
            });
            useBench.getState().set({ used: true, ...(seen.length ? { on: [...new Set(seen)] } : {}) });
          }
          // The first time on a strip, the chat is on the panels and no longer at the side.
          const floats = bench && !useBench.getState().strip;
          if (floats) useBench.getState().set({ strip: true });
          const { chatThreadId, ...now } = turn({ panels, panes, focused, chatThreadId: chat.threadId });
          set({
            ...now,
            bench,
            chat: chatOn({ ...chat, threadId: chatThreadId, open: modes || (floats ? false : chat.open || !bench) }, now.panels),
          });
          if (!modes) return;
          useTerminals.setState({ isMode: true });
          if (had) return;
          // It begins in the thread, with the modes every project has and those it uses already.
          const fresh = freshRoom(get().project).on;
          useBench.setState({ at: null, on: TOOLS.filter((tool) => fresh.includes(tool) || now.panels.some((p) => p.pane === tool)) });
          get().sort();
        },
        fill: (tool) => {
          const { panels, panes, focused } = get();
          if (panes.some((p) => p.id === tool)) return;
          const panel: Panel = { key: newKey(), content: emptyOf(tool), pane: tool, openedBy: null };
          set({ panels: [...panels, panel], panes: [...panes, { id: tool, active: panel.key, size: 1 }], focused: focused ?? panel.key });
        },
        project: null,
        setProject: (to, keep = {}) => {
          const { project: from, panels, panes, focused, chat } = get();
          if (from === to) return;
          const { modes, on, order, at, page } = useBench.getState();
          // Before there was a project, what is open is of the first one.
          if (!modes || from === null) return set({ project: to });
          const rooms = { ...get().rooms };
          const { open, tabs, active } = useTerminals.getState();
          const { chatThreadId: _, ...own } = benched({ panels: panels.filter((p) => p.pane !== "page"), panes, focused, chatThreadId: null });
          // A thread of another project isn't where this one was left.
          const owner = chat.threadId ? asks.project({ kind: "thread", id: chat.threadId }) : null;
          rooms[from] = { ...own, threadId: owner && owner !== from ? null : chat.threadId, on, order, at, terminal: { open, tabs, active } };
          const next = (to !== null && rooms[to]) || freshRoom(to);
          if (to !== null) delete rooms[to];
          const stays = keep.page && page ? panels.find((p) => p.key === panes.find((pane) => pane.id === "page")?.active) : undefined;
          set({
            project: to,
            rooms,
            panels: stays ? [...next.panels, stays] : next.panels,
            panes: stays ? [...next.panes, { id: "page", active: stays.key, size: 1 }] : next.panes,
            focused: stays ? stays.key : next.focused,
            chat: { ...chat, threadId: keep.threadId ?? next.threadId, pinned: null, extra: [] },
          });
          useBench.setState({ on: next.on, order: next.order, at: next.at, full: null, page: Boolean(stays), talk: null });
          useTerminals.setState(next.terminal);
        },
        sort: () => {
          const { project, panels, panes, focused, rooms } = get();
          if (!useBench.getState().modes || project === null) return;
          const strays = (list: Panel[], of: string) => list.flatMap((panel) => {
            const owner = asks.project(panel.content);
            return owner && owner !== of ? [{ panel, owner }] : [];
          });
          const moved = [...strays(panels, project), ...Object.entries(rooms).flatMap(([id, room]) => strays(room.panels, id))];
          if (!moved.length) return;
          const gone = new Set(moved.map(({ panel }) => panel.key));
          const sorted = <T extends Omit<Layout, "chatThreadId">>(layout: T, id: string): T => {
            const { chatThreadId: _, ...now } = benched({
              panels: [...layout.panels.filter((p) => !gone.has(p.key)), ...moved.flatMap(({ panel, owner }) => (owner === id ? [{ ...panel, openedBy: null }] : []))],
              panes: layout.panes,
              focused: layout.focused,
              chatThreadId: null,
            });
            return { ...layout, ...now };
          };
          const ids = new Set([...Object.keys(rooms), ...moved.map(({ owner }) => owner)]);
          ids.delete(project);
          set({ ...sorted({ panels, panes, focused }, project), rooms: Object.fromEntries([...ids].map((id) => [id, sorted(rooms[id] ?? freshRoom(id), id)])) });
        },
        forget: (project) => {
          const { [project]: _, ...rooms } = get().rooms;
          set({ rooms });
        },
        area: "agents",
        setArea: (area) => {
          if (get().area !== area) set({ area });
        },
        chat: { open: true, width: 380, threadId: null, pinned: null, extra: [] },

        open: (content, options = {}) => {
          if (get().bench) return put(content);
          const { panels, panes, focused } = get();
          let mode = options.mode ?? "beside";
          const from = options.from === undefined ? focused : options.from;
          const source = panels.find((p) => p.key === from) ?? panels.find((p) => p.key === focused) ?? panels[0];
          if (!source) return;
          const paneIndex = panes.findIndex((p) => p.id === source.pane);

          // Already open somewhere: go there, and for Settings switch its page. In "here"
          // mode only a tab elsewhere counts, so it never shows twice.
          const existing = panels.find((p) => sameContent(p.content, content));
          if (existing && (mode !== "here" || existing.key !== source.key)) {
            activate(existing.key, { panels: panels.map((p) => (p.key === existing.key ? { ...p, content } : p)) });
            return;
          }

          // A thread takes the place of the one a split already has.
          if (isThread(content) && mode !== "split") {
            const threads = panels.filter((p) => isThread(p.content));
            const here = threads.find((p) => p.pane === source.pane);
            const shown = threads.find((p) => p.content.kind === "thread" && panes.some((pane) => pane.active === p.key));
            const slot = mode === "here" || source.content.kind === "thread" ? here : (shown ?? here ?? threads[0]);
            if (slot) {
              // The page it was picked from has done its job.
              const rest = panels.filter((p) => p.key !== source.key || p.content.kind !== "start");
              activate(slot.key, { panels: rest.map((p) => (p.key === slot.key ? { ...p, content } : p)), panes: tidy(rest, panes) });
              return;
            }
          }
          // A thread has no tab to come back by, so its changes go beside it when there is room.
          if (mode === "beside" && content.kind === "changes" && isThread(source.content) && !panes[paneIndex + 1] && room.toSplit(source.pane))
            mode = "split";

          // A tab with changes that aren't saved keeps its place.
          if (mode === "here" && asks.unsaved(source.content)) mode = "tab";
          if (mode === "here") {
            activate(source.key, { panels: panels.map((p) => (p.key === source.key ? { ...p, content } : p)) });
            return;
          }

          if (mode === "split") {
            // The new split takes half of the one it opened from.
            const half = (panes[paneIndex]?.size ?? 1) / 2;
            const panel: Panel = { key: newKey(), content, pane: newKey(), openedBy: source.key };
            const next = panes.map((p, i) => (i === paneIndex ? { ...p, size: half } : p));
            next.splice(paneIndex + 1, 0, { id: panel.pane, active: panel.key, size: half });
            set({ panels: [...panels, panel], panes: next, focused: panel.key });
            return;
          }

          // "beside" goes to the next split over if there is one, else stays in this one.
          const target = mode === "beside" ? (panes[paneIndex + 1] ?? panes[paneIndex]!) : panes[paneIndex]!;
          if (mode === "beside") {
            const child = panels.find((p) => p.openedBy === source.key && p.pane === target.id && !asks.unsaved(p.content));
            if (child) {
              activate(child.key, { panels: panels.map((p) => (p.key === child.key ? { ...p, content } : p)) });
              return;
            }
          }
          const panel: Panel = { key: newKey(), content, pane: target.id, openedBy: source.key };
          activate(panel.key, { panels: insertAfter(panels, panel, target.active) });
        },

        focus: (key) => {
          const { focused, panels, panes } = get();
          const pane = panels.find((p) => p.key === key)?.pane;
          if (focused === key && panes.find((p) => p.id === pane)?.active === key) return;
          activate(key);
        },

        focusStep: (step) => {
          const { panels, panes, focused } = get();
          const pane = panels.find((p) => p.key === focused)?.pane;
          const next = panes[panes.findIndex((p) => p.id === pane) + step];
          if (next) set({ focused: next.active });
        },

        tabStep: (step) => {
          const { panels, focused } = get();
          const pane = panels.find((p) => p.key === focused)?.pane;
          if (!pane) return;
          const tabs = tabsOf(panels, pane).filter((t) => !isThread(t.content));
          const index = tabs.findIndex((t) => t.key === focused);
          // From the split's thread: the first tab, or the last.
          const next = index < 0 ? tabs.at(step > 0 ? 0 : -1) : tabs[(index + step + tabs.length) % tabs.length];
          if (next) activate(next.key);
        },

        close: (key, sure) => {
          const { panels, panes, focused, chat, bench } = get();
          const target = key ?? focused;
          const closing = panels.find((p) => p.key === target);
          if (!closing) return;
          // With modes, only what is on the screen.
          if (!key && useBench.getState().modes && !inSight(useBench.getState()).includes(closing.pane as Place)) return;
          // Without a key, on the bench: take the piece off and keep what it shows. A page of its own, or on the web, closes.
          if (bench && !key && !["web", "page"].includes(closing.pane)) {
            if (inSight(useBench.getState()).includes(closing.pane as Place)) useBench.getState().hide(closing.pane as Place);
            return;
          }
          if (!sure && asks.unsaved(closing.content)) {
            activate(closing.key);
            asks.toClose(closing);
            return;
          }
          const siblings = tabsOf(panels, closing.pane);
          const at = siblings.findIndex((t) => t.key === target);
          const rest = panels
            .filter((p) => p.key !== target)
            // What it opened now counts as opened from what opened it.
            .map((p) => (p.openedBy === target ? { ...p, openedBy: closing.openedBy } : p));
          // The last one in its place: a page leaves the bench, and the others go back to their list.
          if (bench && siblings.length === 1 && ["web", "page"].includes(closing.pane)) useBench.getState().hide(closing.pane as Place);
          if (rest.length === 0) {
            set({ ...clear(bench), chat: { ...chat, pinned: null, extra: [] } });
            return;
          }
          // The tab after it or before it, then the split's thread.
          const isTab = (t: Panel) => !isThread(t.content);
          const neighbour =
            siblings.slice(at + 1).find(isTab) ?? siblings.slice(0, at).findLast(isTab) ?? siblings.find((t) => t.key !== target);
          const paneIndex = panes.findIndex((p) => p.id === closing.pane);
          let nextPanes = panes.map((p) =>
            p.id === closing.pane && p.active === target && neighbour ? { ...p, active: neighbour.key } : p,
          );
          if (!neighbour) {
            // A split left empty gives its width to the one before it, or after.
            const gone = panes[paneIndex]!;
            const heir = bench ? undefined : panes[paneIndex - 1] ?? panes[paneIndex + 1];
            nextPanes = nextPanes
              .filter((p) => p.id !== gone.id)
              .map((p) => (p.id === heir?.id ? { ...p, size: p.size + gone.size } : p));
          }
          let nextFocus = focused;
          if (focused === target) {
            nextFocus = neighbour?.key ?? (nextPanes[Math.max(0, paneIndex - 1)] ?? nextPanes[0]!).active;
          }
          // On the bench, on to something that is out.
          if (bench && !neighbour) {
            const { at, ...bench } = useBench.getState();
            const sight = [...(at ? [at] : []), ...inSight(bench)];
            nextFocus = sight.flatMap((id) => nextPanes.find((p) => p.id === id) ?? [])[0]?.active ?? nextFocus;
          }
          set({
            panels: rest,
            panes: tidy(rest, nextPanes),
            focused: nextFocus,
            chat: {
              ...chat,
              pinned: chat.pinned === target ? null : chat.pinned,
              extra: chat.extra.filter((k) => k !== target),
            },
          });
        },

        move: (step, key) => {
          if (get().bench) return;
          const { panels, panes, focused } = get();
          const target = key ?? focused;
          const panel = panels.find((p) => p.key === target);
          if (!panel) return;
          const index = panes.findIndex((p) => p.id === panel.pane);
          const alone = tabsOf(panels, panel.pane).length === 1;
          let next = panes[index + step];
          let nextPanes = panes;
          if (!next) {
            // At the edge, a tab that isn't alone in its split starts a new one.
            if (alone) return;
            next = { id: newKey(), active: target!, size: panes[index]!.size / 2 };
            nextPanes = panes.map((p, i) => (i === index ? { ...p, size: p.size / 2 } : p));
            nextPanes = step > 0 ? [...nextPanes, next] : [next, ...nextPanes];
          } else if (alone) {
            // The split it leaves hands its width over.
            nextPanes = panes.map((p) => (p.id === next!.id ? { ...p, size: p.size + panes[index]!.size } : p));
          }
          const to = next;
          const withActive = nextPanes.map((p) => (p.id === to.id ? { ...p, active: target! } : p));
          const rest = oneThread(
            insertAfter(
              panels.filter((p) => p.key !== target),
              { ...panel, pane: to.id },
              to.active !== target ? to.active : null,
            ),
            withActive,
          );
          set({ panels: rest, panes: tidy(rest, withActive), focused: target, chat: chatOn(get().chat, rest) });
        },

        split: () => {
          const { focused, panels, bench } = get();
          if (!bench) get().open({ kind: "start" }, { mode: "split", from: focused ?? panels[0]?.key ?? null });
        },

        newTab: (paneId) => {
          const { panels, panes, focused, bench } = get();
          // Pages on the web are what the bench has several of.
          if (bench) return put(emptyOf("web"));
          const pane =
            panes.find((p) => p.id === paneId) ?? panes.find((p) => p.id === panels.find((x) => x.key === focused)?.pane);
          if (!pane) return;
          const panel: Panel = { key: newKey(), content: { kind: "start" }, pane: pane.id, openedBy: null };
          activate(panel.key, { panels: insertAfter(panels, panel, pane.active) });
        },

        place: (key, paneId, before) => {
          const { panels, panes } = get();
          const panel = panels.find((p) => p.key === key);
          if (!panel || key === before) return;
          const moved = { ...panel, pane: paneId };
          const rest = panels.filter((p) => p.key !== key);
          const at = before ? rest.findIndex((p) => p.key === before) : -1;
          const list = at < 0 ? [...rest, moved] : [...rest.slice(0, at), moved, ...rest.slice(at)];
          let nextPanes = panes;
          if (panel.pane !== paneId && !tabsOf(list, panel.pane).length) {
            // The split it left is empty now, so its width goes where the tab went.
            const gone = panes.find((p) => p.id === panel.pane)!;
            nextPanes = panes.map((p) => (p.id === paneId ? { ...p, size: p.size + gone.size } : p));
          }
          nextPanes = nextPanes.map((p) => (p.id === paneId ? { ...p, active: key } : p));
          set({ panels: list, panes: tidy(list, nextPanes), focused: key });
        },

        setSizes: (sizes) =>
          set({ panes: get().panes.map((p) => (sizes[p.id] !== undefined ? { ...p, size: sizes[p.id]! } : p)) }),

        focusArea: (area) => {
          const { panels, panes, focused, bench } = get();
          if (bench) {
            const place = placeOf(AREA_ROOT[area]);
            if (place === "page") put(AREA_ROOT[area]);
            else if (place) {
              get().fill(place);
              set({ focused: get().panes.find((p) => p.id === place)!.active });
              useBench.getState().show(place);
            }
            return;
          }
          const all = panels.filter((p) => areaOf(p.content) === area);
          // Agents goes to a thread before the changes of one.
          const threads = all.filter((p) => isThread(p.content));
          const mine = threads.length ? threads : all;
          if (mine.some((p) => p.key === focused)) return;
          // One already on screen in another split comes first, then one behind other tabs.
          const found = mine.find((p) => panes.some((pane) => pane.active === p.key)) ?? mine.at(-1);
          if (found) activate(found.key);
          else get().open(AREA_ROOT[area], { mode: "tab" });
        },

        replace: (key, content) => {
          const change = (panels: Panel[]) => (panels.some((p) => p.key === key) ? panels.map((p) => (p.key === key ? { ...p, content } : p)) : panels);
          const { panels, rooms } = get();
          // One in a project the person isn't in, such as a page that has loaded.
          const away = Object.entries(rooms).find(([, room]) => room.panels.some((p) => p.key === key));
          set({ panels: change(panels), ...(away && { rooms: { ...rooms, [away[0]]: { ...away[1], panels: change(away[1].panels) } } }) });
        },

        openForAgent: (content, threadId) => {
          const { panels, panes, focused, chat, bench } = get();
          if (bench) {
            const { modes, on } = useBench.getState();
            const owner = modes ? asks.project({ kind: "thread", id: threadId }) : null;
            if (owner && owner !== get().project) {
              const { rooms } = get();
              const its = rooms[owner] ?? freshRoom(owner);
              set({ rooms: { ...rooms, [owner]: { ...withPage(its, content), on: its.on.includes("web") ? its.on : [...its.on, "web"] } } });
              return;
            }
            // It waits in its place, and the tool says so. Only the person brings it out.
            // A page the person is looking at stays, unless they are in this thread.
            const watched = inSight(useBench.getState()).includes("web") && chat.threadId !== threadId;
            set(withPage({ panels, panes, focused }, content, !watched));
            if (modes && !on.includes("web")) useBench.setState({ on: [...on, "web"] });
            return;
          }
          const thread = panels.find((p) => p.content.kind === "thread" && p.content.id === threadId);
          const shown = thread && panes.some((p) => p.active === thread.key);
          const source = shown ? thread : (panels.find((p) => p.key === focused) ?? panels[0]);
          if (!source) return;
          const index = panes.findIndex((p) => p.id === source.pane);
          const panel: Panel = { key: newKey(), content, pane: source.pane, openedBy: source.key };
          // Nobody is watching this thread, so its page waits behind the other tabs.
          if (!shown && !(chat.open && chat.threadId === threadId)) return set({ panels: insertAfter(panels, panel, source.key) });
          const beside = panes[index + 1];
          if (beside) {
            const next = { ...panel, pane: beside.id };
            set({
              panels: insertAfter(panels, next, beside.active),
              panes: panes.map((p) => (p.id === beside.id ? { ...p, active: next.key } : p)),
            });
            return;
          }
          const half = panes[index]!.size / 2;
          const pane: Pane = { id: newKey(), active: panel.key, size: half };
          set({
            panels: [...panels, { ...panel, pane: pane.id }],
            panes: [...panes.map((p, i) => (i === index ? { ...p, size: half } : p)), pane],
          });
        },

        closePage: (page) => {
          const { panels, rooms } = get();
          const panel = panels.find((p) => isPage(p, page));
          if (panel) return get().close(panel.key);
          const away = Object.entries(rooms).find(([, room]) => room.panels.some((p) => isPage(p, page)));
          if (!away) return;
          const [id, room] = away;
          const { chatThreadId: _, ...left } = benched({ ...room, panels: room.panels.filter((p) => !isPage(p, page)), chatThreadId: null });
          set({ rooms: { ...rooms, [id]: { ...room, ...left } } });
        },

        setChat: (patch) => set({ chat: { ...get().chat, ...patch } }),
      };
    },
    {
      name: "flowade.panels",
      version: 8,
      // Before version 4 panels sat in one scrolling row. They come back as tabs of one split.
      migrate: (saved, version) => {
        // Before version 8 each project had a layout of its own, and the window showed one.
        const { layouts = {}, ...state } = saved as Partial<PanelsState> & { layouts?: Record<string, Layout> };
        const chat = state.chat as PanelsState["chat"];
        if (version >= 6) {
          const now = together({ panels: state.panels ?? [], panes: state.panes ?? [], focused: state.focused ?? null, chatThreadId: null }, Object.values(layouts));
          // Before version 7 the workbench always showed the chat, so one hidden in another window comes back.
          return { ...state, ...now, chat: version === 6 ? { ...chat, open: true } : chat } as PanelsState;
        }
        let panels = state.panels ?? [];
        let panes = state.panes ?? [];
        const focused = state.focused ?? null;
        if (version < 4 || !panes.length) {
          const id = newKey();
          panels = panels.map((p) => ({ key: p.key, content: p.content, openedBy: p.openedBy, pane: id }));
          panes = panels.length ? [{ id, active: focused ?? panels[0]!.key, size: 1 }] : [];
        }
        // Before version 6 every thread had a tab.
        const untab = <T extends { panels: Panel[]; panes: Pane[]; focused: string | null }>(layout: T): T => {
          const rest = oneThread(layout.panels, layout.panes);
          const kept = tidy(rest, layout.panes);
          const still = rest.some((p) => p.key === layout.focused);
          return { ...layout, panels: rest, panes: kept, focused: still ? layout.focused : (kept[0]?.active ?? null) };
        };
        const fresh = panels.length ? untab({ panels, panes, focused }) : start();
        return {
          ...state,
          ...fresh,
          ...together({ ...fresh, chatThreadId: null }, Object.values(layouts).map(untab)),
          project: state.project ?? null,
          chat: chatOn({ ...chat, extra: chat?.extra ?? [] }, fresh.panels),
        } as PanelsState;
      },
      partialize: (state) => ({
        project: state.project,
        // Terminals end with the app.
        rooms: Object.fromEntries(Object.entries(state.rooms).map(([id, room]) => [id, { ...room, terminal: { ...room.terminal, tabs: [] as TerminalTab[], active: null as string | null } }])),
        panels: state.panels,
        panes: state.panes,
        focused: state.focused,
        area: state.area,
        chat: state.chat,
      }),
    },
  ),
);

/**
 * On the bench, shows a thread, or a new one: in the chat at the side while that is there, and otherwise over
 * the panel where its agent is, or the one the person is at. `over` says which panel, whatever is at the side.
 */
export function talkTo(threadId: string | null, over?: Piece) {
  const { chat, setChat, setProject } = usePanels.getState();
  const bench = useBench.getState();
  if (bench.modes) {
    const owner = threadId && asks.project({ kind: "thread", id: threadId });
    if (owner) setProject(owner);
    useBench.setState({ page: false, at: null });
    setChat({ threadId, open: true });
    return;
  }
  const pieces = strip(bench);
  if (!over && (chat.open || !pieces.length)) {
    bench.hide("page");
    setChat({ threadId, open: true });
    return;
  }
  const here = over ?? [threadId && bench.homes[threadId], bench.at, pieces[0]].find((id) => id && pieces.includes(id as Piece)) as Piece;
  bench.go(here);
  useBench.setState({ talk: { over: here, threadId: null, view: "chat" } });
  turnTalk(threadId);
}

/** Changes the thread in the chat over a panel. */
export function turnTalk(threadId: string | null) {
  const { talk, last } = useBench.getState();
  if (!talk) return;
  useBench.setState({ talk: { ...talk, threadId, projectId: undefined, view: "chat" }, last: threadId ? { ...last, [talk.over]: threadId } : last });
  // With nothing at the side this is the thread the window is about.
  const { chat, setChat } = usePanels.getState();
  if (!chat.open) setChat({ threadId });
}

/** The project a new thread over a panel is for, when that isn't the one of what the panel shows. */
export function askFor(projectId: string) {
  useBench.setState(({ talk }) => (talk ? { talk: { ...talk, projectId } } : {}));
}

/** The panel the keys go to is the one the chat works on. */
useBench.subscribe(({ at }, before) => {
  if (at === before.at || !usePanels.getState().bench) return;
  const pane = usePanels.getState().panes.find((p) => p.id === at);
  if (pane && usePanels.getState().focused !== pane.active) usePanels.setState({ focused: pane.active });
});

/** The panel a component renders in, so it can open things beside itself. */
export const PanelKeyContext = createContext<string | null>(null);

export function usePanelKey() {
  return useContext(PanelKeyContext);
}

/** The focused panel, or the pinned one, that the chat works on. */
export function useChatTarget(): Panel | null {
  return usePanels((s) => {
    const key = s.chat.pinned ?? s.focused;
    return s.panels.find((p) => p.key === key) ?? null;
  });
}

/** Ids showing in a split right now, to mark them in lists. */
export function useOpenIds(kind: "thread" | "note"): string[] {
  const sight = useBench(useShallow(inSight));
  const talk = useBench((s) => s.talk);
  return usePanels(
    useShallow((s) =>
      s.bench && kind === "thread"
        ? [s.chat.open ? s.chat.threadId : null, talk && talk.threadId].filter((id) => id !== null)
        : s.panes.flatMap((pane) => {
        if (s.bench && !sight.includes(pane.id as Place)) return [];
        const p = s.panels.find((x) => x.key === pane.active);
        return p && p.content.kind === kind && p.content.id ? [p.content.id] : [];
      }),
    ),
  );
}

/** Whether something is in sight: in the focused tab, or anywhere on the bench. */
export function useInSight(content: PanelContent): boolean {
  const sight = useBench(useShallow(inSight));
  const talk = useBench((s) => s.talk);
  return usePanels((s) => {
    if (!s.bench) return s.panels.some((p) => p.key === s.focused && sameContent(p.content, content));
    if (content.kind === "thread") return (s.chat.open && s.chat.threadId === content.id) || (talk !== null && talk.threadId === content.id);
    return s.panes.some((pane) => sight.includes(pane.id as Place) && s.panels.some((p) => p.key === pane.active && sameContent(p.content, content)));
  });
}

/** The project that what is inside is about: one of several in a list, or the one a panel shows something of. */
export const ProjectContext = createContext<string | null>(null);

/** The project this is about, or else the one that was last used. */
export function useProjectId(): string | null {
  const here = useContext(ProjectContext);
  const last = usePanels((s) => s.project);
  return here ?? last;
}

/** The Area whose list shows. Focusing a thread or a note selects its Area. */
export function useArea(): SectionId {
  const focused = usePanels((s) => {
    const content = s.panels.find((p) => p.key === s.focused)?.content;
    return content ? areaOf(content) : null;
  });
  const setArea = usePanels((s) => s.setArea);
  useEffect(() => {
    if (focused) setArea(focused);
  }, [focused, setArea]);
  return usePanels((s) => s.area);
}

/** Shows a thread, or a new one, for a message that is about what is on the screen. With modes that stays, and the box is over it. */
export function bringChat(threadId: string | null) {
  if (!useBench.getState().modes) return usePanels.getState().open({ kind: "thread", id: threadId });
  const owner = threadId && asks.project({ kind: "thread", id: threadId });
  if (owner && owner !== usePanels.getState().project) return talkTo(threadId);
  usePanels.getState().setChat({ threadId });
}

/** With modes, the project the lists are of. In the other windows they are of every project, so this is null. */
export function useOnlyProject(): string | null {
  const modes = useBench((s) => s.modes);
  const project = usePanels((s) => s.project);
  return modes ? project : null;
}

// What is open. Every place in the window (./places) is a pane, with one or more panels of which one shows: a design,
// a file, a note, a page. Each project has its own, and what the others had open is in `rooms`. The thread in the
// chat, and what the chat works on, is here too.
import { createContext, useContext } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { PERSONAL_PROJECT } from "@shared/protocol";
import { emptyOf, inSight, PIECES, placeOf, TOOLS, usePlaces, type Piece, type Place, type Tool } from "./places";
import type { SectionId } from "./sections";
import { useTerminals, type TerminalTab } from "./terminals";

export type SettingsTab = "appearance" | "agents" | "providers" | "skills" | "device" | "sync" | "artifacts" | "external" | "file" | `project:${string}`;

export type PanelContent =
  | { kind: "inbox" }
  /** A thread, or a new one when id is null. It opens in the chat. */
  | { kind: "thread"; id: string | null }
  /** Of a thread, or of a project's folder. With neither they are of the thread in the chat. `pull` is someone's pull request there. */
  | { kind: "changes"; threadId: string | null; root?: string | null; file: string | null; pull?: number | null; all?: boolean }
  | { kind: "notes" }
  | { kind: "note"; id: string }
  | { kind: "documents" }
  /** What an agent wrote, in an earlier version when that is given. */
  | { kind: "document"; id: string; version?: number }
  | { kind: "projects" }
  /** The board of the project the person is in. How it is laid out is in ./board. */
  | { kind: "board" }
  | { kind: "design" }
  /** A design's pages on its canvas. For the components: the list of them, or one by its file, such as "Button.html". */
  | { kind: "canvas"; id: string; component?: string }
  /** The tokens the designs in a project folder share. */
  | { kind: "styles"; root: string }
  /** The files changed since the last commit. */
  | { kind: "code" }
  /** A file in the editor. `root` is one of the project's folders. A preview gives its place to the next file looked at. */
  | { kind: "file"; root: string; path: string; preview?: boolean }
  /** A web page. Its address and title are kept here, so it comes back after a restart. */
  | { kind: "browser"; id: string; url: string; title: string }
  | { kind: "import" }
  | { kind: "settings"; tab: SettingsTab };

/** One thing that is open. */
export type Panel = {
  key: string;
  content: PanelContent;
  /** The place it is in. */
  pane: string;
};

/** A place with something in it. Its panels are the ones whose pane is this id, in list order. */
export type Pane = {
  id: string;
  /** The panel it shows. */
  active: string;
};

/** What each Area shows when it is gone to and nothing of it is open. */
const AREA_ROOT: Record<SectionId, PanelContent> = {
  inbox: { kind: "inbox" },
  notes: { kind: "notes" },
  design: { kind: "design" },
  code: { kind: "code" },
};

/** Set by lib/files.ts, so a file with changes that aren't saved is never lost by accident. `project` says which one something is of, and is set by lib/modes.ts. */
export const asks: { unsaved: (content: PanelContent) => boolean; toClose: (panel: Panel) => void; project: (content: PanelContent) => string | null } = {
  unsaved: () => false,
  toClose: () => {},
  project: () => null,
};

export function sameContent(a: PanelContent, b: PanelContent): boolean {
  if (a.kind !== b.kind) return false;
  switch (a.kind) {
    case "canvas":
      return a.id === (b as typeof a).id && a.component === (b as typeof a).component;
    case "thread":
    case "note":
    case "document":
    case "browser":
      return a.id === (b as typeof a).id;
    case "styles":
      return a.root === (b as typeof a).root;
    case "file":
      return a.root === (b as typeof a).root && a.path === (b as typeof a).path;
    case "changes":
      return a.threadId === (b as typeof a).threadId && (a.root ?? null) === ((b as typeof a).root ?? null) && (a.pull ?? null) === ((b as typeof a).pull ?? null) && Boolean(a.all) === Boolean((b as typeof a).all);
    default:
      // One Settings: switching its page happens inside it.
      return true;
  }
}

const newKey = () => crypto.randomUUID();

/** What is open in a project. */
type Layout = { panels: Panel[]; panes: Pane[]; focused: string | null };

/** What a project has open while the person is in another one: its modes, what each shows, and its thread. */
export type Room = Layout & {
  threadId: string | null;
  on: Tool[];
  at: Piece | null;
  terminal: { open: boolean; tabs: TerminalTab[]; active: string | null };
};

type PanelsState = Layout & {
  /** The projects the person isn't in. */
  rooms: Record<string, Room>;
  /** Puts what is open in the project it is of. */
  sort: () => void;
  /** Lets go of what a project had open. */
  forget: (project: string) => void;
  /** Gives a place something to show, when it has nothing yet. */
  fill: (tool: Tool) => void;
  /** The project the person is in, which everything that is open is of. */
  project: string | null;
  /** Goes to a project, as it was left. `keep` has the page that is out, such as Settings, stay, or another thread come. */
  setProject: (id: string | null, keep?: { page?: boolean; threadId?: string }) => void;
  chat: {
    /** The thread it shows. Null starts a new one. */
    threadId: string | null;
    /** The panel the chat works on when pinned; otherwise it is the one on the screen. */
    pinned: string | null;
    /** Other open panels added to what the chat works on. */
    extra: string[];
  };
  /** Shows something in its place, whichever project it is of. */
  open: (content: PanelContent) => void;
  focus: (key: string) => void;
  /** Shows the panel before or after in the same place. */
  tabStep: (step: -1 | 1) => void;
  /** Closes a panel. Without a key it is what is on the screen: a page closes, and the other places are left for the thread. A file with changes asks first, unless `sure`. */
  close: (key?: string, sure?: boolean) => void;
  /** A fresh web page. */
  newTab: () => void;
  /** Goes to an Area: what is open there, or its list. */
  focusArea: (area: SectionId) => void;
  /** Changes what a panel shows without moving it, such as the file in Changes. */
  replace: (key: string, content: PanelContent) => void;
  /** Keeps a page an agent opened in the web place of its project, without going there. */
  openForAgent: (content: PanelContent, threadId: string) => void;
  /** Closes a page by its id. */
  closePage: (page: string) => void;
  setChat: (patch: Partial<PanelsState["chat"]>) => void;
};

/** The panels in a place, in order. */
export const tabsOf = (panels: Panel[], pane: string) => panels.filter((p) => p.pane === pane);

const isPage = (panel: Panel, id: string) => panel.content.kind === "browser" && panel.content.id === id;

const places: Place[] = [...TOOLS, "page"];

/** A layout with everything in the place it goes. What has none, such as a thread, is left out. */
export function placed({ panels, panes, focused }: Layout): Layout {
  const shown = (p: Panel) => panes.some((pane) => pane.active === p.key);
  const kept = panels.flatMap(({ key, content }) => {
    const pane = placeOf(content);
    return pane ? [{ key, content, pane }] : [];
  });
  const next = places.flatMap((id) => {
    const held = tabsOf(kept, id);
    const active = held.find((p) => p.key === focused) ?? held.find(shown) ?? held.at(-1);
    return active ? [{ id, active: active.key }] : [];
  });
  return { panels: kept, panes: next, focused: kept.some((p) => p.key === focused) ? focused : (next[0]?.active ?? null) };
}

/** The modes a project starts with. One without a folder is for talking and loose notes. */
const freshRoom = (project: string | null): Room => ({
  panels: [],
  panes: [],
  focused: null,
  threadId: null,
  on: project === PERSONAL_PROJECT ? ["note", "documents"] : ["board", "design", "code", "changes", "note", "documents"],
  at: null,
  terminal: { open: false, tabs: [], active: null },
});

/** A layout with one more page on the web, in front unless the person looks at another. */
function withPage<T extends Layout>(layout: T, content: PanelContent, front = true): T {
  const panel: Panel = { key: newKey(), content, pane: "web" };
  const has = layout.panes.some((p) => p.id === "web");
  return {
    ...layout,
    panels: [...layout.panels, panel],
    panes: !has ? [...layout.panes, { id: "web", active: panel.key }] : front ? layout.panes.map((p) => (p.id === "web" ? { ...p, active: panel.key } : p)) : layout.panes,
  };
}

/** What was saved, without what this build doesn't know. Another build can leave a kind of panel or a mode that is gone, and describing one would take the whole window down. */
function known(saved: Partial<PanelsState>): Partial<PanelsState> {
  const { panels = [], panes = [], focused = null, rooms = {}, chat } = saved;
  const now = placed({ panels, panes, focused });
  const open = (key: string) => now.panels.some((p) => p.key === key);
  return {
    ...saved,
    ...now,
    rooms: Object.fromEntries(
      Object.entries(rooms).map(([id, room]) => [id, { ...room, ...placed(room), on: room.on.filter((tool) => TOOLS.includes(tool)), at: room.at && PIECES.includes(room.at) ? room.at : null }]),
    ),
    ...(chat && { chat: { ...chat, pinned: chat.pinned && open(chat.pinned) ? chat.pinned : null, extra: chat.extra.filter(open) } }),
  };
}

/** Everything open, in every project. */
export const everyPanel = ({ panels, rooms }: Pick<PanelsState, "panels" | "rooms">): Panel[] => [...panels, ...Object.values(rooms).flatMap((room) => room.panels)];

export const usePanels = create<PanelsState>()(
  persist(
    (set, get) => {
      /** Shows a panel in its place and focuses it. */
      const activate = (key: string) => {
        const { panels, panes } = get();
        const pane = panels.find((p) => p.key === key)?.pane;
        set({ panes: panes.map((p) => (p.id === pane ? { ...p, active: key } : p)), focused: key });
      };

      return {
        panels: [],
        panes: [],
        focused: null,
        rooms: {},
        fill: (tool) => {
          const { panels, panes, focused } = get();
          if (panes.some((p) => p.id === tool)) return;
          const panel: Panel = { key: newKey(), content: emptyOf(tool), pane: tool };
          set({ panels: [...panels, panel], panes: [...panes, { id: tool, active: panel.key }], focused: focused ?? panel.key });
        },
        project: null,
        setProject: (to, keep = {}) => {
          const { project: from, panels, panes, focused, chat } = get();
          if (from === to) return;
          // Before there was a project, what is open is of the first one.
          if (from === null) return set({ project: to });
          const { on, at, page } = usePlaces.getState();
          const rooms = { ...get().rooms };
          const { open, tabs, active } = useTerminals.getState();
          // A thread of another project isn't where this one was left.
          const owner = chat.threadId ? asks.project({ kind: "thread", id: chat.threadId }) : null;
          rooms[from] = {
            ...placed({ panels: panels.filter((p) => p.pane !== "page"), panes, focused }),
            threadId: owner && owner !== from ? null : chat.threadId,
            on,
            at,
            terminal: { open, tabs, active },
          };
          const next = (to !== null && rooms[to]) || freshRoom(to);
          if (to !== null) delete rooms[to];
          const stays = keep.page && page ? panels.find((p) => p.key === panes.find((pane) => pane.id === "page")?.active) : undefined;
          set({
            project: to,
            rooms,
            panels: stays ? [...next.panels, stays] : next.panels,
            panes: stays ? [...next.panes, { id: "page", active: stays.key }] : next.panes,
            focused: stays ? stays.key : next.focused,
            chat: { threadId: keep.threadId ?? next.threadId, pinned: null, extra: [] },
          });
          usePlaces.setState({ on: next.on, at: next.at, page: Boolean(stays) });
          useTerminals.setState(next.terminal);
        },
        sort: () => {
          const { project, panels, panes, focused, rooms } = get();
          if (project === null) return;
          const strays = (list: Panel[], of: string) => list.flatMap((panel) => {
            const owner = asks.project(panel.content);
            return owner && owner !== of ? [{ panel, owner }] : [];
          });
          const moved = [...strays(panels, project), ...Object.entries(rooms).flatMap(([id, room]) => strays(room.panels, id))];
          if (!moved.length) return;
          const gone = new Set(moved.map(({ panel }) => panel.key));
          const sorted = <T extends Layout>(layout: T, id: string): T => ({
            ...layout,
            ...placed({
              panels: [...layout.panels.filter((p) => !gone.has(p.key)), ...moved.flatMap(({ panel, owner }) => (owner === id ? [panel] : []))],
              panes: layout.panes,
              focused: layout.focused,
            }),
          });
          const ids = new Set([...Object.keys(rooms), ...moved.map(({ owner }) => owner)]);
          ids.delete(project);
          set({ ...sorted({ panels, panes, focused }, project), rooms: Object.fromEntries([...ids].map((id) => [id, sorted(rooms[id] ?? freshRoom(id), id)])) });
        },
        forget: (project) => {
          const { [project]: _, ...rooms } = get().rooms;
          set({ rooms });
        },
        chat: { threadId: null, pinned: null, extra: [] },

        open: (content) => {
          if (content.kind === "thread") return talkTo(content.id);
          const place = placeOf(content);
          if (!place) return;
          const owner = asks.project(content);
          if (owner) get().setProject(owner);
          const { panels, panes } = get();
          const held = tabsOf(panels, place);
          const existing = held.find((p) => sameContent(p.content, content));
          const active = held.find((p) => p.key === panes.find((pane) => pane.id === place)?.active);
          // It takes the place of what is there. A page keeps running, and changes that aren't saved are kept, so those wait behind it.
          const swap = existing ?? (active && place !== "web" && !asks.unsaved(active.content) ? active : null);
          const panel: Panel = swap ? { ...swap, content } : { key: newKey(), content, pane: place };
          set({
            panels: swap ? panels.map((p) => (p.key === swap.key ? panel : p)) : [...panels, panel],
            panes: panes.some((p) => p.id === place) ? panes.map((p) => (p.id === place ? { ...p, active: panel.key } : p)) : [...panes, { id: place, active: panel.key }],
            focused: panel.key,
          });
          usePlaces.getState().show(place);
        },

        focus: (key) => {
          const { focused, panels, panes } = get();
          const pane = panels.find((p) => p.key === key)?.pane;
          if (focused === key && panes.find((p) => p.id === pane)?.active === key) return;
          activate(key);
        },

        tabStep: (step) => {
          const { panels, focused } = get();
          const pane = panels.find((p) => p.key === focused)?.pane;
          if (!pane) return;
          const tabs = tabsOf(panels, pane);
          activate(tabs[(tabs.findIndex((t) => t.key === focused) + step + tabs.length) % tabs.length]!.key);
        },

        close: (key, sure) => {
          const { panels, panes, focused, chat } = get();
          const target = key ?? focused;
          const closing = panels.find((p) => p.key === target);
          if (!closing) return;
          const closes = ["web", "page"].includes(closing.pane);
          if (!key) {
            if (inSight(usePlaces.getState()) !== closing.pane) return;
            // The others keep what they show.
            if (!closes) return usePlaces.getState().hide(closing.pane as Place);
          }
          if (!sure && asks.unsaved(closing.content)) {
            activate(closing.key);
            asks.toClose(closing);
            return;
          }
          const siblings = tabsOf(panels, closing.pane);
          const at = siblings.indexOf(closing);
          const neighbour = siblings[at + 1] ?? siblings[at - 1];
          // The last page leaves the screen, and the other places go back to their list.
          if (!neighbour && closes) usePlaces.getState().hide(closing.pane as Place);
          const nextPanes = neighbour ? panes.map((p) => (p.active === target ? { ...p, active: neighbour.key } : p)) : panes.filter((p) => p.id !== closing.pane);
          // On to what shows now.
          const front = nextPanes.find((p) => p.id === usePlaces.getState().at) ?? nextPanes[0];
          set({
            panels: panels.filter((p) => p.key !== target),
            panes: nextPanes,
            focused: focused === target ? (neighbour ?? null)?.key ?? front?.active ?? null : focused,
            chat: { ...chat, pinned: chat.pinned === target ? null : chat.pinned, extra: chat.extra.filter((k) => k !== target) },
          });
        },

        newTab: () => get().open(emptyOf("web")),

        focusArea: (area) => {
          const root = AREA_ROOT[area];
          const place = placeOf(root);
          if (!place || place === "page") return get().open(root);
          get().fill(place);
          set({ focused: get().panes.find((p) => p.id === place)!.active });
          usePlaces.getState().show(place);
        },

        replace: (key, content) => {
          const change = (panels: Panel[]) => (panels.some((p) => p.key === key) ? panels.map((p) => (p.key === key ? { ...p, content } : p)) : panels);
          const { panels, rooms } = get();
          // One in a project the person isn't in, such as a page that has loaded.
          const away = Object.entries(rooms).find(([, room]) => room.panels.some((p) => p.key === key));
          set({ panels: change(panels), ...(away && { rooms: { ...rooms, [away[0]]: { ...away[1], panels: change(away[1].panels) } } }) });
        },

        openForAgent: (content, threadId) => {
          const { panels, panes, focused, chat, project, rooms } = get();
          const { on, page, at } = usePlaces.getState();
          const owner = asks.project({ kind: "thread", id: threadId });
          if (owner && owner !== project) {
            const its = rooms[owner] ?? freshRoom(owner);
            set({ rooms: { ...rooms, [owner]: { ...withPage(its, content), on: its.on.includes("web") ? its.on : [...its.on, "web"] } } });
            return;
          }
          // It waits in its place, and the mode says so. Only the person goes there.
          // A page the person is looking at stays, unless they are in this thread.
          const watched = inSight({ page, at }) === "web" && chat.threadId !== threadId;
          set(withPage({ panels, panes, focused }, content, !watched));
          if (!on.includes("web")) usePlaces.setState({ on: [...on, "web"] });
        },

        closePage: (page) => {
          const { panels, rooms } = get();
          const panel = panels.find((p) => isPage(p, page));
          if (panel) return get().close(panel.key);
          const away = Object.entries(rooms).find(([, room]) => room.panels.some((p) => isPage(p, page)));
          if (!away) return;
          const [id, room] = away;
          set({ rooms: { ...rooms, [id]: { ...room, ...placed({ ...room, panels: room.panels.filter((p) => !isPage(p, page)) }) } } });
        },

        setChat: (patch) => set({ chat: { ...get().chat, ...patch } }),
      };
    },
    {
      name: "flowade.panels",
      version: 11,
      // Before version 9 there were other windows, with splits of tabs or a workbench. What was open in one goes in its place.
      migrate: (saved, version) => {
        if (version >= 11) return saved as PanelsState;
        // Version 10 has the board and version 11 the documents, which the projects that were left before them get too.
        if (version >= 9) {
          const { rooms, ...rest } = saved as PanelsState;
          const fresh = (id: string): Tool[] => (version === 9 && id !== PERSONAL_PROJECT ? ["board", "documents"] : ["documents"]);
          return { ...rest, rooms: Object.fromEntries(Object.entries(rooms).map(([id, room]) => [id, { ...room, on: [...new Set([...room.on, ...fresh(id)])] }])) } as PanelsState;
        }
        // Before version 8 each project had a layout of its own.
        const { layouts = {}, ...was } = saved as Partial<PanelsState> & { layouts?: Record<string, Layout> };
        const { panels = [], panes = [], focused = null, project = null, rooms = {} } = was;
        const all = Object.values(layouts).reduce((list, layout) => [...list, ...layout.panels.filter((p) => !list.some((one) => sameContent(one.content, p.content)))], panels);
        // A thread could have a place of its own, and now it is in the chat.
        const threads = panels.filter((p) => p.content.kind === "thread" && p.content.id);
        const thread = (threads.find((p) => p.key === focused) ?? threads.find((p) => panes.some((pane) => pane.active === p.key)) ?? threads.at(-1))?.content;
        const now = placed({ panels: all, panes, focused });
        const open = (key: string | null | undefined): key is string => now.panels.some((p) => p.key === key);
        return {
          ...now,
          project,
          rooms,
          chat: {
            threadId: thread?.kind === "thread" ? thread.id : (was.chat?.threadId ?? null),
            pinned: open(was.chat?.pinned) ? was.chat.pinned : null,
            extra: (was.chat?.extra ?? []).filter(open),
          },
        } as PanelsState;
      },
      merge: (saved, current) => ({ ...current, ...(saved ? known(saved) : {}) }),
      partialize: (state) => ({
        project: state.project,
        // Terminals end with the app.
        rooms: Object.fromEntries(Object.entries(state.rooms).map(([id, room]) => [id, { ...room, terminal: { ...room.terminal, tabs: [] as TerminalTab[], active: null as string | null } }])),
        panels: state.panels,
        panes: state.panes,
        focused: state.focused,
        chat: state.chat,
      }),
    },
  ),
);

/** The window begins in the thread, with the modes every project has and those that have something open. */
export function begin() {
  const { project, panels, sort } = usePanels.getState();
  const fresh = freshRoom(project).on;
  usePlaces.setState({ at: null, page: false, on: TOOLS.filter((tool) => fresh.includes(tool) || panels.some((p) => p.pane === tool)) });
  sort();
}

/** Goes to a thread, or a new one, in the project it is of. */
export function talkTo(threadId: string | null) {
  const { setChat, setProject } = usePanels.getState();
  const owner = threadId && asks.project({ kind: "thread", id: threadId });
  if (owner) setProject(owner);
  usePlaces.setState({ page: false, at: null });
  setChat({ threadId });
}

/** Shows a thread, or a new one, for a message that is about what is on the screen. That stays, and the box is over it. */
export function bringChat(threadId: string | null) {
  const owner = threadId && asks.project({ kind: "thread", id: threadId });
  if (owner && owner !== usePanels.getState().project) return talkTo(threadId);
  usePanels.getState().setChat({ threadId });
}

/** The place on the screen is the one the chat works on. */
usePlaces.subscribe(({ at }, before) => {
  if (at === before.at) return;
  const pane = usePanels.getState().panes.find((p) => p.id === at);
  if (pane && usePanels.getState().focused !== pane.active) usePanels.setState({ focused: pane.active });
});

/** The panel a component renders in. */
export const PanelKeyContext = createContext<string | null>(null);

export function usePanelKey() {
  return useContext(PanelKeyContext);
}

/** The note that is open, to mark it in a list. */
export function useOpenNote(): string | null {
  const showing = usePlaces((s) => inSight(s) === "note");
  return usePanels((s) => {
    const content = showing ? s.panels.find((p) => p.key === s.panes.find((pane) => pane.id === "note")?.active)?.content : undefined;
    return content?.kind === "note" ? content.id : null;
  });
}

/** The project that what is inside is about: one of several in a list, or the one a panel shows something of. */
export const ProjectContext = createContext<string | null>(null);

/** The project this is about, or else the one the person is in. */
export function useProjectId(): string | null {
  const here = useContext(ProjectContext);
  const last = usePanels((s) => s.project);
  return here ?? last;
}

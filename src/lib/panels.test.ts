// Run with `bun test src/lib`. Panels persist to localStorage, so the test supplies one.
import { beforeEach, expect, test } from "bun:test";
import { PERSONAL_PROJECT } from "@shared/protocol";
import type { PanelContent } from "./panels";
const store = new Map<string, string>();
(globalThis as any).window = globalThis; (globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) };
const { asks, bringChat, usePanels } = await import("./panels");
const { inSight, placesOn, usePlaces } = await import("./places");
const { useTerminals } = await import("./terminals");
const s = () => usePanels.getState();
const places = () => usePlaces.getState();
const name = (c: any) => c.kind + (c.id ? ":" + c.id : c.path ? ":" + c.path : "");
const all = () => s().panels.map((p) => name(p.content));
/** What a place shows. */
const showing = (place: string) => {
  const panel = s().panels.find((p) => p.key === s().panes.find((pane) => pane.id === place)?.active);
  return panel && name(panel.content);
};
const file = (path: string) => ({ kind: "file" as const, root: "/r", path });
const page = (id: string) => ({ kind: "browser" as const, id, url: "https://example.com", title: "" });

beforeEach(() => {
  asks.unsaved = () => false;
  asks.project = () => null;
  usePanels.setState({ panels: [], panes: [], focused: null, rooms: {}, project: "one", chat: { threadId: null, pinned: null, extra: [] } });
  usePlaces.setState({ on: ["design", "code"], at: null, page: false });
  useTerminals.setState({ open: false, tabs: [], active: null });
});

test("everything opens in its place, one at a time on the screen", () => {
  s().open({ kind: "canvas", id: "d" });
  expect(inSight(places())).toBe("design");
  s().open(file("a.ts"));
  expect(inSight(places())).toBe("code");
  expect([showing("design"), showing("code")]).toEqual(["canvas:d", "file:a.ts"]);
});

test("a thread goes in the chat, and everything else stays as it was", () => {
  s().open({ kind: "canvas", id: "d" });
  s().open({ kind: "thread", id: "t" });
  expect(s().chat.threadId).toBe("t");
  expect(places().at).toBeNull();
  expect(all()).toEqual(["canvas:d"]);
  // For a message about the design, that stays on the screen.
  places().go("design");
  bringChat("u");
  expect([s().chat.threadId, places().at]).toEqual(["u", "design"]);
});

test("a file takes the place of the last one, unless that has changes", () => {
  s().open(file("a.ts"));
  s().open(file("b.ts"));
  expect(all()).toEqual(["file:b.ts"]);
  asks.unsaved = (c) => name(c) === "file:b.ts";
  s().open(file("c.ts"));
  expect(showing("code")).toBe("file:c.ts");
  expect(all()).toEqual(["file:b.ts", "file:c.ts"]);
  // It is still there to go back to.
  s().open(file("b.ts"));
  expect(showing("code")).toBe("file:b.ts");
  expect(s().panels.length).toBe(2);
});

test("closing a file with changes asks first", () => {
  const before = asks.toClose;
  const asked: string[] = [];
  asks.toClose = (panel) => asked.push(panel.key);
  try {
    s().open(file("a.ts"));
    asks.unsaved = () => true;
    const key = s().focused!;
    s().close(key);
    expect(asked).toEqual([key]);
    expect(all()).toEqual(["file:a.ts"]);
    s().close(key, true);
    expect(all()).toEqual([]);
  } finally {
    asks.toClose = before;
  }
});

test("leaving a place keeps what it shows", () => {
  s().open({ kind: "canvas", id: "d" });
  s().close();
  expect(inSight(places())).toBeNull();
  places().go("design");
  expect(showing("design")).toBe("canvas:d");
});

test("Settings has the screen until it is closed", () => {
  places().go("code");
  s().open({ kind: "settings", tab: "providers" });
  expect(inSight(places())).toBe("page");
  s().open({ kind: "settings", tab: "external" });
  expect(s().panels.filter((p) => p.content.kind === "settings").length).toBe(1);
  s().close();
  expect(inSight(places())).toBe("code");
  expect(s().panels.length).toBe(0);
  // Picking a thread leaves it too.
  s().open({ kind: "inbox" });
  s().open({ kind: "thread", id: "t" });
  expect(places()).toMatchObject({ page: false, at: null });
});

test("an Area goes to what is open there, or its list", () => {
  s().focusArea("notes");
  expect(showing("note")).toBe("notes");
  s().open({ kind: "note", id: "n" });
  s().open({ kind: "design" });
  s().focusArea("notes");
  expect(showing("note")).toBe("note:n");
  expect(inSight(places())).toBe("note");
});

test("what is on the screen is what the chat works on", () => {
  s().open({ kind: "canvas", id: "d" });
  s().open(file("a.ts"));
  places().go("design");
  expect(name(s().panels.find((p) => p.key === s().focused)!.content)).toBe("canvas:d");
});

test("web pages stay open behind each other, and the last one leaves the screen", () => {
  s().open(page("1"));
  s().open(page("2"));
  s().tabStep(1);
  expect(showing("web")).toBe("browser:1");
  s().tabStep(-1);
  s().close();
  expect(showing("web")).toBe("browser:1");
  s().close();
  expect(inSight(places())).toBeNull();
});

test("an agent's page waits for the person to go there", () => {
  s().openForAgent(page("1"), "t");
  expect(inSight(places())).toBeNull();
  expect(placesOn(places())).toContain("web");
  expect(showing("web")).toBe("browser:1");
  s().closePage("1");
  expect(s().panels.length).toBe(0);
});

const old = (key: string, content: PanelContent, pane: string) => ({ key, content, pane, openedBy: null });
const migrate = (saved: object, version: number) => usePanels.persist.getOptions().migrate!(saved, version) as ReturnType<typeof s>;

test("splits of tabs from before go in their places, and the thread in the chat", () => {
  const now = migrate(
    {
      project: "p",
      panels: [
        old("list", { kind: "agents" } as never, "l"),
        old("t", { kind: "thread", id: "t" }, "l"),
        old("a", file("a.ts"), "r"),
        old("b", file("b.ts"), "r"),
        old("n", { kind: "note", id: "n" }, "r"),
      ],
      panes: [{ id: "l", active: "t", size: 1 }, { id: "r", active: "b", size: 1 }],
      focused: "t",
      chat: { open: true, width: 380, threadId: null, pinned: "a", extra: ["n", "t"] },
    },
    7,
  );
  expect(now.panels.map((p) => [p.key, p.pane])).toEqual([["a", "code"], ["b", "code"], ["n", "note"]]);
  expect(now.panes).toEqual([{ id: "code", active: "b" }, { id: "note", active: "n" }]);
  // The thread has no place of its own any more, so something that is open has the focus.
  expect(now.focused).toBe("b");
  expect(now).toMatchObject({ project: "p", chat: { threadId: "t", pinned: "a", extra: ["n"] } });
});

test("a layout for each project from before comes along, once each", () => {
  const mine = { panels: [old("n", { kind: "note", id: "n" }, "l")], panes: [{ id: "l", active: "n", size: 1 }], focused: "n" };
  const other = { ...mine, panels: [old("again", { kind: "note", id: "n" }, "l"), old("m", { kind: "note", id: "m" }, "l")] };
  const now = migrate({ ...mine, project: "p", layouts: { q: other } }, 5);
  expect(now.panels.map((p) => p.key)).toEqual(["n", "m"]);
  expect(now.panes).toEqual([{ id: "note", active: "n" }]);
  expect(now.rooms).toEqual({});
});

test("what the last version kept for each project stays", () => {
  const room = { panels: [], panes: [], focused: null, threadId: "x", on: ["note"], at: null, terminal: { open: false, tabs: [], active: null } };
  const now = migrate({ panels: [old("d", { kind: "canvas", id: "d" }, "design")], panes: [{ id: "design", active: "d", size: 1 }], focused: "d", project: "p", rooms: { q: room }, chat: { open: true, width: 380, threadId: "side", pinned: null, extra: [] } }, 8);
  expect(now.rooms).toEqual({ q: room } as never);
  expect(now.chat).toEqual({ threadId: "side", pinned: null, extra: [] });
  expect(now.panes).toEqual([{ id: "design", active: "d" }]);
});

test("a project that was left before there were documents gets them, and a board when it had none", () => {
  const room = (...on: string[]) => ({ panels: [], panes: [], focused: null, threadId: null, on, at: null, terminal: { open: false, tabs: [], active: null } });
  const on = (version: number, rooms: object) => Object.values(migrate({ project: "p", rooms }, version).rooms).map((r) => r.on as string[]);
  expect(on(9, { q: room("design"), [PERSONAL_PROJECT]: room("note") })).toEqual([["design", "board", "documents"], ["note", "documents"]]);
  // A board that was taken away since stays away.
  expect(on(10, { q: room("design") })).toEqual([["design", "documents"]]);
});

test("a document takes the place of the last one, and keeps the version that is asked for", () => {
  s().open({ kind: "document", id: "a" });
  s().open({ kind: "document", id: "b", version: 2 });
  expect([inSight(places()), showing("documents"), all()]).toEqual(["documents", "document:b", ["document:b"]]);
  s().open({ kind: "document", id: "b" });
  expect(s().panels[0]!.content).toEqual({ kind: "document", id: "b" });
  // Leaving the mode keeps it.
  s().close();
  places().go("documents");
  expect(showing("documents")).toBe("document:b");
});

test("nothing saved before is no trouble", () => {
  expect(migrate({}, 0)).toMatchObject({ panels: [], panes: [], focused: null, project: null, rooms: {} });
});

test("a panel or mode of another build is let go of when the window loads", async () => {
  const gone = { key: "x", content: { kind: "unheard-of" }, pane: "unheard-of" };
  const note = { key: "n", content: { kind: "note", id: "n" }, pane: "note" };
  const layout = { panels: [note, gone], panes: [{ id: "note", active: "n" }, { id: "unheard-of", active: "x" }], focused: "x" };
  const room = { ...layout, threadId: "t", on: ["note", "unheard-of"], at: "unheard-of", terminal: { open: false, tabs: [], active: null } };
  const { name: key, version } = usePanels.persist.getOptions();
  store.set(key!, JSON.stringify({ version, state: { ...layout, project: "p", rooms: { q: room }, chat: { threadId: "t", pinned: "x", extra: ["n", "x"] } } }));
  await usePanels.persist.rehydrate();
  const kept = { panels: [note], panes: [{ id: "note", active: "n" }], focused: "n" };
  expect(s()).toMatchObject({ ...kept, project: "p", chat: { threadId: "t", pinned: null, extra: ["n"] } });
  expect(s().rooms.q).toEqual({ ...kept, threadId: "t", on: ["note"], at: null, terminal: { open: false, tabs: [], active: null } } as never);
});

// Run with `bun test src/lib`. Panels persist to localStorage, so the test supplies one.
import { beforeEach, expect, test } from "bun:test";
const store = new Map<string, string>();
(globalThis as any).window = globalThis; (globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) };
const { usePanels, tabsOf } = await import("./panels");
const s = () => usePanels.getState();
const name = (c: any) => c.kind + ("id" in c ? ":" + c.id : "");
/** Each split's tabs, the shown one starred. */
const layout = () => s().panes.map((pane) => tabsOf(s().panels, pane.id).map((t) => name(t.content) + (t.key === pane.active ? "*" : "")).join(" "));
const focusedName = () => name(s().panels.find((p) => p.key === s().focused)!.content);
const tab = (n: string) => s().panels.find((p) => name(p.content) === n)!.key;

/** The layout most tests start from: the Agents list in one split, a new thread it opened in the other. */
function seed() {
  usePanels.setState({
    panels: [
      { key: "list", content: { kind: "agents" }, pane: "left", openedBy: null },
      { key: "fresh", content: { kind: "thread", id: null }, pane: "right", openedBy: "list" },
    ],
    panes: [
      { id: "left", active: "list", size: 1 },
      { id: "right", active: "fresh", size: 2 },
    ],
    focused: "fresh",
  });
}

beforeEach(() => {
  // Close everything; the last close resets to a fresh window.
  for (const p of [...s().panels]) s().close(p.key);
});

test("a fresh window is one split with a new thread", () => {
  expect(layout()).toEqual(["thread:null*"]);
  expect(focusedName()).toBe("thread:null");
  seed();
  expect(layout()).toEqual(["agents*", "thread:null*"]);
});

test("a thread takes the place of the one a split has", () => {
  seed();
  s().focus(tab("agents"));
  // Another split shows a thread, so the list stays where it is.
  s().open({ kind: "thread", id: "a" });
  expect(layout()).toEqual(["agents*", "thread:a*"]);
  s().focus(tab("agents"));
  s().open({ kind: "thread", id: "b" });
  expect(layout()).toEqual(["agents*", "thread:b*"]);
  // From a note, whichever way it is opened.
  s().open({ kind: "note", id: "n" }, { mode: "tab" });
  s().open({ kind: "thread", id: "c" }, { mode: "tab" });
  expect(layout()).toEqual(["agents*", "thread:c* note:n"]);
  // One in a split of its own, and then each is focused rather than opened again.
  s().open({ kind: "thread", id: "d" }, { mode: "split" });
  expect(layout()).toEqual(["agents*", "thread:c* note:n", "thread:d*"]);
  s().open({ kind: "thread", id: "c" }, { mode: "tab" });
  expect(focusedName()).toBe("thread:c");
  expect(s().panels.length).toBe(4);
});

test("a fresh tab goes once a thread is picked from it", () => {
  s().open({ kind: "thread", id: "a" });
  s().newTab();
  expect(layout()).toEqual(["thread:a start*"]);
  s().open({ kind: "thread", id: "b" }, { mode: "here" });
  expect(layout()).toEqual(["thread:b*"]);
  // In a split without a thread it becomes the thread.
  s().split();
  s().open({ kind: "thread", id: "c" }, { mode: "here" });
  expect(layout()).toEqual(["thread:b*", "thread:c*"]);
});

test("changes open beside their thread when there is room, and Agents goes back to it", async () => {
  const { room } = await import("./panels");
  const toSplit = room.toSplit;
  const changes = { kind: "changes", threadId: "a", file: null } as const;
  try {
    s().open({ kind: "thread", id: "a" });
    s().open(changes);
    expect(layout()).toEqual(["thread:a*", "changes*"]);
    s().close();
    room.toSplit = () => false;
    s().open(changes);
    expect(layout()).toEqual(["thread:a changes*"]);
    s().focusArea("agents");
    expect(focusedName()).toBe("thread:a");
  } finally {
    room.toSplit = toSplit;
  }
});

test("stepping through tabs and closing them leave the thread for last", () => {
  s().open({ kind: "thread", id: "a" });
  s().open({ kind: "note", id: "1" }, { mode: "tab" });
  s().open({ kind: "note", id: "2" }, { mode: "tab" });
  s().tabStep(1);
  expect(focusedName()).toBe("note:1");
  s().focus(tab("thread:a"));
  s().tabStep(-1);
  expect(focusedName()).toBe("note:2");
  s().close();
  expect(focusedName()).toBe("note:1");
  s().close();
  expect(layout()).toEqual(["thread:a*"]);
});

test("a layout from when threads had tabs keeps one in each split", async () => {
  const { migrate } = usePanels.persist.getOptions();
  const thread = (id: string, pane: string) => ({ key: id, content: { kind: "thread", id }, pane, openedBy: null });
  const old = {
    panels: [thread("a", "l"), thread("b", "l"), { key: "n", content: { kind: "note", id: "n" }, pane: "l", openedBy: "a" }, thread("c", "r"), thread("d", "r")],
    panes: [{ id: "l", active: "n", size: 1 }, { id: "r", active: "c", size: 1 }],
    focused: "n",
  };
  const now = (await migrate!({ ...old, project: "p", layouts: { q: { ...old, panels: [...old.panels, { key: "m", content: { kind: "note", id: "m" }, pane: "r", openedBy: "c" }] } }, chat: { open: true, width: 380, threadId: null, pinned: "a", extra: ["n", "d"] } }, 5)) as any;
  // What was open in another project comes along, behind the rest, without its threads and what is open already.
  expect(now.panels.map((p: any) => p.key)).toEqual(["b", "n", "c", "m"]);
  expect(now.panels.at(-1)).toMatchObject({ pane: "l", openedBy: null });
  expect(now.panes.map((p: any) => p.active)).toEqual(["n", "c"]);
  expect(now.focused).toBe("n");
  expect(now.layouts).toBeUndefined();
  expect(now.chat.pinned).toBeNull();
  expect(now.chat.extra).toEqual(["n"]);
});

test("beside with one split opens a tab in it, and an open thing is focused not duplicated", () => {
  s().open({ kind: "note", id: "a" });
  expect(layout()).toEqual(["thread:null note:a*"]);
  s().focus(tab("thread:null"));
  s().open({ kind: "note", id: "a" }, { mode: "tab" });
  expect(s().panels.length).toBe(2);
  expect(focusedName()).toBe("note:a");
});

test("split, sizes, and closing a split's last tab gives its width back", () => {
  seed();
  const before = s().panes.map((p) => p.size);
  s().split();
  expect(layout()).toEqual(["agents*", "thread:null*", "start*"]);
  expect(s().panes.map((p) => p.size)).toEqual([before[0]!, before[1]! / 2, before[1]! / 2]);
  s().close();
  expect(layout()).toEqual(["agents*", "thread:null*"]);
  expect(s().panes.map((p) => p.size)).toEqual(before);
});

test("tabs: new, step, move to the next split and back", () => {
  seed();
  s().focus(tab("agents"));
  s().replace("list", { kind: "notes" });
  s().newTab();
  expect(layout()).toEqual(["notes start*", "thread:null*"]);
  s().tabStep(1);
  expect(focusedName()).toBe("notes");
  s().move(1);
  expect(layout()).toEqual(["start*", "thread:null notes*"]);
  s().focusStep(-1);
  expect(focusedName()).toBe("start");
  // At the edge a tab alone in its split stays put.
  s().move(-1);
  expect(layout()).toEqual(["start*", "thread:null notes*"]);
});

test("a thread moved to a split takes the place of the one there", () => {
  s().open({ kind: "thread", id: "a" });
  s().open({ kind: "thread", id: "b" }, { mode: "split" });
  s().move(-1);
  expect(layout()).toEqual(["thread:b*"]);
});

test("place drags a tab into another split", () => {
  seed();
  s().replace("list", { kind: "notes" });
  s().place(tab("notes"), s().panes[1]!.id, null);
  expect(layout()).toEqual(["thread:null notes*"]);
  expect(s().panes[0]!.size).toBe(3);
});

test("areas focus their tab or open one; settings is one tab", () => {
  seed();
  s().focusArea("notes");
  expect(layout()).toEqual(["agents*", "thread:null notes*"]);
  s().focusArea("agents");
  expect(focusedName()).toBe("agents");
  s().open({ kind: "settings", tab: "providers" }, { mode: "tab" });
  s().open({ kind: "settings", tab: "external" }, { mode: "tab" });
  expect(s().panels.filter((p) => p.content.kind === "settings").length).toBe(1);
  expect((s().panels.find((p) => p.content.kind === "settings")!.content as any).tab).toBe("external");
  expect(store.get("flowade.panels")).toContain("settings");
});

test("an Area with something open goes there instead of opening its own tab", () => {
  seed();
  s().open({ kind: "note", id: "n1" }, { mode: "tab" });
  s().open({ kind: "design" }, { mode: "tab" });
  const before = layout().join(" ").replaceAll("*", "");
  s().focusArea("notes");
  expect(focusedName()).toBe("note:n1");
  // Already there: nothing moves.
  s().focusArea("notes");
  expect(focusedName()).toBe("note:n1");
  // The Agents list is showing in the other split, so it wins over the hidden new thread.
  s().focusArea("agents");
  expect(focusedName()).toBe("agents");
  expect(layout().join(" ").replaceAll("*", "")).toBe(before);
});

test("the project last used can change without anything open moving", () => {
  seed();
  s().open({ kind: "note", id: "n1" });
  s().setChat({ threadId: "chat1" });
  const before = layout();
  s().setProject("p2");
  expect(s().project).toBe("p2");
  expect(layout()).toEqual(before);
  expect(s().chat.threadId).toBe("chat1");
});

const page = (id: string) => ({ kind: "browser", id, url: "https://example.com", title: "" }) as const;

test("a page an agent opens shows beside its thread without taking the focus", () => {
  s().open({ kind: "thread", id: "a" }, { mode: "here" });
  s().openForAgent(page("1"), "a");
  expect(layout()).toEqual(["thread:a*", "browser:1*"]);
  s().openForAgent(page("2"), "a");
  expect(layout()).toEqual(["thread:a*", "browser:1 browser:2*"]);
  expect(focusedName()).toBe("thread:a");
  // Nothing on screen moves for a thread nobody is looking at.
  s().openForAgent(page("3"), "elsewhere");
  expect(layout()).toEqual(["thread:a* browser:3", "browser:1 browser:2*"]);
});

test("a page an agent opened can be closed by its id", () => {
  const before = layout();
  s().openForAgent(page("1"), "elsewhere");
  s().closePage("1");
  expect(layout()).toEqual(before);
});

test("a file with changes that aren't saved keeps its tab, and closing it asks", async () => {
  const { asks } = await import("./panels");
  const before = { ...asks };
  const asked: string[] = [];
  asks.unsaved = (content) => content.kind === "file" && content.path === "a.ts";
  asks.toClose = (panel) => asked.push(panel.key);
  try {
    const paths = () => s().panels.flatMap((p) => (p.content.kind === "file" ? [p.content.path] : []));
    s().open({ kind: "file", root: "/r", path: "a.ts" }, { mode: "here" });
    const key = s().focused!;
    s().open({ kind: "file", root: "/r", path: "b.ts" }, { mode: "here" });
    expect(paths()).toEqual(["a.ts", "b.ts"]);
    s().open({ kind: "file", root: "/r", path: "c.ts" }, { mode: "here" });
    expect(paths()).toEqual(["a.ts", "c.ts"]);
    s().close(key);
    expect(asked).toEqual([key]);
    expect(paths()).toEqual(["a.ts", "c.ts"]);
    s().close(key, true);
    expect(paths()).toEqual(["c.ts"]);
  } finally {
    Object.assign(asks, before);
  }
});

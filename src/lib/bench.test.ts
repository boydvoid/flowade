// The workbench over the panels. Run with `bun test src/lib/bench.test.ts`.
import { beforeEach, expect, test } from "bun:test";
const store = new Map<string, string>();
(globalThis as any).window = globalThis; (globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) };
const { asks, usePanels } = await import("./panels");
const { inSight, PIECES, strip, useBench } = await import("./bench");
const { talkTo, turnTalk } = await import("./panels");
const { useApp } = await import("./store");
const { useTerminals } = await import("./terminals");
const s = () => usePanels.getState();
const b = () => useBench.getState();
const name = (c: any) => c.kind + (c.id ? ":" + c.id : c.path ? ":" + c.path : "");
const showing = (place: string) => {
  const active = s().panes.find((p) => p.id === place)?.active;
  const panel = s().panels.find((p) => p.key === active);
  return panel && name(panel.content);
};
const file = (path: string) => ({ kind: "file" as const, root: "/r", path });

beforeEach(() => {
  asks.unsaved = () => false;
  usePanels.setState({ bench: true, panels: [], panes: [], focused: null, project: "one", chat: { open: true, width: 380, threadId: null, pinned: null, extra: [] } });
  b().set({ on: [], full: null, order: PIECES, at: null, used: true, strip: true });
  useBench.setState({ page: false, talk: null, last: {}, homes: {} });
  useTerminals.setState({ open: false });
});

test("a thread goes in the chat, and the bench stays as it is", () => {
  s().open({ kind: "canvas", id: "d" });
  s().open(file("a.ts"));
  s().open({ kind: "thread", id: "t" });
  expect(s().chat.threadId).toBe("t");
  expect(inSight(b())).toEqual(["design", "code"]);
  s().open({ kind: "thread", id: null }, { mode: "split" });
  expect(s().chat.threadId).toBeNull();
  expect(s().panels.length).toBe(2);
});

test("a file takes the place of the last one, unless that has changes", () => {
  s().open(file("a.ts"));
  s().open(file("b.ts"), { mode: "split" });
  expect(s().panels.map((p) => name(p.content))).toEqual(["file:b.ts"]);
  asks.unsaved = (c) => name(c) === "file:b.ts";
  s().open(file("c.ts"));
  expect(showing("code")).toBe("file:c.ts");
  expect(s().panels.length).toBe(2);
  // It is still there to go back to.
  s().open(file("b.ts"));
  expect(showing("code")).toBe("file:b.ts");
});

test("taking a piece off keeps what it shows", () => {
  s().open({ kind: "canvas", id: "d" });
  s().close();
  expect(inSight(b())).toEqual([]);
  b().go("design");
  expect(showing("design")).toBe("canvas:d");
});

test("a new piece makes the strip longer, and is the one the keys go to", () => {
  b().set({ on: ["design", "code"], at: "design" });
  const widths = b().widths;
  const { asked } = b();
  b().go("note");
  expect(strip(b())).toEqual(["design", "code", "note"]);
  expect(b()).toMatchObject({ at: "note", asked: asked + 1, widths });
  b().go("terminal");
  expect(strip(b())).toEqual(["design", "code", "note", "terminal"]);
  b().hide("terminal");
  expect(useTerminals.getState().open).toBe(false);
  expect(b().at).toBe("note");
});

test("a width goes through the usual ones, and as wide as the window is not forgotten", () => {
  b().set({ on: ["design", "code"], widths: { ...b().widths, code: 0.56 } });
  b().step("code", 1);
  expect(b().widths.code).toBe(2 / 3);
  b().fill("code");
  b().step("code", 1);
  expect(b()).toMatchObject({ full: "code" });
  b().fill(null);
  expect(b().widths.code).toBe(2 / 3);
  b().fill("code");
  b().step("code", -1);
  expect(b()).toMatchObject({ full: null, widths: { code: 2 / 3 } });
});

test("Settings has the bench until it is closed", () => {
  b().set({ on: ["code"] });
  s().open({ kind: "settings", tab: "providers" });
  expect(inSight(b())).toEqual(["page"]);
  s().close();
  expect(inSight(b())).toEqual(["code"]);
  expect(s().panels.length).toBe(0);
  // Picking a thread leaves it too.
  s().open({ kind: "inbox" });
  s().open({ kind: "thread", id: "t" });
  expect(inSight(b())).toEqual(["code"]);
});

test("a piece is carried past the one beside it, also over one that is off", () => {
  b().set({ on: ["design", "note"] });
  b().carry("note", -1);
  expect(strip(b())).toEqual(["note", "design"]);
  b().carry("note", -1);
  expect(strip(b())).toEqual(["note", "design"]);
  b().carry("note", 1);
  expect(strip(b())).toEqual(["design", "note"]);
  expect([...b().order].sort()).toEqual([...PIECES].sort());
});

test("what the keys go to is what the chat works on", () => {
  s().open({ kind: "canvas", id: "d" });
  s().open(file("a.ts"));
  b().go("design");
  expect(name(s().panels.find((p) => p.key === s().focused)!.content)).toBe("canvas:d");
});

test("web pages stay open behind each other, and the last one leaves the bench", () => {
  s().open({ kind: "browser", id: "1", url: "a", title: "" });
  s().open({ kind: "browser", id: "2", url: "b", title: "" });
  s().close();
  expect(showing("web")).toBe("browser:1");
  s().close();
  expect(inSight(b())).toEqual([]);
});

test("an agent's page waits for the person to bring it out", () => {
  s().openForAgent({ kind: "browser", id: "1", url: "a", title: "" }, "t");
  expect(inSight(b())).toEqual([]);
  expect(showing("web")).toBe("browser:1");
});

test("splits become the bench, and go back, without losing a tab", () => {
  usePanels.setState({
    bench: false,
    panels: [
      { key: "t", content: { kind: "thread", id: "t" }, pane: "l", openedBy: null },
      { key: "a", content: file("a.ts"), pane: "r", openedBy: null },
      { key: "b", content: file("b.ts"), pane: "r", openedBy: null },
      { key: "n", content: { kind: "note", id: "n" }, pane: "r", openedBy: null },
    ],
    panes: [
      { id: "l", active: "t", size: 1 },
      { id: "r", active: "b", size: 1 },
    ],
    focused: "t",
  });
  b().set({ used: false, on: ["design"] });
  s().setBench(true);
  expect(s().chat.threadId).toBe("t");
  expect(inSight(b())).toEqual(["code"]);
  expect(showing("code")).toBe("file:b.ts");
  expect(showing("note")).toBe("note:n");
  // Again, as when FlowADE starts with it: nothing changes.
  s().setBench(true);
  expect(s().chat.threadId).toBe("t");
  expect(s().panels.length).toBe(3);
  s().setBench(false);
  expect(s().panes.map((p) => p.id)).toEqual(["code"]);
  expect(s().panels.length).toBe(3);
  usePanels.setState({ panels: [], panes: [], focused: null, bench: true });
  s().setBench(false);
  expect(s().panels.length).toBe(1);
});

test("things of several projects are on the bench together", () => {
  s().open({ kind: "canvas", id: "d" });
  s().setProject("two");
  s().open({ kind: "file", root: "/two", path: "a.ts" });
  expect(showing("design")).toBe("canvas:d");
  expect(inSight(b())).toEqual(["design", "code"]);
});

test("closing goes on to something that is out", () => {
  b().set({ on: ["code"] });
  s().open(file("a.ts"));
  s().open({ kind: "browser", id: "1", url: "a", title: "" });
  s().open({ kind: "canvas", id: "d" });
  b().hide("design");
  s().focus(s().panels.find((p) => p.content.kind === "browser")!.key);
  s().close();
  s().close();
  expect(inSight(b())).toEqual([]);
});

test("without a chat at the side a thread shows over a panel, and nothing else moves it", () => {
  s().open({ kind: "canvas", id: "d" });
  s().setChat({ open: false });
  s().open({ kind: "thread", id: "a" });
  expect(b().talk).toEqual({ over: "design", threadId: "a", view: "chat" });
  expect(s().chat).toMatchObject({ open: false, threadId: "a" });
  // Something else that opens has the chat out of its way.
  s().open({ kind: "note", id: "n" });
  expect(b().talk).toBeNull();
  // It opens where its agent is.
  useBench.setState({ homes: { a: "design" } });
  s().open({ kind: "thread", id: "a" });
  expect(b()).toMatchObject({ at: "design", talk: { over: "design" }, last: { design: "a" } });
  turnTalk("b");
  expect(b().last.design).toBe("b");
  // With nothing on the strip it goes at the side.
  b().set({ on: [] });
  useBench.setState({ talk: null });
  s().open({ kind: "thread", id: "a" });
  expect(b().talk).toBeNull();
  expect(s().chat.open).toBe(true);
});

test("with a chat at the side a panel can still have one of its own", () => {
  s().open(file("a.ts"));
  s().open({ kind: "thread", id: "a" });
  talkTo("b", "code");
  expect(s().chat).toMatchObject({ open: true, threadId: "a" });
  expect(b().talk).toMatchObject({ over: "code", threadId: "b" });
});

test("the first time on a strip the chat goes from the side to the panels", () => {
  b().set({ strip: false, on: ["code"] });
  s().setBench(true);
  expect(s().chat.open).toBe(false);
  s().setChat({ open: true });
  s().setBench(true);
  expect(s().chat.open).toBe(true);
});

test("a new thread for a project keeps to it over a panel that shows another's", () => {
  s().open(file("a.ts"));
  s().setChat({ open: false });
  useApp.getState().newThread("two");
  expect(b().talk).toMatchObject({ over: "code", threadId: null, projectId: "two" });
  // The next one is for what the panel shows again.
  useApp.getState().newThread();
  expect(b().talk?.projectId).toBeUndefined();
  expect(s().project).toBe("two");
});

test("an arrangement from before the changes had a place gets it beside the code", () => {
  const { migrate } = useBench.persist.getOptions();
  const old = { on: ["code"], order: ["terminal", "code", "design", "note", "web"], widths: { design: 0.6, code: 0.5, note: 0.5, web: 0.6, terminal: 0.5 }, chat: 400 };
  expect(migrate!(old, 2)).toMatchObject({ on: ["code"], order: ["terminal", "code", "changes", "design", "note", "web"], widths: { code: 0.5, changes: 0.7 }, chat: 400 });
  expect((migrate!({ on: ["note"], order: ["note", "code"], chat: 380, used: true }, 0) as { order: string[] }).order.toSorted()).toEqual([...PIECES].toSorted());
});

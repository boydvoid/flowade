// Run with `bun test src/lib`. A window with modes: each project keeps what is open in it, and its modes.
import { afterAll, beforeEach, expect, test } from "bun:test";
const store = new Map<string, string>();
(globalThis as any).window = globalThis; (globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) };
const { asks, tabsOf, usePanels } = await import("./panels");
const { strip, useBench } = await import("./bench");
const { useTerminals } = await import("./terminals");

const s = () => usePanels.getState();
const bench = () => useBench.getState();
/** What a place shows, by its id or its kind. */
const shows = (place: string) => {
  const key = s().panes.find((p) => p.id === place)?.active;
  const content = tabsOf(s().panels, place).find((p) => p.key === key)?.content as any;
  return content && (content.id ?? content.kind);
};
/** Whose a thing is, by the start of its id: "a-…" is of project a. */
const ownerOf = (content: any) => (typeof content.id === "string" && /^[ab]-/.test(content.id) ? content.id[0] : null);

const asked = asks.project;
// The other tests have the same stores, and a window without modes.
afterAll(() => {
  s().setBench(false);
  asks.project = asked;
  usePanels.setState({ ...usePanels.getInitialState() });
  useBench.setState({ ...useBench.getInitialState() });
  useTerminals.setState({ ...useTerminals.getInitialState() });
});
beforeEach(() => {
  asks.project = ownerOf;
  usePanels.setState({ bench: false, project: null, rooms: {}, panels: [], panes: [], focused: null, chat: { ...s().chat, threadId: null, pinned: null, extra: [] } });
  useBench.setState({ on: [], modes: false, page: false, at: null, used: true, strip: true });
  useTerminals.setState({ open: false, tabs: [], active: null });
  s().setProject("a");
  s().setBench(true, true);
});

test("a project begins in its thread, with the modes everyone has", () => {
  expect(bench().at).toBeNull();
  expect(strip(bench())).toEqual(["design", "code", "changes", "note"]);
});

test("each project comes back as it was left", () => {
  s().open({ kind: "canvas", id: "a-home" });
  s().open({ kind: "thread", id: "a-thread" });
  bench().go("design");
  s().setProject("b");
  expect(bench().at).toBeNull();
  expect(shows("design")).toBeUndefined();
  expect(s().chat.threadId).toBeNull();
  s().open({ kind: "canvas", id: "b-shop" });
  bench().drop("note");
  s().setProject("a");
  expect([bench().at, shows("design"), s().chat.threadId]).toEqual(["design", "a-home", "a-thread"]);
  expect(strip(bench())).toContain("note");
  s().setProject("b");
  expect(shows("design")).toBe("b-shop");
  expect(strip(bench())).not.toContain("note");
});

test("opening something of another project goes to that project", () => {
  s().open({ kind: "canvas", id: "b-shop" });
  expect([s().project, shows("design"), bench().at]).toEqual(["b", "b-shop", "design"]);
  s().setProject("a");
  expect(shows("design")).toBeUndefined();
});

test("a project has terminals of its own", () => {
  bench().go("terminal");
  useTerminals.getState().add();
  const mine = useTerminals.getState().tabs;
  expect(mine.length).toBe(1);
  s().setProject("b");
  expect([useTerminals.getState().open, useTerminals.getState().tabs]).toEqual([false, []]);
  s().setProject("a");
  expect([useTerminals.getState().open, useTerminals.getState().tabs]).toEqual([true, mine]);
});

test("a mode that goes away leaves the thread, and still has what it showed", () => {
  s().open({ kind: "canvas", id: "a-home" });
  bench().go("design");
  bench().drop("design");
  expect(bench().at).toBeNull();
  expect(strip(bench())).not.toContain("design");
  bench().go("design");
  expect(shows("design")).toBe("a-home");
});

test("what was open before modes goes to the project it is of", () => {
  s().setBench(true, false);
  s().open({ kind: "canvas", id: "b-shop" });
  s().open({ kind: "note", id: "a-note" });
  s().setBench(true, true);
  s().sort();
  expect([s().project, shows("note"), shows("design")]).toEqual(["a", "a-note", undefined]);
  s().setProject("b");
  expect(shows("design")).toBe("b-shop");
});

test("the windows from before have everything at once, and nothing is lost", () => {
  s().open({ kind: "canvas", id: "a-home" });
  s().open({ kind: "note", id: "b-note" });
  s().setBench(false);
  const ids = s().panels.map((p) => (p.content as any).id);
  expect(ids).toContain("a-home");
  expect(ids).toContain("b-note");
});

test("a deleted project leaves nothing behind", () => {
  s().setProject("b");
  expect(Object.keys(s().rooms)).toEqual(["a"]);
  s().forget("a");
  expect(s().rooms).toEqual({});
});

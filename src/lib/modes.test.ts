// Run with `bun test src/lib`. Each project keeps what is open in it, and its modes.
import { afterAll, beforeEach, expect, test } from "bun:test";
const store = new Map<string, string>();
(globalThis as any).window = globalThis; (globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) };
const { asks, begin, tabsOf, usePanels } = await import("./panels");
const { placesOn, usePlaces } = await import("./places");
const { useTerminals } = await import("./terminals");

const s = () => usePanels.getState();
const places = () => usePlaces.getState();
/** What a place shows, by its id or its kind. */
const shows = (place: string) => {
  const key = s().panes.find((p) => p.id === place)?.active;
  const content = tabsOf(s().panels, place).find((p) => p.key === key)?.content as any;
  return content && (content.id ?? content.kind);
};
/** Whose a thing is, by the start of its id: "a-…" is of project a. */
const ownerOf = (content: any) => (typeof content.id === "string" && /^[ab]-/.test(content.id) ? content.id[0] : null);

const asked = asks.project;
// The other tests have the same stores.
afterAll(() => {
  asks.project = asked;
  usePanels.setState({ ...usePanels.getInitialState() });
  usePlaces.setState({ ...usePlaces.getInitialState() });
  useTerminals.setState({ ...useTerminals.getInitialState() });
});
beforeEach(() => {
  asks.project = ownerOf;
  usePanels.setState({ project: null, rooms: {}, panels: [], panes: [], focused: null, chat: { threadId: null, pinned: null, extra: [] } });
  usePlaces.setState({ on: [], page: false, at: null });
  useTerminals.setState({ open: false, tabs: [], active: null });
  s().setProject("a");
  begin();
});

test("a project begins in its thread, with the modes everyone has", () => {
  expect(places().at).toBeNull();
  expect(placesOn(places())).toEqual(["board", "design", "code", "changes", "note", "documents"]);
});

test("each project comes back as it was left", () => {
  s().open({ kind: "canvas", id: "a-home" });
  s().open({ kind: "thread", id: "a-thread" });
  places().go("design");
  s().setProject("b");
  expect(places().at).toBeNull();
  expect(shows("design")).toBeUndefined();
  expect(s().chat.threadId).toBeNull();
  s().open({ kind: "canvas", id: "b-shop" });
  places().drop("note");
  s().setProject("a");
  expect([places().at, shows("design"), s().chat.threadId]).toEqual(["design", "a-home", "a-thread"]);
  expect(placesOn(places())).toContain("note");
  s().setProject("b");
  expect(shows("design")).toBe("b-shop");
  expect(placesOn(places())).not.toContain("note");
});

test("opening something of another project goes to that project", () => {
  s().open({ kind: "canvas", id: "b-shop" });
  expect([s().project, shows("design"), places().at]).toEqual(["b", "b-shop", "design"]);
  s().setProject("a");
  expect(shows("design")).toBeUndefined();
});

test("a project has terminals of its own", () => {
  places().go("terminal");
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
  places().go("design");
  places().drop("design");
  expect(places().at).toBeNull();
  expect(placesOn(places())).not.toContain("design");
  places().go("design");
  expect(shows("design")).toBe("a-home");
});

test("what is open goes to the project it is of", () => {
  // Before the projects are known, it is all in one.
  asks.project = () => null;
  s().open({ kind: "canvas", id: "b-shop" });
  s().open({ kind: "note", id: "a-note" });
  asks.project = ownerOf;
  begin();
  expect([s().project, shows("note"), shows("design")]).toEqual(["a", "a-note", undefined]);
  s().setProject("b");
  expect(shows("design")).toBe("b-shop");
});

test("the window starts in the thread, with a mode for what is open", () => {
  s().open({ kind: "browser", id: "1", url: "a", title: "" });
  begin();
  expect(places().at).toBeNull();
  expect(placesOn(places())).toEqual(["board", "design", "code", "changes", "note", "documents", "web"]);
});

test("a deleted project leaves nothing behind", () => {
  s().setProject("b");
  expect(Object.keys(s().rooms)).toEqual(["a"]);
  s().forget("a");
  expect(s().rooms).toEqual({});
});

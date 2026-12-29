import { expect, test } from "bun:test";
import type { Item, Thread, ToolKind } from "@shared/protocol";
const store = new Map<string, string>();
(globalThis as any).window ??= globalThis;
(globalThis as any).localStorage ??= { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) };
const { afterItem, afterThread, pieceOf } = await import("./at-work");
const { agentsOn, seated, standsOf, wordsOf } = await import("./standing");

let n = 0;
const tool = (kind: ToolKind, target: string | null, title = "Did") => ({ type: "tool", id: `t${n++}`, kind, title, target, status: "running", diff: null, output: null }) as Item;
const after = (...items: Item[]) => items.reduce((work, item) => afterItem(work, item, "/app"), afterThread(null, { status: "running", attention: null })!);
const thread = (id: string, more: Partial<Thread> = {}) => ({ id, title: id, status: "running", attention: null, finishedAt: null, seenAt: null, updatedAt: "2", ...more }) as Thread;

test("an agent is on the panel for what it does", () => {
  expect(after().at).toBeNull();
  expect(after(tool("read", "src/a.ts")).at).toBe("code");
  expect(after(tool("edit", "design/pair/pages/Code.html")).at).toBe("design");
  expect(after(tool("edit", "src/components/design/canvas.tsx")).at).toBe("code");
  expect(after(tool("fetch", "https://a.b")).at).toBe("web");
  expect(after(tool("edit", "Pairing", "Edited a note"))).toMatchObject({ at: "note", file: null });
});

test("reading and thinking leave it where it is, and changing something else moves it", () => {
  const design = tool("edit", "design/styles.css");
  expect(after(design, tool("read", "src/a.ts"), tool("search", "b")).at).toBe("design");
  expect(after(design, tool("edit", "src/a.ts")).at).toBe("code");
});

test("a command takes it to a terminal only when there is one", () => {
  const work = after(tool("edit", "src/a.ts"), tool("run", "ls"));
  expect(pieceOf(work, ["code", "terminal"])).toBe("terminal");
  expect(pieceOf(work, ["code"])).toBe("code");
  expect(afterItem(work, tool("read", "src/b.ts"), "/app").at).toBe("code");
});

test("it says what it does with which file", () => {
  expect(wordsOf(after(tool("edit", "design/pair/pages/Code.html")))).toBe("Editing Code");
  expect(wordsOf(after(tool("read", "src/a.ts")))).toBe("Reading a.ts");
  expect(wordsOf(after(tool("run", "ls a.ts")))).toBe("Running a command");
});

test("one that is over stays until it was seen", () => {
  expect(standsOf(thread("a", { status: "done" }), undefined)).toBe("done");
  expect(standsOf(thread("a", { status: "done", seenAt: "2" }), undefined)).toBeNull();
  expect(standsOf(thread("a", { status: "idle" }), undefined)).toBeNull();
  expect(standsOf(thread("a", { status: "needsYou", attention: { kind: "approval" } as Thread["attention"] }), undefined)).toBe("ask");
});

test("agents have a color when a panel has several, and stay where you talk to them", () => {
  const works = { a: after(tool("edit", "src/a.ts")), b: after(tool("edit", "src/b.ts")) };
  const room = { works, homes: {}, pieces: ["design" as const, "code" as const], talk: null };
  const both = agentsOn([thread("b"), thread("a"), thread("old", { status: "done" })], room);
  expect(both.map((one) => [one.id, one.at])).toEqual([["a", "code"], ["b", "code"]]);
  expect(new Set(both.map((one) => one.hue)).size).toBe(2);
  const talking = agentsOn([thread("a"), thread("b")], { ...room, talk: { over: "design", threadId: "a", view: "chat" } });
  expect(talking.map((one) => [one.id, one.at, one.hue])).toEqual([["a", "design", null], ["b", "code", null]]);
});

test("each keeps its seat", () => {
  expect(seated([], ["rest"])).toEqual(["rest"]);
  // The one that slept wakes up.
  expect(seated(["rest"], ["a"])).toEqual(["a"]);
  expect(seated(["a", "b"], ["b"])).toEqual([null, "b"]);
  expect(seated([null, "b"], ["b", "c"])).toEqual(["c", "b"]);
  // A new thread that starts, or another one that is picked, is the same chat.
  expect(seated(["a", "rest"], ["a", "t"], ["rest", "t"])).toEqual(["a", "t"]);
});

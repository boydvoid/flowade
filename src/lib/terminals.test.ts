import { beforeEach, expect, test } from "bun:test";
import { layoutOf, shellBeside, shellIds, type TerminalNode } from "./terminal-layout";

const memory = new Map<string, string>();
(globalThis as any).window = globalThis;
(globalThis as any).localStorage = {
  getItem: (k: string) => memory.get(k) ?? null,
  setItem: (k: string, v: string) => void memory.set(k, v),
  removeItem: (k: string) => void memory.delete(k),
};
const { frontTab, useTerminals } = await import("./terminals");
const s = () => useTerminals.getState();

beforeEach(() => useTerminals.setState({ open: true, tabs: [], active: null }));

// One on the left, two stacked on the right.
const tree: TerminalNode = {
  kind: "split", id: "s1", direction: "row", ratio: 0.6,
  a: { kind: "shell", id: "a" },
  b: { kind: "split", id: "s2", direction: "column", ratio: 0.3, a: { kind: "shell", id: "b" }, b: { kind: "shell", id: "c" } },
};

test("shells and edges land where the ratios say", () => {
  const { shells, edges } = layoutOf(tree);
  expect(shells.map((x) => [x.id, x.x, x.y, x.w, x.h])).toEqual([
    ["a", 0, 0, 0.6, 1],
    ["b", 0.6, 0, 0.4, 0.3],
    ["c", 0.6, 0.3, 0.4, 0.7],
  ]);
  expect(edges.map((e) => [e.id, e.area.x, e.area.w])).toEqual([["s1", 0, 1], ["s2", 0.6, 0.4]]);
});

test("arrows go to the shell that shares the most of the edge", () => {
  expect(shellBeside(tree, "a", "right")).toBe("c");
  expect(shellBeside(tree, "b", "left")).toBe("a");
  expect(shellBeside(tree, "b", "down")).toBe("c");
  expect(shellBeside(tree, "a", "up")).toBeNull();
});

test("a split takes the keyboard, and closing it gives the space and the keyboard back", () => {
  const first = s().add();
  const second = s().split("row")!;
  const third = s().split("column")!;
  expect(shellIds(frontTab(s())!.root)).toEqual([first, second, third]);
  expect(frontTab(s())!.active).toBe(third);
  s().remove([third]);
  expect(frontTab(s())!.active).toBe(second);
  s().remove([second]);
  expect(frontTab(s())!.root).toEqual({ kind: "shell", id: first });
});

test("closing the last shell closes the dock", () => {
  const a = s().add();
  const b = s().add();
  s().remove([b]);
  expect(s().open).toBe(true);
  s().remove([a]);
  expect(s().open).toBe(false);
  expect(s().tabs).toEqual([]);
});

test("a closed terminal hands over to the one beside it", () => {
  const [a, b, c] = [s().add(), s().add(), s().add()];
  s().activate(b!);
  s().show(s().tabs[1]!.id);
  s().remove([b!]);
  expect(frontTab(s())!.active).toBe(c!);
  s().step(1);
  expect(frontTab(s())!.active).toBe(a!);
});

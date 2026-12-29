import { expect, test } from "bun:test";
import type { Item, ToolKind } from "@shared/protocol";
import { foldSteps, summarize, type Step } from "./steps";

let n = 0;
const tool = (kind: ToolKind, target: string | null = null) =>
  ({ type: "tool", id: `t${n++}`, kind, title: "Did", target, status: "done", diff: null, output: null }) as Extract<Item, { type: "tool" }>;
const thinking = (text: string, startedAt: string | null = null) =>
  ({ type: "thinking", id: `k${n++}`, text, startedAt, endedAt: startedAt }) as Extract<Item, { type: "thinking" }>;
const text = (words: string) => ({ type: "text", id: `x${n++}`, text: words }) as Item;
const approval = (decision: "allowOnce" | "deny" | null) =>
  ({ type: "approval", id: `a${n++}`, kind: "command", title: "", command: null, cwd: null, diff: null, detail: null, decision }) as Item;

const shape = (items: Item[]) => foldSteps(items).map((b) => (b.kind === "steps" ? b.steps.length : b.item.type));

test("tools and thinking between two messages fold into one block", () => {
  expect(shape([text("a"), thinking("hm"), tool("run"), thinking("ok"), tool("read"), text("b"), tool("run")])).toEqual([
    "text", 4, "text", 1,
  ]);
});

test("items that draw nothing don't break a run; ones that need you do", () => {
  expect(shape([tool("run"), text(""), approval("allowOnce"), thinking(""), tool("run")])).toEqual([2]);
  expect(shape([tool("run"), approval(null)])).toEqual([1, "approval"]);
  expect(shape([tool("run"), approval("deny"), tool("run")])).toEqual([1, "approval", 1]);
});

test("the summary counts by kind, and a file once however often it's touched", () => {
  const steps: Step[] = [tool("read", "a"), tool("read", "a"), tool("read", "b"), tool("run", "x"), tool("run", "x"), tool("edit", "a"), tool("write", "a")];
  expect(summarize(steps)).toBe("Edited a file, ran 2 commands, read 2 files");
  expect(summarize([tool("search"), tool("search")])).toBe("Searched 2 times");
  expect(summarize([thinking("hm")])).toBeNull();
});

test("thinking cut off before it said anything leaves no line", () => {
  const at = (ms: number) => new Date(ms).toISOString();
  const empty = (endedAt: string | null) => ({ type: "thinking", id: "e", text: "", startedAt: at(0), endedAt }) as Item;
  expect(shape([empty(at(300))])).toEqual([]);
  expect(shape([empty(at(4000))])).toEqual([1]);
  expect(shape([empty(null)])).toEqual([1]);
});

import { expect, test } from "bun:test";
import type { ItemOf, Question } from "@shared/protocol";
import { answerLine, given, NO_PICK, rowQuestions, splitLabel, toAnswers, toggle } from "./questions";

const ask = (id: string, multiple = false): Question => ({
  id,
  header: id.toUpperCase(),
  question: `${id}?`,
  options: ["A", "B", "C"].map((label) => ({ label, description: "", preview: null })),
  multiple,
  secret: false,
});

test("one answer replaces the last; several toggle and keep the order offered", () => {
  expect(toggle(ask("q"), { labels: ["A"], other: "typed" }, "B")).toEqual({ labels: ["B"], other: null });
  const both = toggle(ask("q", true), { labels: ["C"], other: "typed" }, "A");
  expect(both).toEqual({ labels: ["A", "C"], other: "typed" });
  expect(toggle(ask("q", true), both, "C").labels).toEqual(["A"]);
});

test("what was typed counts as an answer, and blanks don't", () => {
  expect(given(undefined)).toEqual([]);
  expect(given({ ...NO_PICK, other: "  " })).toEqual([]);
  expect(toAnswers([ask("x"), ask("y")], { x: { labels: ["A"], other: " mine " } })).toEqual({ x: ["A", "mine"], y: [] });
});

test("the recommended mark comes off the label", () => {
  expect(splitLabel("A folder (Recommended)")).toEqual({ name: "A folder", recommended: true });
  expect(splitLabel("(Recommended)")).toEqual({ name: "(Recommended)", recommended: false });
});

test("a settled card is one line", () => {
  const item = (rest: Partial<ItemOf<"question">>): ItemOf<"question"> => ({
    type: "question", id: "i", questions: [ask("x"), ask("y")], state: "answered", answers: null, ...rest,
  });
  expect(answerLine(item({ answers: { x: ["A (Recommended)"], y: ["B", "C"] } }))).toEqual({ about: "X", given: "A · Y: B, C" });
  expect(answerLine(item({ state: "skipped" })).given).toBe("Skipped");
});

test("an Inbox row without readable questions falls back to Reply", () => {
  expect(rowQuestions({})).toBeNull();
  expect(rowQuestions({ itemId: "i", questions: "nope" })).toBeNull();
  expect(rowQuestions({ itemId: "i", questions: JSON.stringify([ask("x")]) })?.questions).toHaveLength(1);
});

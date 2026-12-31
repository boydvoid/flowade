// Run with `bun test src/lib`. What the board shows before the host has answered, and how filters are put together.
import { expect, test } from "bun:test";
import { NONE, type Board, type Card } from "@shared/board";
import { changed, sayChange, tagsFrom, toggled } from "./board-edits";

const tag = (id: string, typeId: string) => ({ id, typeId, name: id, color: "granite" as const, value: null });
const card = (id: string, ...tagIds: string[]): Card => ({ id, projectId: "p", key: id, title: id, body: "", tagIds, createdBy: "", updatedBy: "", createdAt: "", updatedAt: "" });
const board: Board = {
  projectId: "p",
  types: [{ id: "priority", kind: "one", name: "Priority" }, { id: "label", kind: "many", name: "Label" }],
  tags: [tag("high", "priority"), tag("low", "priority"), tag("host", "label"), tag("app", "label")],
  cards: [card("a", "high", "host"), card("b"), card("c")],
};
const ids = ({ cards }: Board) => cards.map(({ id }) => id).join("");

test("a card that is changed shows it at once", () => {
  expect(changed(board, { id: "a", give: ["low", "app"], take: ["host"] }).cards[0]!.tagIds).toEqual(["low", "app"]);
  expect(ids(changed(board, { id: "c", before: "a" }))).toBe("cab");
  expect(ids(changed(board, { id: "a", before: null }))).toBe("bca");
  expect(changed(board, { id: "gone", title: "x" })).toBe(board);
});

test("a filter holds the tags of one type, and goes away with its last one", () => {
  const one = toggled([], "priority", "high");
  const two = toggled(one, "priority", "low");
  expect(two).toEqual([{ typeId: "priority", not: false, tagIds: ["high", "low"] }]);
  expect(toggled(one, "priority", "high")).toEqual([]);
  // A new card gets what it must have to be seen.
  expect(tagsFrom([...one, { typeId: "label", not: true, tagIds: ["app"] }])).toEqual(["high"]);
  expect([tagsFrom(two), tagsFrom(toggled([], "label", NONE))]).toEqual([[], []]);
});

test("what happened to a card reads as a sentence", () => {
  const say = (of: "status" | "assignee" | "one" | "many", name: string | null, was: string | null = null) => sayChange({ kind: "tag", of, type: "Priority", name, was }, "Claude Code");
  expect([say("status", null), say("assignee", "Claude"), say("assignee", "You"), say("one", "High"), say("many", null, "Host")]).toEqual(["moved it to Backlog", "took it", "gave it to you", "set priority to High", "took off Host"]);
});

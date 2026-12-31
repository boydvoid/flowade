import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { matches, NONE, statusOf, threadOf, threadTagId, waitsFor, type Card } from "../../shared/board";
import type { Thread } from "../../shared/protocol";
import { Boards, prefixFor } from "./board";
import { External, type Caller } from "./external";
import { Notes } from "./notes";
import { Store } from "./store";

let dir: string;
let store: Store;
let boards: Boards;
let project: string;
let told: string[];

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "flowade-board-"));
  store = new Store(dir);
  told = [];
  boards = new Boards({ store, changed: (_, by) => told.push(by.split(":")[0]!) });
  project = store.createProject({ name: "FlowADE", color: "purple", folders: [dir] }).id;
});
afterEach(() => {
  store.close();
  rmSync(dir, { recursive: true, force: true });
});

const thread = (title: string, providerId = "claude", projectId = project): Thread =>
  store.insertThread({ id: Bun.randomUUIDv7(), projectId, title, providerId, model: null, mode: "canEdit", cwd: dir, branch: null, worktree: false, sessionId: null, status: "idle" } as unknown as Parameters<Store["insertThread"]>[0]);
const tag = (name: string) => boards.get(project).tags.find((one) => one.name === name)!.id;
const namesOn = (card: Card) => card.tagIds.map((id) => boards.get(project).tags.find((one) => one.id === id)?.name ?? "a thread");
const titles = () => boards.get(project).cards.map((card) => card.title);

describe("cards", () => {
  test("have a key of their project, which isn't used again", () => {
    expect(boards.create(project, { title: " One\n more " })).toMatchObject({ key: "FLO-1", title: "One more" });
    const two = boards.create(project, { title: "Two" });
    boards.delete(two.id);
    expect(boards.create(project, { title: "Three" }).key).toBe("FLO-3");
    expect(boards.undelete(two.id).key).toBe("FLO-2");
    const other = store.createProject({ name: "Flow", color: "green", folders: [join(dir, "other")] }).id;
    expect(boards.create(other, { title: "One" }).key).toBe("FLO2-1");
    expect([prefixFor("Éclair", () => false), prefixFor("東京", () => false), prefixFor("3D Kit", () => false)]).toEqual(["ECL", "CARD", "DKI"]);
  });

  test("have one tag of a type, and any number of labels", () => {
    const type = boards.get(project).types.find((one) => one.name === "Label")!;
    const [host, mobile] = ["Host", "Mobile"].map((name) => boards.createTag(project, { typeId: type.id, name }).id);
    const { id } = boards.create(project, { title: "One", tagIds: [tag("High"), tag("Low"), host!] });
    expect(namesOn(boards.update(id, { give: [tag("To do"), mobile!] }))).toEqual(["To do", "Low", "Host", "Mobile"]);
    expect(namesOn(boards.update(id, { give: [tag("Done")], take: [host!] }))).toEqual(["Done", "Low", "Mobile"]);
    expect(() => boards.createTag(project, { typeId: type.id, name: "host" })).toThrow("already");
    boards.deleteTag(mobile!);
    expect(namesOn(boards.find(id).card)).toEqual(["Done", "Low"]);
  });

  test("given to a thread are its agent's, and given to someone else no longer the thread's", () => {
    const { id: threadId } = thread("Pairing", "codex");
    const { id } = boards.create(project, { title: "One" });
    const card = boards.hand(id, threadId);
    expect([threadOf(card), ...namesOn(card)]).toEqual([threadId, "a thread", "In progress", "Codex"]);
    expect(namesOn(boards.update(id, { give: [tag("Codex")] }))).toContain("a thread");
    expect(namesOn(boards.update(id, { give: [tag("You")] }))).toEqual(["In progress", "You"]);
    boards.update(id, { give: [threadTagId(threadId)] });
    expect(namesOn(boards.update(id, { take: [tag("Codex")] }))).toEqual(["In progress"]);
  });

  test("are sent to the thread they have, and stay as they were when that fails", async () => {
    const { id: threadId } = thread("Pairing");
    const { id } = boards.create(project, { title: "One", tagIds: [tag("To do")] });
    const sent: string[] = [];
    const send = async (to: string, card: Card) => void sent.push(to, card.title);
    await expect(boards.start(id, send)).rejects.toThrow("no thread");
    boards.update(id, { give: [threadTagId(threadId)] });
    await expect(boards.start(id, () => Promise.reject(new Error("gone")))).rejects.toThrow("gone");
    expect(namesOn(boards.find(id).card)).toContain("To do");
    expect(namesOn(await boards.start(id, send))).toContain("In progress");
    expect(sent).toEqual([threadId, "One"]);
    await expect(boards.start(id, send)).rejects.toThrow("being worked on");
  });

  test("lose the tag of a thread that is deleted, and stay", () => {
    const { id: threadId } = thread("Pairing");
    const { id } = boards.create(project, { title: "One", tagIds: [threadTagId(threadId)] });
    store.deleteThread(threadId);
    expect(namesOn(boards.find(id).card)).toEqual(["Claude"]);
    const elsewhere = store.createProject({ name: "Other", color: "green", folders: [join(dir, "other")] }).id;
    expect(() => boards.update(id, { give: [threadTagId(thread("Away", "claude", elsewhere).id)] })).toThrow("isn't on this board");
  });

  test("stay where they are put", () => {
    const [one, two, three] = ["One", "Two", "Three"].map((title) => boards.create(project, { title, end: true }));
    boards.create(project, { title: "Mine" });
    expect(titles()).toEqual(["Mine", "One", "Two", "Three"]);
    boards.update(three!.id, { before: one!.id });
    boards.update(two!.id, { before: null });
    expect(titles()).toEqual(["Mine", "Three", "One", "Two"]);
    // Moving it is nothing that happened to it.
    expect(boards.history(three!.id)).toHaveLength(1);
  });

  test("remember what happened, with one line for one stretch of writing", () => {
    const { id } = boards.create(project, { title: "One" });
    boards.update(id, { body: "a" });
    boards.update(id, { body: "ab" });
    boards.update(id, { give: [tag("High")] }, "agent:Codex:t");
    boards.update(id, { give: [tag("Low")] });
    boards.update(id, { give: [tag("Low")] });
    expect(boards.history(id).map(({ change }) => change)).toEqual([
      { kind: "tag", of: "one", type: "Priority", name: "Low", was: "High" },
      { kind: "tag", of: "one", type: "Priority", name: "High", was: null },
      { kind: "text" },
      { kind: "made" },
    ]);
    expect(told).toEqual(["device", "device", "device", "agent", "device"]);
  });

  test("go with their project", () => {
    const { id } = boards.create(project, { title: "One", tagIds: [tag("High")] });
    store.deleteProject(project);
    expect(() => boards.find(id)).toThrow("no longer exists");
    for (const table of ["cards", "cards_tagged", "card_events", "card_tags", "card_tag_types", "boards"]) expect(store.db.query(`SELECT * FROM ${table}`).all()).toEqual([]);
  });
});

test("FlowADE's own tags only change color, and types every board has stay", () => {
  expect(boards.updateTag(tag("Done"), { color: "pine" }).color).toBe("pine");
  expect(() => boards.updateTag(tag("Done"), { name: "Finished" })).toThrow("only its color");
  expect(() => boards.deleteTag(tag("Done"))).toThrow("keeps");
  expect(() => boards.deleteType(boards.get(project).types.find((type) => type.name === "Priority")!.id)).toThrow("Every board");
  const sprint = boards.createType(project, { name: "Sprint" });
  const { id } = boards.create(project, { title: "One", tagIds: [boards.createTag(project, { typeId: sprint.id, name: "12" }).id] });
  boards.deleteType(sprint.id);
  expect(boards.find(id).card.tagIds).toEqual([]);
});

test("filters: tags of one type are either-or, and types all have to hold", () => {
  const [a, b, c] = [["High", "Bug"], ["Low", "Bug"], ["High"]].map((names, i) => boards.create(project, { title: `${i}`, tagIds: names.map(tag) }));
  const board = boards.get(project);
  const type = (name: string) => board.types.find((one) => one.name === name)!.id;
  const found = (...rules: [string, string[], boolean?][]) => [a!, b!, c!].filter((card) => matches(board, card, rules.map(([name, tagIds, not = false]) => ({ typeId: type(name), tagIds, not }))));
  expect(found(["Priority", [tag("High"), tag("Low")]], ["Type", [tag("Bug")]])).toEqual([a!, b!]);
  expect(found(["Priority", [tag("High")], true])).toEqual([b!]);
  expect(found(["Type", [NONE]])).toEqual([c!]);
  expect(statusOf(board, a!)).toBe("backlog");
});

test("a card waits for the ones its text names, until they are done", () => {
  const first = boards.create(project, { title: "First" });
  const { id } = boards.create(project, { title: "Second", body: "Then this.\n\n**Blocked by:** flo-1, FLO-9" });
  const waits = () => waitsFor(boards.get(project), boards.find(id).card).map((card) => card.key);
  expect(waits()).toEqual(["FLO-1"]);
  boards.update(first.id, { give: [tag("Done")] });
  expect(waits()).toEqual([]);
});

describe("agents", () => {
  let me: Thread;
  let shown: string[];
  let ext: External;
  let caller: Caller;
  const notes = () => new Notes({ store, changed: () => {}, update: () => {}, artifact: () => {} });
  beforeEach(() => {
    me = thread("Pairing on iPhone", "codex");
    shown = [];
    caller = { client: "Codex", threadId: me.id, proven: true };
    ext = new External({ store, boards, notes: notes(), askInThread: () => null, liveThreads: () => [{ thread: me, running: true }], showCard: (_, card) => shown.push(card.key) });
  });
  const use = async (name: string, args: Record<string, unknown> = {}, by = caller) => {
    const { text, isError } = await ext.call(name, args, by);
    return isError ? text : JSON.parse(text);
  };

  test("make cards that are theirs, and move them along", async () => {
    expect(await use("create_card", { title: "Show the code", tags: ["High", "type: feature"] })).toMatchObject({ id: "FLO-1", status: "To do", assignee: "Codex", thread: "Pairing on iPhone", tags: ["Priority: High", "Type: Feature"] });
    expect(await use("create_card", { title: "Later", status: "Backlog" })).toMatchObject({ status: "Backlog", assignee: "No one", thread: null });
    expect(shown).toEqual(["FLO-1", "FLO-2"]);
    expect(await use("edit_card", { id: "flo-1", status: "Done", remove_tags: ["High"] })).toMatchObject({ status: "Done", tags: ["Type: Feature"] });
    expect(await use("read_card", { id: "#FLO-1" })).toMatchObject({ made_by: "Codex", history: [expect.stringContaining("took off Priority: High"), expect.stringContaining("Codex set Status: Done"), expect.stringContaining("made the card")] });
  });

  test("take a card nobody has when they begin it, and leave one that someone has", async () => {
    boards.create(project, { title: "Free" });
    boards.create(project, { title: "Taken", tagIds: [tag("You")] });
    expect(await use("edit_card", { id: "FLO-1", status: "In progress" })).toMatchObject({ assignee: "Codex", thread: "Pairing on iPhone" });
    expect(await use("edit_card", { id: "FLO-2", status: "In progress" })).toMatchObject({ assignee: "You", thread: null });
    expect(await use("edit_card", { id: "FLO-1", assignee: "no one", status: "Backlog" })).toMatchObject({ assignee: "No one", thread: null, status: "Backlog" });
  });

  test("find cards by tags, without what is done", async () => {
    const add = (title: string, ...names: string[]) => boards.create(project, { title, tagIds: names.map(tag), end: true });
    add("A", "High", "To do");
    add("B", "Low");
    add("C", "High", "Done");
    const ids = async (args = {}) => (await use("list_cards", args)).cards.map((card: { title: string }) => card.title).join("");
    expect(await ids()).toBe("AB");
    expect((await use("list_cards")).note).toContain("1 done");
    expect(await ids({ tags: ["High"] })).toBe("A");
    expect(await ids({ tags: ["High", "Done"] })).toBe("C");
    expect(await ids({ tags: ["Backlog", "Status: To do"] })).toBe("AB");
    expect(await ids({ without_tags: ["High", "Done"] })).toBe("B");
    expect(await ids({ query: "c" })).toBe("C");
    expect(await use("list_cards", { tags: ["Nope"] })).toContain("no tag called Nope");
  });

  test("are asked which tag, when two types have it", async () => {
    await use("create_card_tag", { name: "Low" });
    expect(await use("list_cards", { tags: ["Low"] })).toContain("“Priority: Low” or “Label: Low”");
    expect((await use("list_cards", { tags: ["Label: Low"] })).cards).toEqual([]);
  });

  test("outside FlowADE say which project, and have no thread to give it to", async () => {
    const outside: Caller = { client: "claude-code", threadId: null };
    expect(await use("create_card", { title: "x" }, outside)).toContain("project_id");
    expect(await use("create_card", { title: "x", project_id: project }, outside)).toMatchObject({ assignee: "No one", status: "To do" });
    expect(await use("edit_card", { id: "FLO-1", assignee: "me" }, outside)).toMatchObject({ assignee: "Claude", thread: null });
    expect(shown).toEqual([]);
  });

  test("only read the board when they may not write", async () => {
    ext.setSettings({ write: false });
    expect(await use("create_card", { title: "x" })).toContain("Settings → External access");
    expect(await use("list_cards")).toMatchObject({ cards: [] });
  });
});

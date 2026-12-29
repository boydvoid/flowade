import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describeTool, questionItem, questionResult } from "./adapters/claude";
import { userInputItem, userInputResponse } from "./adapters/codex";
import { settled, SKIPPED, type QuestionItem } from "./adapters/questions";
import type { AdapterEvent, QuestionReply } from "./adapters/types";
import { Inbox } from "./inbox";
import { Store } from "./store";
import { Engine, handoffPreamble } from "./threads";

const input = {
  questions: [
    {
      question: "Where should sync keep its files?",
      header: "Sync storage",
      multiSelect: false,
      options: [
        { label: "A folder you pick", description: "Works with Dropbox", preview: "~/Sync" },
        { label: "S3", description: "More setup" },
      ],
    },
    { question: "Which devices?", header: "Devices", multiSelect: true, options: [{ label: "Mac", description: "" }, { label: "PC", description: "" }] },
  ],
};
const [first, second] = input.questions.map((q) => q.question) as [string, string];

describe("Claude", () => {
  test("a call becomes a question item, and one with nothing to show doesn't", () => {
    const item = questionItem("q1", input)!;
    expect(item).toMatchObject({ type: "question", state: "waiting", answers: null });
    expect(item.questions.map((q) => [q.id, q.multiple, q.options.length])).toEqual([[first, false, 2], [second, true, 2]]);
    expect(item.questions[0]!.options.map((o) => o.preview)).toEqual(["~/Sync", null]);
    expect(questionItem("q1", {})).toBeNull();
    expect(questionItem("q1", { questions: [{}] })).toBeNull();
  });

  test("answers go back by question, several joined; a message or a skip goes back as words", () => {
    expect(questionResult(input, { answers: { [first]: ["S3"], [second]: ["Mac", "my phone"] } })).toEqual({
      behavior: "allow",
      updatedInput: { ...input, answers: { [first]: "S3", [second]: "Mac, my phone" } },
    });
    expect(questionResult(input, { text: "Neither" })).toMatchObject({ behavior: "deny", message: expect.stringContaining("Neither") });
    expect(questionResult(input, "skip")).toEqual({ behavior: "deny", message: SKIPPED });
  });

  test("in a session's history it reads as what was asked", () => {
    expect(describeTool("AskUserQuestion", input, "/")).toEqual({ kind: "other", title: "Asked", target: first });
  });
});

describe("Codex", () => {
  const item = userInputItem("q1", {
    threadId: "t",
    turnId: "u",
    itemId: "i",
    questions: [
      { id: "drink", header: "Drink", question: "Tea or coffee?", isOther: true, isSecret: false, options: [{ label: "Tea", description: "" }] },
      { id: "key", header: "Key", question: "The API key?", isOther: true, isSecret: true, options: null },
    ],
  });

  test("answers go back by id, and every question gets a message or a skip", () => {
    expect(item.questions[1]).toMatchObject({ options: [], secret: true });
    expect(userInputResponse(item, { answers: { drink: ["Tea"], key: ["abc"] } })).toEqual({
      answers: { drink: { answers: ["Tea"] }, key: { answers: ["abc"] } },
    });
    expect(userInputResponse(item, { text: "Water" }).answers.drink).toEqual({ answers: ["Water"] });
    expect(userInputResponse(item, "skip").answers.key).toEqual({ answers: [SKIPPED] });
  });

  test("a secret answer is never kept", () => {
    expect(JSON.stringify(settled(item, { answers: { drink: ["Tea"], key: ["abc"] } }))).not.toContain("abc");
  });
});

describe("threads", () => {
  let dir: string;
  let store: Store;
  let emit: (event: AdapterEvent) => void;
  let answered: [string, QuestionReply][];
  let sent: string[];
  let engine: Engine;
  const item = questionItem("q1", input)!;

  beforeEach(async () => {
    dir = mkdtempSync(join(tmpdir(), "flowade-test-"));
    store = new Store(dir);
    answered = [];
    sent = [];
    engine = make();
  });
  afterEach(() => {
    store.close();
    rmSync(dir, { recursive: true, force: true });
  });

  const make = () =>
    new Engine({
      store,
      inbox: new Inbox(store, () => {}),
      adapters: {
        claude: {
          models: async () => [],
          start: (options) => {
            emit = options.emit;
            return {
              send: (text) => void sent.push(text),
              respond: () => {},
              // As the real ones do: settle the item, then hand the reply to the CLI.
              answer: (id, reply) => {
                answered.push([id, reply]);
                emit({ type: "item", item: settled(item, reply) });
              },
              compact() {},
              interrupt: async () => {},
              setMode: async () => {},
              setModel: async () => {},
              setEffort: async () => {},
              close: () => {},
            };
          },
        },
      },
      provider: async () => ({
        id: "claude", name: "Claude Code", mark: "Cl", adapter: "claude", state: "connected", version: "1",
        path: "/bin/claude", plan: null, detail: "", canSignIn: true, helpUrl: null,
      }),
      env: async () => ({}),
      notify: () => {},
    });

  const asking = async () => {
    const { id } = await engine.create({
      projectId: store.openFolder(dir).id, prompt: "Go", providerId: "claude", model: null, mode: "canEdit", branch: { kind: "current" },
    });
    emit({ type: "turnStarted" });
    emit({ type: "item", item });
    return id;
  };
  const row = (id: string) => store.inboxItem(`thread:${id}:waiting`)!;
  const kept = (id: string) => store.items(id).find((i) => i.id === "q1") as QuestionItem;

  test("a question stops the thread and reaches the Inbox with its choices, and answering goes on", async () => {
    const id = await asking();
    expect(store.thread(id)).toMatchObject({ status: "needsYou", attention: { kind: "choice", itemId: "q1", text: first } });
    expect(row(id)).toMatchObject({ kind: "question", detail: "Asks 2 questions", resolvedAt: null });
    expect(JSON.parse(row(id).data.questions!)).toHaveLength(2);

    expect(() => engine.answer(id, "q1", { [first]: ["S3"] })).toThrow("Every question needs an answer");
    engine.answer(id, "q1", { [first]: ["S3"], [second]: ["Mac"] });
    expect(kept(id)).toMatchObject({ state: "answered", answers: { [first]: ["S3"], [second]: ["Mac"] } });
    expect(store.thread(id)).toMatchObject({ status: "running", attention: null });
    expect(row(id).resolvedAt).not.toBeNull();
    expect(() => engine.answer(id, "q1", null)).toThrow("no longer waiting");
    expect(handoffPreamble(store.items(id), "Claude")).toContain(`Claude: ${first}\n\nMe: S3`);
  });

  test("a message while it waits is the answer, not a second message", async () => {
    const id = await asking();
    await engine.send(id, "Neither, use git");
    expect(answered).toEqual([["q1", { text: "Neither, use git" }]]);
    expect(sent).toEqual(["Go"]);
    expect(kept(id).state).toBe("replied");
    expect(store.items(id).some((i) => i.type === "user" && i.text === "Neither, use git")).toBe(true);
  });

  test("skipping, and a restart, both leave it skipped", async () => {
    const id = await asking();
    engine.answer(id, "q1", null);
    expect(answered).toEqual([["q1", "skip"]]);
    const other = await asking();
    make().recover();
    expect(kept(other).state).toBe("skipped");
    expect(store.thread(other)!.attention?.kind).toBe("problem");
  });
});

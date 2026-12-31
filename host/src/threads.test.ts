import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { methods } from "../../shared/protocol";
import type { Attachment, Provider, ThreadEvent } from "../../shared/protocol";
import { contextOf, describeTool, problemFor, summaryIn, toolDiff } from "./adapters/claude";
import { fromStrings, fromUnified, tail } from "./adapters/diff";
import type { Adapter, AdapterEvent, QuestionReply, StartOptions } from "./adapters/types";
import { Inbox } from "./inbox";
import { PERSONAL_PROJECT, Store } from "./store";
import { nameIn } from "./naming";
import { COMPACTED, Engine, endingQuestion, freshItems, handoffPreamble, titleFrom, uncommittedFiles } from "./threads";

const provider = (id: string, adapter: Provider["adapter"], state: Provider["state"] = "connected"): Provider => ({
  id,
  name: id === "claude" ? "Claude Code" : "Codex",
  mark: "Cl",
  adapter,
  state,
  version: "1",
  path: `/bin/${id}`,
  plan: null,
  detail: "",
  canSignIn: true,
  helpUrl: null,
});

/** An adapter the test drives by hand. */
function fakeAdapter() {
  const sessions: {
    options: StartOptions;
    sent: string[];
    images: Attachment[][];
    responses: [string, string][];
    answered: [string, QuestionReply][];
    closed: boolean;
    efforts: (string | null)[];
    compacted: (string | null)[];
  }[] = [];
  const adapter: Adapter = {
    models: async () => [],
    start(options) {
      const session = {
        options,
        sent: [] as string[],
        images: [] as Attachment[][],
        responses: [] as [string, string][],
        answered: [] as [string, QuestionReply][],
        closed: false,
        efforts: [] as (string | null)[],
        compacted: [] as (string | null)[],
      };
      sessions.push(session);
      return {
        send: (text, images = []) => {
          session.sent.push(text);
          session.images.push(images);
        },
        respond: (id, decision) => session.responses.push([id, decision]),
        answer: (id, reply) => session.answered.push([id, reply]),
        compact: (keep) => void session.compacted.push(keep),
        interrupt: async () => {},
        setMode: async () => {},
        setModel: async () => {},
        setEffort: async (effort) => void session.efforts.push(effort),
        close: () => (session.closed = true),
      };
    },
  };
  const emit = (event: AdapterEvent, index = sessions.length - 1) => sessions[index]!.options.emit(event);
  return { adapter, sessions, emit };
}

let dir: string;
let store: Store;
let events: { threadId: string; event: ThreadEvent }[];

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "flowade-test-"));
  store = new Store(dir);
  events = [];
});
afterEach(() => {
  store.close();
  rmSync(dir, { recursive: true, force: true });
});

function engineWith(fake: ReturnType<typeof fakeAdapter>) {
  const providers = [provider("claude", "claude"), provider("codex", "codex")];
  return new Engine({
    store,
    adapters: { claude: fake.adapter, codex: fake.adapter },
    provider: async (id) => providers.find((p) => p.id === id) ?? null,
    env: async () => ({}),
    notify: (threadId, event) => events.push({ threadId, event }),
  });
}

async function newThread(engine: Engine, prompt = "Fix the build\nIt fails on CI") {
  const project = store.openFolder(dir);
  return engine.create({
    projectId: project.id,
    prompt,
    providerId: "claude",
    model: null,
    mode: "askEdits",
    branch: { kind: "current" },
  });
}

describe("threads", () => {
  test("a new thread sends its prompt and is titled from the first line", async () => {
    const fake = fakeAdapter();
    const engine = engineWith(fake);
    const thread = await newThread(engine);
    expect(thread.title).toBe("Fix the build");
    expect(fake.sessions[0]!.sent).toEqual(["Fix the build\nIt fails on CI"]);
    expect(fake.sessions[0]!.options.cwd).toBe(dir);
    expect(store.items(thread.id)[0]).toMatchObject({ type: "user", text: "Fix the build\nIt fails on CI" });
  });

  test("a command says which design files it is on, and then which it changed", async () => {
    const fake = fakeAdapter();
    const engine = engineWith(fake);
    const thread = await newThread(engine);
    mkdirSync(join(dir, "design", "components"), { recursive: true });
    const command = (status: "running" | "done") =>
      fake.emit({ type: "item", item: { type: "tool", id: "c", kind: "run", title: "Ran", target: "cat > design/components/A.html; sh more.sh", status, diff: null, output: null } });
    const files = () => store.items(thread.id).findLast((item) => item.type === "tool")?.files?.map((file) => file.slice(dir.length + 1));
    command("running");
    expect(files()).toEqual(["design/components/A.html"]);
    await Bun.sleep(5);
    writeFileSync(join(dir, "design/components/A.html"), "a");
    await Bun.sleep(5);
    writeFileSync(join(dir, "design/components/B.html"), "b");
    command("done");
    expect(files()).toEqual(["design/components/A.html", "design/components/B.html"]);
  });

  test("a chat about a design keeps its pin, and resolving it isn't activity", async () => {
    const engine = engineWith(fakeAdapter());
    const pin = {
      canvasId: "c",
      elements: [{ frameId: "pages/A.html", name: "Row", anchor: { path: "main:0", tag: "main", classes: [], text: "" }, box: { x: 1, y: 2, width: 3, height: 4 } }],
      resolvedAt: null,
    };
    const made = await engine.create({
      projectId: store.openFolder(dir).id, prompt: "Tighter", providerId: "claude", model: null, mode: "canEdit", branch: { kind: "current" }, pin,
    });
    expect(made.pin).toEqual(pin);
    const resolved = await engine.update(made.id, { pinResolved: true });
    expect(resolved.pin!.resolvedAt).not.toBeNull();
    expect(resolved.updatedAt).toBe(store.thread(made.id)!.updatedAt);
    expect((await engine.update(made.id, { pinResolved: false })).pin).toEqual(pin);
    expect((await newThread(engine)).pin).toBeNull();
  });

  test("a finished thread keeps its place, and a message brings it back", async () => {
    const fake = fakeAdapter();
    const engine = engineWith(fake);
    const made = await newThread(engine);
    fake.emit({ type: "turnStarted" });
    // Not while it works.
    await expect(engine.update(made.id, { finished: true })).rejects.toThrow();
    fake.emit({ type: "item", item: { type: "text", id: "t1", text: "Done. Shall I commit?" } });
    fake.emit({ type: "turnEnded" });
    const before = store.thread(made.id)!;
    expect(before.status).toBe("needsYou");
    const finished = await engine.update(made.id, { finished: true });
    expect(finished).toMatchObject({ status: "done", attention: null, updatedAt: before.updatedAt });
    expect(finished.finishedAt).not.toBeNull();
    expect((await engine.update(made.id, { finished: false })).finishedAt).toBeNull();

    await engine.update(made.id, { finished: true });
    await engine.send(made.id, "One more thing");
    expect(store.thread(made.id)!.finishedAt).toBeNull();
  });

  test("comments on a design hold replies, and go away when resolved or deleted", () => {
    const pin = { canvasId: "c", elements: [{ frameId: "pages/A.html", name: "A", anchor: null, box: { x: 0, y: 0, width: 9, height: 9 } }], resolvedAt: null };
    const { id } = store.addComment(pin, "Too tight");
    store.addComment({ ...pin, canvasId: "other" }, "Elsewhere");
    expect(store.replyToComment(id, "Agreed").messages.map((m) => m.text)).toEqual(["Too tight", "Agreed"]);
    expect(store.comments("c").map((c) => c.id)).toEqual([id]);
    store.resolveComment(id, true);
    expect(store.comments("c")).toEqual([]);
    expect(store.resolveComment(id, false).messages).toHaveLength(2);
    store.deleteComment(id);
    expect(store.comments("c")).toEqual([]);
    expect(() => store.replyToComment(id, "x")).toThrow(/doesn't exist/);
  });

  test("status follows the turn, approvals and problems", async () => {
    const fake = fakeAdapter();
    const engine = engineWith(fake);
    const { id } = await newThread(engine);
    const status = () => store.thread(id)!.status;

    fake.emit({ type: "turnStarted" });
    expect(status()).toBe("running");
    const approval = {
      type: "approval" as const,
      id: "approval:1",
      kind: "command" as const,
      title: "Claude wants to run a command",
      command: "ls",
      cwd: dir,
      diff: null,
      detail: null,
      decision: null,
    };
    fake.emit({ type: "item", item: approval });
    expect(status()).toBe("needsYou");
    engine.respond(id, "approval:1", "allowOnce");
    expect(fake.sessions[0]!.responses).toEqual([["approval:1", "allowOnce"]]);
    fake.emit({ type: "item", item: { ...approval, decision: "allowOnce" } });
    expect(status()).toBe("running");
    fake.emit({ type: "turnEnded" });
    expect(status()).toBe("done");

    fake.emit({ type: "turnStarted" });
    fake.emit({ type: "problem", kind: "usageLimit", title: "Limit", detail: "", resetsAt: null });
    fake.emit({ type: "turnEnded" });
    expect(status()).toBe("needsYou");
    expect(store.items(id).at(-1)).toMatchObject({ type: "notice", kind: "usageLimit" });
  });

  test("the time a thread worked and waited is kept, and ended after a restart", async () => {
    const fake = fakeAdapter();
    const engine = engineWith(fake);
    const { id, projectId } = await newThread(engine);
    const long = new Date(0).toISOString();
    const runs = () => engine.runs(projectId, long).runs.map(({ kind, endedAt }) => [kind, endedAt !== null]);
    const approval = { type: "approval" as const, id: "a1", kind: "command" as const, title: "", command: "ls", cwd: dir, diff: null, detail: null, decision: null };

    fake.emit({ type: "turnStarted" });
    expect(runs()).toEqual([["run", false]]);
    fake.emit({ type: "item", item: { type: "tool", id: "t1", kind: "edit", title: "Edited", target: "host/src/pair.ts", status: "done", diff: null, output: null } });
    expect(engine.runs(projectId, long).doing).toEqual({ [id]: "Edited pair.ts" });
    fake.emit({ type: "item", item: approval });
    fake.emit({ type: "item", item: { ...approval, decision: "allowOnce" } });
    expect(runs()).toEqual([["run", true], ["wait", true], ["run", false]]);

    // The host stopped here. The work ended then, and it has waited since.
    engineWith(fakeAdapter()).recover();
    expect(runs()).toEqual([["run", true], ["wait", true], ["run", true], ["wait", false]]);
    // Ones that ended before are left out, and deleting the thread forgets them.
    expect(store.runs(projectId, new Date(Date.now() + 60_000).toISOString())).toHaveLength(1);
    store.deleteThread(id);
    expect(store.runs(projectId, long)).toEqual([]);
  });

  test("streamed text is shown while it arrives and kept once it finishes", async () => {
    const fake = fakeAdapter();
    const engine = engineWith(fake);
    const { id } = await newThread(engine);
    fake.emit({ type: "item", item: { type: "text", id: "t1", text: "" } });
    fake.emit({ type: "delta", id: "t1", text: "Hello " });
    fake.emit({ type: "delta", id: "t1", text: "there" });
    expect(engine.get(id).items.at(-1)).toMatchObject({ text: "Hello there" });
    fake.emit({ type: "item", item: { type: "text", id: "t1", text: "Hello there." } });
    expect(store.items(id).at(-1)).toMatchObject({ text: "Hello there." });
    expect(events.some((e) => e.event.type === "delta")).toBe(true);
  });

  test("the provider session id is kept, and a later message resumes it", async () => {
    const fake = fakeAdapter();
    const engine = engineWith(fake);
    const { id } = await newThread(engine);
    fake.emit({ type: "session", sessionId: "sess-1" });
    fake.emit({ type: "exit", code: 0 });
    await engine.send(id, "And the tests");
    expect(fake.sessions).toHaveLength(2);
    expect(fake.sessions[1]!.options.resume).toBe("sess-1");
  });

  test("effort set with a message holds for the thread and goes to the live session", async () => {
    const fake = fakeAdapter();
    const engine = engineWith(fake);
    const { id } = await newThread(engine);
    expect(fake.sessions[0]!.options.effort).toBeNull();
    const before = store.thread(id)!.updatedAt;
    await engine.send(id, "Think hard", undefined, [], "max");
    expect(store.thread(id)!.effort).toBe("max");
    expect(fake.sessions[0]!.efforts).toEqual(["max"]);
    // Leaving it out keeps the thread's effort.
    await engine.send(id, "And again");
    expect(fake.sessions[0]!.efforts).toEqual(["max"]);
    // A new session starts at the thread's effort.
    fake.emit({ type: "exit", code: 0 });
    await engine.send(id, "After a restart");
    expect(fake.sessions[1]!.options.effort).toBe("max");
    // Changing only the effort isn't activity.
    await engine.update(id, { effort: null });
    expect(store.thread(id)!.effort).toBeNull();
    expect(store.thread(id)!.updatedAt >= before).toBe(true);
    expect(fake.sessions[1]!.efforts).toEqual([null]);
  });

  test("switching provider hands the conversation to the new one", async () => {
    const fake = fakeAdapter();
    const engine = engineWith(fake);
    const { id } = await newThread(engine);
    fake.emit({ type: "turnStarted" });
    fake.emit({ type: "item", item: { type: "text", id: "t1", text: "I looked at the build." } });
    fake.emit({ type: "turnEnded" });
    const thread = await engine.update(id, { providerId: "codex" });
    expect(thread).toMatchObject({ providerId: "codex", sessionId: null });
    expect(fake.sessions[0]!.closed).toBe(true);
    await engine.send(id, "Keep going");
    const sent = fake.sessions[1]!.sent[0]!;
    expect(sent).toContain("Claude Code: I looked at the build.");
    expect(sent.endsWith("Keep going")).toBe(true);
    // Only the first message after the switch carries the conversation.
    await engine.send(id, "Thanks");
    expect(fake.sessions[1]!.sent[1]).toBe("Thanks");
  });

  /** One turn of whichever agent has the thread. */
  const turnOf = (fake: ReturnType<typeof fakeAdapter>, sessionId: string, text: string) => {
    fake.emit({ type: "turnStarted" });
    fake.emit({ type: "session", sessionId });
    fake.emit({ type: "item", item: { type: "text", id: `t:${text}`, text } });
    fake.emit({ type: "turnEnded" });
  };
  const handoffs = (id: string) => store.items(id).flatMap((item) => (item.type === "notice" && item.kind === "handoff" ? [item.title] : []));

  test("an agent that gets the thread back resumes its session and hears only what it missed", async () => {
    const fake = fakeAdapter();
    const engine = engineWith(fake);
    const { id } = await newThread(engine);
    turnOf(fake, "claude-1", "Claude fixed the build.");
    await engine.update(id, { providerId: "codex", model: "gpt" });
    await engine.send(id, "Review it");
    turnOf(fake, "codex-1", "Codex found a typo.");
    // Both sessions are the thread's, so Import offers neither.
    expect([...store.sessionIds()].toSorted()).toEqual(["claude-1", "codex-1"]);

    expect(await engine.update(id, { providerId: "claude" })).toMatchObject({ sessionId: "claude-1" });
    await engine.send(id, "Fix the typo");
    expect(fake.sessions[2]!.options.resume).toBe("claude-1");
    const back = fake.sessions[2]!.sent[0]!;
    expect(back).toContain("Me: Review it");
    expect(back).toContain("Codex: Codex found a typo.");
    expect(back).not.toContain("Claude fixed the build.");
    expect(back.endsWith("Fix the typo")).toBe(true);
    turnOf(fake, "claude-1", "Claude fixed the typo.");

    expect(await engine.update(id, { providerId: "codex" })).toMatchObject({ sessionId: "codex-1", model: "gpt" });
    await engine.send(id, "Look again");
    const again = fake.sessions[3]!.sent[0]!;
    expect(again).toContain("Claude Code: Claude fixed the typo.");
    expect(again).not.toContain("Codex found a typo.");
    expect(again).not.toContain("Claude fixed the build.");
    expect(handoffs(id)).toEqual(["Handed to Codex", "Handed to Claude Code", "Handed to Codex"]);
  });

  test("a third agent is told who said what", async () => {
    const fake = fakeAdapter();
    const engine = engineWith(fake);
    const { id } = await newThread(engine);
    turnOf(fake, "claude-1", "First.");
    await engine.update(id, { providerId: "codex" });
    await engine.send(id, "Go on");
    turnOf(fake, "codex-1", "Second.");
    const told = handoffPreamble(store.items(id), "another agent");
    expect(told).toContain("Claude Code and Codex, other coding agents,");
    expect(told).toContain("Claude Code: First.");
    expect(told).toContain("Codex: Second.");
  });

  test("choosing another agent and going back before writing changes nothing", async () => {
    const fake = fakeAdapter();
    const engine = engineWith(fake);
    const { id } = await newThread(engine);
    turnOf(fake, "claude-1", "Done.");
    await engine.update(id, { providerId: "codex" });
    await engine.update(id, { providerId: "claude" });
    await engine.send(id, "Go on");
    expect(fake.sessions[1]).toMatchObject({ sent: ["Go on"], options: { resume: "claude-1" } });
    expect(handoffs(id)).toEqual([]);
  });

  test("a job for another agent waits until the one at work is done", async () => {
    const fake = fakeAdapter();
    const engine = engineWith(fake);
    const { id } = await newThread(engine);
    fake.emit({ type: "turnStarted" });
    fake.emit({ type: "session", sessionId: "claude-1" });
    expect(await engine.update(id, { providerId: "codex", model: "gpt" })).toMatchObject({ providerId: "claude", next: { providerId: "codex", name: "Codex" } });
    await engine.send(id, "Now review it");
    await engine.send(id, "And the tests");
    expect(fake.sessions).toHaveLength(1);
    expect(fake.sessions[0]).toMatchObject({ closed: false, sent: ["Fix the build\nIt fails on CI"] });
    expect(store.items(id).findLast((item) => item.type === "user")).toMatchObject({ to: "Codex" });
    // They are for Codex, so they can't go to Claude after all.
    await expect(engine.update(id, { providerId: "claude" })).rejects.toThrow("waiting for Codex");

    fake.emit({ type: "item", item: { type: "text", id: "t1", text: "The build works." } });
    fake.emit({ type: "turnEnded" });
    await Bun.sleep(20);
    expect(store.thread(id)).toMatchObject({ providerId: "codex", model: "gpt", next: null });
    expect(fake.sessions[0]!.closed).toBe(true);
    const [first, second] = fake.sessions[1]!.sent;
    expect(first).toContain("Claude Code: The build works.");
    expect(first!.split("Now review it")).toHaveLength(2);
    expect(first!.endsWith("Now review it")).toBe(true);
    expect(second).toBe("And the tests");
    turnOf(fake, "codex-1", "Looks good.");

    // Claude never got what was written for Codex while it worked.
    await engine.update(id, { providerId: "claude" });
    await engine.send(id, "Ship it");
    const back = fake.sessions[2]!.sent[0]!;
    expect(back).toContain("Me: Now review it");
    expect(back).toContain("Codex: Looks good.");
    expect(back).not.toContain("The build works.");
  });

  test("Stop ends the turn and drops what waited for the next agent, which has the thread then", async () => {
    const fake = fakeAdapter();
    const engine = engineWith(fake);
    const { id } = await newThread(engine);
    fake.emit({ type: "turnStarted" });
    await engine.update(id, { providerId: "codex" });
    await engine.send(id, "Now review it");
    await engine.stop(id);
    fake.emit({ type: "turnEnded" });
    await Bun.sleep(20);
    expect(fake.sessions).toHaveLength(1);
    expect(store.thread(id)).toMatchObject({ providerId: "codex", next: null, status: "done" });
  });

  test("the next agent takes over when the one at work crashes, or FlowADE closed on it", async () => {
    const fake = fakeAdapter();
    const engine = engineWith(fake);
    const { id } = await newThread(engine);
    fake.emit({ type: "turnStarted" });
    await engine.update(id, { providerId: "codex" });
    await engine.send(id, "Now review it");
    fake.emit({ type: "exit", code: 1 });
    await Bun.sleep(20);
    expect(fake.sessions[1]!.sent[0]).toEndWith("Now review it");

    fake.emit({ type: "turnStarted" });
    await engine.update(id, { providerId: "claude" });
    const restarted = engineWith(fakeAdapter());
    restarted.recover();
    expect(store.thread(id)).toMatchObject({ providerId: "claude", next: null, status: "needsYou" });
  });

  test("an agent's last turn isn't taken for work done elsewhere when it gets the thread back", async () => {
    const fake = fakeAdapter();
    const engine = engineWith(fake);
    fake.adapter.history = async (_, __, session) =>
      session.id === "claude-1" ? [{ type: "user", id: "disk:1", text: "Fix the build\nIt fails on CI", at: "" }, { type: "text", id: "disk:2", text: "Done." }] : [];
    const { id } = await newThread(engine);
    turnOf(fake, "claude-1", "Done.");
    await engine.update(id, { providerId: "codex" });
    await engine.send(id, "Review it");
    turnOf(fake, "codex-1", "Fine.");
    await engine.update(id, { providerId: "claude" });
    await engine.send(id, "Go on");
    expect(store.items(id).flatMap((item) => (item.type === "text" ? [item.text] : []))).toEqual(["Done.", "Fine."]);
    expect(store.items(id).some((item) => item.type === "notice" && item.kind === "continued")).toBe(false);
  });

  test("what was sent along from a design keeps its names on the message", async () => {
    const fake = fakeAdapter();
    const engine = engineWith(fake);
    const project = store.openFolder(dir);
    const thread = await engine.create({
      projectId: project.id,
      prompt: "Make it calmer",
      providerId: "claude",
      model: null,
      mode: "askEdits",
      branch: { kind: "current" },
      about: ["h1", "Button"],
    });
    await engine.send(thread.id, "And this", undefined, undefined, undefined, ["Card"]);
    await engine.send(thread.id, "Thanks");
    const said = store.items(thread.id).filter((i) => i.type === "user");
    expect(said.map((i) => (i.type === "user" ? i.about : null))).toEqual([["h1", "Button"], ["Card"], undefined]);
  });

  test("images go to the session and stay on the message; an image alone is a message", async () => {
    const fake = fakeAdapter();
    const engine = engineWith(fake);
    const image: Attachment = { id: "a1", path: join(dir, "a1.png"), mime: "image/png", width: 10, height: 10 };
    const project = store.openFolder(dir);
    const thread = await engine.create({
      projectId: project.id,
      prompt: "",
      providerId: "claude",
      model: null,
      mode: "askEdits",
      branch: { kind: "current" },
      images: [image],
    });
    expect(thread.title).toBe("1 image");
    expect(fake.sessions[0]!.images[0]).toEqual([image]);
    expect(store.items(thread.id).find((i) => i.type === "user")).toMatchObject({ text: "", images: [image] });
    await expect(engine.send(thread.id, "  ")).rejects.toThrow("text or an attachment");
  });

  test("a video goes to the session as its stills, and stays whole on the message", async () => {
    const fake = fakeAdapter();
    const engine = engineWith(fake);
    const clip: Attachment = { id: "v1", path: join(dir, "v1.mp4"), mime: "video/mp4", width: 10, height: 10, video: { name: "Clip.mp4", seconds: 3, stills: [{ path: join(dir, "s1.jpg"), mime: "image/jpeg", at: 0 }] } };
    const thread = await engine.create({ projectId: store.openFolder(dir).id, prompt: "", providerId: "claude", model: null, mode: "askEdits", branch: { kind: "current" }, images: [clip] });
    expect(thread.title).toBe("1 video");
    expect(fake.sessions[0]!.images[0]!.map((one) => one.path)).toEqual([join(dir, "s1.jpg")]);
    expect(store.items(thread.id).find((i) => i.type === "user")).toMatchObject({ text: "", images: [clip] });
  });

  test("thinking streams into its item, and a turn that ends mid-thought closes it", async () => {
    const fake = fakeAdapter();
    const engine = engineWith(fake);
    const { id } = await newThread(engine);
    fake.emit({ type: "turnStarted" });
    fake.emit({ type: "item", item: { type: "thinking", id: "th1", text: "", startedAt: "2026-01-01T00:00:00.000Z", endedAt: null } });
    fake.emit({ type: "delta", id: "th1", text: "Reading the " });
    fake.emit({ type: "delta", id: "th1", text: "parser." });
    expect(events.filter((e) => e.event.type === "delta")).toHaveLength(2);
    fake.emit({ type: "turnEnded" });
    const thought = store.items(id).find((i) => i.type === "thinking");
    expect(thought).toMatchObject({ text: "Reading the parser.", startedAt: "2026-01-01T00:00:00.000Z" });
    expect(thought && thought.type === "thinking" && thought.endedAt).toBeTruthy();
  });

  test("renaming changes only the title, and a blank name is refused by the protocol", async () => {
    const fake = fakeAdapter();
    const engine = engineWith(fake);
    const { id } = await newThread(engine);
    const before = store.thread(id)!;
    const thread = await engine.update(id, { title: "Release script" });
    expect(thread).toMatchObject({ title: "Release script", providerId: before.providerId, model: before.model, mode: before.mode });
    // Not activity: it keeps its place in lists sorted by last change.
    expect(thread.updatedAt).toBe(before.updatedAt);
    expect(methods["threads.update"].params.safeParse({ id, title: "  " }).success).toBe(false);
  });

  test("a provider that isn't connected can't start a thread", async () => {
    const engine = new Engine({
      store,
      adapters: { claude: fakeAdapter().adapter },
      provider: async () => provider("claude", "claude", "signedOut"),
      env: async () => ({}),
      notify: () => {},
    });
    await expect(newThread(engine)).rejects.toThrow("isn't connected");
  });

  test("a turn cut off by a restart is marked, and its approval is withdrawn", async () => {
    const fake = fakeAdapter();
    const { id } = await newThread(engineWith(fake));
    fake.emit({ type: "turnStarted" });
    fake.emit({
      type: "item",
      item: { type: "approval", id: "a1", kind: "tool", title: "", command: null, cwd: null, diff: null, detail: null, decision: null },
    });
    fake.emit({
      type: "item",
      item: { type: "tool", id: "t1", kind: "run", title: "Ran", target: "sleep 9", status: "running", diff: null, output: null },
    });
    engineWith(fakeAdapter()).recover();
    const items = store.items(id);
    expect(items.find((item) => item.id === "a1")).toMatchObject({ decision: "deny" });
    expect(items.find((item) => item.id === "t1")).toMatchObject({ status: "failed" });
    expect(items.at(-1)).toMatchObject({ type: "notice", kind: "interrupted" });
    expect(store.thread(id)!.status).toBe("needsYou");
  });
});

describe("inbox state", () => {
  test("a waiting approval, a question and a problem each say what the thread waits on", async () => {
    const fake = fakeAdapter();
    const engine = engineWith(fake);
    const { id } = await newThread(engine);
    const thread = () => store.thread(id)!;

    fake.emit({ type: "turnStarted" });
    fake.emit({
      type: "item",
      item: { type: "approval", id: "a1", kind: "command", title: "Claude wants to run a command", command: "bun test", cwd: dir, diff: null, detail: null, decision: null },
    });
    expect(thread().attention).toEqual({ kind: "approval", approvalId: "a1", title: "Claude wants to run a command", text: "bun test" });
    fake.emit({
      type: "item",
      item: { type: "approval", id: "a1", kind: "command", title: "", command: "bun test", cwd: dir, diff: null, detail: null, decision: "allowOnce" },
    });
    expect(thread()).toMatchObject({ status: "running", attention: null });

    fake.emit({ type: "item", item: { type: "text", id: "t1", text: "Done. Should I also update the docs?" } });
    fake.emit({ type: "turnEnded" });
    expect(thread()).toMatchObject({ status: "needsYou", attention: { kind: "question", text: "Should I also update the docs?" } });

    await engine.send(id, "Yes");
    fake.emit({ type: "turnStarted" });
    fake.emit({ type: "problem", kind: "crashed", title: "The CLI stopped", detail: "", resetsAt: null });
    expect(thread().attention).toEqual({ kind: "problem", text: "The CLI stopped" });
  });

  test("a finished turn records how many files are waiting to be committed", async () => {
    const fake = fakeAdapter();
    const engine = engineWith(fake);
    const { id } = await newThread(engine);
    fake.emit({ type: "turnStarted" });
    fake.emit({
      type: "item",
      item: { type: "tool", id: "e1", kind: "edit", title: "Edited", target: "a.ts", status: "done", diff: { path: "a.ts", added: 1, removed: 0, patch: "" }, output: null },
    });
    fake.emit({ type: "turnEnded" });
    expect(store.thread(id)!.outcome).toBe("1 file changed, not committed");
  });

  test("opening a thread marks it seen without counting as activity", async () => {
    const engine = engineWith(fakeAdapter());
    const { id } = await newThread(engine);
    const before = store.thread(id)!.updatedAt;
    engine.seen(id);
    expect(store.thread(id)!.seenAt).not.toBeNull();
    expect(store.thread(id)!.updatedAt).toBe(before);
  });

  test("questions are cut to their last sentence", () => {
    expect(endingQuestion("I changed the list.\n\nShould it refresh on focus, or only on Rescan?")).toBe(
      "Should it refresh on focus, or only on Rescan?",
    );
    expect(endingQuestion("All done.")).toBeNull();
    expect(endingQuestion(null)).toBeNull();
  });

  test("a commit resets what counts as uncommitted", () => {
    const tool = (path: string) => ({ type: "tool" as const, id: path, kind: "edit" as const, title: "", target: path, status: "done" as const, diff: { path, added: 1, removed: 0, patch: "" }, output: null });
    expect(
      uncommittedFiles([
        tool("a.ts"),
        { type: "notice", id: "n", kind: "committed", title: "", detail: "", resetsAt: null },
        tool("b.ts"),
      ]),
    ).toEqual(["b.ts"]);
  });
});

describe("inbox", () => {
  function withInbox() {
    const fake = fakeAdapter();
    const inbox = new Inbox(store, () => {});
    const engine = new Engine({
      store,
      adapters: { claude: fake.adapter },
      provider: async () => provider("claude", "claude"),
      env: async () => ({}),
      notify: () => {},
      inbox,
    });
    return { fake, inbox, engine };
  }
  const open = (inbox: Inbox) => inbox.list().filter((item) => !item.resolvedAt);

  test("deleting a running thread closes its session and removes it, its transcript and its Inbox rows", async () => {
    const { fake, inbox, engine } = withInbox();
    const { id } = await newThread(engine);
    fake.emit({ type: "turnStarted" });
    fake.emit({
      type: "item",
      item: { type: "approval", id: "a1", kind: "command", title: "", command: "ls", cwd: dir, diff: null, detail: null, decision: null },
    });
    expect(open(inbox)).toHaveLength(1);
    engine.delete(id);
    expect(fake.sessions[0]!.closed).toBe(true);
    expect(store.thread(id)).toBeNull();
    expect(store.items(id)).toEqual([]);
    expect(inbox.list()).toEqual([]);
    // The closing session's last events don't bring it back or throw.
    fake.emit({ type: "turnEnded" });
    expect(store.thread(id)).toBeNull();
  });

  test("deleting a project deletes its threads and what the Inbox had about it, and leaves other projects alone", async () => {
    const { engine } = withInbox();
    const kept = store.createProject({ name: "kept", color: "blue", folders: [join(dir, "elsewhere")] });
    const { id, projectId } = await newThread(engine);
    store.postInbox(`project:${projectId}:missing:/x`, {
      source: { kind: "project", id: projectId, label: "p" },
      projectId,
      kind: "problem",
      title: "missing",
      detail: "",
      mono: false,
      data: {},
    });
    engine.deleteProject(projectId);
    expect(store.thread(id)).toBeNull();
    expect(store.project(projectId)).toBeNull();
    expect(store.inboxItem(`project:${projectId}:missing:/x`)).toBeNull();
    expect(store.projects().map((p) => p.id)).toEqual([PERSONAL_PROJECT, kept.id]);
    expect(() => engine.deleteProject(PERSONAL_PROJECT)).toThrow(/can't be deleted/);
  });

  test("a thread posts what it waits on, then how it ended", async () => {
    const { fake, inbox, engine } = withInbox();
    const { id } = await newThread(engine);
    fake.emit({ type: "turnStarted" });
    fake.emit({
      type: "item",
      item: { type: "approval", id: "a1", kind: "command", title: "Claude wants to run a command", command: "bun test", cwd: dir, diff: null, detail: null, decision: null },
    });
    expect(open(inbox)).toMatchObject([
      { kind: "approval", detail: "bun test", mono: true, data: { approvalId: "a1" }, source: { kind: "thread", id } },
    ]);
    fake.emit({
      type: "item",
      item: { type: "approval", id: "a1", kind: "command", title: "", command: "bun test", cwd: dir, diff: null, detail: null, decision: "allowOnce" },
    });
    expect(open(inbox)).toEqual([]);
    fake.emit({ type: "turnEnded" });
    expect(open(inbox)).toMatchObject([{ kind: "finished", readAt: null }]);
    engine.seen(id);
    expect(open(inbox)[0]!.readAt).not.toBeNull();
  });

  test("the same item posted twice stays read", () => {
    const { inbox } = withInbox();
    const fields = { source: { kind: "import" as const, id: null, label: "Import" }, projectId: null, kind: "update" as const, title: "t", detail: "d", mono: false, data: {} };
    inbox.post("k", fields);
    inbox.read({});
    inbox.post("k", fields);
    expect(inbox.list()[0]!.readAt).not.toBeNull();
    inbox.post("k", { ...fields, detail: "changed" });
    expect(inbox.list()[0]!.readAt).toBeNull();
  });

  test("a missing project folder is a problem until it's back or removed", () => {
    const { inbox } = withInbox();
    const project = store.createProject({ name: "gone", color: "grey", folders: [join(dir, "nope")] });
    inbox.checkProject(project);
    expect(open(inbox)).toMatchObject([{ kind: "problem", source: { kind: "project", id: project.id } }]);
    inbox.checkProject(store.updateProject(project.id, { folders: [dir] }));
    expect(open(inbox)).toEqual([]);
  });
});

describe("store", () => {
  test("a folder belongs to one project at most", () => {
    store.createProject({ name: "one", color: "green", folders: [dir] });
    expect(() => store.createProject({ name: "two", color: "blue", folders: [dir] })).toThrow("already belongs to one");
  });

  test("projects can be renamed and recolored", () => {
    const project = store.openFolder(dir);
    expect(store.updateProject(project.id, { name: " ledger ", color: "pink" })).toMatchObject({ name: "ledger", color: "pink" });
  });

  test("opening the same folder twice gives the same project", () => {
    const a = store.openFolder(dir);
    const b = store.openFolder(dir);
    expect(a.id).toBe(b.id);
    expect(a.spaceId).toBe("personal");
  });
});

describe("helpers", () => {
  test("titles are cut at a word", () => {
    expect(titleFrom("Rename the sync clock module so it matches what the design calls it everywhere", 40)).toBe(
      "Rename the sync clock module so it…",
    );
  });

  test("handoff preamble keeps who said what", () => {
    const text = handoffPreamble(
      [
        { type: "user", id: "u", text: "Fix it", at: "" },
        { type: "tool", id: "t", kind: "run", title: "Ran", target: "bun test", status: "done", diff: null, output: null },
        { type: "text", id: "x", text: "Fixed." },
      ],
      "Claude Code",
    );
    expect(text).toContain("Me: Fix it\n\n(Claude Code ran bun test)\n\nClaude Code: Fixed.");
  });

  test("diffs carry real line numbers and counts", () => {
    const diff = fromStrings("a.ts", "one\ntwo\n", "one\n2\n", 10);
    expect(diff).toMatchObject({ added: 1, removed: 1 });
    expect(diff.patch.split("\n")[0]).toBe("@@ -10,2 +10,2 @@");
    const unified = fromUnified("b.ts", "--- a/b.ts\n+++ b/b.ts\n@@ -1 +1 @@\n-x\n+y\n");
    expect(unified).toEqual({ path: "b.ts", added: 1, removed: 1, patch: "@@ -1 +1 @@\n-x\n+y" });
  });

  test("tool output keeps the end", () => {
    const out = tail(Array.from({ length: 20 }, (_, i) => `line ${i}`).join("\n"), 3);
    expect(out).toBe("…\nline 17\nline 18\nline 19");
  });

  test("Claude tools read as the design writes them", () => {
    expect(describeTool("Read", { file_path: "/repo/src/a.ts" }, "/repo")).toEqual({
      kind: "read",
      title: "Read",
      target: "src/a.ts",
    });
    expect(describeTool("Bash", { command: "bun test" }, "/repo")).toMatchObject({ kind: "run", target: "bun test" });
    expect(describeTool("TodoWrite", {}, "/repo")).toBeNull();
    expect(describeTool("mcp__linear__get_issue", {}, "/repo")?.title).toBe("Used linear get_issue");
  });

  test("an Edit diff starts at the line it changes", () => {
    const file = "a\nb\nc\nd\n";
    const diff = toolDiff("Edit", { file_path: "/r/x.ts", old_string: "c", new_string: "C" }, "/r", () => file);
    expect(diff?.patch.split("\n")[0]).toBe("@@ -3,1 +3,1 @@");
  });

  test("Claude errors map to the thread's error states", () => {
    expect(problemFor("authentication_failed", null).kind).toBe("signedOut");
    expect(problemFor("rate_limit", null).kind).toBe("usageLimit");
    expect(problemFor("model_not_found", null).kind).toBe("modelNotOnPlan");
    expect(problemFor("server_error", null).kind).toBe("error");
  });
});

describe("context and compacting", () => {
  const usage = (used: number, window: number | null = 200_000) => ({
    type: "context" as const,
    context: { used, window, compactAt: window && 180_000, parts: [{ name: "Conversation", tokens: used }] },
  });
  /** A thread whose first turn is over. */
  async function settledThread(last = "Done.") {
    const fake = fakeAdapter();
    const engine = engineWith(fake);
    const { id } = await newThread(engine);
    fake.emit({ type: "turnStarted" });
    fake.emit({ type: "session", sessionId: "s1" });
    fake.emit({ type: "item", item: { type: "text", id: "t1", text: last } });
    fake.emit(usage(90_000));
    fake.emit({ type: "turnEnded" });
    return { fake, engine, id };
  }
  const row = (id: string) => store.items(id).findLast((item) => item.type === "notice");
  const session = (fake: ReturnType<typeof fakeAdapter>) => fake.sessions.at(-1)!;

  test("how full it is stays with the thread, and an unknown window keeps the last one", async () => {
    const { fake, engine, id } = await settledThread();
    expect(store.thread(id)!.context).toMatchObject({ used: 90_000, window: 200_000, compactAt: 180_000 });
    const { updatedAt } = store.thread(id)!;
    fake.emit(usage(95_000, null));
    expect(store.thread(id)!.context).toMatchObject({ used: 95_000, window: 200_000, compactAt: 180_000 });
    expect(store.thread(id)!.updatedAt).toBe(updatedAt);
    await engine.update(id, { model: "small" });
    expect(store.thread(id)!.context).toMatchObject({ used: 95_000, window: null, compactAt: null });
    await engine.update(id, { providerId: "codex" });
    expect(store.thread(id)!.context).toBeNull();
    expect(engine.compact(id)).rejects.toThrow("nothing to compact");
  });

  test("compacting an idle thread is one row that says what it freed, and keeps the question it was on", async () => {
    const { fake, engine, id } = await settledThread("Shall I go on?");
    const before = store.thread(id)!;
    expect(before).toMatchObject({ status: "needsYou", attention: { kind: "question" } });
    expect(await engine.compact(id, " the API names ")).toEqual({ waits: false });
    expect(session(fake).compacted).toEqual(["the API names"]);
    fake.emit({ type: "turnStarted" });
    fake.emit({ type: "compaction", state: "started" });
    expect(row(id)).toMatchObject({ kind: "compacting" });
    expect(await engine.compact(id)).toEqual({ waits: true });
    fake.emit({ type: "compaction", state: "done", before: 90_000, summary: null });
    fake.emit({ type: "compaction", state: "done", before: 90_000, summary: "What we did" });
    fake.emit(usage(20_000));
    fake.emit(usage(21_000));
    fake.emit({ type: "turnEnded" });
    expect(row(id)).toMatchObject({ kind: "compacted", detail: "From 90k to 20k tokens", body: "What we did" });
    expect(store.items(id).filter((item) => item.type === "notice")).toHaveLength(1);
    expect(store.thread(id)).toMatchObject({ status: "needsYou", attention: before.attention, updatedAt: before.updatedAt });
    expect(session(fake).compacted).toHaveLength(1);
  });

  test("during a turn it waits for the turn, and /compact is the same thing", async () => {
    const { fake, engine, id } = await settledThread();
    fake.emit({ type: "turnStarted" });
    await engine.send(id, "/compact keep the plan");
    expect(session(fake).compacted).toEqual([]);
    expect(session(fake).sent).toHaveLength(1);
    fake.emit({ type: "turnEnded" });
    expect(session(fake).compacted).toEqual(["keep the plan"]);
  });

  test("one that is stopped or fails says so", async () => {
    const { fake, engine, id } = await settledThread();
    await engine.compact(id);
    fake.emit({ type: "turnStarted" });
    fake.emit({ type: "compaction", state: "started" });
    fake.emit({ type: "turnEnded" });
    expect(row(id)).toMatchObject({ kind: "compactFailed", title: "Compacting was stopped" });
    await engine.compact(id);
    fake.emit({ type: "turnStarted" });
    fake.emit({ type: "compaction", state: "failed", error: "Not enough messages" });
    fake.emit({ type: "turnEnded" });
    expect(row(id)).toMatchObject({ kind: "compactFailed", detail: "Not enough messages" });
    // Claude Code calls a stopped one failed, and says so in the conversation too.
    const count = store.items(id).length;
    await engine.compact(id);
    fake.emit({ type: "turnStarted" });
    fake.emit({ type: "compaction", state: "started" });
    await engine.stop(id);
    fake.emit({ type: "compaction", state: "failed", error: "API Error: Request was aborted." });
    fake.emit({ type: "item", item: { type: "text", id: "t2", text: "Compaction canceled." } });
    fake.emit({ type: "turnEnded" });
    expect(row(id)).toMatchObject({ kind: "compactFailed", title: "Compacting was stopped" });
    expect(store.items(id)).toHaveLength(count + 1);
    // One that never began has only what was said to go by.
    await engine.compact(id);
    fake.emit({ type: "turnStarted" });
    fake.emit({ type: "item", item: { type: "text", id: "t3", text: "Nothing to compact." } });
    fake.emit({ type: "turnEnded" });
    expect(row(id)).toMatchObject({ kind: "compactFailed", detail: "Nothing to compact." });
    expect(store.thread(id)!.status).toBe("done");
  });

  test("an agent that compacts itself goes on with what it said, unless the person steps in", async () => {
    const { fake, engine, id } = await settledThread();
    expect(() => engine.compactAfterTurn(id, { keep: null, goOn: "Go" })).toThrow();
    fake.emit({ type: "turnStarted" });
    engine.compactAfterTurn(id, { keep: "paths", goOn: "Write the tests" });
    fake.emit({ type: "turnEnded" });
    expect(session(fake).compacted).toEqual(["paths"]);
    // It isn't done, so nothing says so.
    expect(store.thread(id)!.status).toBe("running");
    fake.emit({ type: "turnStarted" });
    fake.emit({ type: "compaction", state: "done", before: 90_000, summary: null });
    fake.emit({ type: "turnEnded" });
    expect(session(fake).sent.at(-1)).toContain("Write the tests");
    expect(session(fake).sent.at(-1)).toContain("not a new message from the person");

    const sent = session(fake).sent.length;
    fake.emit({ type: "turnStarted" });
    engine.compactAfterTurn(id, { keep: null, goOn: "Again" });
    fake.emit({ type: "turnEnded" });
    fake.emit({ type: "turnStarted" });
    await engine.stop(id);
    fake.emit({ type: "turnEnded" });
    expect(session(fake).sent).toHaveLength(sent);
    expect(store.thread(id)!.status).toBe("done");
  });

  test("work done elsewhere right after compacting is still found", () => {
    const transcript = [{ type: "user" as const, id: "user:1", text: "Hi", at: "" }];
    const later = [{ type: "user" as const, id: "user:9", text: "From the terminal", at: "" }];
    expect(freshItems(later, transcript, null)).toBeNull();
    expect(freshItems(later, transcript, COMPACTED)).toEqual(later);
    expect(freshItems([], transcript, COMPACTED)).toEqual([]);
  });

  test("Claude's usage comes down to a few parts, and its summary is read from its message", () => {
    const usage = {
      totalTokens: 60,
      rawMaxTokens: 200,
      autoCompactThreshold: 170,
      isAutoCompactEnabled: true,
      categories: [
        { id: "system_tools" as const, name: "System tools", tokens: 20, color: "", kind: "used" as const },
        { id: "mcp_tools" as const, name: "MCP tools", tokens: 10, color: "", kind: "used" as const },
        { id: "messages" as const, name: "Messages", tokens: 30, color: "", kind: "used" as const },
        { id: "free_space" as const, name: "Free space", tokens: 140, color: "", kind: "free" as const },
      ],
    };
    const parts = [{ name: "Conversation", tokens: 30 }, { name: "Tools", tokens: 30 }];
    expect(contextOf(usage, true)).toEqual({ used: 60, window: 200, compactAt: 170, parts });
    expect(contextOf(usage, false)).toEqual({ used: 60, window: null, compactAt: null, parts });
    expect(summaryIn("This session is being continued from a previous conversation that ran out.\nSummary:\n1. Hi")).toBe("1. Hi");
    expect(summaryIn("Summary: mine")).toBeNull();
  });
});

describe("names", () => {
  /** An adapter that gives these answers in turn, and keeps what it was asked. */
  function naming(...answers: (string | Error)[]) {
    const fake = fakeAdapter();
    const asked: string[] = [];
    fake.adapter.ask = async (_provider, _env, _system, text) => {
      asked.push(text);
      const answer = answers.shift() ?? "?";
      if (answer instanceof Error) throw answer;
      return answer;
    };
    return { ...fake, asked, engine: engineWith(fake) };
  }
  const title = (id: string) => store.thread(id)!.title;
  const said = (text: string) => ({ type: "item" as const, item: { type: "text" as const, id: Bun.randomUUIDv7(), text } });

  test("come from the first message right away, without moving the thread", async () => {
    const { engine, asked } = naming('"CI build failure."');
    const made = await newThread(engine);
    expect(made.title).toBe("Fix the build");
    await Bun.sleep(5);
    expect(title(made.id)).toBe("CI build failure");
    expect(asked).toHaveLength(1);
    expect(asked[0]).toContain("Person: Fix the build\nIt fails on CI");
  });

  test("wait for the reply when the first message says too little, but not forever", async () => {
    const { engine, asked, emit } = naming("?", "Login token expiry", "Never");
    const { id } = await newThread(engine, "fix this");
    emit({ type: "turnStarted" });
    await Bun.sleep(5);
    expect(title(id)).toBe("fix this");
    emit(said("The login token expires."));
    emit({ type: "turnEnded" });
    await Bun.sleep(5);
    expect(title(id)).toBe("Login token expiry");
    expect(asked[1]).toContain("Agent: The login token expires.");
    emit({ type: "turnStarted" });
    emit({ type: "turnEnded" });
    await Bun.sleep(5);
    expect(asked).toHaveLength(2);

    const vague = naming();
    await newThread(vague.engine, "hey");
    for (let i = 0; i < 6; i++) {
      vague.emit({ type: "turnStarted" });
      await Bun.sleep(5);
      vague.emit({ type: "turnEnded" });
      await Bun.sleep(5);
    }
    expect(vague.asked).toHaveLength(3);
  });

  test("leave the person's own name, and the first line when naming fails", async () => {
    const { engine } = naming("Too late", new Error("offline"));
    const { id } = await newThread(engine);
    await engine.update(id, { title: "Mine" });
    await Bun.sleep(5);
    expect(title(id)).toBe("Mine");
    const other = await newThread(engine);
    await Bun.sleep(5);
    expect(title(other.id)).toBe("Fix the build");
  });

  test("can be asked for later, from how it began and where it is now", async () => {
    const { engine, asked, emit } = naming("First", "Second", "?");
    const { id } = await newThread(engine);
    await Bun.sleep(5);
    for (let i = 0; i < 12; i++) emit(said(`Reply ${i}`));
    expect((await engine.suggestName(id)).title).toBe("Second");
    expect(asked[1]).toContain("Fix the build");
    expect(asked[1]).toContain("Reply 11");
    expect(asked[1]).not.toContain("Reply 3");
    await expect(engine.suggestName(id)).rejects.toThrow("doesn't say enough");
  });

  test("are only taken from an answer that is one", () => {
    expect(nameIn("“Fix `auth.ts` login”\nextra")).toBe("Fix `auth.ts` login");
    expect(nameIn("修复登录错误")).toBe("修复登录错误");
    for (const answer of ["?", "", " ?? ", "I can't name this conversation because it doesn't tell me anything about what the work is"]) expect(nameIn(answer)).toBeNull();
  });
});

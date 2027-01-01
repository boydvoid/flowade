import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Decision, Provider } from "../../shared/protocol";
import { threadConfig } from "./adapters/codex";
import type { Adapter } from "./adapters/types";
import { External, TOOLS, type Caller } from "./external";
import { Inbox } from "./inbox";
import { Notes } from "./notes";
import { Store } from "./store";
import { Engine } from "./threads";

let dir: string;
let store: Store;
let inbox: Inbox;
let notes: Notes;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "flowade-external-"));
  store = new Store(dir);
  inbox = new Inbox(store, () => {});
  notes = new Notes({ store, changed: () => {}, update: () => {}, artifact: () => {} });
});
afterEach(() => {
  store.close();
  rmSync(dir, { recursive: true, force: true });
});

const outside: Caller = { client: "Probe", threadId: null };

function external(ask: (threadId: string) => Promise<Decision> | null = () => null) {
  return new External({ store, notes, inbox, askInThread: (id) => ask(id), liveThreads: () => [] });
}

const parse = (text: string) => JSON.parse(text) as Record<string, unknown>;

describe("notes through External access", () => {
  test("create, find, edit by passage and read back, with each change kept as a version", async () => {
    const ext = external();
    const made = parse((await ext.call("create_note", { title: "Plan", body: "Ship the relay.\nThen sync." }, outside)).text);
    const id = made.id as string;
    expect(parse((await ext.call("search", { query: "relay" }, outside)).text).notes).toMatchObject([{ id, title: "Plan" }]);

    const edited = await ext.call("edit_note", { id, find: "Then sync.", replace: "Then sync, then remote." }, outside);
    expect(edited.isError).toBeUndefined();
    expect(store.note(id)!.body).toBe("Ship the relay.\nThen sync, then remote.");
    expect(store.note(id)!.updatedBy).toBe("agent:Probe:outside");
    expect(store.noteHistory(id).map((v) => v.body)).toEqual(["Ship the relay.\nThen sync."]);

    expect((await ext.call("edit_note", { id, find: "nowhere", replace: "x" }, outside)).isError).toBe(true);
    expect((await ext.call("edit_note", { id, find: "Then", replace: "Then" }, outside)).text).toContain("Nothing changed");
    // The Inbox has one row for the note, saying what the agent last did.
    expect(store.inboxItem(`note:${id}:agent`)).toMatchObject({ kind: "update", detail: expect.stringContaining("Probe edited") });
  });

  test("a passage that appears twice is refused rather than guessed", async () => {
    const ext = external();
    const id = parse((await ext.call("create_note", { title: "T", body: "a b a" }, outside)).text).id as string;
    const result = await ext.call("edit_note", { id, find: "a", replace: "c" }, outside);
    expect(result).toMatchObject({ isError: true, text: expect.stringContaining("more than once") });
  });

  test("rights turn tools off, and off means the agent is told why", async () => {
    const ext = external();
    ext.setSettings({ write: false });
    expect(ext.tools().map((t) => t.name)).toEqual(["list_projects", "search", "list_notes", "read_note", "link_thread", "list_cards", "read_card", "list_card_tags"]);
    const result = await ext.call("create_note", { title: "x", body: "" }, outside);
    expect(result).toMatchObject({ isError: true, text: expect.stringContaining("Settings → External access") });
    ext.setSettings({ enabled: false });
    expect(ext.tools()).toEqual([]);
    expect(ext.launch(outside)).toBeNull();
    // Settings persist in the database.
    expect(external().settings()).toMatchObject({ enabled: false, write: false, deleteFreely: false });
  });

  test("an outside agent's deletion waits in the Inbox, and a denial leaves the note", async () => {
    const ext = external();
    const id = parse((await ext.call("create_note", { title: "Keep me", body: "" }, outside)).text).id as string;
    const first = ext.call("delete_note", { id }, outside);
    await Bun.sleep(0);
    const row = inbox.list().find((item) => item.kind === "approval")!;
    expect(row).toMatchObject({ source: { kind: "note", id }, title: "Probe wants to delete a note" });
    expect(ext.respond(row.data.approvalId!, "deny")).toBe(true);
    expect((await first).isError).toBe(true);
    expect(store.note(id)).not.toBeNull();
    expect(store.inboxItem(`note:${id}:delete:${row.data.approvalId}`)!.resolvedAt).not.toBeNull();

    const second = ext.call("delete_note", { id }, outside);
    await Bun.sleep(0);
    const again = inbox.list().find((item) => item.kind === "approval" && !item.resolvedAt)!;
    ext.respond(again.data.approvalId!, "allowOnce");
    expect((await second).text).toContain("Deleted");
    expect(store.note(id)).toBeNull();
    // Restoring the last version brings it back as it was.
    const [latest] = store.noteHistory(id);
    expect(notes.restore(id, latest!.id).title).toBe("Keep me");
  });

  test("a thread's deletion asks in the thread, and deleting freely doesn't ask at all", async () => {
    const asked: string[] = [];
    const ext = external((threadId) => (asked.push(threadId), Promise.resolve("allowOnce")));
    const caller: Caller = { client: "Claude Code", threadId: "t1" };
    const id = parse((await ext.call("create_note", { title: "A", body: "" }, caller)).text).id as string;
    await ext.call("delete_note", { id }, caller);
    expect(asked).toEqual(["t1"]);
    expect(inbox.list().some((item) => item.kind === "approval")).toBe(false);

    ext.setSettings({ deleteFreely: true });
    const other = parse((await ext.call("create_note", { title: "B", body: "" }, caller)).text).id as string;
    await ext.call("delete_note", { id: other }, caller);
    expect(asked).toEqual(["t1"]);
    expect(store.note(other)).toBeNull();
  });
});

describe("threads and External access", () => {
  const provider: Provider = {
    id: "claude",
    name: "Claude Code",
    mark: "Cl",
    adapter: "claude",
    state: "connected",
    version: "1",
    path: "/bin/claude",
    plan: null,
    detail: "",
    canSignIn: true,
    helpUrl: null,
  };

  function engine() {
    const started: { mcp: unknown }[] = [];
    const saved: string[] = [];
    const adapter: Adapter = {
      models: async () => [],
      start(options) {
        started.push({ mcp: options.mcp });
        return { send() {}, respond() {}, answer() {}, compact() {}, interrupt: async () => {}, setMode: async () => {}, setModel: async () => {}, setEffort: async () => {}, close() {} };
      },
    };
    let ext: External;
    const eng: Engine = new Engine({
      store,
      adapters: { claude: adapter },
      provider: async () => provider,
      env: async () => ({}),
      notify: () => {},
      inbox,
      mcp: (thread, found) => ext.launch({ client: found.name, threadId: thread.id }),
    });
    ext = new External({
      store,
      notes,
      inbox,
      askInThread: (threadId, request) => eng.requestApproval(threadId, request),
      liveThreads: () => eng.liveThreads(),
      show: (threadId, artifact) => eng.showArtifact(threadId, artifact),
      artifactSaved: (artifact) => saved.push(artifact.id),
      wrote: (threadId, document) => eng.showDocument(threadId, document),
    });
    return { eng, ext, started, saved };
  }

  async function thread(eng: Engine) {
    const project = store.openFolder(dir);
    return eng.create({ projectId: project.id, prompt: "Take notes", providerId: "claude", model: null, mode: "canEdit", branch: { kind: "current" } });
  }

  test("a thread's session gets the server, told which thread it is", async () => {
    const { eng, started } = engine();
    const { id } = await thread(eng);
    expect(started[0]!.mcp).toMatchObject({
      args: expect.arrayContaining(["mcp", "--stdio"]),
      env: { FLOWADE_DATA_DIR: dir, FLOWADE_CLIENT: "Claude Code", FLOWADE_THREAD_ID: id },
    });
  });

  test("a note a thread creates is tagged with its project and linked to it", async () => {
    const { eng, ext } = engine();
    const made = await thread(eng);
    const note = parse((await ext.call("create_note", { title: "From the thread", body: "" }, { client: "Claude Code", threadId: made.id })).text);
    expect(note.project_id).toBe(made.projectId);
    expect(store.links({ threadId: made.id }).map((link) => link.targetId)).toEqual([note.id as string]);
  });

  test("a thread shows an artifact where it is, can correct it, and takes it along when deleted", async () => {
    const { eng, ext, saved } = engine();
    const made = await thread(eng);
    const caller = { client: "Claude Code", threadId: made.id };
    const shown = () => store.items(made.id).filter((item) => item.type === "artifact");
    const code = (text: string) => `export default function App() { return <p>${text}</p>; }`;
    expect((await ext.call("artifact_guide", {}, caller)).text).toContain("@/components/artifact");

    expect(await ext.call("show_artifact", { title: "Sizes", code: "export default <" }, caller)).toMatchObject({ isError: true, text: expect.stringContaining("didn't compile") });
    expect(shown()).toEqual([]);

    expect((await ext.call("show_artifact", { title: "Sizes", code: code("one") }, caller)).isError).toBeUndefined();
    const [item] = shown();
    const id = (item as { artifactId: string }).artifactId;
    expect(item).toMatchObject({ title: "Sizes" });
    expect(store.artifact(id)).toMatchObject({ noteId: null, threadId: made.id, js: expect.stringContaining("one") });

    await ext.call("show_artifact", { title: "Sizes, right", code: code("two"), replaces: id }, caller);
    expect(shown()).toMatchObject([{ artifactId: id, title: "Sizes, right" }]);
    expect(store.artifact(id)!.js).toContain("two");
    expect(saved).toEqual([id]);

    const other = await thread(eng);
    expect((await ext.call("show_artifact", { title: "x", html: "<p/>", replaces: id }, { ...caller, threadId: other.id })).isError).toBe(true);
    expect((await ext.call("show_artifact", { title: "x", html: "<p/>" }, outside)).isError).toBe(true);
    store.deleteThread(made.id);
    expect(store.artifact(id)).toBeNull();
  });

  test("a thread writes a document, changes it with each version kept, and leaves it to the project when deleted", async () => {
    const { eng, ext } = engine();
    const made = await thread(eng);
    const caller: Caller = { client: "Claude Code", threadId: made.id, proven: true };
    const shown = () => store.items(made.id).filter((item) => item.type === "document");
    expect((await ext.call("create_document", { title: "Plan", format: "pdf", body: "x" }, caller)).isError).toBe(true);
    expect((await ext.call("create_document", { title: "Plan", format: "markdown", body: " " }, caller)).isError).toBe(true);
    expect((await ext.call("create_document", { title: "Plan", format: "markdown", body: "First this.\nThen that." }, caller)).isError).toBeUndefined();
    const { id } = store.documents(made.projectId)[0]!;
    expect(shown()).toMatchObject([{ documentId: id, title: "Plan", format: "markdown", version: 1 }]);

    // In the same turn it stays one line in the thread, with the newest version.
    expect(await ext.call("edit_document", { id, find: "nowhere", replace: "x" }, caller)).toMatchObject({ isError: true, text: expect.stringContaining("read_document") });
    await ext.call("edit_document", { id, title: "The plan", find: "that", replace: "this again" }, caller);
    expect(shown()).toMatchObject([{ documentId: id, title: "The plan", version: 2 }]);
    expect((await ext.call("edit_document", { id, title: "The plan" }, caller)).text).toBe("Nothing changed.");
    expect(parse((await ext.call("read_document", { id }, caller)).text)).toMatchObject({ version: 2, body: "First this.\nThen this again." });
    expect(store.documentText(id, 1)).toEqual({ title: "Plan", body: "First this.\nThen that." });

    // In a later one it is shown again, where it changed.
    await eng.send(made.id, "Shorter");
    await ext.call("edit_document", { id, body: "This." }, caller);
    expect(shown()).toMatchObject([{ version: 2 }, { version: 3 }]);

    // An earlier version comes back as a new one.
    expect(store.restoreDocument(id, 1)).toMatchObject({ title: "Plan", version: 4 });
    expect(store.documentVersions(id).map((v) => v.version)).toEqual([4, 3, 2, 1]);

    store.deleteThread(made.id);
    expect(store.document(id)).toMatchObject({ threadId: null, projectId: made.projectId });
    store.deleteDocument(id);
    expect(store.documents()).toEqual([]);
    expect(store.undeleteDocument(id).version).toBe(4);
  });

  test("documents are only for a running thread that proves who it is, and only its own project's", async () => {
    const { eng, ext } = engine();
    const made = await thread(eng);
    const caller: Caller = { client: "Claude Code", threadId: made.id, proven: true };
    const other = store.createDocument({ projectId: "another", threadId: null, title: "Theirs", format: "markdown", body: "Secret" });
    expect(parse(`{"all":${(await ext.call("list_documents", {}, caller)).text}}`).all).toEqual([]);
    expect((await ext.call("read_document", { id: other.id }, caller)).isError).toBe(true);
    expect((await ext.call("edit_document", { id: other.id, body: "x" }, caller)).isError).toBe(true);
    for (const who of [outside, { ...caller, proven: false }]) expect((await ext.call("list_documents", {}, who)).isError).toBe(true);
  });

  test("a deletion waits as an approval in the thread, which the Inbox can answer", async () => {
    const { eng, ext } = engine();
    const made = await thread(eng);
    const caller = { client: "Claude Code", threadId: made.id };
    const id = parse((await ext.call("create_note", { title: "Gone soon", body: "" }, caller)).text).id as string;
    const pending = ext.call("delete_note", { id }, caller);
    await Bun.sleep(0);
    const after = store.thread(made.id)!;
    expect(after.status).toBe("needsYou");
    expect(after.attention).toMatchObject({ kind: "approval", title: "Claude Code wants to delete a note" });
    eng.respond(made.id, (after.attention as { approvalId: string }).approvalId, "allowOnce");
    expect((await pending).text).toContain("Deleted");
    expect(store.thread(made.id)!.attention).toBeNull();
  });

  test("stopping the thread denies a deletion still waiting", async () => {
    const { eng, ext } = engine();
    const made = await thread(eng);
    const caller = { client: "Claude Code", threadId: made.id };
    const id = parse((await ext.call("create_note", { title: "Stays", body: "" }, caller)).text).id as string;
    const pending = ext.call("delete_note", { id }, caller);
    await Bun.sleep(0);
    await eng.stop(made.id);
    expect((await pending).isError).toBe(true);
    expect(store.note(id)).not.toBeNull();
  });
});

describe("adapters", () => {
  test("Codex gets the server as one added entry, approved, and only read tools when read only", () => {
    const launch = { command: "/bin/host", args: ["mcp", "--stdio"], env: { A: "1" } };
    const questions = { "features.default_mode_request_user_input": true, suppress_unstable_features_warning: true };
    expect(threadConfig(null, "canEdit")).toEqual({ config: questions });
    expect(threadConfig(launch, "canEdit")).toEqual({
      config: { ...questions, "mcp_servers.flowade": { ...launch, default_tools_approval_mode: "approve", tool_timeout_sec: 1800 } },
    });
    const readOnly = threadConfig(launch, "readOnly") as unknown as { config: Record<string, { enabled_tools?: string[] }> };
    expect(readOnly.config["mcp_servers.flowade"]!.enabled_tools).toEqual(
      TOOLS.filter((tool) => tool.right === "read" || tool.right === "own" || tool.right === "threads" || tool.looks).map((tool) => tool.name),
    );
  });
});

describe("a thread's own context", () => {
  test("only threads in FlowADE have it, and going on alone needs a context worth compacting", async () => {
    const project = store.openFolder(dir);
    const thread = store.insertThread({
      id: "t1", projectId: project.id, title: "T", providerId: "claude", model: null, mode: "readOnly", cwd: dir,
      branch: null, worktree: false, status: "running", sessionId: "s",
    });
    const asked: unknown[] = [];
    const ext = new External({ store, notes, inbox, askInThread: () => null, liveThreads: () => [], compact: (id, request) => asked.push([id, request]) });
    const inside: Caller = { client: "Claude Code", threadId: thread.id };
    expect(ext.tools(outside).some((t) => t.name === "compact_context")).toBe(false);
    expect((await ext.call("context", {}, inside)).text).toContain("isn't known yet");
    store.updateThread(thread.id, { context: { used: 20_000, window: 200_000, compactAt: 170_000, parts: [{ name: "Tools", tokens: 20_000 }] } });
    expect(parse((await ext.call("context", {}, inside)).text)).toMatchObject({ tokens_used: 20_000, percent_full: 10, filled_by: { Tools: 20_000 } });
    expect(await ext.call("compact_context", { go_on: "Go on" }, inside)).toMatchObject({ isError: true });
    expect((await ext.call("compact_context", { keep: "names" }, inside)).isError).toBeUndefined();
    store.updateThread(thread.id, { context: { used: 150_000, window: 200_000, compactAt: 170_000, parts: [] } });
    await ext.call("compact_context", { go_on: "Go on" }, inside);
    expect(asked).toEqual([["t1", { keep: "names", goOn: null }], ["t1", { keep: null, goOn: "Go on" }]]);
  });
});

import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { SessionMessage } from "@anthropic-ai/claude-agent-sdk";
import type { FoundSession, Item, Provider } from "../../shared/protocol";
import { claude, historyItems, projectFolderName, rehomeLines } from "./adapters/claude";
import { toFound, turnItems } from "./adapters/codex";
import { modelOf, type Adapter } from "./adapters/types";
import { group, Importer, projectFor, within } from "./importer";
import { Inbox } from "./inbox";
import { Store } from "./store";
import { Continuity } from "./continuity";
import { Engine, freshItems, usedSince } from "./threads";

let dir: string;
let store: Store;

beforeEach(() => {
  dir = realpathSync(mkdtempSync(join(tmpdir(), "flowade-import-")));
  store = new Store(join(dir, "data"));
});
afterEach(() => {
  store.close();
  rmSync(dir, { recursive: true, force: true });
});

const session = (fields: Partial<FoundSession> & { id: string; cwd: string }): FoundSession => ({
  providerId: "claude",
  title: `Session ${fields.id}`,
  branch: null,
  model: null,
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T11:00:00.000Z",
  bytes: 1200,
  ...fields,
});

const provider = (id: string): Provider => ({
  id,
  name: id === "claude" ? "Claude Code" : "Codex",
  mark: "Cl",
  adapter: id as Provider["adapter"],
  state: "connected",
  version: "1",
  path: `/bin/${id}`,
  plan: null,
  detail: "",
  canSignIn: true,
  helpUrl: null,
});

function folder(name: string) {
  const path = join(dir, name);
  mkdirSync(path, { recursive: true });
  return path;
}

describe("grouping found sessions", () => {
  test("within matches the folder and what is inside it, not a sibling with the same prefix", () => {
    expect(within("/a/app", "/a/app")).toBe(true);
    expect(within("/a/app/src", "/a/app")).toBe(true);
    expect(within("/a/app-2", "/a/app")).toBe(false);
  });

  test("a session in a subfolder joins the deepest project that holds it", () => {
    const outer = store.createProject({ name: "outer", color: "blue", folders: [folder("repo")] });
    const inner = store.createProject({ name: "inner", color: "green", folders: [folder("repo/packages/ui")] });
    expect(projectFor(join(dir, "repo/docs"), [outer, inner])?.id).toBe(outer.id);
    expect(projectFor(join(dir, "repo/packages/ui/src"), [outer, inner])?.id).toBe(inner.id);
    expect(projectFor(join(dir, "elsewhere"), [outer, inner])).toBeNull();
  });

  test("groups by folder, leaves out known, hidden and missing folders, and puts importable folders first", () => {
    const app = folder("app");
    const scratch = folder("scratch");
    const project = store.createProject({ name: "app", color: "blue", folders: [app] });
    const result = group(
      [
        session({ id: "s1", cwd: app, updatedAt: "2026-12-02T00:00:00.000Z" }),
        session({ id: "s2", cwd: app, updatedAt: "2026-12-05T00:00:00.000Z" }),
        session({ id: "s3", cwd: scratch, updatedAt: "2026-12-09T00:00:00.000Z" }),
        session({ id: "known", cwd: app }),
        session({ id: "gone", cwd: join(dir, "deleted") }),
        session({ id: "root", cwd: "/" }),
        session({ id: "hidden", cwd: join(dir, "data/worktrees/x") }),
      ],
      { known: new Set(["known"]), projects: [project], hidden: [join(dir, "data")] },
    );
    expect(result.alreadyIn).toBe(1);
    expect(result.gone).toBe(1);
    expect(result.folders.map((f) => [f.path, f.projectId, f.sessions.map((s) => s.id)])).toEqual([
      [app, project.id, ["s2", "s1"]],
      [scratch, null, ["s3"]],
    ]);
  });

  test("another app's folder is offered last, with no project even when one would hold it", () => {
    const app = folder("app");
    const raycast = folder("Library/raycast/claude");
    const project = store.createProject({ name: "home", color: "blue", folders: [dir] });
    const result = group(
      [
        session({ id: "r1", cwd: raycast, updatedAt: "2026-12-09T00:00:00.000Z" }),
        session({ id: "a1", cwd: app }),
      ],
      { known: new Set(), projects: [project], hidden: [], elsewhere: [join(dir, "Library")] },
    );
    expect(result.folders.map((f) => [f.path, f.projectId, f.elsewhere])).toEqual([
      [app, project.id, false],
      [raycast, null, true],
    ]);
  });
});

describe("importing", () => {
  function importer() {
    const posted: string[] = [];
    const inbox = new Inbox(store, (item) => posted.push(`${item.title}|${item.resolvedAt ? "resolved" : "open"}`));
    return { importer: new Importer({ store, adapters: {}, providers: async () => [], env: async () => ({}), inbox }), posted };
  }

  test("an imported thread points at the session, keeps its dates and arrives seen", async () => {
    const app = folder("app");
    const project = store.createProject({ name: "app", color: "blue", folders: [app] });
    const found = session({ id: "abc", cwd: join(app, "."), providerId: "codex", model: "gpt-5.5", branch: "main" });
    const [thread] = await importer().importer.run([found]);
    expect(thread).toMatchObject({
      projectId: project.id,
      providerId: "codex",
      sessionId: "abc",
      cwd: app,
      model: "gpt-5.5",
      branch: "main",
      status: "done",
      createdAt: found.createdAt,
      updatedAt: found.updatedAt,
    });
    expect(thread!.importedAt).not.toBeNull();
    expect(thread!.seenAt).toBe(thread!.importedAt);
    // Importing the same session again does nothing.
    expect(await importer().importer.run([found])).toEqual([]);
    expect(store.threads()).toHaveLength(1);
  });

  test("a session whose folder has no project can't be imported", async () => {
    const scratch = folder("scratch");
    await expect(importer().importer.run([session({ id: "x", cwd: scratch })])).rejects.toThrow(/has no project yet/);
  });

  test("a session from another folder joins the picked project and resumes a copy in its folder", async () => {
    const app = folder("app");
    const raycast = folder("Library/raycast/claude");
    const project = store.createProject({ name: "app", color: "blue", folders: [app] });
    const moved: { id: string; cwd: string; to: string }[] = [];
    const adapter: Adapter = {
      models: async () => [],
      start: () => {
        throw new Error("not used");
      },
      rehome: async (_provider, _env, found, to) => (moved.push({ ...found, to }), "copy-1"),
    };
    const imp = new Importer({ store, adapters: { claude: adapter }, providers: async () => [provider("claude")], env: async () => ({}) });
    const found = session({ id: "orig", cwd: raycast, branch: "main" });
    const [thread] = await imp.run([found], { orig: project.id });
    expect(moved).toEqual([{ id: "orig", cwd: raycast, to: app }]);
    expect(thread).toMatchObject({ projectId: project.id, cwd: app, sessionId: "copy-1", branch: null });
    // The original counts as imported, so it isn't offered again.
    expect(store.sessionIds().has("orig")).toBe(true);
    expect(await imp.run([found], { orig: project.id })).toEqual([]);
  });

  test("a provider that can't move sessions only joins the project that has the folder", async () => {
    const scratch = folder("scratch");
    const project = store.createProject({ name: "app", color: "blue", folders: [folder("app")] });
    await expect(importer().importer.run([session({ id: "x", cwd: scratch })], { x: project.id })).rejects.toThrow(
      /can only join the project that has their folder/,
    );
  });

  test("a session's model this sign-in can't use falls back to the provider's default", async () => {
    const app = folder("app");
    store.createProject({ name: "app", color: "blue", folders: [app] });
    const adapter: Adapter = {
      models: async () => [
        modelOf({ id: "gpt-5.5", name: "GPT-5.5", isDefault: true }),
        modelOf({ id: "gpt-5.4", name: "GPT-5.4" }),
      ],
      start: () => {
        throw new Error("not used");
      },
    };
    const imp = new Importer({ store, adapters: { codex: adapter }, providers: async () => [provider("codex")], env: async () => ({}) });
    const threads = await imp.run([
      session({ id: "a", cwd: app, providerId: "codex", model: "gpt-6-astra" }),
      session({ id: "b", cwd: app, providerId: "codex", model: "gpt-5.4" }),
    ]);
    expect(threads.map((t) => t.model)).toEqual(["gpt-5.5", "gpt-5.4"]);
  });

  test("the Inbox gets one row for new sessions, and looking at Import clears it", () => {
    const { importer: imp, posted } = importer();
    const scan = { folders: [{ path: "/x", projectId: null, sessions: [session({ id: "a", cwd: "/x" })] }], alreadyIn: 0, gone: 0 };
    (imp as unknown as { post: (s: typeof scan) => void }).post(scan);
    expect(posted.at(-1)).toMatch(/^1 session found on .*\|open$/);
    const row = store.inboxItem("import:found")!;
    expect(row.detail).toContain("1 folder needs a project first");
    imp.seen();
    expect(store.inboxItem("import:found")!.resolvedAt).not.toBeNull();
    // Sessions older than the last look aren't new anymore.
    (imp as unknown as { post: (s: typeof scan) => void }).post(scan);
    expect(store.inboxItem("import:found")!.resolvedAt).not.toBeNull();
  });
});

describe("moving a Claude session", () => {
  test("folder names follow Claude Code's rule", () => {
    expect(projectFolderName("/Users/me/Library/Application Support/com.raycast")).toBe(
      "-Users-me-Library-Application-Support-com-raycast",
    );
    expect(projectFolderName(`/${"a".repeat(240)}`)).toBeNull();
  });

  test("entries from the old folder point at the new one; other lines are kept as they were", () => {
    const text = [
      JSON.stringify({ type: "user", cwd: "/old" }),
      JSON.stringify({ type: "user", cwd: "/old/src" }),
      JSON.stringify({ type: "user", cwd: "/older" }),
      '{"type":"summary"}',
      "",
    ].join("\n");
    expect(rehomeLines(text, "/old", "/new").split("\n")).toEqual([
      JSON.stringify({ type: "user", cwd: "/new" }),
      JSON.stringify({ type: "user", cwd: "/new" }),
      JSON.stringify({ type: "user", cwd: "/older" }),
      '{"type":"summary"}',
      "",
    ]);
  });

  test("a copy lands in the new folder's project, resumable there, and the original is untouched", async () => {
    const config = join(dir, "claude");
    const from = folder("Library/raycast");
    const to = folder("repo");
    const id = "11111111-1111-4111-8111-111111111111";
    const original = join(config, "projects", projectFolderName(from)!, `${id}.jsonl`);
    mkdirSync(join(original, ".."), { recursive: true });
    const base = { sessionId: id, cwd: from, version: "2.0.0", gitBranch: "main", isSidechain: false, userType: "external" };
    const lines = [
      { ...base, type: "user", uuid: "aaaaaaaa-0000-4000-8000-000000000001", parentUuid: null, timestamp: "2026-12-01T10:00:00.000Z", message: { role: "user", content: "Plan the build" } },
      { ...base, type: "assistant", uuid: "aaaaaaaa-0000-4000-8000-000000000002", parentUuid: "aaaaaaaa-0000-4000-8000-000000000001", timestamp: "2026-12-01T10:00:05.000Z", message: { role: "assistant", model: "claude", content: [{ type: "text", text: "Here's the plan." }] } },
    ];
    const text = `${lines.map((line) => JSON.stringify(line)).join("\n")}\n`;
    writeFileSync(original, text);

    const copy = await claude.rehome!(provider("claude"), { CLAUDE_CONFIG_DIR: config }, { id, cwd: from }, to);
    expect(copy).not.toBe(id);
    expect(readFileSync(original, "utf8")).toBe(text);
    const moved = join(config, "projects", projectFolderName(to)!, `${copy}.jsonl`);
    expect(existsSync(moved)).toBe(true);
    expect(existsSync(join(original, "..", `${copy}.jsonl`))).toBe(false);
    const entries = readFileSync(moved, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line));
    expect(entries.filter((e) => e.cwd).every((e) => e.cwd === to)).toBe(true);
    expect(entries.filter((e) => e.type === "user" || e.type === "assistant").every((e) => e.sessionId === copy)).toBe(true);
  });
});

describe("history", () => {
  const msg = (type: "user" | "assistant", message: unknown, extra: Partial<SessionMessage> = {}) =>
    ({ type, uuid: `u${Math.random()}`, session_id: "s", message, parent_tool_use_id: null, parent_agent_id: null, ...extra }) as SessionMessage;

  test("Claude messages become user, text and finished tool items; bookkeeping is left out", () => {
    const items = historyItems(
      [
        msg("user", { content: "Fix the tests" }, { uuid: "u1", timestamp: "2026-12-01T10:00:00.000Z" } as Partial<SessionMessage>),
        msg("user", { content: "<command-name>/clear</command-name>" }),
        msg("assistant", {
          content: [
            { type: "thinking", thinking: "" },
            { type: "text", text: "Running them." },
            { type: "tool_use", id: "t1", name: "Bash", input: { command: "bun test" } },
          ],
        }, { uuid: "a1" }),
        msg("user", { content: [{ type: "tool_result", tool_use_id: "t1", content: "1 fail", is_error: true }] }),
        msg("assistant", { content: [{ type: "text", text: "Inside a subagent" }] }, { parent_tool_use_id: "t9" }),
        msg("assistant", { content: [{ type: "text", text: "Fixed." }] }, { uuid: "a2" }),
      ],
      dir,
    );
    expect(items.map((item) => item.type)).toEqual(["user", "text", "tool", "text"]);
    expect(items[0]).toEqual({ type: "user", id: "user:u1", text: "Fix the tests", at: "2026-12-01T10:00:00.000Z" });
    expect(items[2]).toMatchObject({ kind: "run", target: "bun test", status: "failed", output: "1 fail" });
    expect(items[3]).toMatchObject({ type: "text", text: "Fixed." });
  });

  test("Codex turns become items, with user messages and nothing left running", () => {
    const items = turnItems(
      [
        {
          id: "turn1",
          items: [
            { type: "userMessage", id: "m1", content: [{ type: "text", text: "What does total do?" }] },
            { type: "reasoning", id: "r1" },
            { type: "agentMessage", id: "m2", text: "It sums cents." },
            {
              type: "commandExecution",
              id: "c1",
              command: "/bin/zsh -lc 'ls'",
              cwd: dir,
              status: "inProgress",
              commandActions: [],
              aggregatedOutput: null,
              exitCode: null,
            },
          ],
        },
      ],
      dir,
    );
    expect(items).toMatchObject([
      { type: "user", text: "What does total do?" },
      { type: "text", text: "It sums cents." },
      { type: "tool", target: "ls", status: "done" },
    ]);
  });

  test("Codex threads read as found sessions", () => {
    expect(
      toFound({
        id: "t",
        preview: "Fix the parser\nmore",
        name: null,
        cwd: "/a",
        model: "gpt-5.5",
        createdAt: 1_797_736_605,
        updatedAt: 1_797_736_797,
        path: null,
        gitInfo: { branch: "main" },
      }),
    ).toEqual({
      id: "t",
      title: "Fix the parser",
      cwd: "/a",
      branch: "main",
      model: "gpt-5.5",
      createdAt: new Date(1_797_736_605_000).toISOString(),
      updatedAt: new Date(1_797_736_797_000).toISOString(),
      bytes: null,
    });
  });

  test("an imported thread reads its history once, ends it with a notice, and resumes the session", async () => {
    const app = folder("app");
    store.createProject({ name: "app", color: "blue", folders: [app] });
    let reads = 0;
    const started: (string | null)[] = [];
    const adapter: Adapter = {
      models: async () => [],
      history: async () => {
        reads++;
        return [{ type: "user", id: "user:1", text: "Earlier", at: "" } satisfies Item];
      },
      start(options) {
        started.push(options.resume);
        return { send() {}, respond() {}, answer() {}, compact() {},
        interrupt: async () => {}, setMode: async () => {}, setModel: async () => {}, setEffort: async () => {}, close() {} };
      },
    };
    const engine = new Engine({
      store,
      adapters: { claude: adapter },
      provider: async (id) => (id === "claude" ? provider("claude") : null),
      env: async () => ({}),
      notify: () => {},
    });
    const [thread] = await new Importer({ store, adapters: {}, providers: async () => [], env: async () => ({}) }).run([
      session({ id: "sess-1", cwd: app }),
    ]);
    await Promise.all([engine.loadHistory(thread!.id), engine.loadHistory(thread!.id)]);
    await engine.loadHistory(thread!.id);
    expect(reads).toBe(1);
    const items = engine.get(thread!.id).items;
    expect(items.map((item) => item.type)).toEqual(["user", "notice"]);
    expect(items[1]).toMatchObject({ kind: "imported", title: "Imported from Claude Code" });

    await engine.send(thread!.id, "Keep going");
    expect(started).toEqual(["sess-1"]);
    // The new message goes below the earlier conversation.
    expect(store.items(thread!.id).map((item) => item.type)).toEqual(["user", "notice", "user"]);
  });

  test("history that can't be read still leaves a notice, so it isn't tried on every open", async () => {
    const app = folder("app");
    store.createProject({ name: "app", color: "blue", folders: [app] });
    const engine = new Engine({
      store,
      adapters: {},
      provider: async () => null,
      env: async () => ({}),
      notify: () => {},
    });
    const [thread] = await new Importer({ store, adapters: {}, providers: async () => [], env: async () => ({}) }).run([
      session({ id: "sess-2", cwd: app, providerId: "codex" }),
    ]);
    await engine.loadHistory(thread!.id);
    expect(store.items(thread!.id)).toMatchObject([{ type: "notice", kind: "imported", detail: expect.stringContaining("couldn't read") }]);
  });
});

describe("continuing elsewhere", () => {
  const user = (id: string, text: string): Item => ({ type: "user", id, text, at: "" });
  const text = (id: string, words: string): Item => ({ type: "text", id, text: words });

  test("only what comes after the last item read is new", () => {
    const history = [user("user:1", "Fix it"), text("text:1", "Fixed"), user("user:2", "Now tests"), text("text:2", "Added")];
    expect(freshItems(history, history.slice(0, 2), "text:1")).toEqual(history.slice(2));
    expect(freshItems(history, history, "text:2")).toEqual([]);
  });

  test("FlowADE's own turns match the session by their words, since the ids differ", () => {
    const history = [user("user:a", "Fix it"), text("text:a:0", "Fixed"), user("user:b", "Now tests"), text("text:b:0", "Added")];
    // The transcript recorded the same turn under FlowADE's ids.
    const transcript = [user("user:mine", "Fix it"), text("text:msg_1:0", "Fixed")];
    expect(freshItems(history, transcript, null)).toEqual(history.slice(2));
  });

  test("a session that shares nothing with the transcript brings nothing in", () => {
    expect(freshItems([user("user:x", "Other")], [user("user:y", "Mine")], null)).toBeNull();
    expect(freshItems([user("user:x", "Other")], [], null)).toEqual([user("user:x", "Other")]);
  });

  test("a session counts as used elsewhere only well after FlowADE read it", () => {
    expect(usedSince("2026-12-01T10:00:03.000Z", "2026-12-01T10:00:00.000Z")).toBe(false);
    expect(usedSince("2026-12-01T10:05:00.000Z", "2026-12-01T10:00:00.000Z")).toBe(true);
    expect(usedSince("2026-12-01T10:05:00.000Z", null)).toBe(false);
  });

  function setup() {
    const app = folder("app");
    store.createProject({ name: "app", color: "blue", folders: [app] });
    let history: Item[] = [user("user:1", "Earlier"), text("text:1", "Done earlier")];
    const sessions: { closed: boolean }[] = [];
    const adapter: Adapter = {
      models: async () => [],
      history: async () => history,
      start() {
        const session = { closed: false };
        sessions.push(session);
        return {
          send() {},
          respond() {},
          answer() {},
          compact() {},
          interrupt: async () => {},
          setMode: async () => {},
          setModel: async () => {},
          setEffort: async () => {},
          close: () => (session.closed = true),
        };
      },
    };
    const engine = new Engine({
      store,
      adapters: { claude: adapter },
      provider: async (id) => (id === "claude" ? provider("claude") : null),
      env: async () => ({}),
      notify: () => {},
    });
    return { app, engine, sessions, grow: (...items: Item[]) => (history = [...history, ...items]) };
  }

  test("work done in Claude Code after import comes in under a notice, once", async () => {
    const { app, engine, grow } = setup();
    const [thread] = await new Importer({ store, adapters: {}, providers: async () => [], env: async () => ({}) }).run([
      session({ id: "sess-1", cwd: app }),
    ]);
    await engine.pull(thread!.id);
    grow(user("user:2", "Keep going"), { type: "tool", id: "tool:9", kind: "run", title: "Ran", target: "bun test", status: "done", diff: null, output: null }, text("text:2", "Tests pass"));
    expect(await engine.pull(thread!.id, { usedAt: "2026-12-01T12:00:00.000Z" })).toBe(3);
    expect(await engine.pull(thread!.id)).toBe(0);
    const items = store.items(thread!.id);
    expect(items.map((item) => item.id.split(":")[0])).toEqual(["user", "text", "notice", "notice", "user", "tool", "text"]);
    expect(items[3]).toMatchObject({ kind: "continued", title: "Continued in Claude Code", detail: "2 messages", at: "2026-12-01T12:00:00.000Z" });
    expect(store.thread(thread!.id)!.continuedAt).not.toBeNull();
  });

  test("nothing is read in while FlowADE's own turn is in flight", async () => {
    const { app, engine, sessions, grow } = setup();
    const [thread] = await new Importer({ store, adapters: {}, providers: async () => [], env: async () => ({}) }).run([
      session({ id: "sess-1", cwd: app }),
    ]);
    await engine.send(thread!.id, "Hello");
    expect(sessions).toHaveLength(1);
    grow(user("user:mine", "Hello"), text("text:3", "Hi"), user("user:4", "From the terminal"));
    expect(await engine.pull(thread!.id)).toBe(0);
  });

  test("a copied session's original that kept going is noted, and dismissing it holds until it moves again", async () => {
    const { app, engine } = setup();
    const other = folder("other");
    const original = session({ id: "orig", cwd: other, updatedAt: "2026-12-01T11:00:00.000Z" });
    store.insertThread({
      id: "copy",
      projectId: store.projects().find((p) => p.name === "app")!.id,
      title: "Copy",
      providerId: "claude",
      model: null,
      mode: "canEdit",
      cwd: app,
      branch: null,
      worktree: false,
      status: "done",
      sessionId: "copy-sess",
      imported: { createdAt: original.createdAt, updatedAt: original.updatedAt, from: "orig" },
    });
    let listed = [{ ...original, updatedAt: new Date(Date.now() + 60_000).toISOString() }];
    const continuity = new Continuity({
      store,
      engine,
      importer: { list: async () => listed, run: async () => [] },
    });
    await continuity.catchUp(true);
    const noted = store.thread("copy")!.origin;
    expect(noted).toMatchObject({ cwd: other, at: listed[0]!.updatedAt });
    continuity.dismissOrigin("copy");
    expect(store.thread("copy")!.origin).toBeNull();
    await continuity.catchUp(true);
    expect(store.thread("copy")!.origin).toBeNull();
    listed = [{ ...original, updatedAt: new Date(Date.now() + 10 * 60_000).toISOString() }];
    await continuity.catchUp(true);
    expect(store.thread("copy")!.origin).not.toBeNull();
  });
});

import { describe, expect, test } from "bun:test";
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  approvalDecision,
  codex,
  policyFor,
  problemFrom,
  relPath,
  resetTime,
  sandboxPolicyFor,
  toItems,
  toModels,
  unwrapShell,
} from "./codex";
import type { AdapterEvent, StartOptions } from "./types";
import type { ThreadItem } from "./codex-protocol";

const cwd = "/work/app";

describe("mode → policy", () => {
  test("each mode", () => {
    expect(policyFor("readOnly")).toEqual({ approvalPolicy: "never", sandbox: "read-only" });
    expect(policyFor("askEdits")).toEqual({ approvalPolicy: "untrusted", sandbox: "read-only" });
    expect(policyFor("canEdit")).toEqual({ approvalPolicy: "on-request", sandbox: "workspace-write" });
    expect(policyFor("fullAccess")).toEqual({ approvalPolicy: "never", sandbox: "danger-full-access" });
  });
  test("per-turn sandbox policy", () => {
    expect(sandboxPolicyFor("read-only")).toEqual({ type: "readOnly", networkAccess: false });
    expect(sandboxPolicyFor("danger-full-access")).toEqual({ type: "dangerFullAccess" });
    expect(sandboxPolicyFor("workspace-write").type).toBe("workspaceWrite");
  });
  test("decisions", () => {
    expect(approvalDecision("allowOnce")).toBe("accept");
    expect(approvalDecision("always")).toBe("acceptForSession");
    expect(approvalDecision("deny")).toBe("decline");
  });
});

describe("helpers", () => {
  test("relPath", () => {
    expect(relPath("/work/app/src/main.rs", cwd)).toBe("src/main.rs");
    expect(relPath("/etc/hosts", cwd)).toBe("/etc/hosts");
    expect(relPath("src/x.ts", cwd)).toBe("src/x.ts");
  });
  test("unwrapShell", () => {
    expect(unwrapShell("/bin/zsh -lc 'cat hello.txt'")).toBe("cat hello.txt");
    expect(unwrapShell(`bash -c "echo \\"hi\\""`)).toBe('echo "hi"');
    expect(unwrapShell("/bin/zsh -lc 'echo '\\''x'\\'''")).toBe("echo 'x'");
    expect(unwrapShell("ls -la")).toBe("ls -la");
  });
});

describe("ThreadItem → Item", () => {
  const command = (over: Partial<Extract<ThreadItem, { type: "commandExecution" }>>): ThreadItem => ({
    type: "commandExecution",
    id: "c1",
    command: "/bin/zsh -lc 'bun test'",
    cwd,
    status: "completed",
    commandActions: [{ type: "unknown", command: "bun test" }],
    aggregatedOutput: "ok\n",
    exitCode: 0,
    ...over,
  });

  test("agent message", () => {
    expect(toItems({ type: "agentMessage", id: "m", text: "Hi" }, "t/m", cwd)).toEqual([
      { type: "text", id: "t/m", text: "Hi" },
    ]);
  });

  test("command run, done and failed", () => {
    expect(toItems(command({}), "t/c1", cwd)).toEqual([
      { type: "tool", id: "t/c1", kind: "run", title: "Ran", target: "bun test", status: "done", diff: null, output: "ok" },
    ]);
    expect(toItems(command({ exitCode: 1 }), "x", cwd)[0]).toMatchObject({ status: "failed" });
    expect(toItems(command({ status: "inProgress", exitCode: null, aggregatedOutput: null }), "x", cwd)[0]).toMatchObject({
      status: "running",
      output: null,
    });
    expect(toItems(command({ status: "declined" }), "x", cwd)[0]).toMatchObject({ status: "failed" });
  });

  test("read, list and search commands", () => {
    const read = command({ commandActions: [{ type: "read", command: "cat a", name: "a", path: "/work/app/a.txt" }] });
    expect(toItems(read, "x", cwd)[0]).toMatchObject({ kind: "read", title: "Read", target: "a.txt" });
    const list = command({ commandActions: [{ type: "listFiles", command: "ls", path: null }] });
    expect(toItems(list, "x", cwd)[0]).toMatchObject({ kind: "search", title: "Listed", target: "." });
    const search = command({ commandActions: [{ type: "search", command: "rg foo", query: "foo", path: null }] });
    expect(toItems(search, "x", cwd)[0]).toMatchObject({ kind: "search", title: "Searched", target: "foo" });
    const mixed = command({
      commandActions: [
        { type: "read", command: "cat a", name: "a", path: "/work/app/a" },
        { type: "unknown", command: "wc" },
      ],
    });
    expect(toItems(mixed, "x", cwd)[0]).toMatchObject({ kind: "run", title: "Ran" });
  });

  test("file change: one item per file", () => {
    const items = toItems(
      {
        type: "fileChange",
        id: "f",
        status: "completed",
        changes: [
          { path: "/work/app/src/main.rs", kind: { type: "update", move_path: null }, diff: "@@ -1 +1 @@\n-a\n+b\n" },
          { path: "/work/app/hello.txt", kind: { type: "add" }, diff: "hi\n" },
          { path: "/work/app/old.txt", kind: { type: "delete" }, diff: "x\ny\n" },
        ],
      },
      "t/f",
      cwd,
    );
    expect(items).toEqual([
      {
        type: "tool",
        id: "t/f:0",
        kind: "edit",
        title: "Edited",
        target: "src/main.rs",
        status: "done",
        output: null,
        diff: { path: "src/main.rs", added: 1, removed: 1, patch: "@@ -1 +1 @@\n-a\n+b" },
      },
      {
        type: "tool",
        id: "t/f:1",
        kind: "write",
        title: "Wrote",
        target: "hello.txt",
        status: "done",
        output: null,
        diff: { path: "hello.txt", added: 1, removed: 0, patch: "@@ -1,0 +1,1 @@\n+hi" },
      },
      expect.objectContaining({ id: "t/f:2", kind: "edit", title: "Deleted", diff: expect.objectContaining({ removed: 2 }) }),
    ]);
  });

  test("mcp and web search", () => {
    expect(
      toItems(
        { type: "mcpToolCall", id: "m", server: "gh", tool: "issues", status: "completed", result: { content: [{ type: "text", text: "3 open" }] }, error: null },
        "x",
        cwd,
      )[0],
    ).toMatchObject({ kind: "other", title: "Called", target: "gh issues", status: "done", output: "3 open" });
    expect(toItems({ type: "webSearch", id: "w", query: "bun spawn", action: null }, "x", cwd)[0]).toMatchObject({
      kind: "fetch",
      title: "Searched the web",
      target: "bun spawn",
    });
  });

  test("skipped items", () => {
    expect(toItems({ type: "reasoning", id: "r" }, "x", cwd)).toEqual([]);
    expect(toItems({ type: "reasoning", id: "r", summary: ["Reading the parser.", " Then the test. "], content: ["raw"] }, "x", cwd)).toEqual([
      { type: "thinking", id: "x", text: "Reading the parser.\n\nThen the test.", startedAt: null, endedAt: null },
    ]);
    expect(toItems({ type: "reasoning", id: "r", summary: [], content: ["Only raw."] }, "x", cwd)[0]).toMatchObject({ text: "Only raw." });
    expect(toItems({ type: "plan", id: "p", text: "1." }, "x", cwd)).toEqual([]);
    expect(toItems({ type: "userMessage", id: "u" }, "x", cwd)).toEqual([]);
  });
});

describe("errors → problems", () => {
  const err = (codexErrorInfo: unknown, message = "boom") =>
    ({ message, codexErrorInfo, additionalDetails: null }) as Parameters<typeof problemFrom>[0];

  test("signed out", () => {
    expect(problemFrom(err("unauthorized"), null)).toEqual({
      type: "problem",
      kind: "signedOut",
      title: "Codex signed out during this turn",
      detail: "Nothing is lost. Sign in again and the thread picks up from the last message.",
      resetsAt: null,
    });
  });

  test("usage limit picks the exhausted window", () => {
    const limits = {
      primary: { usedPercent: 40, windowDurationMins: 300, resetsAt: 1_800_000_000 },
      secondary: { usedPercent: 100, windowDurationMins: 10080, resetsAt: 1_700_000_000 },
    };
    const p = problemFrom(err("usageLimitExceeded", "You've hit your usage limit."), limits);
    expect(p.kind).toBe("usageLimit");
    expect(p.title).toBe("You've reached your Codex usage limit");
    expect(p.resetsAt).toBe(new Date(1_700_000_000_000).toISOString());
    expect(resetTime(null)).toBeNull();
  });

  test("model not on plan", () => {
    const p = problemFrom(
      err("badRequest", "The 'gpt-5-pro' model is not supported when using Codex with a ChatGPT account."),
      null,
    );
    expect(p.kind).toBe("modelNotOnPlan");
    expect(p.title).toBe("This model isn't on your ChatGPT plan");
  });

  test("anything else", () => {
    const p = problemFrom(err({ httpConnectionFailed: { httpStatusCode: 502 } }, "stream failed"), null);
    expect(p).toMatchObject({ kind: "error", detail: "stream failed" });
  });
});

test("models: hidden and duplicates dropped, all available", () => {
  const m = (model: string, over = {}) => ({ id: model, model, displayName: model.toUpperCase(), hidden: false, isDefault: false, ...over });
  expect(toModels([m("a", { isDefault: true }), m("b", { hidden: true }), m("a")])).toEqual([
    { id: "a", name: "A", available: true, isDefault: true, hint: "", older: false, efforts: [], defaultEffort: null },
  ]);
});

test("models: effort levels in order, with the model's default", () => {
  const listed = {
    id: "g",
    model: "g",
    displayName: "G",
    hidden: false,
    isDefault: true,
    description: "Fast",
    supportedReasoningEfforts: [
      { reasoningEffort: "high", description: "" },
      { reasoningEffort: "low", description: "" },
      { reasoningEffort: "turbo", description: "" },
    ],
    defaultReasoningEffort: "low",
  };
  expect(toModels([listed])[0]).toMatchObject({ hint: "Fast", efforts: ["low", "high"], defaultEffort: "low" });
});

describe("context", () => {
  // Stands in for `codex app-server`, saying what its generated protocol types say it does.
  const SERVER = `#!${process.execPath}
const say = (m) => console.log(JSON.stringify(m));
for await (const line of console) {
  const { id, method, params } = JSON.parse(line);
  if (id === undefined) continue;
  if (method === "thread/start") say({ id, result: { thread: { id: "th" } } });
  else if (method === "thread/compact/start") {
    say({ id, result: {} });
    const at = { threadId: params.threadId, turnId: "c" };
    const item = { type: "contextCompaction", id: "i" };
    say({ method: "thread/tokenUsage/updated", params: { ...at, tokenUsage: { total: { totalTokens: 999 }, last: { totalTokens: 90 }, modelContextWindow: 200 } } });
    say({ method: "turn/started", params: { ...at, turn: { id: "c", status: "inProgress", error: null } } });
    say({ method: "item/started", params: { ...at, item } });
    say({ method: "item/completed", params: { ...at, item } });
    say({ method: "thread/tokenUsage/updated", params: { ...at, tokenUsage: { total: { totalTokens: 999 }, last: { totalTokens: 20 }, modelContextWindow: 200 } } });
    say({ method: "turn/completed", params: { ...at, turn: { id: "c", status: "completed", error: null } } });
  } else say({ id, result: {} });
}`;

  test("compacting runs as a turn, with the tokens before and after", async () => {
    const dir = mkdtempSync(join(tmpdir(), "flowade-codex-"));
    const bin = join(dir, "codex");
    writeFileSync(bin, SERVER);
    chmodSync(bin, 0o755);
    const events: AdapterEvent[] = [];
    let ended!: () => void;
    const end = new Promise<void>((resolve) => (ended = resolve));
    const session = codex.start({
      bin, cwd: dir, env: process.env as Record<string, string>, model: null, effort: null, mode: "readOnly", resume: null, mcp: null,
      emit: (event) => (events.push(event), event.type === "turnEnded" && ended()),
    } as StartOptions);
    session.compact(null);
    await end;
    session.close();
    rmSync(dir, { recursive: true, force: true });
    const context = (used: number) => ({ type: "context", context: { used, window: 200, compactAt: null, parts: [] } });
    expect(events.filter((e) => e.type !== "session") as unknown[]).toEqual([
      context(90),
      { type: "turnStarted" },
      { type: "compaction", state: "started" },
      { type: "compaction", state: "done", before: 90, summary: null },
      context(20),
      { type: "turnEnded" },
    ]);
  });
});

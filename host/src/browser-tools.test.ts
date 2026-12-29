import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AgentCall, AgentReply } from "../../shared/browser";
import type { Decision, Mode, Thread } from "../../shared/protocol";
import { External } from "./external";
import { Notes } from "./notes";
import { Store } from "./store";

let dir: string;
let store: Store;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "flowade-browser-"));
  store = new Store(dir);
});
afterEach(() => {
  store.close();
  rmSync(dir, { recursive: true, force: true });
});

const SITE = "https://example.com";
const caller = { client: "Claude Code", threadId: "t" };

/** A thread using a page at SITE, and what the person says when asked. */
function setup(mode: Mode, answer: Decision = "allowOnce") {
  const thread = { id: "t", projectId: "p", mode } as Thread;
  store.thread = (id: string) => (id === "t" || id === "u" ? { ...thread, id } : null);
  const calls: AgentCall[] = [];
  const asked: string[] = [];
  const live = { on: true };
  const ext = new External({
    store,
    notes: new Notes({ store, changed: () => {}, update: () => {}, artifact: () => {} }),
    askInThread: async (id, { title }) => (asked.push(`${id}: ${title}`), answer),
    liveThreads: () => (live.on ? [{ thread, running: true }, { thread: { ...thread, id: "u" }, running: true }] : []),
    browse: async (call): Promise<AgentReply> => {
      calls.push(call);
      return call.sites === "all" || call.sites.includes(SITE) ? { kind: "done", text: "read" } : { kind: "ask", site: SITE };
    },
  });
  return { ext, calls, asked, live, thread };
}

test("a new site is asked about once for each thread", async () => {
  const { ext, asked } = setup("canEdit");
  const both = await Promise.all([ext.call("browser_read", {}, caller), ext.call("browser_console", {}, caller)]);
  expect(both.map((r) => r.text)).toEqual(["read", "read"]);
  expect(asked).toEqual(["t: Claude Code wants to use example.com"]);
  await ext.call("browser_click", { element: 1 }, caller);
  expect(asked).toHaveLength(1);
  await ext.call("browser_read", {}, { ...caller, threadId: "u" });
  expect(asked).toHaveLength(2);
  expect(ext.settings().sites).toEqual([]);
});

test("always allow covers every thread until it is removed", async () => {
  const { ext, asked } = setup("canEdit", "always");
  await ext.call("browser_read", {}, caller);
  await ext.call("browser_read", {}, { ...caller, threadId: "u" });
  expect(asked).toHaveLength(1);
  expect(ext.settings().sites).toEqual([SITE]);
  ext.setSettings({ sites: [] });
  await ext.call("browser_read", {}, caller);
  expect(asked).toHaveLength(2);
});

test("a declined site isn't used", async () => {
  const { ext, calls } = setup("askEdits", "deny");
  const result = await ext.call("browser_open", { url: SITE }, caller);
  expect(result).toMatchObject({ isError: true, text: expect.stringContaining("declined") });
  expect(calls).toHaveLength(1);
});

test("Full access isn't asked, and a change of mode counts at once", async () => {
  const { ext, asked, thread } = setup("fullAccess", "deny");
  expect((await ext.call("browser_read", {}, caller)).text).toBe("read");
  expect(asked).toEqual([]);
  thread.mode = "canEdit";
  expect((await ext.call("browser_read", {}, caller)).isError).toBe(true);
});

test("a read only thread looks at pages but doesn't touch them", async () => {
  const { ext, calls } = setup("readOnly");
  expect((await ext.call("browser_read", {}, caller)).text).toBe("read");
  const before = calls.length;
  for (const name of ["browser_click", "browser_type", "browser_press"]) expect((await ext.call(name, {}, caller)).isError).toBe(true);
  expect(calls).toHaveLength(before);
});

test("nothing outside a running thread gets the browser, and Settings can turn it off", async () => {
  const { ext, calls, live } = setup("fullAccess");
  const outside = { client: "Probe", threadId: null };
  const names = (who: typeof caller | typeof outside) => ext.tools(who).filter((t) => t.right === "browser").length;
  expect(names(outside)).toBe(0);
  expect(names(caller)).toBeGreaterThan(0);
  expect((await ext.call("browser_read", {}, outside)).isError).toBe(true);
  live.on = false;
  expect((await ext.call("browser_read", {}, caller)).isError).toBe(true);
  live.on = true;
  ext.setSettings({ browser: false });
  expect(names(caller)).toBe(0);
  expect((await ext.call("browser_read", {}, caller)).isError).toBe(true);
  expect(calls).toHaveLength(0);
});

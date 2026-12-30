import { afterEach, beforeEach, expect, test } from "bun:test";
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { antigravity } from "./antigravity";
import { codex } from "./codex";
import { THREAD_INSTRUCTIONS } from "./instructions";
import type { Adapter, StartOptions } from "./types";

let dir: string;
beforeEach(() => void (dir = mkdtempSync(join(tmpdir(), "flowade-told-"))));
afterEach(() => rmSync(dir, { recursive: true, force: true }));

/** Stands in for a CLI: it answers with `results`, and writes down what it was asked. */
function start(adapter: Adapter, results: Record<string, unknown>) {
  const bin = join(dir, "cli");
  const log = join(dir, "log");
  writeFileSync(
    bin,
    `#!${process.execPath}
import { appendFileSync } from "node:fs";
const results = ${JSON.stringify(results)};
for await (const line of console) {
  const { id, method, params } = JSON.parse(line);
  if (id === undefined) continue;
  appendFileSync(${JSON.stringify(log)}, JSON.stringify({ method, params }) + "\\n");
  console.log(JSON.stringify({ jsonrpc: "2.0", id, result: results[method] ?? {} }));
}`,
  );
  chmodSync(bin, 0o755);
  const session = adapter.start({ bin, cwd: dir, env: process.env as Record<string, string>, model: null, effort: null, mode: "canEdit", resume: null, mcp: null, emit: () => {} } as unknown as StartOptions);
  const asked = async (method: string, times = 1): Promise<any[]> => {
    for (let tries = 0; tries < 200; tries++) {
      const all = existsSync(log) ? readFileSync(log, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line)).filter((one) => one.method === method) : [];
      if (all.length >= times) return all.map((one) => one.params);
      await Bun.sleep(20);
    }
    throw new Error(`${method} wasn't asked`);
  };
  return { session, asked };
}

test("Codex is told to stay on the branch, after what the person tells it themselves", async () => {
  const { session, asked } = start(codex, { "config/read": { config: { developer_instructions: "Answer in Dutch." } }, "thread/start": { thread: { id: "th" } } });
  const [params] = await asked("thread/start");
  session.close();
  expect(params.developerInstructions).toBe(`Answer in Dutch.\n\n${THREAD_INSTRUCTIONS}`);
});

test("Antigravity is told once, with the first message that isn't a command", async () => {
  const { session, asked } = start(antigravity, { "session/new": { sessionId: "s" }, "session/prompt": { stopReason: "end_turn" } });
  for (const text of ["/help", "Hello", "And now?"]) session.send(text);
  const prompts = (await asked("session/prompt", 3)).map(({ prompt }) => prompt.map((block: { text: string }) => block.text));
  session.close();
  expect(prompts).toEqual([["/help"], [`<instructions>\n${THREAD_INSTRUCTIONS}\n</instructions>`, "Hello"], ["And now?"]]);
});

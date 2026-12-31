// Claude Code through the Claude Agent SDK, run against the person's own `claude`
// binary so it uses their sign-in and settings. One SDK query per thread session, in
// streaming-input mode, so follow-ups, mode changes and interrupts reach the same process.
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { isAbsolute, join, relative } from "node:path";
import {
  forkSession,
  getSessionInfo,
  getSessionMessages,
  listSessions,
  query,
  type CanUseTool,
  type PermissionMode,
  type PermissionResult,
  type PermissionUpdate,
  type Query,
  type SDKControlGetContextUsageResponse,
  type SDKHookResponseMessage,
  type SDKMessage,
  type SDKUserMessage,
  type SessionMessage,
  type Settings,
  type SlashCommand,
} from "@anthropic-ai/claude-agent-sdk";
import { ALL_HOOKS, type Extensions, type ExtensionSource, type Hook, type Skill, type Switches } from "../../../shared/extensions";
import type { Attachment, Decision, Effort, FileDiff, FoundSession, Item, ItemOf, Mode, Model, NoticeKind, ThreadContext } from "../../../shared/protocol";
import { fromStrings, lineOf, tail } from "./diff";
import { designsWritten } from "../design/touched";
import { describeFlowadeTool, READ_TOOLS } from "./flowade-tools";
import { hookItem } from "./hooks";
import { THREAD_INSTRUCTIONS } from "./instructions";
import { safetyReason } from "./safety";
import { settled, SKIPPED, type QuestionItem } from "./questions";
import { MCP_NAME, modelOf, type Adapter, type AdapterEvent, type QuestionReply, type Session, type StartOptions } from "./types";

type ToolItem = ItemOf<"tool">;
type ApprovalItem = ItemOf<"approval">;

export function permissionMode(mode: Mode): PermissionMode {
  switch (mode) {
    case "readOnly":
      return "plan";
    case "askEdits":
      return "default";
    case "canEdit":
      return "acceptEdits";
    case "fullAccess":
      return "bypassPermissions";
  }
}

/** Shows `path` relative to the working folder when it is inside it. */
export function shortPath(path: string, cwd: string): string {
  if (!isAbsolute(path)) return path;
  // The CLI may report the resolved path (/private/var/… for /var/… on macOS).
  for (const base of [cwd, realCwd(cwd)]) {
    const rel = relative(base, path);
    if (rel && !rel.startsWith("..") && !isAbsolute(rel)) return rel;
  }
  return path;
}

const realCwds = new Map<string, string>();
function realCwd(cwd: string): string {
  let real = realCwds.get(cwd);
  if (real === undefined) {
    try {
      real = realpathSync(cwd);
    } catch {
      real = cwd;
    }
    realCwds.set(cwd, real);
  }
  return real;
}

function readText(path: string, cwd: string): string | null {
  try {
    return readFileSync(isAbsolute(path) ? path : join(cwd, path), "utf8");
  } catch {
    return null;
  }
}

const str = (value: unknown) => (typeof value === "string" ? value : "");

/** The diff a Write or Edit call will make, read against the file as it is now. */
export function toolDiff(
  name: string,
  input: Record<string, unknown>,
  cwd: string,
  read: (path: string) => string | null = (path) => readText(path, cwd),
): FileDiff | null {
  const path = str(input.file_path);
  if (!path) return null;
  const shown = shortPath(path, cwd);
  if (name === "Write") {
    return fromStrings(shown, read(path) ?? "", str(input.content));
  }
  if (name === "Edit") {
    const before = str(input.old_string);
    const start = lineOf(read(path) ?? "", before);
    return fromStrings(shown, before, str(input.new_string), start);
  }
  if (name === "MultiEdit" && Array.isArray(input.edits)) {
    const current = read(path) ?? "";
    const parts = (input.edits as Record<string, unknown>[]).map((edit) =>
      fromStrings(shown, str(edit.old_string), str(edit.new_string), lineOf(current, str(edit.old_string))),
    );
    return {
      path: shown,
      added: parts.reduce((sum, part) => sum + part.added, 0),
      removed: parts.reduce((sum, part) => sum + part.removed, 0),
      patch: parts.map((part) => part.patch).join("\n"),
    };
  }
  return null;
}

/** The tool Claude asks multiple-choice questions with. */
const ASK_TOOL = "AskUserQuestion";

/** An AskUserQuestion call as a question item. Null when it has no question to show. */
export function questionItem(id: string, input: Record<string, unknown>): QuestionItem | null {
  if (!Array.isArray(input.questions)) return null;
  const questions = (input.questions as Record<string, unknown>[]).flatMap((q) => {
    const question = str(q.question);
    if (!question) return [];
    const options = Array.isArray(q.options) ? (q.options as Record<string, unknown>[]) : [];
    return {
      // Claude reads answers back by the question's own text.
      id: question,
      header: str(q.header),
      question,
      options: options.flatMap((o) =>
        str(o.label) ? { label: str(o.label), description: str(o.description), preview: str(o.preview) || null } : [],
      ),
      multiple: q.multiSelect === true,
      secret: false,
    };
  });
  return questions.length ? { type: "question", id, questions, state: "waiting", answers: null } : null;
}

/** What Claude's tool gets back for each way a question can end. */
export function questionResult(input: Record<string, unknown>, reply: QuestionReply): PermissionResult {
  if (reply === "skip") return { behavior: "deny", message: SKIPPED };
  if ("text" in reply) return { behavior: "deny", message: `The person answered in their own words instead of picking:\n\n${reply.text}` };
  const answers = Object.fromEntries(Object.entries(reply.answers).map(([id, given]) => [id, given.join(", ")]));
  return { behavior: "allow", updatedInput: { ...input, answers } };
}

/** Tools that are bookkeeping, not work the person needs to see. */
const HIDDEN = new Set(["TodoWrite", "ExitPlanMode", "EnterPlanMode", "ToolSearch"]);

/** How a tool call reads in the transcript. Null for tools that stay out of it. */
export function describeTool(
  name: string,
  input: Record<string, unknown>,
  cwd: string,
): Pick<ToolItem, "kind" | "title" | "target"> | null {
  if (HIDDEN.has(name)) return null;
  const file = str(input.file_path) || str(input.notebook_path);
  const target = file ? shortPath(file, cwd) : null;
  switch (name) {
    case "Read":
      return { kind: "read", title: "Read", target };
    case "Write":
      return { kind: "write", title: "Wrote", target };
    case "Edit":
    case "MultiEdit":
    case "NotebookEdit":
      return { kind: "edit", title: "Edited", target };
    case "Bash":
      return { kind: "run", title: "Ran", target: str(input.command) || null };
    case "Grep":
      return { kind: "search", title: "Searched for", target: str(input.pattern) || null };
    case "Glob":
      return { kind: "search", title: "Found files", target: str(input.pattern) || null };
    case "LS":
      return { kind: "read", title: "Listed", target: shortPath(str(input.path), cwd) || null };
    case "WebFetch":
      return { kind: "fetch", title: "Fetched", target: str(input.url) || null };
    case "WebSearch":
      return { kind: "fetch", title: "Searched the web for", target: str(input.query) || null };
    case "Task":
    case "Agent":
      return { kind: "task", title: "Started an agent", target: str(input.description) || null };
    case "Skill":
      return { kind: "other", title: "Used the skill", target: str(input.skill) || null };
    case ASK_TOOL:
      // Only in a session's history: a live one shows the question itself.
      return { kind: "other", title: "Asked", target: questionItem("", input)?.questions[0]?.question ?? null };
  }
  if (name.startsWith(`mcp__${MCP_NAME}__`)) return describeFlowadeTool(name.slice(`mcp__${MCP_NAME}__`.length), input);
  if (name.startsWith("mcp__")) {
    const [, server, tool] = name.split("__");
    return { kind: "other", title: `Used ${server} ${tool ?? ""}`.trim(), target: null };
  }
  return { kind: "other", title: `Used ${name}`, target: null };
}

/** The file a tool is for, from as much of its input as has been written. Null until the whole path is there. */
export function writtenFile(json: string): string | null {
  const [, path] = /"(?:file_path|notebook_path)"\s*:\s*("(?:[^"\\]|\\.)*")/.exec(json) ?? [];
  if (!path) return null;
  try {
    return JSON.parse(path) as string;
  } catch {
    return null;
  }
}

/** Maps the SDK's assistant error codes to the states the thread view explains. */
export function problemFor(
  error: string,
  resetsAt: string | null,
): { kind: NoticeKind; title: string; detail: string } {
  switch (error) {
    case "authentication_failed":
    case "oauth_org_not_allowed":
    case "cloud_credential_error":
      return {
        kind: "signedOut",
        title: "Claude Code signed out during this turn",
        detail: "Nothing is lost. Sign in again and the thread picks up from the last message.",
      };
    case "rate_limit":
      return {
        kind: "usageLimit",
        title: "You've reached your Claude usage limit",
        detail: resetsAt
          ? `It resets at ${new Date(resetsAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}. To keep going now, switch provider: the new one is handed this conversation.`
          : "To keep going now, switch provider: the new one is handed this conversation.",
      };
    case "billing_error":
      return {
        kind: "usageLimit",
        title: "Claude can't bill this account",
        detail: "Check the plan or credits for the account Claude Code is signed in to, or switch provider.",
      };
    case "model_not_found":
      return {
        kind: "modelNotOnPlan",
        title: "This model isn't on your Claude plan",
        detail: "Pick another model for this thread.",
      };
    case "account_on_hold":
    case "verification_required":
      return {
        kind: "signedOut",
        title: "Claude Code needs you to check your account",
        detail: "Sign in again in Claude Code to see what it needs.",
      };
    default:
      return { kind: "error", title: "Claude stopped with an error", detail: error };
  }
}

/** Hooks that run once the thing is done, so there is nothing left for them to block. */
const TOO_LATE = new Set([
  "PostToolUse",
  "PostToolUseFailure",
  "PostCompact",
  "SessionStart",
  "SessionEnd",
  "Setup",
  "SubagentStart",
  "StopFailure",
  "Notification",
]);

/** What a hook printed, when it is the JSON Claude Code reads. Anything else is plain text. */
function hookOutput(stdout: string): Record<string, unknown> | null {
  if (!stdout.trim().startsWith("{")) return null;
  try {
    return JSON.parse(stdout) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** What a hook's run comes down to in the thread. Null for one that changed nothing and has nothing to say. */
export function hookResult(message: SDKHookResponseMessage): ItemOf<"hook"> | null {
  const { hook_event: event, exit_code: code } = message;
  // Claude Code doesn't say which command ran.
  const item = (outcome: ItemOf<"hook">["outcome"], text: string) => hookItem("Claude", { id: `hook:${message.hook_id}`, outcome, event, command: null, text });
  const late = TOO_LATE.has(event);
  if (message.outcome === "cancelled") return null;
  if (code === 2 && !late) return item("blocked", message.stderr);
  if (code === 2 && message.stderr.trim()) return item("message", message.stderr);
  if (message.outcome === "error") return item("failed", message.stderr.trim() || (code === undefined ? "" : `Exit code ${code}`));

  const output = hookOutput(message.stdout);
  if (!output) return null;
  const said = str(output.systemMessage);
  const specific = (output.hookSpecificOutput ?? {}) as { permissionDecision?: unknown; permissionDecisionReason?: unknown; decision?: { behavior?: unknown; message?: unknown } };
  if (output.continue === false) {
    const reason = str(output.stopReason) || said;
    // As a turn ends this lets it end, so it holds nothing back.
    if (event !== "Stop" && event !== "SubagentStop") return item("blocked", reason);
    return reason ? item("message", reason) : null;
  }
  if (specific.permissionDecision === "deny") return item("blocked", str(specific.permissionDecisionReason) || said);
  if (specific.decision?.behavior === "deny") return item("blocked", str(specific.decision.message) || said);
  if (output.decision === "block") {
    const reason = str(output.reason) || said;
    if (!late) return item("blocked", reason);
    return reason ? item("message", reason) : null;
  }
  return said ? item("message", said) : null;
}

/** The person's switches as settings for one session. They go on top of the person's own, key by key. */
export function switchSettings(switches: Switches): Settings | undefined {
  const skills = Object.entries(switches.skills ?? {});
  const settings: Settings = {};
  if (skills.length) settings.skillOverrides = Object.fromEntries(skills.map(([name, on]) => [name, on ? "on" : "off"]));
  // Claude Code has no override for a plugin's skill ("plugin:skill"), so Claude is kept from using it. Typing its name still works.
  const denied = skills.flatMap(([name, on]) => (!on && name.includes(":") ? [`Skill(${name})`] : []));
  if (denied.length) settings.permissions = { deny: denied };
  if (switches.hooks?.[ALL_HOOKS] === false) settings.disableAllHooks = true;
  return Object.keys(settings).length ? settings : undefined;
}

/**
 * A message with images or something ahead of it: each image as a base64 block, then what goes
 * ahead, then the text. Claude Code only sees a "/name" that begins the last text block.
 */
export function userContent(text: string, images: Attachment[], ahead?: string) {
  const blocks: unknown[] = [];
  for (const image of images) {
    try {
      blocks.push({
        type: "image",
        source: { type: "base64", media_type: image.mime, data: readFileSync(image.path).toString("base64") },
      });
    } catch {
      // A copy that's gone is left out rather than failing the message.
    }
  }
  if (ahead) blocks.push({ type: "text", text: ahead });
  if (text.trim()) blocks.push({ type: "text", text });
  return blocks;
}

/** What Claude's own categories come down to for the person. */
const PARTS: Record<string, string> = {
  messages: "Conversation",
  system_tools: "Tools",
  mcp_tools: "Tools",
  mcp_instructions: "Tools",
  system_prompt: "Instructions",
  memory_files: "Instructions",
  skills: "Skills and agents",
  custom_agents: "Skills and agents",
};

/** `sized`: whether the model has answered, which is when the CLI knows its window. */
export function contextOf(
  usage: Pick<SDKControlGetContextUsageResponse, "categories" | "totalTokens" | "rawMaxTokens" | "autoCompactThreshold" | "isAutoCompactEnabled">,
  sized: boolean,
): ThreadContext {
  const parts = new Map(Object.values(PARTS).map((name) => [name, 0]));
  for (const { id, name, tokens, kind } of usage.categories) {
    if (kind !== "used") continue;
    const part = PARTS[id ?? ""] ?? name;
    parts.set(part, (parts.get(part) ?? 0) + tokens);
  }
  return {
    used: usage.totalTokens,
    window: sized ? usage.rawMaxTokens : null,
    compactAt: sized && usage.isAutoCompactEnabled ? (usage.autoCompactThreshold ?? null) : null,
    parts: [...parts].flatMap(([name, tokens]) => (tokens > 0 ? [{ name, tokens }] : [])),
  };
}

/** The summary in the message Claude goes on from after compacting. Null for any other message. */
export function summaryIn(content: unknown): string | null {
  const text = userText(content);
  if (!text?.startsWith("This session is being continued from a previous conversation")) return null;
  const at = text.indexOf("Summary:");
  return (at < 0 ? text : text.slice(at + "Summary:".length)).trim() || null;
}

/** A queue the SDK reads user messages from, for as long as the session lives. */
class Inbox implements AsyncIterable<SDKUserMessage> {
  private items: SDKUserMessage[] = [];
  private wake: (() => void) | null = null;
  private ended = false;

  push(text: string, images: Attachment[] = [], ahead?: string) {
    this.items.push({
      type: "user",
      message: { role: "user", content: images.length || ahead ? userContent(text, images, ahead) : text },
      parent_tool_use_id: null,
    } as SDKUserMessage);
    this.wake?.();
  }

  end() {
    this.ended = true;
    this.wake?.();
  }

  async *[Symbol.asyncIterator]() {
    while (true) {
      const next = this.items.shift();
      if (next) {
        yield next;
        continue;
      }
      if (this.ended) return;
      await new Promise<void>((resolve) => (this.wake = resolve));
      this.wake = null;
    }
  }
}

type Pending = {
  item: ApprovalItem;
  suggestions: PermissionUpdate[] | undefined;
  input: Record<string, unknown>;
  resolve: (result: PermissionResult) => void;
};

type Asked = { item: QuestionItem; input: Record<string, unknown>; resolve: (result: PermissionResult) => void };

class ClaudeSession implements Session {
  private inbox = new Inbox();
  private abort = new AbortController();
  private q: Query;
  private emit: (event: AdapterEvent) => void;
  private cwd: string;
  private mode: Mode;
  private running = false;
  private closing = false;
  private pending = new Map<string, Pending>();
  private asked = new Map<string, Asked>();
  private tools = new Map<string, ToolItem>();
  /** Every tool call without a result yet, a subagent's too. */
  private calls = new Map<string, { name: string; inAgent: boolean }>();
  /** Streamed text item ids for each API message, in block order. */
  private streamed = new Map<string, string[]>();
  private claimed = new Map<string, number>();
  private blockIds = new Map<number, string>();
  /** Thinking blocks streaming in the current message, by block index. */
  private thinking = new Map<number, { id: string; text: string; startedAt: string }>();
  /** Tools being written in the current message, by block index, until the file they are for is known. */
  private writing = new Map<number, { name: string; json: string; at?: string }>();
  /** Messages whose thinking was streamed, so the whole message doesn't add it again. */
  private thoughtIn = new Set<string>();
  private currentMessage: string | null = null;
  private resetsAt: string | null = null;
  private reported = false;
  /** The person pressed Stop, so the error the CLI ends that turn with is expected. */
  private stopping = false;
  private counter = 0;
  /** The model has answered since this session started, or since the model changed. */
  private answered = false;
  private measured = 0;
  /** Tokens before the compaction whose summary comes next. */
  private compactedFrom: number | null = null;

  constructor(options: StartOptions) {
    this.emit = options.emit;
    this.cwd = options.cwd;
    this.mode = options.mode;
    this.q = query({
      prompt: this.inbox,
      options: {
        cwd: options.cwd,
        env: options.env,
        pathToClaudeCodeExecutable: options.bin,
        model: options.model ?? undefined,
        effort: options.effort ?? undefined,
        permissionMode: permissionMode(options.mode),
        allowDangerouslySkipPermissions: true,
        resume: options.resume ?? undefined,
        mcpServers: options.mcp ? { [MCP_NAME]: { type: "stdio", ...options.mcp } } : undefined,
        settings: switchSettings(options.switches),
        // On the command line, which every version reads. There is nothing in them to hide.
        settingsDelivery: "argv",
        includeHookEvents: true,
        includePartialMessages: true,
        // Thinking is shown in the transcript, so ask for its summarized text rather than none.
        thinking: { type: "adaptive", display: "summarized" },
        systemPrompt: { type: "preset", preset: "claude_code", append: THREAD_INSTRUCTIONS },
        abortController: this.abort,
        canUseTool: this.canUseTool,
        stderr: (data) => console.error(`[claude] ${data.trimEnd()}`),
      },
    });
    void this.read();
  }

  send(text: string, images?: Attachment[], ahead?: string) {
    this.inbox.push(text, images, ahead);
    this.begin();
  }

  compact(keep: string | null) {
    this.inbox.push(`/compact ${keep?.replace(/\s+/g, " ") ?? ""}`.trim());
    this.begin();
  }

  private begin() {
    if (this.running) return;
    this.running = true;
    this.reported = false;
    this.emit({ type: "turnStarted" });
  }

  /** Asks how full the context is. Only the latest answer counts. */
  private async measure() {
    const mine = ++this.measured;
    try {
      const usage = await this.q.getContextUsage({ detail: "summary" });
      if (mine === this.measured && !this.closing) this.emit({ type: "context", context: contextOf(usage, this.answered) });
    } catch {
      // An older CLI that can't say, or a session that just ended.
    }
  }

  respond(approvalId: string, decision: Decision) {
    const pending = this.pending.get(approvalId);
    if (!pending) return;
    this.pending.delete(approvalId);
    this.emit({ type: "item", item: { ...pending.item, decision } });
    if (decision === "deny") {
      pending.resolve({ behavior: "deny", message: "The person denied this in FlowADE." });
    } else {
      pending.resolve({
        behavior: "allow",
        updatedInput: pending.input,
        updatedPermissions: decision === "always" ? pending.suggestions : undefined,
      });
    }
  }

  answer(itemId: string, reply: QuestionReply) {
    const asked = this.asked.get(itemId);
    if (!asked) return;
    this.asked.delete(itemId);
    this.emit({ type: "item", item: settled(asked.item, reply) });
    asked.resolve(questionResult(asked.input, reply));
  }

  async interrupt() {
    this.stopping = this.running;
    // Sent before anything waiting is closed, or Claude would go on from the closed question.
    const stopped = this.q.interrupt().catch(() => undefined);
    this.denyPending("The person stopped this turn.");
    await stopped;
  }

  async setMode(mode: Mode) {
    this.mode = mode;
    await this.q.setPermissionMode(permissionMode(mode));
  }

  async setModel(model: string | null) {
    this.answered = false;
    await this.q.setModel(model ?? undefined);
  }

  async setEffort(effort: Effort | null) {
    // The session's own layer of settings, as /effort sets it; null goes back to the model's default.
    await this.q.applyFlagSettings({ effortLevel: effort });
  }

  close() {
    this.closing = true;
    this.denyPending("The thread was closed.");
    this.inbox.end();
    this.abort.abort();
  }

  private denyPending(message: string) {
    for (const [id, pending] of this.pending) {
      this.emit({ type: "item", item: { ...pending.item, decision: "deny" } });
      pending.resolve({ behavior: "deny", message });
      this.pending.delete(id);
    }
    for (const id of this.asked.keys()) this.answer(id, "skip");
  }

  private canUseTool: CanUseTool = async (name, input, options) => {
    const toolUseID = (options as { toolUseID?: string }).toolUseID ?? `call-${++this.counter}`;
    // FlowADE's own tools answer to its External access settings, which ask the person
    // themselves before a deletion. A read only thread may only read.
    if (name.startsWith(`mcp__${MCP_NAME}__`)) {
      const tool = name.slice(`mcp__${MCP_NAME}__`.length);
      if (this.mode === "readOnly" && !READ_TOOLS.includes(tool)) {
        return { behavior: "deny", message: "This thread is read only, so it can't change FlowADE's notes and cards or click and type in web pages." };
      }
      return { behavior: "allow", updatedInput: input };
    }
    if (name === "ExitPlanMode" && this.mode === "readOnly") {
      // Read only means no edits. Show the plan and leave the decision to the person.
      const plan = str(input.plan);
      if (plan) this.emit({ type: "item", item: { type: "text", id: `plan:${toolUseID}`, text: plan } });
      return {
        behavior: "deny",
        message:
          "This thread is read only. The plan is shown to the person; stop here and wait for them to switch the thread to editing.",
      };
    }
    if (name === ASK_TOOL) {
      const item = questionItem(`question:${toolUseID}`, input);
      if (!item) return { behavior: "deny", message: "That question had no text to show the person." };
      return new Promise<PermissionResult>((resolve) => {
        this.asked.set(item.id, { item, input, resolve });
        this.emit({ type: "item", item });
        options.signal.addEventListener("abort", () => this.answer(item.id, "skip"));
      });
    }
    // Claude Code still checks some deletes when permissions are bypassed. Full access never asks, as with Codex.
    if (this.mode === "fullAccess") return { behavior: "allow", updatedInput: input };
    const reasonType = (options as { decisionReasonType?: string }).decisionReasonType;
    const id = `approval:${toolUseID}`;
    const item: ApprovalItem = {
      type: "approval",
      id,
      decision: null,
      cwd: null,
      command: null,
      diff: null,
      detail: null,
      kind: "tool",
      title: `Claude wants to use ${name}`,
    };
    const reason = safetyReason(options.decisionReason, reasonType);
    if (reason) item.reason = reason;
    if (options.suppressAlwaysAllowRule) item.onceOnly = true;
    if (name === "Bash") {
      Object.assign(item, {
        kind: "command",
        title: "Claude wants to run a command",
        command: str(input.command),
        cwd: this.cwd,
        detail: str(input.description) || null,
      });
    } else if (name === "Write" || name === "Edit" || name === "MultiEdit" || name === "NotebookEdit") {
      const diff = toolDiff(name, input, this.cwd);
      const target = shortPath(str(input.file_path) || str(input.notebook_path), this.cwd);
      Object.assign(item, {
        kind: "edit",
        title: `Claude wants to ${name === "Write" && !diff?.removed ? "create" : "edit"} ${target.split("/").pop()}`,
        diff,
        detail: target,
      });
    } else if (name === "WebFetch") {
      Object.assign(item, { title: "Claude wants to fetch a page", detail: str(input.url) });
    } else if (options.decisionReason || options.blockedPath) {
      item.detail = options.blockedPath ?? options.decisionReason ?? null;
    }
    return new Promise<PermissionResult>((resolve) => {
      this.pending.set(id, { item, suggestions: options.suggestions, input, resolve });
      this.emit({ type: "item", item });
      options.signal.addEventListener("abort", () => {
        if (!this.pending.has(id)) return;
        this.pending.delete(id);
        this.emit({ type: "item", item: { ...item, decision: "deny" } });
        resolve({ behavior: "deny", message: "Cancelled." });
      });
    });
  };

  private async read() {
    try {
      for await (const message of this.q) this.handle(message);
      if (!this.closing && this.running) this.endTurn();
      this.emit({ type: "exit", code: 0 });
    } catch (error) {
      if (this.closing) {
        this.emit({ type: "exit", code: null });
        return;
      }
      const text = error instanceof Error ? error.message : String(error);
      const code = /code (\d+)/.exec(text)?.[1];
      this.problem({
        kind: "crashed",
        title: "The Claude Code CLI stopped unexpectedly",
        detail: `${code ? `Exit code ${code}. ` : ""}The transcript is saved up to the last message. Send a message to start it again.`,
      });
      if (this.running) this.endTurn();
      this.emit({ type: "exit", code: code ? Number(code) : null });
    }
  }

  private problem(problem: { kind: NoticeKind; title: string; detail: string }) {
    if (this.reported) return;
    this.reported = true;
    this.emit({ type: "problem", ...problem, resetsAt: problem.kind === "usageLimit" ? this.resetsAt : null });
  }

  private endTurn() {
    this.running = false;
    this.calls.clear();
    this.denyPending("The turn ended.");
    this.emit({ type: "turnEnded" });
  }

  /**
   * Whether a hook, named like "PreToolUse:Bash", ran for a subagent's step. Claude Code doesn't say,
   * so it goes by whose calls of that tool are open. When it can't be told, the hook is shown.
   */
  private isInAgent(hook: string) {
    const open = [...this.calls.values()].filter((call) => call.name === hook.slice(hook.indexOf(":") + 1));
    return open.length > 0 && open.every((call) => call.inAgent);
  }

  private handle(message: SDKMessage) {
    switch (message.type) {
      case "system":
        if (message.subtype === "init") this.emit({ type: "session", sessionId: message.session_id });
        else if (message.subtype === "status") {
          if (message.status === "compacting") this.emit({ type: "compaction", state: "started" });
          if (message.compact_result === "failed")
            this.emit({ type: "compaction", state: "failed", error: message.compact_error || "Claude Code didn't say why." });
        } else if (message.subtype === "compact_boundary") {
          this.compactedFrom = message.compact_metadata.pre_tokens;
          this.emit({ type: "compaction", state: "done", before: this.compactedFrom, summary: null });
          void this.measure();
        } else if (message.subtype === "hook_response") {
          const item = hookResult(message);
          if (item && !this.isInAgent(message.hook_name)) this.emit({ type: "item", item });
        }
        return;
      case "rate_limit_event": {
        const info = message.rate_limit_info;
        if (info.status === "rejected" && info.resetsAt) {
          this.resetsAt = new Date(info.resetsAt * 1000).toISOString();
        }
        return;
      }
      case "stream_event":
        if (message.parent_tool_use_id) return;
        this.stream(message.event as unknown as { type: string; [key: string]: unknown });
        return;
      case "assistant":
        for (const block of message.message.content) {
          if (block.type === "tool_use") this.calls.set(block.id, { name: block.name, inAgent: message.parent_tool_use_id !== null });
        }
        if (message.parent_tool_use_id) return;
        this.assistant(message);
        return;
      case "user":
        if (Array.isArray(message.message.content)) {
          for (const block of message.message.content) if (block.type === "tool_result") this.calls.delete(block.tool_use_id);
        }
        if (message.parent_tool_use_id) return;
        if (this.compactedFrom !== null) {
          const summary = summaryIn(message.message.content);
          if (summary) {
            this.emit({ type: "compaction", state: "done", before: this.compactedFrom, summary });
            this.compactedFrom = null;
          }
        }
        this.toolResults(message.message.content);
        return;
      case "result":
        if (message.is_error && message.subtype !== "success" && !this.stopping) {
          const detail = message.errors?.join("\n") || "The turn ended with an error.";
          if (!/interrupt/i.test(detail)) this.problem({ kind: "error", title: "Claude stopped with an error", detail });
        }
        this.stopping = false;
        void this.measure();
        if (!message.queued_turn_count) this.endTurn();
        return;
    }
  }

  // Streaming text: one item per text block, filled in by deltas.
  private stream(event: { type: string; [key: string]: unknown }) {
    if (event.type === "message_start") {
      this.currentMessage = (event.message as { id: string }).id;
      this.blockIds.clear();
      this.thinking.clear();
      this.writing.clear();
      return;
    }
    if (event.type === "message_stop") {
      this.answered = true;
      void this.measure();
      return;
    }
    const index = event.index as number;
    if (event.type === "content_block_start") {
      const block = event.content_block as { type: string; name?: string };
      if (block.type === "thinking" && this.currentMessage) {
        const thought = { id: `thinking:${this.currentMessage}:${index}`, text: "", startedAt: new Date().toISOString() };
        this.thinking.set(index, thought);
        this.thoughtIn.add(this.currentMessage);
        this.emit({ type: "item", item: { type: "thinking", ...thought, endedAt: null } });
        return;
      }
      if (block.type === "tool_use" && block.name && block.name !== ASK_TOOL) {
        const step = describeTool(block.name, {}, this.cwd);
        if (!step) return;
        this.emit({ type: "step", kind: step.kind, target: null });
        if (/^(read|edit|write|run)$/.test(step.kind)) this.writing.set(index, { name: block.name, json: "" });
        return;
      }
      if (block.type !== "text" || !this.currentMessage) return;
      const ids = this.streamed.get(this.currentMessage) ?? [];
      const id = `text:${this.currentMessage}:${ids.length}`;
      ids.push(id);
      this.streamed.set(this.currentMessage, ids);
      this.blockIds.set(index, id);
      this.emit({ type: "item", item: { type: "text", id, text: "" } });
      return;
    }
    if (event.type === "content_block_delta") {
      const delta = event.delta as { type: string; text?: string; thinking?: string; partial_json?: string };
      const thought = this.thinking.get(index);
      if (delta.type === "thinking_delta" && thought && delta.thinking) {
        thought.text += delta.thinking;
        this.emit({ type: "delta", id: thought.id, text: delta.thinking });
        return;
      }
      const writing = this.writing.get(index);
      if (delta.type === "input_json_delta" && writing) {
        const from = writing.json.length;
        writing.json += delta.partial_json ?? "";
        if (writing.name === "Bash") {
          // A command can write whole pages, so it says which one it is at as it goes.
          if (!/\.(html|css)\W/.test(writing.json.slice(Math.max(0, from - 6)))) return;
          const files = designsWritten(writing.json, this.cwd);
          if (!files.length || files.at(-1) === writing.at) return;
          writing.at = files.at(-1);
          this.emit({ type: "step", kind: "run", target: null, files });
          return;
        }
        const file = writtenFile(writing.json);
        const step = file && describeTool(writing.name, { file_path: file }, this.cwd);
        // The file comes first, and what goes in it can be long.
        if (step || writing.json.length > 4000) this.writing.delete(index);
        if (step) this.emit({ type: "step", kind: step.kind, target: step.target });
        return;
      }
      const id = this.blockIds.get(index);
      if (delta.type === "text_delta" && id && delta.text) this.emit({ type: "delta", id, text: delta.text });
      return;
    }
    if (event.type === "content_block_stop") {
      const thought = this.thinking.get(index);
      if (!thought) return;
      this.thinking.delete(index);
      this.emit({ type: "item", item: { type: "thinking", ...thought, endedAt: new Date().toISOString() } });
    }
  }

  private assistant(message: Extract<SDKMessage, { type: "assistant" }>) {
    if (message.error) {
      this.problem(problemFor(message.error, this.resetsAt));
      return;
    }
    const messageId = message.message.id;
    for (const [index, block] of message.message.content.entries()) {
      if (block.type === "thinking") {
        // Streamed thinking already has its item; this covers a message that wasn't streamed.
        if (this.thoughtIn.has(messageId) || !block.thinking.trim()) continue;
        this.emit({
          type: "item",
          item: { type: "thinking", id: `thinking:${messageId}:${index}`, text: block.thinking, startedAt: null, endedAt: new Date().toISOString() },
        });
      } else if (block.type === "text") {
        // The SDK may send a message's blocks one at a time; match them to the streamed ids in order.
        const ids = this.streamed.get(messageId) ?? [];
        const used = this.claimed.get(messageId) ?? 0;
        const id = ids[used] ?? `text:${messageId}:${used}`;
        this.claimed.set(messageId, used + 1);
        this.emit({ type: "item", item: { type: "text", id, text: block.text } });
      } else if (block.type === "tool_use") {
        if (block.name === ASK_TOOL) continue;
        const input = (block.input ?? {}) as Record<string, unknown>;
        const shown = describeTool(block.name, input, this.cwd);
        if (!shown) continue;
        const item: ToolItem = {
          type: "tool",
          id: `tool:${block.id}`,
          ...shown,
          status: "running",
          diff: shown.kind === "edit" || shown.kind === "write" ? toolDiff(block.name, input, this.cwd) : null,
          output: null,
        };
        this.tools.set(block.id, item);
        this.emit({ type: "item", item });
      }
    }
  }

  private toolResults(content: unknown) {
    if (!Array.isArray(content)) return;
    for (const block of content as { type: string; tool_use_id?: string; is_error?: boolean; content?: unknown }[]) {
      if (block.type !== "tool_result" || !block.tool_use_id) continue;
      const item = this.tools.get(block.tool_use_id);
      if (!item) continue;
      this.tools.delete(block.tool_use_id);
      const text = Array.isArray(block.content)
        ? (block.content as { type: string; text?: string }[])
            .filter((part) => part.type === "text")
            .map((part) => part.text ?? "")
            .join("\n")
        : str(block.content);
      const showOutput = item.kind === "run" || block.is_error;
      this.emit({
        type: "item",
        item: { ...item, status: block.is_error ? "failed" : "done", output: showOutput ? tail(text) : null },
      });
    }
  }
}

const modelCache = new Map<string, { at: number; models: Model[] }>();

/** Drops the cached model list, after the CLI was updated and may offer new models. */
export function forgetClaudeModels() {
  modelCache.clear();
}

const EFFORTS = ["low", "medium", "high", "xhigh", "max"] as const;

async function listModels(bin: string, env: Record<string, string>): Promise<Model[]> {
  const cached = modelCache.get(bin);
  if (cached && Date.now() - cached.at < 10 * 60_000) return cached.models;
  const abort = new AbortController();
  const idle = new Inbox();
  const q = query({
    prompt: idle,
    options: { pathToClaudeCodeExecutable: bin, env, abortController: abort, persistSession: false },
  });
  try {
    const timeout = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("Claude took too long to list its models")), 15_000),
    );
    const found = await Promise.race([q.supportedModels(), timeout]);
    const models: Model[] = found.map((model) => {
      const isDefault = model.value === "default";
      // "Default (recommended)" says nothing on its own; name the model it stands for.
      const name = isDefault ? (model.description.split(" · ")[0] ?? model.displayName) : model.displayName;
      const efforts = EFFORTS.filter((level) => model.supportedEffortLevels?.includes(level));
      return modelOf({
        id: model.value,
        name,
        isDefault,
        hint: isDefault ? (model.description.split(" · ")[1] ?? "") : model.description,
        // Aliases (opus, sonnet) follow the newest version; a pinned id is an older one.
        older: !isDefault && /\d/.test(model.value),
        efforts: model.supportsEffort === false ? [] : efforts,
      });
    });
    modelCache.set(bin, { at: Date.now(), models });
    return models;
  } finally {
    idle.end();
    abort.abort();
  }
}

/** What the CLI adds to a command that the SDK's type leaves out. */
type Command = SlashCommand & { source?: string; descriptionEnding?: string };

/** What the hooks listing holds, as far as it is read here. The SDK doesn't document it, so all of it may be missing. */
type HooksListing = {
  hooks?: { event?: string; matcher?: string; source?: string; sourceLabel?: string; pluginName?: string; commandText?: string }[];
  policy?: { disabledByPolicy?: boolean; managedOnly?: boolean; pluginOnly?: boolean };
  errors?: { file?: string; message?: string }[];
};
type SettingsListing = { sources?: { source: string; settings: Settings }[] };
type Unlisted = { getHooksListing?(): Promise<HooksListing>; getSettings?(): Promise<SettingsListing> };

/** A name in the CLI's lists of sources, as FlowADE's own. */
function sourceOf(source: string | undefined, plugin: string | null, label: string | null = null): ExtensionSource {
  if (plugin) return { kind: "plugin", name: plugin };
  switch (source) {
    case "project":
    case "local":
    case "projectSettings":
    case "localSettings":
      return { kind: "project", name: null };
    case "user":
    case "userSettings":
      return { kind: "personal", name: null };
    case "synced":
    case "syncedSkills":
      return { kind: "personal", name: "claude.ai" };
  }
  return { kind: "agent", name: label };
}

type SkillFile = NonNullable<SDKControlGetContextUsageResponse["skills"]>["skillFrontmatter"][number];

/** The skills among Claude's commands. `files` is what it says about those the model is told of. */
export function skillsIn(commands: Command[], files: SkillFile[]): Skill[] {
  return commands.flatMap((command) => {
    const { name } = command;
    // Claude Code's own, and prompts from MCP servers.
    if (command.builtin || name.startsWith("mcp__") || name.endsWith(" (MCP)") || command.source === "mcp") return [];
    const file = files.find((one) => one.name === name && one.source !== "built-in");
    // Only a plugin's skill comes without a source, and its name begins with the plugin's.
    const plugin = file?.pluginName ?? (command.source ? null : (/^([^:]+):/.exec(name)?.[1] ?? null));
    let description = command.description;
    const ending = command.descriptionEnding;
    if (ending && description.endsWith(ending)) description = description.slice(0, -ending.length);
    if (plugin && description.startsWith(`(${plugin}) `)) description = description.slice(plugin.length + 3);
    return { name, description, hint: command.argumentHint || null, source: sourceOf(command.source ?? file?.source, plugin), path: file?.path ?? null, on: true };
  });
}

/** Claude's hooks. `off`: the person's own settings have them all off. */
export function hooksIn(listing: HooksListing, off: boolean, files: Record<string, string>): Hook[] {
  const { disabledByPolicy, managedOnly, pluginOnly } = listing.policy ?? {};
  const seen = new Map<string, number>();
  return (listing.hooks ?? []).flatMap((hook) => {
    const { event, source = "", commandText: command } = hook;
    // A session's own hooks aren't in any file of the person's.
    if (!event || !command || source === "sessionHook") return [];
    const plugin = hook.pluginName?.split("@")[0] || null;
    const fixed = source === "policySettings";
    const key = [event, hook.matcher ?? "", hook.pluginName ?? source, command].join(":");
    // The same hook can be written twice.
    const nth = (seen.get(key) ?? 0) + 1;
    seen.set(key, nth);
    return {
      id: nth > 1 ? `${key}#${nth}` : key,
      event,
      matcher: hook.matcher || null,
      command,
      source: sourceOf(source, plugin, hook.sourceLabel ?? null),
      path: files[source] ?? null,
      on: !disabledByPolicy && (fixed || (!off && !managedOnly && (!pluginOnly || plugin !== null))),
      trust: null,
      version: null,
      fixed,
    };
  });
}

async function listExtensions(bin: string, env: Record<string, string>, cwd: string): Promise<Extensions> {
  const abort = new AbortController();
  const idle = new Inbox();
  const q = query({
    prompt: idle,
    options: {
      cwd,
      pathToClaudeCodeExecutable: bin,
      env,
      abortController: abort,
      persistSession: false,
      // Looking at the hooks shouldn't run those for a session that starts or ends.
      settings: { disableAllHooks: true },
      settingsDelivery: "argv",
    },
  });
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("Claude took too long to list its skills and hooks")), 15_000);
  });
  const { getHooksListing, getSettings } = q as Unlisted;
  try {
    const [commands, usage, listing, settings] = await Promise.race([
      Promise.all([
        q.supportedCommands(),
        // An older CLI can't answer the rest.
        q.getContextUsage({ detail: "summary" }).catch(() => null),
        getHooksListing?.call(q).catch(() => null),
        getSettings?.call(q).catch(() => null),
      ]),
      timeout,
    ]);
    const problems = (listing?.errors ?? []).map(({ file, message }) => `Claude Code can't read ${file ?? "one of its settings files"}: ${message ?? "it didn't say why"}`);
    if (!listing) problems.push("This version of Claude Code can't list its hooks. Update it to see them here.");
    if (listing?.policy?.managedOnly) problems.push("Your organization lets only its own hooks run, and Claude Code doesn't list those.");
    // The listing's own word on this is about FlowADE's setting above. One file that says so is enough.
    const off = (settings?.sources ?? []).some(({ source, settings }) => source !== "flagSettings" && settings.disableAllHooks === true);
    const written = {
      userSettings: join(env.CLAUDE_CONFIG_DIR ?? join(homedir(), ".claude"), "settings.json"),
      projectSettings: join(cwd, ".claude", "settings.json"),
      localSettings: join(cwd, ".claude", "settings.local.json"),
    };
    const files = Object.fromEntries(Object.entries(written).filter(([, file]) => existsSync(file)));
    return {
      skills: skillsIn(commands, usage?.skills?.skillFrontmatter ?? []),
      hooks: hooksIn(listing ?? {}, off, files),
      switches: { skills: true, hooks: "all" },
      problems,
    };
  } finally {
    clearTimeout(timer);
    idle.end();
    abort.abort();
  }
}

/** One answer from the smallest model. It isn't saved, so it never shows up as a session. */
async function askSmall(bin: string, env: Record<string, string>, system: string, text: string, within = 30_000, signal?: AbortSignal): Promise<string> {
  signal?.throwIfAborted();
  const abort = new AbortController();
  const stop = () => abort.abort();
  signal?.addEventListener("abort", stop);
  const timer = setTimeout(() => abort.abort(), within);
  try {
    const q = query({
      prompt: text,
      options: {
        pathToClaudeCodeExecutable: bin,
        env,
        // Away from any project, whose instructions and hooks have no part in this.
        cwd: tmpdir(),
        settingSources: [],
        tools: [],
        model: "haiku",
        systemPrompt: system,
        thinking: { type: "disabled" },
        maxTurns: 1,
        persistSession: false,
        abortController: abort,
      },
    });
    for await (const message of q) {
      if (message.type !== "result") continue;
      if (message.subtype === "success" && !message.is_error) return message.result;
      throw new Error(message.subtype === "success" ? message.result : message.errors.join("\n"));
    }
    throw new Error("Claude gave no answer");
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", stop);
  }
}

// ── Import ──

/** User text Claude Code writes itself: slash command echoes, local output, reminders. */
const MACHINE_TEXT =
  /^\s*(<(command-|local-command-|system-reminder|task-notification|bash-|user-memory)|This session is being continued from a previous conversation)/;

function userText(content: unknown): string | null {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return null;
  const parts = (content as { type: string; text?: string }[]).filter((part) => part.type === "text").map((p) => p.text ?? "");
  return parts.length ? parts.join("\n") : null;
}

/**
 * A Claude Code session's saved messages as transcript items. Subagent turns and the
 * CLI's own bookkeeping are left out, as they are in a live thread.
 */
export function historyItems(messages: SessionMessage[], cwd: string): Item[] {
  const items: Item[] = [];
  const tools = new Map<string, number>();
  for (const message of messages) {
    if (message.parent_tool_use_id) continue;
    const body = message.message as { content?: unknown; id?: string } | null;
    if (!body) continue;
    if (message.type === "user") {
      const origin = (message as { origin?: { kind?: string } }).origin?.kind;
      const text = userText(body.content);
      if (text?.trim() && (!origin || origin === "human") && !MACHINE_TEXT.test(text)) {
        const at = (message as { timestamp?: string }).timestamp ?? "";
        items.push({ type: "user", id: `user:${message.uuid}`, text: text.trim(), at });
      }
      if (!Array.isArray(body.content)) continue;
      for (const block of body.content as { type: string; tool_use_id?: string; is_error?: boolean; content?: unknown }[]) {
        if (block.type !== "tool_result" || !block.tool_use_id) continue;
        const at = tools.get(block.tool_use_id);
        const tool = at === undefined ? null : items[at];
        if (!tool || tool.type !== "tool") continue;
        const output = userText(block.content) ?? "";
        items[at!] = {
          ...tool,
          status: block.is_error ? "failed" : "done",
          output: tool.kind === "run" || block.is_error ? tail(output) : null,
        };
      }
    } else if (message.type === "assistant" && Array.isArray(body.content)) {
      let index = 0;
      for (const block of body.content as {
        type: string;
        text?: string;
        thinking?: string;
        id?: string;
        name?: string;
        input?: unknown;
      }[]) {
        if (block.type === "thinking" && block.thinking?.trim()) {
          // How long it took isn't kept in the session, so history thinking has no times.
          items.push({ type: "thinking", id: `thinking:${message.uuid}:${index}`, text: block.thinking, startedAt: null, endedAt: null });
        } else if (block.type === "text" && block.text?.trim()) {
          items.push({ type: "text", id: `text:${message.uuid}:${index++}`, text: block.text });
        } else if (block.type === "tool_use" && block.id && block.name) {
          const input = (block.input ?? {}) as Record<string, unknown>;
          const shown = describeTool(block.name, input, cwd);
          if (!shown) continue;
          tools.set(block.id, items.length);
          items.push({
            type: "tool",
            id: `tool:${block.id}`,
            ...shown,
            // A tool with no saved result ran when the session ended; it isn't running now.
            status: "done",
            diff: shown.kind === "edit" || shown.kind === "write" ? toolDiff(block.name, input, cwd) : null,
            output: null,
          });
        }
      }
    }
  }
  return items;
}

/** Runs `work` with this process's env pointed at the person's Claude config folder. */
async function inConfig<T>(env: Record<string, string>, work: () => Promise<T>): Promise<T> {
  const previous = process.env.CLAUDE_CONFIG_DIR;
  // The SDK reads the config folder from this process's env, not the env it passes the CLI.
  if (env.CLAUDE_CONFIG_DIR) process.env.CLAUDE_CONFIG_DIR = env.CLAUDE_CONFIG_DIR;
  try {
    return await work();
  } finally {
    if (previous === undefined) delete process.env.CLAUDE_CONFIG_DIR;
    else process.env.CLAUDE_CONFIG_DIR = previous;
  }
}

/** Claude's folder name for a project path, the CLI's own rule. Long paths get a hash we don't reproduce. */
export function projectFolderName(path: string): string | null {
  const name = path.replace(/[^a-zA-Z0-9]/g, "-");
  return name.length <= 200 ? name : null;
}

/** Points every entry that ran in `from` (or below it) at `to` instead. */
export function rehomeLines(text: string, from: string, to: string): string {
  return text
    .split("\n")
    .map((line) => {
      if (!line.includes('"cwd"')) return line;
      try {
        const entry = JSON.parse(line) as { cwd?: unknown };
        if (typeof entry.cwd !== "string") return line;
        if (entry.cwd !== from && !entry.cwd.startsWith(`${from}/`)) return line;
        return JSON.stringify({ ...entry, cwd: to });
      } catch {
        return line;
      }
    })
    .join("\n");
}

/**
 * Copies a session so it resumes from `to`: the SDK forks it (a new id, beside the
 * original), then the copy moves into `to`'s project folder with its entries pointed
 * there. The original session isn't changed.
 */
async function rehome(env: Record<string, string>, session: { id: string; cwd: string }, to: string): Promise<string> {
  const target = projectFolderName(to);
  if (!target) throw new Error(`${to} is too long a path for Claude Code to resume a copied session in.`);
  return inConfig(env, async () => {
    const root = join(process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), ".claude"), "projects");
    const { sessionId } = await forkSession(session.id);
    const source = readdirSync(root)
      .map((folder) => join(root, folder, `${sessionId}.jsonl`))
      .find((file) => existsSync(file));
    if (!source) throw new Error("Claude Code copied the session but the copy couldn't be found.");
    const folder = join(root, target);
    mkdirSync(folder, { recursive: true });
    const file = join(folder, `${sessionId}.jsonl`);
    if (source !== file) {
      writeFileSync(file, rehomeLines(readFileSync(source, "utf8"), session.cwd, to));
      rmSync(source);
      // Subagent transcripts sit in a folder named for the session.
      const extra = source.replace(/\.jsonl$/, "");
      if (existsSync(extra)) renameSync(extra, file.replace(/\.jsonl$/, ""));
    }
    if (!(await getSessionInfo(sessionId, { dir: to }))) {
      throw new Error(`Claude Code can't find the copied session from ${to}.`);
    }
    return sessionId;
  });
}

async function findSessions(env: Record<string, string>): Promise<Omit<FoundSession, "providerId">[]> {
  return inConfig(env, async () => {
    const found = await listSessions();
    return found
      .filter((session) => session.cwd)
      .map((session) => ({
        id: session.sessionId,
        title: titleOf(session.customTitle || session.summary || session.firstPrompt || "Untitled session"),
        cwd: session.cwd!,
        branch: session.gitBranch && session.gitBranch !== "HEAD" ? session.gitBranch : null,
        model: null,
        createdAt: new Date(session.createdAt ?? session.lastModified).toISOString(),
        updatedAt: new Date(session.lastModified).toISOString(),
        bytes: session.fileSize ?? null,
      }));
  });
}

/** One line, cut at a word, for a session title. */
export function titleOf(text: string, max = 80): string {
  const line = text.trim().split("\n")[0]!.trim();
  if (line.length <= max) return line;
  const cut = line.slice(0, max);
  const space = cut.lastIndexOf(" ");
  return `${(space > max / 2 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

export const claude: Adapter = {
  models: async (provider, env) => (provider.path ? listModels(provider.path, env) : []),
  start: (options) => new ClaudeSession(options),
  extensions: async (provider, env, cwd) => listExtensions(provider.path!, env, cwd),
  ask: async (provider, env, system, text, within, signal) => askSmall(provider.path!, env, system, text, within, signal),
  sessions: async (_provider, env) => findSessions(env),
  history: async (_provider, _env, session) =>
    historyItems(await getSessionMessages(session.id, { dir: session.cwd }), session.cwd),
  rehome: async (_provider, env, session, to) => rehome(env, session, to),
};

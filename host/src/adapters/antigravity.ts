// Drives `agy acp`, Google's Antigravity CLI over the Agent Client Protocol: JSON-RPC over
// stdio. One process per session holds one conversation; each `send` is a prompt on it.
import { readFileSync } from "node:fs";
import { basename, isAbsolute, join } from "node:path";
import { calledIn } from "../../../shared/extensions";
import type { Attachment, Decision, Effort, FileDiff, Item, ItemOf, Mode, Model } from "../../../shared/protocol";
import { exec } from "../exec";
import { extensionsIn } from "./antigravity-extensions";
import type {
  AcpToolKind,
  ConfigOption,
  ConfigResponse,
  ContentBlock,
  PermissionOption,
  PermissionOutcome,
  PermissionParams,
  PromptResponse,
  SessionNotification,
  SessionResponse,
  StopReason,
  ToolCallUpdate,
} from "./antigravity-protocol";
import { shortPath } from "./claude";
import { fromStrings, lineOf, tail } from "./diff";
import { describeFlowadeTool, READ_TOOLS } from "./flowade-tools";
import { hookItem } from "./hooks";
import { THREAD_INSTRUCTIONS } from "./instructions";
import { Rpc, RpcError, type RequestId } from "./json-rpc";
import { MCP_NAME, modelOf, type Adapter, type AdapterEvent, type McpLaunch, type Session, type StartOptions } from "./types";

type ToolItem = ItemOf<"tool">;
type ApprovalItem = ItemOf<"approval">;
type Problem = Extract<AdapterEvent, { type: "problem" }>;
type Message = { text: string; images: Attachment[]; ahead?: string };

// ── Pure mapping ────────────────────────────────────────────────────────────

/**
 * Antigravity's mode for each composer mode. It has none that only reads (its plan mode
 * just asks for a plan first), so in a read only thread `ruling` refuses what it asks for.
 * Full access doesn't use its auto mode, which not every account has.
 */
export function modeId(mode: Mode): "default" | "accept-edits" {
  return mode === "readOnly" || mode === "askEdits" ? "default" : "accept-edits";
}

const record = (value: unknown) => (value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {});
const str = (value: unknown) => (typeof value === "string" && value ? value : null);

/** A call to an MCP server's tool, which all go through Antigravity's `call_mcp_tool`. */
function mcpCall(call: ToolCallUpdate): { server: string; tool: string; args: Record<string, unknown> } | null {
  const input = record(call.rawInput);
  const [server, tool] = [str(input.ServerName), str(input.ToolName)];
  if (!server || !tool) return null;
  if (typeof input.Arguments !== "string") return { server, tool, args: record(input.Arguments) };
  try {
    return { server, tool, args: record(JSON.parse(input.Arguments)) };
  } catch {
    return { server, tool, args: {} };
  }
}

/**
 * The FlowADE tool a call is for. Approving goes by this, so nothing but `call_mcp_tool`
 * may pass for one, such as another server's tool that was given the same two fields.
 */
function flowadeTool(call: ToolCallUpdate): string | null {
  const mcp = mcpCall(call);
  if (mcp?.server !== MCP_NAME) return null;
  if (call.name) return call.name === "call_mcp_tool" ? mcp.tool : null;
  const own = ["ServerName", "ToolName", "Arguments", "toolAction", "toolSummary"];
  return Object.keys(record(call.rawInput)).every((key) => own.includes(key)) ? mcp.tool : null;
}

/** What FlowADE answers by itself when Antigravity asks for permission. Null leaves it to the person. */
export function ruling(mode: Mode, call: ToolCallUpdate): "allowOnce" | "deny" | null {
  const tool = flowadeTool(call);
  // FlowADE's own tools answer to its External access settings, which ask the person
  // themselves before a deletion. A read only thread may only read.
  if (tool) return mode !== "readOnly" || READ_TOOLS.includes(tool) ? "allowOnce" : "deny";
  if (mode === "fullAccess") return "allowOnce";
  if (mode !== "readOnly") return null;
  if (call.kind === "read" || call.kind === "search" || call.kind === "think") return "allowOnce";
  return call.kind === "fetch" ? null : "deny";
}

/** The answer to a permission request. Refusing without an option for it cancels the call. */
export function outcomeFor(decision: Decision, options: PermissionOption[]): PermissionOutcome {
  const kinds: Record<Decision, PermissionOption["kind"][]> = {
    allowOnce: ["allow_once"],
    always: ["allow_always", "allow_once"],
    deny: ["reject_once"],
  };
  const option = kinds[decision].map((kind) => options.find((o) => o.kind === kind)).find(Boolean);
  return option ? { outcome: "selected", optionId: option.optionId } : { outcome: "cancelled" };
}

const SHAPES: Record<AcpToolKind, Pick<ToolItem, "kind" | "title">> = {
  read: { kind: "read", title: "Read" },
  edit: { kind: "edit", title: "Edited" },
  delete: { kind: "edit", title: "Deleted" },
  move: { kind: "edit", title: "Moved" },
  search: { kind: "search", title: "Searched" },
  execute: { kind: "run", title: "Ran" },
  think: { kind: "other", title: "Thought about" },
  fetch: { kind: "fetch", title: "Opened" },
  switch_mode: { kind: "other", title: "Switched to" },
  other: { kind: "other", title: "Called" },
};

const commandOf = (call: ToolCallUpdate) => {
  const input = record(call.rawInput);
  return str(input.CommandLine) ?? str(input.command) ?? str(call.title);
};

const textOf = (block: ContentBlock) => (block.type === "text" ? block.text : "");

function outputOf(call: ToolCallUpdate): string | null {
  const text = (call.content ?? []).map((part) => (part.type === "content" ? textOf(part.content) : "")).filter(Boolean).join("\n");
  return tail(text || str(call.rawOutput));
}

function readText(path: string, cwd: string): string {
  try {
    return readFileSync(isAbsolute(path) ? path : join(cwd, path), "utf8");
  } catch {
    return "";
  }
}

/**
 * The diffs a call carries, one per section it edits. A section is placed by where its text
 * is in the file, which holds the old text until the edit is made and the new text after.
 */
export function diffsOf(call: ToolCallUpdate, cwd: string, read = (path: string) => readText(path, cwd)): (FileDiff & { created: boolean })[] {
  return (call.content ?? []).flatMap((part) => {
    if (part.type !== "diff") return [];
    const [before, after] = [part.oldText ?? "", part.newText];
    const line = lineOf(read(part.path), call.status === "completed" ? after : before);
    return { ...fromStrings(shortPath(part.path, cwd), before, after, line), created: part.oldText == null };
  });
}

/** A tool call as transcript items: one, or one for each section of an edit. */
export function toItems(call: ToolCallUpdate, id: string, cwd: string, read?: (path: string) => string): ToolItem[] {
  const status = call.status === "completed" ? "done" : call.status === "failed" ? "failed" : "running";
  const base = { type: "tool" as const, id, status, diff: null, output: null } satisfies Partial<ToolItem>;
  const failure = status === "failed" ? outputOf(call) : null;
  const mcp = mcpCall(call);
  // FlowADE's own tools: what they did, not their JSON reply.
  if (mcp?.server === MCP_NAME) return [{ ...base, ...describeFlowadeTool(mcp.tool, mcp.args), output: failure }];
  if (mcp) return [{ ...base, kind: "other", title: "Called", target: `${mcp.server} ${mcp.tool}`, output: outputOf(call) }];

  const kind = call.kind ?? "other";
  const shape = SHAPES[kind] ?? SHAPES.other;
  const diffs = diffsOf(call, cwd, read);
  if (diffs.length)
    return diffs.map(({ created, ...diff }, i) => ({
      ...base,
      ...(created ? { kind: "write", title: "Wrote" } : shape),
      // The first keeps the call's own id: a call is often shown before its diffs arrive.
      id: i ? `${id}:${i}` : id,
      target: diff.path,
      diff,
      output: failure,
    }));
  if (kind === "execute") return [{ ...base, ...shape, target: commandOf(call), output: outputOf(call) }];
  const paths = (call.locations ?? []).map((l) => shortPath(l.path, cwd)).join(", ");
  const files = kind === "read" || kind === "edit" || kind === "delete" || kind === "move";
  return [{ ...base, ...shape, target: (files && paths) || str(call.title), output: kind === "other" ? outputOf(call) : failure }];
}

/** Why a hook refused a call. Antigravity says no more of its hooks: one that fails is only in its log. */
function deniedByHook(call: ToolCallUpdate): string | null {
  if (call.status !== "failed") return null;
  return /^tool call denied by pre-tool hook: ([\s\S]+)$/.exec(str(call.rawOutput) ?? "")?.[1] ?? null;
}

/** A permission request as a card for the person. */
export function approvalItem(id: string, { toolCall: call, options }: PermissionParams, cwd: string): ApprovalItem {
  const item: ApprovalItem = {
    type: "approval",
    id,
    kind: "tool",
    title: "Antigravity wants to use a tool",
    command: null,
    cwd: null,
    diff: null,
    detail: str(call.title),
    decision: null,
  };
  if (!options.some((o) => o.kind === "allow_always")) item.onceOnly = true;
  const mcp = mcpCall(call);
  if (mcp) return { ...item, title: `Antigravity wants to use ${mcp.server} ${mcp.tool}`, detail: Object.keys(mcp.args).length ? JSON.stringify(mcp.args, null, 2) : null };
  if (call.kind === "execute") return { ...item, kind: "command", title: "Antigravity wants to run a command", command: commandOf(call), cwd, detail: null };
  if (call.kind === "fetch") return { ...item, title: "Antigravity wants to open a page" };
  if (call.kind === "edit" || call.kind === "delete" || call.kind === "move") {
    const [first, ...rest] = diffsOf(call, cwd);
    const paths = [...new Set([...(call.locations ?? []).map((l) => shortPath(l.path, cwd)), ...(first ? [first, ...rest].map((d) => d.path) : [])])];
    const verb = call.kind === "edit" ? (first?.created ? "create" : "edit") : call.kind;
    const diff = first && { path: first.path, added: 0, removed: 0, patch: "" };
    // The sections of one file read as one diff. Other files are named under it.
    for (const part of diff ? [first, ...rest].filter((d) => d.path === first.path) : []) {
      diff!.added += part.added;
      diff!.removed += part.removed;
      diff!.patch += `${diff!.patch && "\n"}${part.patch}`;
    }
    return {
      ...item,
      kind: "edit",
      title: `Antigravity wants to ${verb} ${paths[0] ? basename(paths[0]) : "files"}`,
      diff: diff ?? null,
      detail: paths.join(", ") || item.detail,
    };
  }
  return item;
}

const problem = (kind: Problem["kind"], title: string, detail: string, resetsAt: string | null = null): Problem => ({ type: "problem", kind, title, detail, resetsAt });

/**
 * A used-up limit. Antigravity says it as the agent's message and ends the turn as usual:
 * "⚠ Individual quota reached. Please upgrade […]. Resets in 3h35m28s."
 */
export function limitIn(text: string, now = Date.now()): Problem | null {
  const said = text.trim();
  if (!/^⚠\s.*\bquota reached\b/i.test(said) || said.includes("\n")) return null;
  const wait = /Resets in ((?:\d+[dhms])+)/i.exec(said)?.[1];
  const units: Record<string, number> = { d: 86_400, h: 3_600, m: 60, s: 1 };
  const seconds = [...(wait ?? "").matchAll(/(\d+)([dhms])/gi)].reduce((sum, [, n, unit]) => sum + Number(n) * units[unit!.toLowerCase()]!, 0);
  return problem("usageLimit", "You've reached your Antigravity usage limit", said.replace(/^⚠\s*/, ""), seconds ? new Date(now + seconds * 1000).toISOString() : null);
}

/** ACP's code for a session that needs signing in first. */
const AUTH_REQUIRED = -32000;

function problemFrom(error: unknown, title: string): Problem {
  const detail = error instanceof Error ? error.message : String(error);
  if (error instanceof RpcError && error.code === AUTH_REQUIRED)
    return problem("signedOut", "Antigravity is signed out", "Nothing is lost. Sign in again and the thread picks up from the last message.");
  return problem("error", title, detail);
}

const STOPS: Partial<Record<StopReason, string>> = {
  max_tokens: "The reply reached the longest the model can write.",
  max_turn_requests: "It reached the most steps one turn can take.",
  refusal: "The model refused to go on with this conversation.",
};

/** ACP takes a server's environment as a list. */
const mcpServers = (mcp: McpLaunch | null) =>
  mcp ? [{ name: MCP_NAME, command: mcp.command, args: mcp.args, env: Object.entries(mcp.env).map(([name, value]) => ({ name, value })) }] : [];

// ── Session ──────────────────────────────────────────────────────────────────

/** Text or thinking that is still arriving. */
type Stream = { type: "text" | "thinking"; messageId: string | null; id: string; text: string; startedAt: string };

class AntigravitySession implements Session {
  private rpc: Rpc;
  private sessionId: string | null = null;
  private running = false;
  private closing = false;
  /** Stop was pressed on the running turn. */
  private stopped = false;
  private queue: (Message | "compact")[] = [];
  private mode: Mode;
  private model: string | null;
  private effort: Effort | null;
  /** Antigravity's options as they are now, and what they were when the session started, which null goes back to. */
  private options: ConfigOption[] = [];
  private defaults: Record<string, string> = {};
  /** Set apart per turn, so ids never meet those of an earlier session in the same thread. */
  private turn = "";
  private count = 0;
  private stream: Stream | null = null;
  private calls = new Map<string, ToolCallUpdate>();
  private approvals = new Map<string, { rpcId: RequestId; item: ApprovalItem; options: PermissionOption[] }>();
  private used: number | null = null;
  private window: number | null = null;
  /** What stopped the running turn, when Antigravity only said it. */
  private limit: Problem | null = null;
  private compacting = false;
  /** ACP has no place for instructions, so they go with the first message. */
  private told = false;
  /** Names Antigravity announced, its own commands among them. */
  private announced: string[] = [];
  /** What should have gone ahead of a message and hasn't reached Antigravity. It goes with the next one. */
  private unsaid: string[] = [];
  /** The running turn's message has it. */
  private saying = false;

  constructor(private start: StartOptions) {
    this.mode = start.mode;
    this.model = start.model;
    this.effort = start.effort;
    this.rpc = new Rpc(
      { command: [start.bin, "acp"], name: "antigravity", cwd: start.cwd, env: start.env, envelope: { jsonrpc: "2.0" } },
      {
        notification: (method, params) => method === "session/update" && this.onUpdate(params as SessionNotification),
        request: (id, method, params) => this.onRequest(id, method, params),
        exit: (code) => this.onExit(code),
      },
    );
    void this.boot();
  }

  private emit(event: AdapterEvent) {
    this.start.emit(event);
  }

  private async boot() {
    const { cwd, resume, mcp } = this.start;
    const params = { cwd, mcpServers: mcpServers(mcp) };
    try {
      await this.rpc.request(
        "initialize",
        {
          protocolVersion: 1,
          clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false },
          clientInfo: { name: "flowade", title: "FlowADE", version: "0.1.0" },
        },
        30_000,
      );
      let started: SessionResponse | null = null;
      if (resume) {
        try {
          started = { sessionId: resume, ...(await this.rpc.request<SessionResponse>("session/resume", { ...params, sessionId: resume })) };
        } catch (error) {
          console.error(`[antigravity] could not resume ${resume}, starting a new session:`, error);
        }
      }
      started ??= await this.rpc.request<SessionResponse>("session/new", params);
      this.options = started.configOptions ?? [];
      this.defaults = Object.fromEntries(this.options.map((o) => [o.id, o.currentValue]));
      this.sessionId = started.sessionId!;
      this.emit({ type: "session", sessionId: this.sessionId });
      void this.drain();
    } catch (error) {
      if (this.closing || this.rpc.exited) return;
      this.emit(problemFrom(error, "Antigravity couldn't start this thread"));
      // Said already, so its exit isn't a crash.
      this.queue = [];
      this.rpc.kill();
    }
  }

  send(text: string, images: Attachment[] = [], ahead?: string) {
    this.queue.push({ text, images, ahead });
    void this.drain();
  }

  busy() {
    return this.running || this.queue.length > 0;
  }

  /**
   * A message as Antigravity gets it, with what FlowADE says ahead of it. A skill is found with
   * other blocks around its "/name", but a command of Antigravity's own only when it comes alone.
   */
  private async promptOf(message: Message): Promise<ContentBlock[]> {
    const { bin, env, cwd } = this.start;
    const name = calledIn(message.text)?.name;
    const skill = name !== undefined && (await extensionsIn(bin, env, cwd)).skills.some((one) => one.name === name);
    if (message.ahead) this.unsaid.push(message.ahead);
    // Stopped while the skills were read.
    if (this.stopped) return [];
    if (name !== undefined && !skill && this.announced.includes(name)) return blocks(message);
    const prompt = blocks(message, this.unsaid);
    this.saying = this.unsaid.length > 0;
    if (!this.told && (name === undefined || skill)) {
      prompt.unshift({ type: "text", text: `<instructions>\n${THREAD_INSTRUCTIONS}\n</instructions>` });
      this.told = true;
    }
    return prompt;
  }

  /** Antigravity writes its summary its own way, so what to keep can't be passed on. */
  compact() {
    this.queue.push("compact");
    void this.drain();
  }

  private async drain() {
    if (this.running || !this.sessionId || this.closing || this.rpc.exited) return;
    const next = this.queue.shift();
    if (next === undefined) return;
    this.closeStream();
    this.running = true;
    this.stopped = false;
    this.limit = null;
    this.turn = Bun.randomUUIDv7();
    this.calls.clear();
    this.compacting = next === "compact";
    this.saying = false;
    const before = this.used;
    if (this.compacting) {
      this.emit({ type: "turnStarted" });
      this.emit({ type: "compaction", state: "started" });
    }
    let failed: Problem | null = null;
    try {
      await this.applyOptions();
      const prompt = next === "compact" ? [{ type: "text" as const, text: "/compact" }] : await this.promptOf(next);
      // One stopped before this never began, so what its message carried is still to be said.
      if (!this.compacting && !this.stopped) this.emit({ type: "turnStarted" });
      if (this.unsaid.length && !this.saying) this.emit({ type: "unsaid", text: this.unsaid.join("\n\n") });
      if (!this.stopped) {
        const { stopReason } = await this.rpc.request<PromptResponse>("session/prompt", { sessionId: this.sessionId, prompt });
        if (this.saying) {
          this.unsaid = [];
          this.emit({ type: "unsaid", text: null });
        }
        const why = STOPS[stopReason];
        if (why && !this.stopped) failed = problem("error", "Antigravity stopped before it was done", why);
      }
    } catch (error) {
      // Its exit says so.
      if (this.rpc.exited) return;
      if (!this.stopped) failed = problemFrom(error, "Antigravity stopped with an error");
    }
    this.closeStream();
    failed ??= this.limit;
    if (this.compacting && failed) this.emit({ type: "compaction", state: "failed", error: failed.detail });
    else if (failed) this.emit(failed);
    else if (this.compacting && !this.stopped) {
      this.emit({ type: "compaction", state: "done", before, summary: null });
      if (this.used !== before) this.emitContext();
    }
    this.compacting = false;
    this.settleApprovals();
    this.running = false;
    this.emit({ type: "turnEnded" });
    void this.drain();
  }

  /** Brings the session's model, thinking level and mode to the thread's. A resumed session starts at Antigravity's own. */
  private async applyOptions() {
    // The levels are the model's, so it goes first.
    await this.setOption("model", this.model);
    await this.setOption("thought_level", this.effort);
    await this.setOption("mode", modeId(this.mode));
  }

  private async setOption(id: string, wanted: string | null) {
    const option = this.options.find((o) => o.id === id);
    const value = wanted ?? this.defaults[id];
    if (!option || !value || option.currentValue === value) return;
    // The thread's level may be one this model doesn't have. It then keeps its own.
    if (id === "thought_level" && !option.options.some((o) => o.value === value)) return;
    const { configOptions } = await this.rpc.request<ConfigResponse>("session/set_config_option", { sessionId: this.sessionId, configId: id, value });
    this.options = configOptions ?? this.options.map((o) => (o.id === id ? { ...o, currentValue: value } : o));
  }

  respond(approvalId: string, decision: Decision) {
    const pending = this.approvals.get(approvalId);
    if (!pending) return;
    this.approvals.delete(approvalId);
    this.emit({ type: "item", item: { ...pending.item, decision } });
    this.rpc.reply(pending.rpcId, { outcome: outcomeFor(decision, pending.options) });
  }

  /** Nothing to answer: without a form for it, Antigravity asks its questions in the chat. */
  answer() {}

  async interrupt() {
    this.queue = [];
    if (!this.running) return;
    this.stopped = true;
    this.rpc.notify("session/cancel", { sessionId: this.sessionId });
    this.settleApprovals();
  }

  async setMode(mode: Mode) {
    // Holds from the next step of a running turn, not only from the next one. When Antigravity
    // refuses it, the thread keeps the mode it had.
    if (this.sessionId && !this.rpc.exited) await this.setOption("mode", modeId(mode));
    this.mode = mode;
  }

  async setModel(model: string | null) {
    this.model = model;
  }

  async setEffort(effort: Effort | null) {
    this.effort = effort;
  }

  close() {
    this.closing = true;
    this.queue = [];
    this.rpc.kill();
  }

  // ── From Antigravity ──

  private onUpdate({ sessionId, update }: SessionNotification) {
    // Can come before the answer that says which session this is.
    if (update.sessionUpdate === "available_commands_update") this.announced = update.availableCommands.map(({ name }) => name);
    if (sessionId !== this.sessionId) return;
    switch (update.sessionUpdate) {
      case "agent_message_chunk":
      case "agent_thought_chunk":
        this.onChunk(update.sessionUpdate === "agent_message_chunk" ? "text" : "thinking", textOf(update.content), update.messageId ?? null);
        return;
      case "tool_call":
      case "tool_call_update": {
        this.closeStream();
        const { sessionUpdate: _, ...change } = update;
        const given = Object.fromEntries(Object.entries(change).filter(([, value]) => value != null)) as ToolCallUpdate;
        const call = { ...this.calls.get(change.toolCallId), ...given };
        this.calls.set(call.toolCallId, call);
        for (const item of toItems(call, `${this.turn}/${call.toolCallId}`, this.start.cwd)) this.emit({ type: "item", item });
        const denied = deniedByHook(call);
        if (denied) this.emit({ type: "item", item: hookItem("Antigravity", { id: `hook:${this.turn}/${call.toolCallId}`, outcome: "blocked", event: "PreToolUse", command: null, text: denied }) });
        return;
      }
      case "usage_update":
        // Zero until the model has answered.
        if (!update.used) return;
        this.used = update.used;
        this.window = update.size;
        // While it compacts, the count is what it left, which comes after that is done.
        if (!this.compacting) this.emitContext();
        return;
    }
  }

  private emitContext() {
    this.emit({ type: "context", context: { used: this.used ?? 0, window: this.window, compactAt: null, parts: [] } });
  }

  private onChunk(type: Stream["type"], text: string, messageId: string | null) {
    if (!text) return;
    if (this.stream?.type !== type || this.stream.messageId !== messageId) {
      this.closeStream();
      const limit = type === "text" ? limitIn(text) : null;
      if (limit) {
        this.limit = limit;
        return;
      }
      const startedAt = new Date().toISOString();
      this.stream = { type, messageId, id: `${type}:${this.turn}:${++this.count}`, text: "", startedAt };
      this.emit({ type: "item", item: this.streamed(null) });
    }
    this.stream!.text += text;
    this.emit({ type: "delta", id: this.stream!.id, text });
  }

  private streamed(endedAt: string | null): Item {
    const { type, id, text, startedAt } = this.stream!;
    return type === "text" ? { type, id, text } : { type, id, text, startedAt, endedAt };
  }

  /** Nothing says a message is over but what comes after it. */
  private closeStream() {
    if (!this.stream) return;
    this.emit({ type: "item", item: this.streamed(new Date().toISOString()) });
    this.stream = null;
  }

  /** Approvals still open when a turn ends can't be answered any more. */
  private settleApprovals() {
    for (const { rpcId, item } of this.approvals.values()) {
      this.emit({ type: "item", item: { ...item, decision: "deny" } });
      this.rpc.reply(rpcId, { outcome: { outcome: "cancelled" } });
    }
    this.approvals.clear();
  }

  private onRequest(rpcId: RequestId, method: string, params: unknown) {
    if (method !== "session/request_permission") {
      this.rpc.fail(rpcId, -32601, `FlowADE doesn't handle ${method}`);
      return;
    }
    const asked = params as PermissionParams;
    // The request may only name the call, whose details came before it.
    const toolCall = { ...this.calls.get(asked.toolCall.toolCallId), ...Object.fromEntries(Object.entries(asked.toolCall).filter(([, value]) => value != null)) } as ToolCallUpdate;
    if (this.stopped && this.running) {
      this.rpc.reply(rpcId, { outcome: { outcome: "cancelled" } });
      return;
    }
    const ruled = ruling(this.mode, toolCall);
    if (ruled) {
      this.rpc.reply(rpcId, { outcome: outcomeFor(ruled, asked.options) });
      return;
    }
    this.closeStream();
    const item = approvalItem(`approval:${this.turn}/${toolCall.toolCallId}:${rpcId}`, { ...asked, toolCall }, this.start.cwd);
    this.approvals.set(item.id, { rpcId, item, options: asked.options });
    this.emit({ type: "item", item });
  }

  private onExit(code: number | null) {
    this.closeStream();
    if (!this.closing && (this.running || this.queue.length))
      this.emit(problem("crashed", "The Antigravity CLI stopped unexpectedly", `Exit code ${code ?? "unknown"}. The transcript is saved up to the last message.`));
    this.running = false;
    this.settleApprovals();
    this.emit({ type: "exit", code });
  }
}

/** A message as ACP content, with its images inline and `before` ahead of its text. */
function blocks({ text, images }: Message, before: string[] = []): ContentBlock[] {
  return [
    ...images.map((image) => ({ type: "image" as const, data: readFileSync(image.path).toString("base64"), mimeType: image.mime })),
    ...[...before, text].filter((one) => one.trim()).map((one) => ({ type: "text" as const, text: one })),
  ];
}

// ── Models ───────────────────────────────────────────────────────────────────

const EFFORTS = ["low", "medium", "high", "xhigh", "max"] as const;

const modelCache = new Map<string, { at: number; models: Model[] }>();
const CACHE_MS = 10 * 60 * 1000;

/**
 * Reads `agy models`: a line per model and thinking level, such as "gemini-helium-high",
 * a tab and "Gemini Helium (High)". The levels of a model become its efforts. The
 * default comes first, both of the models and of a model's levels.
 */
export function parseModels(output: string): Model[] {
  const models = new Map<string, Model>();
  for (const line of output.split("\n")) {
    const [full, label] = line.split("\t").map((part) => part.trim());
    if (!full || !label) continue;
    const level = EFFORTS.find((effort) => full.endsWith(`-${effort}`)) ?? null;
    const id = level ? full.slice(0, -level.length - 1) : full;
    const model = models.get(id) ?? modelOf({ id, name: level ? label.replace(/\s*\([^()]*\)$/, "") : label, isDefault: models.size === 0, defaultEffort: level });
    if (level) model.efforts = EFFORTS.filter((effort) => effort === level || model.efforts.includes(effort));
    models.set(id, model);
  }
  return [...models.values()];
}

export const antigravity: Adapter = {
  // Not from a session's own list: every session, even one without a message, stays among
  // the person's saved conversations.
  async models(provider, env) {
    const bin = provider.path;
    if (!bin) return [];
    const hit = modelCache.get(bin);
    if (hit && Date.now() - hit.at < CACHE_MS) return hit.models;
    const result = await exec(bin, ["models"], { env, timeoutMs: 20_000 });
    const models = parseModels(result.stdout);
    if (models.length) modelCache.set(bin, { at: Date.now(), models });
    else console.error(`[antigravity] models failed: ${(result.stderr || result.stdout).trim().slice(0, 500)}`);
    return models;
  },
  start(options) {
    return new AntigravitySession(options);
  },
  extensions: (provider, env, cwd) => extensionsIn(provider.path, env, cwd),
};

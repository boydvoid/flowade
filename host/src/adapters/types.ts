// The contract every provider adapter meets. The thread engine knows nothing about
// Claude or Codex: it starts a session, sends text, answers approvals and turns what
// the session emits into transcript items.
import type { Extensions, Switches } from "../../../shared/extensions";
import type { Answers, Attachment, Decision, Effort, FoundSession, Item, Mode, Model, NoticeKind, Provider, ThreadContext, ToolKind } from "../../../shared/protocol";

/** A model with the optional fields filled in. */
export function modelOf(fields: Pick<Model, "id" | "name"> & Partial<Model>): Model {
  return { available: true, isDefault: false, hint: "", older: false, efforts: [], defaultEffort: null, ...fields };
}

export type AdapterEvent =
  /** Add an item, or replace the one with the same id. */
  | { type: "item"; item: Item }
  /** Append streamed text to a `text` or `thinking` item that was already added. */
  | { type: "delta"; id: string; text: string }
  /** A step the agent has begun to write. Only says what comes, and its item follows. */
  | { type: "step"; kind: ToolKind; target: string | null; files?: string[] }
  /** The provider's own session id, once known. Stored so the thread can resume. */
  | { type: "session"; sessionId: string }
  | { type: "turnStarted" }
  | { type: "turnEnded" }
  /**
   * Something stopped the turn that the person has to deal with. The engine shows it
   * as a notice and marks the thread as needing them.
   */
  | { type: "problem"; kind: NoticeKind; title: string; detail: string; resetsAt: string | null }
  /** What went ahead of a message and hasn't reached the agent yet, or null once it has. The session passes it on itself while it lives. */
  | { type: "unsaid"; text: string | null }
  /** How full the context window is now. */
  | { type: "context"; context: ThreadContext }
  /**
   * The conversation is being swapped for a summary: because it was asked to, or by the
   * provider itself when the window filled up. "done" can come again once the summary is known.
   */
  | { type: "compaction"; state: "started" }
  | { type: "compaction"; state: "done"; before: number | null; summary: string | null }
  | { type: "compaction"; state: "failed"; error: string }
  /** The CLI process is gone. Any later send starts a new session that resumes. */
  | { type: "exit"; code: number | null };

/** How a session starts FlowADE's MCP server: a stdio command. */
export type McpLaunch = { command: string; args: string[]; env: Record<string, string> };

/** The name FlowADE's server goes by in every CLI, so its tools read as `flowade` tools. */
export const MCP_NAME = "flowade";

export type StartOptions = {
  provider: Provider;
  /** Absolute path to the CLI, from detection. */
  bin: string;
  env: Record<string, string>;
  cwd: string;
  model: string | null;
  /** The effort to start at. Null leaves it to the CLI's default. */
  effort: Effort | null;
  mode: Mode;
  /** The provider session to resume, when the thread already has one. */
  resume: string | null;
  /** FlowADE's own MCP server, added beside the CLI's configured ones. Null when External access is off. */
  mcp: McpLaunch | null;
  /** Skills and hooks the person switched on or off in FlowADE. Only for this session: the agent's own files stay as they are. */
  switches: Switches;
  emit: (event: AdapterEvent) => void;
};

/** What the person did with a question: answered it, wrote a message instead, or skipped it. */
export type QuestionReply = { answers: Answers } | { text: string } | "skip";

export interface Session {
  /**
   * Starts a turn with this text and any images, or queues it behind the running turn.
   * `ahead` comes only with a text that begins with "/name", for a skill or a command: it is what
   * FlowADE tells the agent before it, kept apart so the agent still sees the name first.
   */
  send(text: string, images?: Attachment[], ahead?: string): void;
  /** Answers an approval item this session emitted. Unknown ids are ignored. */
  respond(approvalId: string, decision: Decision): void;
  /** Answers a question item this session emitted. Unknown ids are ignored. */
  answer(itemId: string, reply: QuestionReply): void;
  /** Swaps the conversation so far for a summary, as a turn of its own. `keep` says what it must not lose. */
  compact(keep: string | null): void;
  /** Stops the running turn. The session stays usable. */
  interrupt(): Promise<void>;
  setMode(mode: Mode): Promise<void>;
  setModel(model: string | null): Promise<void>;
  /** The effort for the next turn on. Null goes back to the CLI's default. */
  setEffort(effort: Effort | null): Promise<void>;
  /** Whether messages wait in it for a turn of their own, which closing it would lose. Left out when it takes each one at once. */
  busy?(): boolean;
  /** Ends the session and its process. */
  close(): void;
}

export interface Adapter {
  models(provider: Provider, env: Record<string, string>): Promise<Model[]>;
  start(options: StartOptions): Session;
  /** The skills and hooks the agent has in a folder, read anew each time. Leave it out and FlowADE shows none for this agent. */
  extensions?(provider: Provider, env: Record<string, string>, cwd: string): Promise<Extensions>;
  /** Lets hooks run from now on, for an agent that leaves out those the person hasn't trusted. Fails when a hook isn't that version any more. */
  trustHooks?(provider: Provider, env: Record<string, string>, cwd: string, hooks: { id: string; version: string }[]): Promise<void>;
  /** A short answer from a small, fast model, with none of the person's settings or tools. Used to name threads, and to sort and find designs. `within` is how long it gets, in milliseconds, and `signal` stops it sooner. */
  ask?(provider: Provider, env: Record<string, string>, system: string, text: string, within?: number, signal?: AbortSignal): Promise<string>;
  /** Sessions the CLI ran on this device, for Import. Interactive ones only, not automation runs. */
  sessions?(provider: Provider, env: Record<string, string>): Promise<Omit<FoundSession, "providerId">[]>;
  /** A found session's conversation as transcript items, shown when an imported thread first opens. */
  history?(provider: Provider, env: Record<string, string>, session: { id: string; cwd: string }): Promise<Item[]>;
  /**
   * Makes a found session resumable from another folder and returns the session id to
   * resume there. Claude keeps sessions per folder, so it gets a copy and a new id; the
   * original is left as it was. Codex resumes any thread from any folder, so the id stays.
   */
  rehome?(provider: Provider, env: Record<string, string>, session: { id: string; cwd: string }, to: string): Promise<string>;
}

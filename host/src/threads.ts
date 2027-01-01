// The thread engine: starts provider sessions, turns their events into transcript
// items and thread status, and keeps both on disk. Adapters know nothing of threads;
// the UI knows nothing of adapters.
import type {
  Answers,
  Effort,
  Attachment,
  ChangesAt,
  DesignPin,
  Attention,
  Artifact,
  Document,
  BranchChoice,
  Decision,
  Item,
  ItemOf,
  Mode,
  NextAgent,
  Provider,
  Thread,
  ThreadContext,
  ThreadEvent,
} from "../../shared/protocol";
import { calledIn, isHookOn, type Hook, type Switches } from "../../shared/extensions";
import { canCompact, canFinish, elsewhereApp, MAX_AT_WORK, tokenCount } from "../../shared/protocol";
import { isWaiting, settled } from "./adapters/questions";
import type { Adapter, AdapterEvent, McpLaunch, Session } from "./adapters/types";
import { forAgent } from "./attachments";
import { changedBy, designsNamed } from "./design/touched";
import { BRIEF_PROMPT, briefNote, isWider, lastAnswer, MAX_WAKES, messageNote, narrower, newsNote, personWrote, startedNote, untold } from "./family";
import { addWorktree, branches } from "./git";
import type { Inbox } from "./inbox";
import { existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { PERSONAL_PROJECT, personalFolder, type Store, type ThreadPatch } from "./store";
import { NAMING_PROMPT, nameIn, namingText } from "./naming";
import { isLeftOut, leaveOut, leftOutIds, letIn, withBefore } from "./trusted-hooks";

export type EngineDeps = {
  store: Store;
  /** Keyed by `Provider.adapter`. */
  adapters: Partial<Record<Provider["adapter"], Adapter>>;
  /** The provider as detected now. */
  provider: (id: string) => Promise<Provider | null>;
  env: () => Promise<Record<string, string>>;
  notify: (threadId: string, event: ThreadEvent) => void;
  /** Where threads post what they wait on and how they ended. */
  inbox?: Inbox;
  /** How a session reaches FlowADE's own MCP server, or null when External access is off. */
  mcp?: (thread: Thread, provider: Provider) => McpLaunch | null;
  /** The skills and hooks the person switched on or off for a thread's agent and project. */
  switches?: (thread: Thread) => Switches;
};

type Live = {
  session: Session;
  /** Text items still streaming, with what has arrived so far. */
  texts: Map<string, string>;
  /** Thinking still streaming, so a turn that ends mid-thought keeps what was shown. */
  thoughts: Map<string, ItemOf<"thinking">>;
  /** Approvals waiting on the person, oldest first. */
  pending: Map<string, ItemOf<"approval">>;
  /** Multiple-choice questions waiting on the person, oldest first. */
  asked: Map<string, ItemOf<"question">>;
  running: boolean;
  /** The title of the problem that stopped the turn, if one did. */
  problem: string | null;
  /** The agent's last finished text this turn, to tell whether it ended on a question. */
  lastText: string | null;
  question: string | null;
  /** Commands that run, with when they began and the design files they name. */
  commands: Map<string, { at: number; files: string[] }>;
  /** Its last step, such as "Edited pair.ts". */
  doing: string | null;
  /** Asked for during a turn, for when it ends. */
  compactNext: Compaction | null;
  /** The turn under way only compacts. `question` is what the thread was asking before it. */
  compactTurn: (Compaction & { question: string | null; said: string | null }) | null;
  /** The person pressed Stop on the running turn, so compacting that ends now didn't fail. */
  stopped: boolean;
  /** Its row in the transcript while it runs, and until the tokens it left are known. */
  compactRow: { item: ItemOf<"notice">; before: number | null; open: boolean; counted: boolean } | null;
  /** The skills and hooks that were switched when it started, to tell whether they still are. */
  switches: string;
  /** The person was asked about hooks they haven't trusted, before it started. */
  checked: boolean;
  /** A message went to the agent and its turn hasn't ended, or not even begun. */
  sent: boolean;
  /** The person trusted a hook of its agent since it started. */
  stale: boolean;
  /** What went with its first message, until the turn begins: the conversation of another agent, and what the session before it hadn't passed on. */
  carries: { handoff: boolean; unsaid: string | null } | null;
};

/** A message on its way to the agent. */
type Outgoing = {
  /** What FlowADE tells the agent before it. Null when it is in `text` already. */
  ahead: string | null;
  text: string;
  images: Attachment[];
  /** Only what the person wrote, with what its videos are. */
  words: string;
  /** The person wrote nothing with the images. */
  wordless: boolean;
  /** Its item in the transcript. */
  itemId?: string;
  /** Nobody wrote it: it only brings the agent news of its sub threads. */
  wake?: boolean;
};

/** The message with a note before it. A skill or a command stays what the message begins with. */
function withAhead(message: Outgoing, note: string): Outgoing {
  const before = (text: string | null) => [note, text].filter(Boolean).join("\n\n");
  return calledIn(message.text) ? { ...message, ahead: before(message.ahead) } : { ...message, text: before(message.text) };
}

/** Messages waiting for a session to start: a moment, or until the person says what to do with the agent's hooks. */
type Held = {
  messages: Outgoing[];
  item: ItemOf<"trust"> | null;
  /** The person's answer is being carried out. */
  answered: boolean;
  /** The person was asked, which can have taken any time. */
  asked: boolean;
  /** Until the session at work is through: it compacts and nobody asked about its hooks, or another agent takes over after it. */
  waits: boolean;
  /** Another agent took over for these. */
  handed?: boolean;
  /** What the thread was before. */
  status: "idle" | "done";
  /** Settles once they went, or wait for the person. */
  under: Promise<void>;
};

/** The threads with messages that wait, for when FlowADE closes on them. */
const HELD_THREADS = "threads.held";
/** What went ahead of a message and hasn't reached the agent, by the thread. */
const UNSAID = "threads.unsaid";

const HELD = "A message is still waiting to be sent, so the conversation can't be compacted yet";

/** `goOn` is what an agent that compacted itself goes on with. */
type Compaction = { keep: string | null; goOn: string | null };

/** What an agent is told after the compaction it asked for. */
const goOnNote = (next: string, failed: boolean) =>
  `<flowade-context>\n${failed ? "The context couldn't be compacted, so nothing about it changed." : "The context was compacted, as you asked."} This is what you said you would do next, not a new message from the person.\n</flowade-context>\n\n${next}`;

/** "From 182k to 31k tokens" */
const compactedDetail = (before: number | null, after: number | null) =>
  after === null ? (before === null ? "" : `From ${tokenCount(before)} tokens`) : before === null ? `To ${tokenCount(after)} tokens` : `From ${tokenCount(before)} to ${tokenCount(after)} tokens`;

/**
 * Where a transcript has read a session up to when the session was just compacted. Its
 * saved history then starts at the summary, with nothing in it to point at yet.
 */
export const COMPACTED = "compacted";

/**
 * The question a turn ended on, if its last text asks one. Kept short for the Inbox:
 * the last sentence that ends in a question mark.
 */
export function endingQuestion(text: string | null, max = 200): string | null {
  if (!text) return null;
  const trimmed = text.trim().replace(/[*_`]+$/g, "").trimEnd();
  if (!trimmed.endsWith("?")) return null;
  const lastLine = trimmed.split("\n").filter((line) => line.trim()).pop() ?? trimmed;
  const sentences = lastLine.replace(/^[-*>\s]+/, "").match(/[^.!?]+[.!?]+/g) ?? [lastLine];
  const question = sentences.pop()!.trim();
  return question.length > max ? `${question.slice(0, max - 1).trimEnd()}…` : question;
}

/** Files the transcript shows changed since the last commit made from FlowADE. */
export function uncommittedFiles(items: Item[]): string[] {
  const files = new Set<string>();
  for (const item of items) {
    if (item.type === "notice" && item.kind === "committed") files.clear();
    if (item.type === "tool" && item.diff && item.status !== "failed") files.add(item.diff.path);
  }
  return [...files];
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "2 images and 1 video", for a message without words. */
function attached(attachments: Attachment[]): string {
  const videos = attachments.filter((one) => one.video).length;
  const images = attachments.length - videos;
  return [images && plural(images, "image"), videos && plural(videos, "video")].filter(Boolean).join(" and ");
}

/** A thread's title from its first message: the first line, cut at a word. */
export function titleFrom(prompt: string, max = 60): string {
  const line = prompt.trim().split("\n")[0]!.trim();
  if (line.length <= max) return line;
  const cut = line.slice(0, max);
  const space = cut.lastIndexOf(" ");
  return `${(space > max / 2 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

/**
 * What an agent is told when a thread is handed to it. `from` is who had it, for a thread that
 * doesn't say. An agent that had a turn before gets only what it doesn't know: what came after the
 * item `knows` and isn't its own. Empty when that is nothing. `except` are messages it gets anyway.
 */
export function handoffPreamble(
  items: Item[],
  from: string,
  { max = 24_000, back, except }: { max?: number; back?: { name: string; knows: string | null }; except?: Set<string> } = {},
): string {
  const lines: string[] = [];
  const others = new Set<string>();
  const known = back ? items.findIndex((item) => item.id === back.knows) : -1;
  const first = items.find((item): item is ItemOf<"notice"> => item.type === "notice" && item.kind === "handoff");
  from = first?.handoff?.from ?? from;
  for (const [at, item] of items.entries()) {
    if (item.type === "notice" && item.kind === "handoff") from = item.handoff?.to ?? item.title.replace(/^Handed to /, "");
    if (at <= known || except?.has(item.id)) continue;
    if (item.type !== "user" && from === back?.name) continue;
    if (item.type === "text" || item.type === "tool") others.add(from);
    if (item.type === "user") lines.push(`${item.from ? `Another agent, in “${item.from.title}”` : "Me"}: ${item.text}`);
    else if (item.type === "text" && item.text.trim()) lines.push(`${from}: ${item.text}`);
    else if (item.type === "question") {
      for (const q of item.questions) {
        lines.push(`${from}: ${q.question}`);
        const given = item.answers?.[q.id];
        if (given) lines.push(`Me: ${given.join(", ")}`);
      }
    } else if (item.type === "tool") lines.push(`(${from} ${item.title.toLowerCase()}${item.target ? ` ${item.target}` : ""})`);
  }
  let conversation = lines.join("\n\n");
  if (back && !conversation) return "";
  if (conversation.length > max) conversation = `…${conversation.slice(-max)}`;
  const who = others.size > 1 ? `${[...others].join(" and ")}, other coding agents,` : `${[...others][0] ?? from}, another coding agent,`;
  return [
    back
      ? `Since your last turn I went on with ${who} in this same folder, so files may have changed. This is what you missed:`
      : `You're taking over a conversation I was having with ${who} in this same folder. Here it is so far:`,
    "",
    "<conversation>",
    conversation,
    "</conversation>",
    "",
    "Continue from where it left off. My next message:",
    "",
  ].join("\n");
}

/** What makes two items the same thing said, whichever side recorded it. */
function sameAs(item: Item): string {
  // FlowADE and the CLI's saved session give a turn's messages different ids; the words match.
  if (item.type === "user") return `user:${item.text.trim()}`;
  if (item.type === "text") return `text:${item.text.trim()}`;
  return item.id;
}

/**
 * The items of a provider session that a transcript doesn't have yet: those after the
 * last one it accounts for. `last` is the session item FlowADE read up to; without it,
 * the last item both share marks the place. Null when nothing ties them together, so
 * nothing new can be told apart.
 */
export function freshItems(history: Item[], transcript: Item[], last: string | null): Item[] | null {
  if (last === COMPACTED) {
    const known = new Set(transcript.map((item) => item.id));
    return history.filter((item) => !known.has(item.id));
  }
  let anchor = last ? history.findIndex((item) => item.id === last) : -1;
  if (anchor === -1) {
    if (transcript.length === 0) return history;
    const known = new Set(transcript.map(sameAs));
    for (let i = history.length - 1; i >= 0; i--) {
      if (known.has(sameAs(history[i]!))) {
        anchor = i;
        break;
      }
    }
    if (anchor === -1) return null;
  }
  const ids = new Set(transcript.map((item) => item.id));
  return history.slice(anchor + 1).filter((item) => !ids.has(item.id));
}

/** "4 messages", counting what was said; tool runs only when nothing was. */
export function continuedCount(items: Item[]): string {
  const messages = items.filter((item) => item.type === "user" || item.type === "text").length;
  return messages ? plural(messages, "message") : plural(items.length, "step");
}

/** How long after FlowADE last read a session a change counts as someone else's. */
export const CONTINUED_SLACK_MS = 5_000;

/** True when `at` is later than `since` by more than the slack. */
export function usedSince(at: string, since: string | null): boolean {
  if (!since) return false;
  return Date.parse(at) - Date.parse(since) > CONTINUED_SLACK_MS;
}

/** A compaction that ended before it had a summary. */
const STOPPED = (item: ItemOf<"notice">): ItemOf<"notice"> => ({ ...item, kind: "compactFailed", title: "Compacting was stopped", detail: "The conversation is as it was." });

export class Engine {
  private live = new Map<string, Live>();
  private held = new Map<string, Held>();
  /** Threads another agent has just taken over, while the session of the one before it is read a last time. */
  private parking = new Map<string, Promise<void>>();
  /** Threads whose provider session is being read. */
  private loading = new Map<string, Promise<number>>();
  /** When each thread's session was last read, so opening it again doesn't read it again at once. */
  private readAt = new Map<string, number>();
  /**
   * Threads FlowADE itself is adding to: a message was sent and its turn hasn't been
   * accounted for. What lands in the session meanwhile is FlowADE's own, not someone else's.
   */
  private busy = new Set<string>();
  /** Threads whose last turn is about to be accounted for. */
  private settling = new Map<string, Promise<void>>();
  /** Approvals FlowADE asked for itself, not the provider. */
  private ownApprovals = new Map<string, { threadId: string; answer: (decision: Decision) => void }>();

  /** The threads an agent has set to work and that aren't through yet, with the thread of that agent. */
  private atWork = new Map<string, string>();
  /** Threads whose agent waits for news of a sub thread that has come in. */
  private owed = new Set<string>();
  /** How often news set each thread to work since the person last wrote in it. */
  private wakes = new Map<string, number>();

  /** Threads with a live session, and whether a turn is running. */
  liveThreads(): { thread: Thread; running: boolean }[] {
    return [...this.live].flatMap(([id, live]) => {
      const thread = this.deps.store.thread(id);
      return thread ? [{ thread, running: live.running }] : [];
    });
  }

  /** Threads whose first message said too little to name them, with the title they have until then. */
  private unnamed = new Map<string, { title: string; tries: number }>();

  constructor(private deps: EngineDeps) {}

  /** True when an imported thread hasn't read its earlier conversation yet. */
  needsHistory(id: string): boolean {
    const thread = this.require(id);
    return Boolean(thread.importedAt && thread.sessionId) && this.deps.store.items(id).length === 0;
  }

  /**
   * Reads the thread's provider session and brings in what the transcript lacks. The
   * first time an imported thread opens, that is its earlier conversation. After that, it
   * is work done on the session in its own app (Claude Code, Codex), added under a
   * "Continued in" notice. The session itself is never changed. Returns how many items
   * came in. `usedAt` is when the session was last used, if known.
   */
  pull(id: string, options: { usedAt?: string; within?: number } = {}): Promise<number> {
    const recent = this.readAt.get(id);
    if (options.within && recent && Date.now() - recent < options.within && !this.needsHistory(id)) {
      return Promise.resolve(0);
    }
    let pending = this.loading.get(id);
    if (!pending) {
      pending = this.readSession(id, options.usedAt).finally(() => this.loading.delete(id));
      this.loading.set(id, pending);
    }
    return pending;
  }

  /** The earlier conversation of an imported thread, read before its first message goes. */
  async loadHistory(id: string) {
    if (this.needsHistory(id)) await this.pull(id);
  }

  /** A provider session's items, or null when the provider can't say. */
  async sessionItems(providerId: string, session: { id: string; cwd: string }): Promise<Item[] | null> {
    const provider = await this.deps.provider(providerId);
    const adapter = provider ? this.deps.adapters[provider.adapter] : undefined;
    if (!provider || !adapter?.history) return null;
    return adapter.history(provider, await this.deps.env(), session);
  }

  /** `waiting`: a message waits to be sent, so nothing of FlowADE's own is under way although the thread counts as busy. */
  private async readSession(id: string, usedAt?: string, waiting = false): Promise<number> {
    const { store } = this.deps;
    const thread = store.thread(id);
    const own = () => (!waiting && this.busy.has(id)) || this.live.get(id)?.running;
    if (!thread?.sessionId || own()) return 0;
    const first = this.needsHistory(id);
    const provider = await this.deps.provider(thread.providerId);
    // An installed provider whose sessions FlowADE can't read has nothing to catch up on.
    if (provider && !this.deps.adapters[provider.adapter]?.history) return 0;
    const name = provider?.name ?? thread.providerId;
    let history: Item[] | null = null;
    let failed: string | null = null;
    try {
      history = await this.sessionItems(thread.providerId, { id: thread.sessionId, cwd: thread.cwd });
      if (!history) throw new Error(`${name} isn't installed`);
    } catch (error) {
      failed = error instanceof Error ? error.message : String(error);
      console.error(`[continue] reading the session of ${id} failed:`, error);
    }
    this.readAt.set(id, Date.now());
    // Deleted, or FlowADE started a turn, while the session was read.
    if (store.closed || store.thread(id)?.sessionId !== thread.sessionId || own()) return 0;
    const now = new Date().toISOString();

    if (first) {
      // Read twice.
      if (store.items(id).length) return 0;
      for (const item of history ?? []) store.appendItem(id, item);
      store.appendItem(id, {
        type: "notice",
        id: `notice:imported:${id}`,
        kind: "imported",
        title: `Imported from ${name}`,
        detail: failed
          ? `FlowADE couldn't read the earlier conversation (${failed}). Your next message still resumes the session.`
          : `This is the original ${name} session. Your next message resumes it, and work you do in ${elsewhereApp(thread.providerId)} shows up here too.`,
        resetsAt: null,
      });
      if (history) store.setSessionCursor(id, { last: history.at(-1)?.id ?? null, at: now });
      return history?.length ?? 0;
    }
    if (!history) return 0;

    const fresh = freshItems(history, store.items(id), store.sessionCursor(id).last);
    store.setSessionCursor(id, { last: history.at(-1)?.id ?? null, at: now });
    if (!fresh?.length) return 0;

    // A live session holds the conversation as it was; the next message resumes it from disk.
    const live = this.live.get(id);
    if (live) {
      this.live.delete(id);
      live.session.close();
    }
    const said = fresh.flatMap((item) => (item.type === "user" && item.at ? [item.at] : [])).sort();
    this.add(id, {
      type: "notice",
      id: `notice:continued:${Bun.randomUUIDv7()}`,
      kind: "continued",
      title: `Continued in ${elsewhereApp(thread.providerId)}`,
      detail: continuedCount(fresh),
      resetsAt: null,
      at: usedAt ?? said.at(-1) ?? now,
    });
    for (const item of fresh) this.add(id, item);
    store.setContinued(id, now);
    // Activity: the thread moves up its list and counts as unseen.
    this.save(id, {});
    return fresh.length;
  }

  /** The CLI finishes writing the session just after a turn ends. */
  private settle(id: string) {
    const agent = this.deps.store.thread(id)?.providerId;
    const done: Promise<void> = Bun.sleep(1_500)
      // Another agent's turn is accounted for apart.
      .then(() => (!this.deps.store.closed && this.deps.store.thread(id)?.providerId === agent ? this.accountFor(id) : undefined))
      .finally(() => this.settling.get(id) === done && this.settling.delete(id));
    this.settling.set(id, done);
  }

  /** After FlowADE's own turn: the session as it stands is all accounted for. */
  private async accountFor(id: string) {
    // It runs a moment after the turn, and FlowADE may have closed by then.
    if (this.deps.store.closed) return;
    const thread = this.deps.store.thread(id);
    try {
      if (!thread?.sessionId) return;
      const history = await this.sessionItems(thread.providerId, { id: thread.sessionId, cwd: thread.cwd });
      if (!history || this.deps.store.closed || !this.deps.store.thread(id) || this.live.get(id)?.running) return;
      const said = this.deps.store.items(id).findLast((item) => item.type === "user" || (item.type === "notice" && item.kind === "compacted"));
      this.deps.store.setSessionCursor(id, { last: history.at(-1)?.id ?? (said?.type === "notice" ? COMPACTED : null), at: new Date().toISOString() });
    } catch (error) {
      console.error(`[continue] reading the session of ${id} after its turn failed:`, error);
    } finally {
      const live = this.live.get(id);
      // The next message is on its way already.
      if (!live?.running && !live?.sent && !this.held.has(id)) this.busy.delete(id);
    }
  }

  /** Tells the window the thread changed without counting it as activity. */
  announce(id: string) {
    const thread = this.deps.store.thread(id);
    if (thread) this.deps.notify(id, { type: "thread", thread });
  }

  /** Threads that were running when the host last stopped can't continue that turn. Say so. */
  recover() {
    const { store } = this.deps;
    // Before anything below writes to a transcript.
    store.recoverRuns();
    this.recoverTurns();
    // The agent at work is through, so the one after it has the thread.
    for (const { id, next } of store.threads()) if (next) this.handOver(id, next, true);
  }

  private recoverTurns() {
    const { store } = this.deps;
    const unsent: string[] = JSON.parse(store.setting(HELD_THREADS) ?? "[]");
    if (unsent.length) store.setSetting(HELD_THREADS, "[]");
    for (const thread of store.threads()) {
      const items = store.items(thread.id);
      const stuck = items.filter((item): item is ItemOf<"approval"> => item.type === "approval" && item.decision === null);
      const asked = items.filter(isWaiting);
      const held = items.filter((item): item is ItemOf<"trust"> => item.type === "trust" && item.state === "waiting");
      if (held.length || unsent.includes(thread.id)) {
        for (const item of held) store.appendItem(thread.id, { ...item, state: "dropped" });
        for (const item of items) if (item.type === "notice" && item.kind === "compacting") store.appendItem(thread.id, STOPPED(item));
        const title = "FlowADE closed before this message was sent";
        store.appendItem(thread.id, { type: "notice", id: `notice:${Bun.randomUUIDv7()}`, kind: "interrupted", title, detail: "Send it again to go on.", resetsAt: null });
        const after = store.updateThread(thread.id, { status: "needsYou", attention: { kind: "problem", text: title } });
        this.deps.inbox?.syncThread(after, thread);
        if (thread.parentId && store.thread(thread.parentId)) store.appendItem(thread.parentId, this.newsOf(after, "stopped when FlowADE closed", ""));
        continue;
      }
      if (thread.status !== "running" && stuck.length === 0 && asked.length === 0) continue;
      for (const question of asked) store.appendItem(thread.id, settled(question, "skip"));
      for (const approval of stuck) store.appendItem(thread.id, { ...approval, decision: "deny" });
      // A tool that was running when the host stopped never finished.
      for (const item of items) {
        if (item.type === "tool" && item.status === "running") store.appendItem(thread.id, { ...item, status: "failed" });
        if (item.type === "notice" && item.kind === "compacting") store.appendItem(thread.id, STOPPED(item));
      }
      store.appendItem(thread.id, {
        type: "notice",
        id: `notice:${Bun.randomUUIDv7()}`,
        kind: "interrupted",
        title: "FlowADE closed during this turn",
        detail: "Send a message to pick up where it left off.",
        resetsAt: null,
      });
      const after = store.updateThread(thread.id, {
        status: "needsYou",
        attention: { kind: "problem", text: "FlowADE closed during this turn" },
      });
      this.deps.inbox?.syncThread(after, thread);
      if (thread.parentId && store.thread(thread.parentId)) store.appendItem(thread.parentId, this.newsOf(after, "stopped when FlowADE closed", ""));
    }
  }

  list() {
    return this.deps.store.threads();
  }

  /** When a project's threads worked and waited, and what the running ones did last. */
  runs(projectId: string, since: string) {
    const doing: Record<string, string> = {};
    for (const [id, live] of this.live) if (live.running && live.doing) doing[id] = live.doing;
    return { runs: this.deps.store.runs(projectId, since), doing };
  }

  get(id: string) {
    const thread = this.require(id);
    const items = this.deps.store.items(id);
    const live = this.live.get(id);
    // Streaming text isn't on disk until it finishes; show what has arrived.
    const merged = live
      ? items.map((item) =>
          item.type === "text" && live.texts.has(item.id) ? { ...item, text: live.texts.get(item.id)! } : item,
        )
      : items;
    return { thread, items: merged };
  }

  async create(params: {
    projectId: string;
    prompt: string;
    providerId: string;
    model: string | null;
    effort?: Effort | null;
    mode: Mode;
    branch: BranchChoice;
    /** A title other than one made from the prompt, for threads FlowADE starts itself. */
    title?: string;
    /** Sent ahead of the prompt but not shown in the transcript. */
    context?: string;
    images?: Attachment[];
    /** The names of what was sent along from a design. */
    about?: string[];
    /** The design elements it is about. */
    pin?: DesignPin;
    /** Makes it a sub thread of this one, in the same folder. */
    parentId?: string;
    /** What a sub thread is told of its parent. */
    brief?: string;
    /** The thread whose agent starts it. The new one works in the same folder. */
    startedBy?: string;
  }): Promise<Thread> {
    const { store } = this.deps;
    const project = store.project(params.projectId);
    if (!project) throw new Error("That project no longer exists");
    const folder = project.folders[0] ?? (project.id === PERSONAL_PROJECT ? personalFolder() : undefined);
    if (!folder) throw new Error(`${project.name} has no folder`);
    if (project.id === PERSONAL_PROJECT) mkdirSync(folder, { recursive: true });
    const parent = params.parentId ? this.require(params.parentId) : null;
    if (parent?.parentId) throw new Error("A sub thread can't have sub threads of its own");
    if (parent && parent.projectId !== project.id) throw new Error("A sub thread stays in the project of its thread");
    const starter = params.startedBy ? this.require(params.startedBy) : null;
    const beside = parent ?? starter;
    if (beside && !existsSync(beside.cwd)) throw new Error("The folder that thread worked in isn't there any more");
    await this.usableProvider(params.providerId);

    const id = Bun.randomUUIDv7();
    if (!params.prompt.trim() && !params.images?.length) throw new Error("A message needs text or an attachment");
    const title = params.title ?? (params.prompt.trim() ? titleFrom(params.prompt) : attached(params.images!));
    let cwd = folder;
    let branch: string | null = null;
    let worktree = false;
    const git = await branches(beside?.cwd ?? folder);
    if (beside) {
      cwd = beside.cwd;
      branch = git.current;
    } else if (params.branch.kind === "current" || !git.isRepo) {
      branch = git.current;
    } else if (params.branch.kind === "existing" && params.branch.name === git.current) {
      branch = git.current;
    } else {
      const made = await addWorktree({
        repo: folder,
        dataDir: store.dir,
        title,
        threadId: id,
        existing: params.branch.kind === "existing" ? params.branch.name : null,
        base: params.branch.kind === "worktree" ? params.branch.base : null,
      });
      cwd = made.path;
      branch = made.branch;
      worktree = true;
    }

    const thread = store.insertThread({
      id,
      projectId: project.id,
      title,
      providerId: params.providerId,
      model: params.model,
      effort: params.effort ?? null,
      mode: params.mode,
      cwd,
      branch,
      worktree,
      status: "idle",
      sessionId: null,
      pin: params.pin,
      parentId: parent?.id ?? null,
      startedBy: starter?.id ?? null,
      brief: params.brief?.trim() || null,
    });
    // Lists show it before its agent has started.
    this.announce(id);
    const told = starter ? startedNote(starter, parent !== null) : parent ? briefNote(parent, params.brief ?? "") : null;
    const context = [told, params.context].filter(Boolean).join("\n\n") || undefined;
    if (starter) this.atWork.set(id, starter.id);
    try {
      await this.send(id, params.prompt, context, params.images, undefined, params.about, starter ?? undefined);
    } catch (error) {
      this.atWork.delete(id);
      throw error;
    }
    if (!params.title) {
      this.unnamed.set(id, { title, tries: 0 });
      void this.nameIt(id);
    }
    return this.deps.store.thread(thread.id)!;
  }

  // ── Names ──

  /** A name for the conversation from a small model. Null when it doesn't say what it is about, or the provider can't. */
  private async thinkOfName(thread: Thread, late: boolean): Promise<string | null> {
    const provider = await this.deps.provider(thread.providerId);
    const ask = provider?.path ? this.deps.adapters[provider.adapter]?.ask : undefined;
    if (!provider || !ask) return null;
    return nameIn(await ask(provider, await this.deps.env(), NAMING_PROMPT, namingText(thread, this.deps.store.items(thread.id), late)));
  }

  /** Names a new thread, now or after a later turn when it is still too early to tell. The person's own name stays. */
  private async nameIt(id: string) {
    const waiting = this.unnamed.get(id);
    const thread = this.deps.store.thread(id);
    if (!waiting || !thread) return;
    this.unnamed.delete(id);
    let name: string | null = null;
    try {
      name = await this.thinkOfName(thread, false);
    } catch (error) {
      console.error(`[names] ${error instanceof Error ? error.message : error}`);
      return;
    }
    if (this.deps.store.closed) return;
    const now = this.deps.store.thread(id);
    if (!now || now.title !== waiting.title) return;
    if (name) this.save(id, { title: name }, false);
    else if (waiting.tries < 2) {
      this.unnamed.set(id, { ...waiting, tries: waiting.tries + 1 });
      // The reply that was needed may have come in the meantime.
      if (!this.live.get(id)?.running && waiting.tries === 0) void this.nameIt(id);
    }
  }

  /** Names a thread anew because the person asked, from the conversation as it is now. */
  async suggestName(id: string): Promise<Thread> {
    const thread = this.require(id);
    await this.loadHistory(id);
    const name = await this.thinkOfName(thread, true);
    if (!name) throw new Error("The conversation doesn't say enough yet to name it");
    const now = this.require(id);
    return now.title === thread.title ? this.save(id, { title: name }, false) : now;
  }

  /**
   * `context` goes to the agent ahead of the text, and only the text goes in the transcript.
   * `about` names what was sent along from a design.
   * `effort`, when given, holds for this message and the ones after it.
   * `from` is the thread whose agent wrote it, when the person didn't.
   */
  async send(id: string, text: string, context?: string, images: Attachment[] = [], effort?: Effort | null, about?: string[], from?: Thread) {
    if (!text.trim() && !images.length) throw new Error("A message needs text or an attachment");
    const { store } = this.deps;
    // As it is typed in Claude Code.
    const compact = images.length ? null : /^\/compact(?:\s+([\s\S]*))?$/.exec(text.trim());
    if (compact) {
      await this.compact(id, compact[1]);
      return;
    }
    if (!existsSync(this.require(id).cwd)) throw new Error("This thread worked in a folder that isn't there any more. Start a new one to go on.");
    // Said to the agent after this one, it changes nothing for this one.
    if (!this.require(id).next) this.dropGoOn(id);
    if (!from) this.wakes.delete(id);
    this.sayHandoff(id);
    // The earlier conversation goes above the first new message, and so does anything done
    // in the session's own app since it was last read.
    await this.pull(id, { within: 10_000 });
    this.busy.add(id);
    if (this.require(id).finishedAt) this.save(id, { finishedAt: null }, false);
    const { next } = this.require(id);
    if (next && effort !== undefined) this.save(id, { next: { ...next, effort } }, false);
    else if (effort !== undefined && effort !== this.require(id).effort) {
      this.save(id, { effort }, false);
      await this.live.get(id)?.session.setEffort(effort);
    }
    const thread = this.require(id);
    const { images: pictures, note } = forAgent(images);
    // A message that waits already has it.
    const handoff = store.handoffPending(id) && !this.held.has(id) && !thread.next ? this.toldOf(thread) : "";
    const words = note ? `${note}\n\n${text}` : text;
    // An agent only sees a skill or a command in a message that begins with it.
    const sent = calledIn(text)
      ? { ahead: handoff + [context, note].filter(Boolean).join("\n\n") || null, text: text.trimStart() }
      : { ahead: null, text: handoff + (context ? `${context}\n\n${words}` : words) };
    const itemId = `user:${Bun.randomUUIDv7()}`;
    const out: Outgoing = { ...sent, images: pictures, words, wordless: !text.trim(), itemId };
    this.add(id, {
      type: "user",
      id: itemId,
      text,
      at: new Date().toISOString(),
      ...(images.length ? { images } : {}),
      ...(about?.length ? { about } : {}),
      ...(from ? { from: { threadId: from.id, title: from.title } } : {}),
      ...(thread.next ? { to: thread.next.name } : {}),
    });
    await this.deliver(thread, out);
  }

  /** Has a message go to the thread's agent, now or once its session can start. */
  private async deliver(thread: Thread, out: Outgoing) {
    const { id } = thread;
    const waiting = this.held.get(id);
    if (waiting) {
      waiting.messages.push(out);
      return waiting.under;
    }
    const live = this.live.get(id);
    if (live && (!live.checked || thread.next) && this.midway(live)) {
      this.hold(id, out, thread, true);
      return;
    }
    if (live && !this.outdated(thread, live)) {
      this.pass(id, live, out);
      return;
    }
    if (live) {
      // What was switched holds from the next session on, which goes on from this one.
      this.live.delete(id);
      live.session.close();
    }
    const held = this.hold(id, out, thread, false);
    held.under = this.begin(id, held);
    await held.under;
  }

  private hold(id: string, message: Outgoing, thread: Thread, waits: boolean): Held {
    const held: Held = { messages: [message], item: null, answered: false, asked: false, waits, status: thread.status === "idle" ? "idle" : "done", under: Promise.resolve() };
    this.held.set(id, held);
    this.keepHeld();
    return held;
  }

  private letGo(id: string) {
    if (this.held.delete(id)) this.keepHeld();
  }

  private keepHeld() {
    this.deps.store.setSetting(HELD_THREADS, JSON.stringify([...this.held.keys()]));
  }

  private midway(live: Live): boolean {
    return live.running || live.sent || Boolean(live.compactTurn || live.compactNext || live.session.busy?.());
  }

  /** Whether a session has other skills and hooks than the person wants by now. One in the middle of something goes on as it is. */
  private outdated(thread: Thread, live: Live): boolean {
    return !this.midway(live) && (!live.checked || live.stale || live.switches !== this.switchedNow(thread));
  }

  /** The person trusted hooks of an agent, which its open sessions don't have. */
  hooksTrusted(providerId: string) {
    for (const [id, live] of this.live) if (this.deps.store.thread(id)?.providerId === providerId) live.stale = true;
  }

  private switchedNow(thread: Thread): string {
    return JSON.stringify(this.deps.switches?.(thread) ?? {});
  }

  /** Starts the session its messages wait for, unless the agent has hooks the person has to look at first. */
  private async begin(id: string, held: Held) {
    try {
      const { asks: hooks, out } = await this.undecided(this.require(id));
      if (this.held.get(id) !== held) return;
      if (!hooks.length) return await this.go(id, held, out);
      held.answered = false;
      held.asked = true;
      held.item = { type: "trust", id: `trust:${Bun.randomUUIDv7()}`, hooks, state: "waiting" };
      this.add(id, held.item);
      const text = `${plural(hooks.length, "hook needs", "hooks need")} your OK before this message goes`;
      this.save(id, { status: "needsYou", attention: { kind: "trust", itemId: held.item.id, text } });
      // One that waits on the person holds up no news of the others.
      const by = this.atWork.get(id);
      if (by) void this.hear(by);
    } catch (error) {
      if (this.held.get(id) !== held) return;
      this.letGo(id);
      this.busy.delete(id);
      throw error;
    }
  }

  /** The same for messages nobody waits on by now, so what goes wrong is said in the thread. */
  private async beginLater(id: string, held: Held) {
    try {
      await this.begin(id, held);
    } catch (error) {
      const title = "This message wasn't sent";
      this.add(id, { type: "notice", id: `notice:${Bun.randomUUIDv7()}`, kind: "error", title, detail: error instanceof Error ? error.message : String(error), resetsAt: null });
      this.save(id, { status: "needsYou", attention: { kind: "problem", text: title } });
      this.through(id, { problem: title, question: null }, false);
    }
  }

  // ── Agents taking turns ──

  /**
   * Gives the thread to another agent. The one that had it keeps its session, to go on from when it
   * gets the thread back. The new one hears what it missed with its first message, which goes at once
   * if it waited for this. Returns whether one did. `cutOff`: FlowADE closed during the last turn.
   */
  private handOver(id: string, to: NextAgent, cutOff = false): boolean {
    const { store } = this.deps;
    const thread = this.require(id);
    const live = this.live.get(id);
    const held = this.held.get(id);
    const items = store.items(id);
    // One that never began a turn since it was handed the thread doesn't count as having had it.
    const had = !store.handoffPending(id) && !live?.carries?.handoff;
    const from = had ? thread.providerId : store.handoffFrom(id);
    if (had) {
      const unsaid = live?.carries || (JSON.parse(store.setting(UNSAID) ?? "{}") as Record<string, string>)[id];
      if (thread.sessionId && !unsaid) {
        const waits = held?.waits ? items.findIndex((item) => item.id === held.messages[0]?.itemId) : -1;
        const unread = cutOff || this.busy.has(id);
        const { providerId, sessionId, model, effort, context } = thread;
        // Until its last turn is accounted for, the words tell where it was.
        const cursor = unread ? { last: null, at: null } : store.sessionCursor(id);
        store.parkAgent(id, { providerId, sessionId, model, effort, context, knows: (waits > 0 ? items[waits - 1] : items.at(-1))?.id ?? null, cursor });
        if (unread) this.accountForParked(id, providerId, { id: sessionId, cwd: thread.cwd });
      } else store.forgetAgent(id, thread.providerId);
    }
    // Dropped from `live` first, so the closing session's last events are ignored.
    this.live.delete(id);
    live?.session.close();
    // The next agent is told everything it doesn't know.
    this.keepUnsaid(id, null);
    this.readAt.delete(id);
    const back = store.parkedAgent(id, to.providerId);
    store.setSessionCursor(id, back?.cursor ?? { last: null, at: null });
    // Back to the one that had it, before the other did anything.
    const returned = back !== null && to.providerId === from;
    this.save(id, {
      providerId: to.providerId,
      model: to.model,
      effort: to.effort,
      sessionId: back?.sessionId ?? null,
      context: back && back.model === to.model ? back.context : null,
      handoffPending: !returned,
      handoffFrom: returned ? null : from,
      next: null,
    });
    if (!held?.waits) {
      if (!held) this.busy.delete(id);
      return false;
    }
    this.sayHandoff(id);
    const told = this.toldOf(this.require(id), new Set(held.messages.flatMap(({ itemId }) => itemId ?? [])));
    if (told) held.messages[0] = withAhead(held.messages[0]!, told.trimEnd());
    held.waits = false;
    held.handed = true;
    held.under = this.beginLater(id, held);
    return true;
  }

  /** Marks in the transcript that another agent goes on from here, once its first message goes. */
  private sayHandoff(id: string) {
    const { store } = this.deps;
    const thread = this.require(id);
    if (thread.next) return;
    const last = store.items(id).findLast((item): item is ItemOf<"notice"> => item.type === "notice" && item.kind === "handoff");
    const from = last?.handoff?.to ?? elsewhereApp(store.handoffFrom(id) ?? thread.providerId);
    const to = elsewhereApp(thread.providerId);
    if (from === to) return;
    this.add(id, {
      type: "notice",
      id: `notice:${Bun.randomUUIDv7()}`,
      kind: "handoff",
      title: `Handed to ${to}`,
      detail: thread.sessionId ? "It goes on from its last turn, and was told what happened since." : "It was given the conversation so far.",
      resetsAt: null,
      handoff: { from, to },
    });
  }

  /** What the agent that takes a thread over is told of it. */
  private toldOf(thread: Thread, except?: Set<string>): string {
    const { store } = this.deps;
    const from = store.handoffFrom(thread.id);
    const parked = thread.sessionId ? store.parkedAgent(thread.id, thread.providerId) : null;
    const back = parked ? { name: elsewhereApp(thread.providerId), knows: parked.knows } : undefined;
    return handoffPreamble(store.items(thread.id), from ? elsewhereApp(from) : "another agent", { back, except });
  }

  /** The last turn of an agent that no longer has the thread, so it isn't taken for work done elsewhere when it does again. */
  private accountForParked(id: string, providerId: string, session: { id: string; cwd: string }) {
    const { store } = this.deps;
    const compacted = store.items(id).findLast((item) => item.type === "user" || (item.type === "notice" && item.kind === "compacted"))?.type === "notice";
    const read = async () => {
      const provider = await this.deps.provider(providerId);
      if (!provider || !this.deps.adapters[provider.adapter]?.history) return;
      await Bun.sleep(1_500);
      if (store.closed) return;
      const history = await this.sessionItems(providerId, session);
      const parked = store.closed ? null : store.parkedAgent(id, providerId);
      if (!history || parked?.sessionId !== session.id) return;
      store.parkAgent(id, { ...parked, cursor: { last: history.at(-1)?.id ?? (compacted ? COMPACTED : null), at: new Date().toISOString() } });
    };
    const done: Promise<void> = read()
      .catch((error) => console.error(`[handoff] reading the session of ${id} failed:`, error))
      .finally(() => this.parking.get(id) === done && this.parking.delete(id));
    this.parking.set(id, done);
  }

  /** The session that compacted is done, so what waited for that can go, in one whose hooks were asked about. */
  private afterCompacting(id: string) {
    const held = this.held.get(id);
    if (!held?.waits) return false;
    held.waits = false;
    const live = this.live.get(id);
    this.live.delete(id);
    live?.session.close();
    held.under = this.beginLater(id, held);
    return true;
  }

  /**
   * Hooks that are on and not trusted: `asks` are those the agent would leave out of a session without
   * a word, and `out` the ids of those the person said to leave out.
   */
  private async undecided(thread: Thread): Promise<{ asks: Hook[]; out: string[] }> {
    const { store } = this.deps;
    const agent = thread.providerId;
    const provider = await this.usableProvider(agent);
    const adapter = this.deps.adapters[provider.adapter]!;
    if (!adapter.extensions || !adapter.trustHooks) return { asks: [], out: [] };
    try {
      const found = await adapter.extensions(provider, await this.deps.env(), thread.cwd);
      if (store.closed) return { asks: [], out: [] };
      const switches = this.deps.switches?.(thread) ?? {};
      const hooks = withBefore(store, agent, found.hooks).filter((hook) => (hook.trust === "untrusted" || hook.trust === "changed") && hook.version && isHookOn(hook, switches));
      const out = hooks.filter((hook) => isLeftOut(store, agent, hook));
      return { asks: hooks.filter((hook) => !out.includes(hook)), out: out.map(({ id }) => id) };
    } catch (error) {
      // The agent leaves out what isn't trusted either way, so the message can go.
      console.error(`[hooks] listing the hooks for ${thread.id} failed:`, error);
      return { asks: [], out: store.closed ? [] : leftOutIds(store, agent) };
    }
  }

  /** Sends what waited, in the order it was written. `out`: hooks the person said to leave out. */
  private async go(id: string, held: Held, out: string[]) {
    if (held.asked || held.handed) {
      // The person may have gone on in the agent's own app before they answered, or since its last turn.
      await this.settling.get(id);
      await this.readSession(id, undefined, true);
    }
    const ready = await this.prepare(this.require(id));
    if (this.held.get(id) !== held || this.deps.store.closed) return;
    const live = this.open(this.require(id), ready, true, out);
    this.letGo(id);
    const [first, ...rest] = held.messages;
    this.pass(id, live, this.withUnsaid(id, live, first!));
    for (const message of rest) this.pass(id, live, message);
  }

  private keepUnsaid(id: string, text: string | null) {
    const all: Record<string, string> = JSON.parse(this.deps.store.setting(UNSAID) ?? "{}");
    if ((all[id] ?? null) === text) return;
    if (text === null) delete all[id];
    else all[id] = text;
    this.deps.store.setSetting(UNSAID, JSON.stringify(all));
  }

  /** A new session's first message, with what the session before it was still to pass on. */
  private withUnsaid(id: string, live: Live, message: Outgoing): Outgoing {
    const unsaid = (JSON.parse(this.deps.store.setting(UNSAID) ?? "{}") as Record<string, string>)[id];
    if (!unsaid) return message;
    live.carries = { handoff: false, unsaid };
    return withAhead(message, unsaid);
  }

  /** What a message carried goes with the next one when its turn never began, in a new session, as this one may have it half. */
  private carryBack(id: string, live: Live): boolean {
    const { carries } = live;
    if (!carries) return false;
    live.carries = null;
    if (carries.handoff) this.deps.store.updateThread(id, { handoffPending: true });
    this.keepUnsaid(id, carries.unsaid);
    // Others wait in it.
    if (this.live.get(id) !== live || live.session.busy?.()) return true;
    this.live.delete(id);
    live.session.close();
    return true;
  }

  /** The person looked at the hooks a message waits on: they may run, or it goes without them. */
  async trust(id: string, itemId: string, trust: boolean) {
    const held = this.held.get(id);
    const item = held?.item;
    if (!held || item?.id !== itemId || held.answered) throw new Error("That message is no longer waiting");
    held.answered = true;
    const thread = this.require(id);
    try {
      if (trust) {
        const provider = await this.usableProvider(thread.providerId);
        const hooks = item.hooks.map((hook) => ({ id: hook.id, version: hook.version! }));
        await this.deps.adapters[provider.adapter]!.trustHooks!(provider, await this.deps.env(), thread.cwd, hooks);
        letIn(this.deps.store, thread.providerId, item.hooks.map((hook) => hook.id));
        withBefore(this.deps.store, thread.providerId, item.hooks.map((hook) => ({ ...hook, trust: "trusted" })));
        this.hooksTrusted(thread.providerId);
      } else leaveOut(this.deps.store, thread.providerId, item.hooks);
    } catch (error) {
      await this.askAnew(id, held);
      held.answered = false;
      throw error;
    }
    if (this.held.get(id) !== held) return;
    this.settleHeld(id, held, trust ? "trusted" : "skipped");
    // Others can have come in or been switched on since.
    held.item = null;
    await this.beginLater(id, held);
  }

  /** Shows the hooks a message waits on as they are by now, as one that changed can't be trusted as it was. */
  private async askAnew(id: string, held: Held) {
    const { asks } = await this.undecided(this.require(id)).catch(() => ({ asks: [] }));
    if (!asks.length || !held.item || this.held.get(id) !== held) return;
    held.item = { ...held.item, hooks: asks };
    this.add(id, held.item);
  }

  /** Ends the asking. The thread is what it was, and nothing says a turn ended. */
  private settleHeld(id: string, held: Held, state: "trusted" | "skipped" | "dropped") {
    if (!held.item) return;
    this.add(id, { ...held.item, state });
    const thread = this.save(id, { status: held.status, attention: null }, false, false);
    this.deps.inbox?.syncThread(thread, thread);
  }

  /** Lets go of messages that wait, which then were never sent. */
  private dropHeld(id: string) {
    const held = this.held.get(id);
    if (!held) return;
    this.letGo(id);
    // The turn before it may still have to be accounted for, which ends this then.
    if (!this.settling.has(id)) this.busy.delete(id);
    if (held.item) this.settleHeld(id, held, "dropped");
    else this.add(id, { type: "notice", id: `notice:${Bun.randomUUIDv7()}`, kind: "interrupted", title: "Stopped before this message was sent", detail: "Send it again to go on.", resetsAt: null });
    // No turn will end to say so. One under way still does.
    const live = this.live.get(id);
    if (this.atWork.has(id) && !(live && this.midway(live))) this.through(id, { problem: null, question: null }, true);
  }

  private pass(id: string, live: Live, message: Outgoing) {
    const { images, words, wordless, wake = false } = message;
    // An agent stopped on its question only gets the images of a message without words, so the news waits for the next.
    const news = wordless && live.asked.size ? [] : untold(this.deps.store.items(id));
    const { ahead, text } = news.length ? withAhead(message, newsNote(news, this.waitingIn(id), wake)) : message;
    this.tell(id, news);
    if (this.deps.store.handoffPending(id)) {
      this.deps.store.updateThread(id, { handoffPending: false });
      live.carries = { handoff: true, unsaid: live.carries?.unsaid ?? null };
    }
    // Replying answers whatever the thread was waiting on.
    live.question = null;
    live.problem = null;
    // Compacting and this message are one stretch of work now.
    live.compactTurn = null;
    const asked = [...live.asked.keys()];
    if (asked.length) {
      // The agent is stopped on its question, so the message goes back as the answer. A
      // message queued behind the question would only be read once the turn was over.
      const said = wordless ? "See the images in my next message." : [ahead, text].filter(Boolean).join("\n\n");
      for (const itemId of asked) live.session.answer(itemId, { text: said });
      if (images.length) live.session.send(words, images);
      return;
    }
    live.sent = true;
    if (ahead) live.session.send(text, images, ahead);
    else live.session.send(text, images);
  }

  // ── Threads that start threads ──

  /**
   * Starts a thread because the agent of another one asked. It does no more than that one
   * may, in the same folder, and on the same model unless `agent` names another provider.
   */
  async startFrom(callerId: string, wanted: { prompt: string; name: string | null; mode: Mode | null; agent?: string | null; sub: boolean }): Promise<Thread> {
    const caller = this.caller(callerId);
    if (wanted.sub && caller.parentId) throw new Error("This is a sub thread, and those can't have sub threads of their own. Do the work here, or end by saying what is left for the thread that started you.");
    if (caller.startedBy && !personWrote(this.deps.store.items(callerId))) throw new Error("Another thread's agent started this one, so it can't start threads until the person has written in it.");
    if (!wanted.prompt.trim()) throw new Error("Say in `prompt` what the thread should do.");
    this.roomFor(callerId);
    // Calls made together each take their place before any of them has a thread.
    const place = `starting:${Bun.randomUUIDv7()}`;
    this.atWork.set(place, callerId);
    try {
      const other = wanted.agent && wanted.agent !== caller.providerId ? wanted.agent : null;
      return await this.create({
        projectId: caller.projectId,
        prompt: wanted.prompt,
        providerId: other ?? caller.providerId,
        // Models and levels are the provider's own, so another one starts at its defaults.
        model: other ? await this.modelToStart(other) : caller.model,
        effort: other ? null : caller.effort,
        mode: narrower(wanted.mode ?? caller.mode, caller.mode),
        branch: { kind: "current" },
        title: wanted.name ? titleFrom(wanted.name) : undefined,
        parentId: wanted.sub ? callerId : undefined,
        startedBy: callerId,
      });
    } finally {
      this.atWork.delete(place);
    }
  }

  /** The model a provider's threads start on here. Null leaves it to its CLI, whose own default the plan may not have. */
  private async modelToStart(providerId: string): Promise<string | null> {
    const provider = await this.usableProvider(providerId);
    try {
      const models = (await this.deps.adapters[provider.adapter]!.models(provider, await this.deps.env())).filter((model) => model.available);
      const model = models.find((one) => one.isDefault) ?? models[0];
      return model && model.id !== "default" ? model.id : null;
    } catch (error) {
      console.error(`[threads] listing the models of ${providerId} failed:`, error);
      return null;
    }
  }

  /** The threads an agent may look at and write to: its sub threads, and the ones it started. */
  familyOf(callerId: string): Thread[] {
    return this.deps.store.threads().filter((thread) => thread.parentId === callerId || thread.startedBy === callerId);
  }

  /** One of those, with the last thing its agent said. */
  readFrom(callerId: string, id: string): { thread: Thread; answer: string | null } {
    const thread = this.inFamily(callerId, id);
    return { thread, answer: lastAnswer(this.get(id).items) };
  }

  /** A message to one of those from the agent that started it. */
  async messageFrom(callerId: string, id: string, text: string) {
    const caller = this.caller(callerId);
    const thread = this.inFamily(callerId, id);
    if (!text.trim()) throw new Error("Give the message in `text`.");
    // What only the person may allow can't go through a thread that may do more.
    if (isWider(thread.mode, caller.mode)) throw new Error(`“${thread.title}” may do more than this thread may, so only the person can write in it.`);
    if (!canFinish(thread) && thread.status === "needsYou") throw new Error(`“${thread.title}” waits for the person to answer it, which only they can do.`);
    if (!this.atWork.has(id)) this.roomFor(callerId);
    this.atWork.set(id, callerId);
    try {
      await this.send(id, text, messageNote(caller), [], undefined, undefined, caller);
    } catch (error) {
      this.atWork.delete(id);
      throw error;
    }
  }

  async stopFrom(callerId: string, id: string) {
    this.caller(callerId);
    await this.stop(this.inFamily(callerId, id).id);
  }

  /** What a sub thread the person is about to start should know of its parent. Empty when no model can say. */
  async briefOf(id: string): Promise<string> {
    const said = (await this.askSmall(id, BRIEF_PROMPT, this.saidIn(id)))?.trim() ?? "";
    return /[\p{L}\p{N}]/u.test(said) ? said : "";
  }

  /** A thread whose agent asks for something, which it can only do during its own turn. */
  private caller(id: string): Thread {
    if (!this.live.get(id)?.running) throw new Error("Only a thread that is running in FlowADE can do this.");
    return this.require(id);
  }

  private inFamily(callerId: string, id: string): Thread {
    const thread = this.familyOf(callerId).find((one) => one.id === id);
    if (!thread) throw new Error(`This thread didn't start a thread with id ${id || "(none)"}. Use list_threads to see the ones it did.`);
    return thread;
  }

  private roomFor(callerId: string) {
    const busy = [...this.atWork.values()].filter((by) => by === callerId).length;
    if (busy >= MAX_AT_WORK) throw new Error(`${MAX_AT_WORK} threads that this one started are still at work, which is the most there can be. Wait for one to end, or stop one.`);
  }

  /** Sub threads that can't go on without the person. */
  private waitingIn(id: string): Thread[] {
    return this.deps.store.threads().filter((thread) => thread.parentId === id && thread.status === "needsYou" && !canFinish(thread));
  }

  private newsOf(thread: Thread, how: string, detail: string, answer?: string | null): ItemOf<"notice"> {
    return {
      type: "notice",
      id: `notice:${Bun.randomUUIDv7()}`,
      kind: "subThread",
      title: `${thread.title} ${how}`,
      detail,
      resetsAt: null,
      at: new Date().toISOString(),
      threadId: thread.id,
      told: false,
      ...(answer ? { body: answer } : {}),
    };
  }

  /** The agent has these now. */
  private tell(id: string, news: ItemOf<"notice">[]) {
    if (!news.length) return;
    this.owed.delete(id);
    for (const item of news) this.add(id, { ...item, told: true });
  }

  /** A turn of a thread ended. Its parent shows that, and the parent's agent hears of it if it was the one to ask. */
  private through(id: string, live: Pick<Live, "problem" | "question">, stopped: boolean) {
    const by = this.atWork.get(id);
    this.atWork.delete(id);
    const thread = this.deps.store.thread(id);
    const parent = thread?.parentId ? this.deps.store.thread(thread.parentId) : null;
    if (!thread || !parent) return;
    const answer = lastAnswer(this.deps.store.items(id));
    this.add(
      parent.id,
      stopped
        ? this.newsOf(thread, "was stopped", "", answer)
        : live.problem
          ? this.newsOf(thread, "ran into a problem", live.problem, answer)
          : live.question
            ? this.newsOf(thread, "has a question", live.question, answer)
            : this.newsOf(thread, "is done", thread.outcome ?? "", answer),
    );
    if (by === parent.id && !stopped) this.owed.add(parent.id);
    void this.hear(parent.id);
  }

  /**
   * Has a thread's agent go on with the news of sub threads it waited for, once all of
   * them are through. Only when the thread is at rest, and only so often before the person
   * writes in it again, so threads can't keep each other going. News that doesn't go this
   * way goes along with the person's next message.
   */
  private async hear(id: string) {
    const { store } = this.deps;
    const atRest = () => {
      const thread = store.closed ? null : store.thread(id);
      const live = this.live.get(id);
      if (!thread || thread.status !== "done" || thread.finishedAt || this.held.has(id) || (live && this.midway(live)) || store.handoffPending(id)) return null;
      const waited = [...this.atWork].some(([child, by]) => {
        const one = by === id ? store.thread(child) : null;
        return one?.parentId === id && !(one.status === "needsYou" && !canFinish(one));
      });
      return waited || !this.owed.has(id) ? null : thread;
    };
    if (!atRest() || (this.wakes.get(id) ?? 0) >= MAX_WAKES) return;
    try {
      await this.pull(id, { within: 10_000 });
      const thread = atRest();
      if (!thread || !existsSync(thread.cwd) || !untold(store.items(id)).length) return;
      this.busy.add(id);
      this.wakes.set(id, (this.wakes.get(id) ?? 0) + 1);
      await this.deliver(thread, { ahead: null, text: "", images: [], words: "", wordless: false, wake: true });
    } catch (error) {
      console.error(`[threads] telling ${id} of its sub threads failed:`, error);
    }
  }

  /** The agent that set these to work was stopped or is gone, so they stop too. Sub threads only: others are the person's to go on with. */
  private stopSubs(id: string) {
    this.owed.delete(id);
    for (const [child, by] of this.atWork) {
      if (by !== id || this.deps.store.thread(child)?.parentId !== id) continue;
      void this.stop(child).catch((error) => console.error(`[threads] stopping ${child} failed:`, error));
    }
  }

  // ── Context ──

  /** Swaps the conversation for a summary, now or once the running turn ends. */
  async compact(id: string, keep?: string): Promise<{ waits: boolean }> {
    const thread = this.require(id);
    if (!canCompact(thread) || this.deps.store.handoffPending(id)) throw new Error("There is nothing to compact yet");
    if (this.held.has(id)) throw new Error(HELD);
    const wanted: Compaction = { keep: keep?.trim() || null, goOn: null };
    const waits = () => {
      const live = this.live.get(id);
      if (!live || !this.midway(live)) return false;
      if (!live.compactTurn) live.compactNext = { ...wanted, goOn: live.compactNext?.goOn ?? null };
      return true;
    };
    if (waits()) return { waits: true };
    // Work done in the session's own app is part of what is summed up.
    await this.pull(id, { within: 10_000 });
    if (waits()) return { waits: true };
    this.busy.add(id);
    try {
      const live = await this.ensure(this.require(id));
      if (waits()) return { waits: true };
      const { attention } = this.require(id);
      if (attention?.kind === "question") live.question = attention.text;
      this.startCompacting(live, wanted);
    } catch (error) {
      if (!this.held.has(id)) this.busy.delete(id);
      throw error;
    }
    return { waits: false };
  }

  /** An agent asking for it itself, which is always during its own turn. */
  compactAfterTurn(id: string, request: Compaction) {
    const live = this.live.get(id);
    if (!live?.running || live.compactTurn) throw new Error("Only a thread that is running in FlowADE can be compacted.");
    live.compactNext = request;
  }

  private startCompacting(live: Live, wanted: Compaction) {
    live.compactNext = live.compactRow = null;
    live.compactTurn = { ...wanted, question: live.question, said: null };
    live.session.compact(wanted.keep);
  }

  /** The person said something or pressed Stop, so what an agent meant to go on with no longer holds. */
  private dropGoOn(id: string) {
    const live = this.live.get(id);
    if (live?.compactNext) live.compactNext.goOn = null;
    if (live?.compactTurn) live.compactTurn.goOn = null;
  }

  private onCompaction(id: string, live: Live, event: Extract<AdapterEvent, { type: "compaction" }>) {
    const row = live.compactRow?.open || (event.state === "done" && event.summary) ? live.compactRow : null;
    const item: ItemOf<"notice"> = row?.item ?? {
      type: "notice",
      id: `notice:${Bun.randomUUIDv7()}`,
      kind: "compacting",
      title: "Compacting the conversation",
      detail: "",
      resetsAt: null,
    };
    if (event.state === "started") live.compactRow = { item, before: null, open: true, counted: false };
    else if (event.state === "failed" && live.stopped) live.compactRow = { item: STOPPED(item), before: null, open: false, counted: true };
    else if (event.state === "failed")
      live.compactRow = { item: { ...item, kind: "compactFailed", title: "Couldn't compact the conversation", detail: event.error }, before: null, open: false, counted: true };
    else {
      const detail = item.kind === "compacted" ? item.detail : compactedDetail(event.before, null);
      live.compactRow = {
        item: { ...item, kind: "compacted", title: "Compacted the conversation", detail, ...(event.summary ? { body: event.summary } : {}) },
        before: event.before,
        open: false,
        counted: row?.counted ?? false,
      };
    }
    this.add(id, live.compactRow.item);
  }

  private onContext(id: string, live: Live, context: ThreadContext) {
    const row = live.compactRow;
    if (row && !row.open && !row.counted) {
      // The first count after compacting is what it left.
      live.compactRow = { ...row, item: { ...row.item, detail: compactedDetail(row.before, context.used) }, counted: true };
      this.add(id, live.compactRow.item);
    }
    // The window is only known once the model has answered. Until then the last one holds.
    const before = this.require(id).context;
    const sized = context.window === null ? { window: before?.window ?? null, compactAt: before?.compactAt ?? null } : {};
    this.save(id, { context: { ...context, ...sized } }, false);
  }

  seen(id: string) {
    this.deps.store.markSeen(id);
    this.deps.inbox?.read({ source: { kind: "thread", id } });
    this.deps.notify(id, { type: "thread", thread: this.require(id) });
  }

  // ── Git ──

  /** Where changes are, and the paths a thread changed there. Only a thread's folder or a project's can be asked for. */
  changesIn({ threadId, root }: ChangesAt): { cwd: string; touched: Set<string> } {
    if (!threadId) {
      const folder = root && this.deps.store.projects().flatMap((p) => p.folders).find((one) => resolve(one) === resolve(root));
      if (!folder) throw new Error("That folder isn't part of a project");
      return { cwd: folder, touched: new Set() };
    }
    const touched = new Set<string>();
    for (const item of this.deps.store.items(threadId)) if (item.type === "tool" && item.diff) touched.add(item.diff.path);
    return { cwd: this.require(threadId).cwd, touched };
  }

  /** Says in the thread what the person did with its changes. */
  noteGit(id: string, kind: "committed" | "pullRequest", title: string, detail: string, outcome: string, url?: string) {
    this.add(id, { type: "notice", id: `notice:${Bun.randomUUIDv7()}`, kind, title, detail, resetsAt: null, ...(url && { url }) });
    this.save(id, { outcome });
  }

  /** Shows an artifact in its thread, where the agent is now. */
  showArtifact(id: string, artifact: Artifact) {
    this.require(id);
    this.add(id, { type: "artifact", id: `artifact:${artifact.id}`, artifactId: artifact.id, title: artifact.title });
  }

  /** Shows a card in the thread whose agent made it, with the others since the person last wrote. */
  showCard(id: string, { id: cardId }: { id: string }) {
    const items = this.deps.store.items(id);
    const group = `cards:${items.findLast((item) => item.type === "user")?.id ?? "start"}`;
    const before = items.find((item) => item.id === group);
    this.add(id, { type: "cards", id: group, cardIds: [...(before?.type === "cards" ? before.cardIds : []), cardId] });
  }

  /** Shows a document in the thread it was written or changed in. One that changes more than once in a turn is there once. */
  showDocument(id: string, { id: documentId, title, format, version }: Document) {
    this.require(id);
    const items = this.deps.store.items(id);
    const turn = items.slice(items.findLastIndex((item) => item.type === "user") + 1);
    const before = turn.find((item) => item.type === "document" && item.documentId === documentId);
    this.add(id, { type: "document", id: before?.id ?? `document:${documentId}:${version}`, documentId, title, format, version });
  }

  /** What was said in a thread, for writing about its work. */
  saidIn(id: string): string {
    return namingText(this.require(id), this.deps.store.items(id), true);
  }

  onBranch(id: string, branch: string) {
    this.save(id, { branch }, false);
  }

  /** What a small model answers, from the thread's provider or the first that can. Null when none can. */
  async askSmall(threadId: string | null, system: string, text: string): Promise<string | null> {
    const ids = [...new Set([...(threadId ? [this.require(threadId).providerId] : []), "claude", "codex"])];
    for (const id of ids) {
      const provider = await this.deps.provider(id);
      const ask = provider?.path && provider.state === "connected" ? this.deps.adapters[provider.adapter]?.ask : undefined;
      if (provider && ask) return ask(provider, await this.deps.env(), system, text, 60_000);
    }
    return null;
  }

  /**
   * Asks the person inside a live thread, for something FlowADE itself needs approved,
   * such as an agent deleting a note. Null when the thread has no live session.
   */
  requestApproval(threadId: string, request: { title: string; detail: string }): Promise<Decision> | null {
    const live = this.live.get(threadId);
    if (!live) return null;
    const item: ItemOf<"approval"> = {
      type: "approval",
      id: `approval:flowade:${Bun.randomUUIDv7()}`,
      kind: "tool",
      title: request.title,
      command: null,
      cwd: null,
      diff: null,
      detail: request.detail,
      decision: null,
    };
    return new Promise<Decision>((resolve) => {
      this.ownApprovals.set(item.id, {
        threadId,
        answer: (decision) => {
          this.ownApprovals.delete(item.id);
          if (this.live.get(threadId) === live) this.onEvent(threadId, live, { type: "item", item: { ...item, decision } });
          resolve(decision);
        },
      });
      this.onEvent(threadId, live, { type: "item", item });
    });
  }

  /** Denies FlowADE's own approvals in a thread that stopped or went away. */
  private denyOwn(threadId: string) {
    for (const own of this.ownApprovals.values()) if (own.threadId === threadId) own.answer("deny");
  }

  respond(id: string, approvalId: string, decision: Decision) {
    const own = this.ownApprovals.get(approvalId);
    if (own) {
      own.answer(decision);
      return;
    }
    const live = this.live.get(id);
    if (!live || !live.pending.has(approvalId)) throw new Error("That approval is no longer waiting");
    live.session.respond(approvalId, decision);
  }

  /** Answers the questions an agent is waiting on. Null skips them and lets it go on. */
  answer(id: string, itemId: string, answers: Answers | null) {
    const live = this.live.get(id);
    const item = live?.asked.get(itemId);
    if (!live || !item) throw new Error("That question is no longer waiting");
    if (answers && item.questions.some((q) => !answers[q.id]?.length)) throw new Error("Every question needs an answer");
    live.session.answer(itemId, answers ? { answers } : "skip");
  }

  /** Stops a thread, and the sub threads its agent set to work. The ones the person started go on. */
  async stop(id: string) {
    this.denyOwn(id);
    this.dropGoOn(id);
    this.dropHeld(id);
    this.stopSubs(id);
    const running = this.live.get(id);
    if (running) {
      running.compactNext = null;
      running.stopped = running.running || Boolean(running.compactTurn);
    }
    await running?.session.interrupt();
    // A turn that hadn't begun may never say that it ended.
    if (running?.sent && !running.running) {
      running.sent = false;
      this.carryBack(id, running);
      if (this.atWork.has(id)) this.through(id, running, true);
      const { next } = this.require(id);
      if (next) this.handOver(id, next);
      else this.settle(id);
    }
  }

  /** Puts a thread away under Finished, or takes it back out. Neither is activity. */
  private finish(thread: Thread, finished: boolean): Thread {
    if (!finished) return this.save(thread.id, { finishedAt: null }, false);
    if (!canFinish(thread)) throw new Error("Stop the thread or answer it first");
    const live = this.live.get(thread.id);
    // Whatever it ended on no longer needs the person.
    if (live) live.question = live.problem = null;
    // News of its sub threads doesn't bring it back.
    this.owed.delete(thread.id);
    for (const [child, by] of this.atWork) if (by === thread.id) this.atWork.delete(child);
    this.save(thread.id, { finishedAt: new Date().toISOString(), attention: null, status: thread.status === "needsYou" ? "done" : thread.status }, false);
    this.seen(thread.id);
    return this.require(thread.id);
  }

  async update(
    id: string,
    patch: { title?: string; model?: string | null; effort?: Effort | null; mode?: Mode; providerId?: string; pinResolved?: boolean; finished?: boolean },
  ) {
    let thread = this.require(id);
    if (patch.pinResolved !== undefined && thread.pin)
      thread = this.save(id, { pin: { ...thread.pin, resolvedAt: patch.pinResolved ? new Date().toISOString() : null } }, false);
    if (patch.finished !== undefined) thread = this.finish(thread, patch.finished);
    // A new name or effort only: not activity, so the thread keeps its place in lists.
    if (patch.model === undefined && !patch.mode && !patch.providerId) {
      if (patch.effort !== undefined && patch.effort !== thread.effort) await this.live.get(id)?.session.setEffort(patch.effort);
      return this.save(id, { ...(patch.title ? { title: patch.title } : {}), ...(patch.effort !== undefined ? { effort: patch.effort } : {}) }, false);
    }
    if (patch.providerId && patch.providerId !== thread.providerId) {
      const to = await this.usableProvider(patch.providerId);
      if (patch.mode && patch.mode !== thread.mode) await this.update(id, { mode: patch.mode });
      // An imported thread's earlier conversation is part of what is handed over.
      await this.loadHistory(id);
      await this.parking.get(id);
      thread = this.require(id);
      const waiting = this.held.get(id);
      if (waiting?.waits && thread.next?.providerId !== to.id)
        throw new Error(`A message is still waiting for ${thread.next?.name ?? elsewhereApp(thread.providerId)}. Stop the thread first, or wait until it has it.`);
      const before = this.deps.store.parkedAgent(id, to.id);
      const model = patch.model !== undefined ? patch.model : (before?.model ?? null);
      // Levels differ between agents, so one starts at its default, or at what it had here.
      const effort = patch.effort !== undefined ? patch.effort : before?.model === model ? before.effort : null;
      const next: NextAgent = { providerId: to.id, name: elsewhereApp(to.id), model, effort };
      const live = this.live.get(id);
      // The agent at work finishes first.
      if (live && this.midway(live)) return this.save(id, { next }, false);
      this.denyOwn(id);
      this.dropHeld(id);
      this.handOver(id, next);
      return this.require(id);
    }
    if (patch.providerId && thread.next) {
      if (this.held.get(id)?.waits) throw new Error(`A message is still waiting for ${thread.next.name}. Stop the thread first, or wait until it has it.`);
      thread = this.save(id, { next: null }, false);
    }
    const live = this.live.get(id);
    if (patch.model !== undefined && patch.model !== thread.model) await live?.session.setModel(patch.model);
    if (patch.mode && patch.mode !== thread.mode) await live?.session.setMode(patch.mode);
    if (patch.effort !== undefined && patch.effort !== thread.effort) await live?.session.setEffort(patch.effort);
    // Sub threads its agent started may never do more than it may.
    if (patch.mode)
      for (const sub of this.deps.store.threads())
        if (sub.parentId === id && sub.startedBy === id && isWider(sub.mode, patch.mode)) await this.update(sub.id, { mode: patch.mode });
    return this.save(id, {
      model: patch.model,
      // Another model may have another window.
      ...(patch.model !== undefined && patch.model !== thread.model && thread.context ? { context: { ...thread.context, window: null, compactAt: null } } : {}),
      mode: patch.mode,
      ...(patch.effort !== undefined ? { effort: patch.effort } : {}),
      ...(patch.title ? { title: patch.title } : {}),
    });
  }

  shutdown() {
    for (const live of this.live.values()) live.session.close();
    this.live.clear();
  }

  /**
   * Deletes a thread: stops its session and removes it and its transcript. The
   * provider's own session and any worktree folder are left on disk. Its sub threads
   * become threads of their own, and the ones its agent set to work are stopped.
   */
  delete(id: string) {
    this.denyOwn(id);
    this.stopSubs(id);
    const subs = this.deps.store.threads().filter((thread) => thread.parentId === id);
    const by = this.atWork.get(id);
    this.atWork.delete(id);
    for (const [child, starter] of this.atWork) if (starter === id) this.atWork.delete(child);
    this.wakes.delete(id);
    const live = this.live.get(id);
    // Dropped from `live` first, so the closing session's last events are ignored.
    this.live.delete(id);
    live?.session.close();
    this.letGo(id);
    this.keepUnsaid(id, null);
    this.unnamed.delete(id);
    this.busy.delete(id);
    this.readAt.delete(id);
    this.deps.store.deleteThread(id);
    for (const sub of subs) this.announce(sub.id);
    // It may have been the last one its parent waited for.
    if (by) void this.hear(by);
  }

  deleteProject(projectId: string) {
    for (const thread of this.deps.store.threads()) {
      if (thread.projectId === projectId) this.delete(thread.id);
    }
    this.deps.store.deleteProject(projectId);
  }

  // ── internals ──

  private require(id: string): Thread {
    const thread = this.deps.store.thread(id);
    if (!thread) throw new Error("That thread no longer exists");
    return thread;
  }

  private async usableProvider(id: string): Promise<Provider> {
    const provider = await this.deps.provider(id);
    if (!provider) throw new Error(`${id} isn't installed`);
    if (provider.state !== "connected" && provider.state !== "unknown") {
      throw new Error(`${provider.name} isn't connected. Open Settings → Providers to connect it.`);
    }
    if (!this.deps.adapters[provider.adapter]) throw new Error(`FlowADE can't run ${provider.name} threads yet`);
    return provider;
  }

  private async ensure(thread: Thread): Promise<Live> {
    const existing = this.live.get(thread.id);
    if (existing) return existing;
    const ready = await this.prepare(thread);
    if (this.held.has(thread.id)) throw new Error(HELD);
    return this.live.get(thread.id) ?? this.open(this.require(thread.id), ready, false, leftOutIds(this.deps.store, thread.providerId));
  }

  /** What a session needs that takes a moment to find out. */
  private async prepare(thread: Thread) {
    return { provider: await this.usableProvider(thread.providerId), env: await this.deps.env() };
  }

  /** Starts a session. `checked`: the person was asked about the agent's hooks. `out`: those they said to leave out. */
  private open(thread: Thread, { provider, env }: { provider: Provider; env: Record<string, string> }, checked: boolean, out: string[]): Live {
    const adapter = this.deps.adapters[provider.adapter]!;
    const switches = this.deps.switches?.(thread) ?? {};
    const live: Live = {
      stale: false,
      carries: null,
      switches: this.switchedNow(thread),
      checked: checked || !adapter.trustHooks,
      sent: false,
      session: null as unknown as Session,
      texts: new Map(),
      thoughts: new Map(),
      pending: new Map(),
      asked: new Map(),
      running: false,
      problem: null,
      lastText: null,
      commands: new Map(),
      doing: null,
      question: null,
      compactNext: null,
      compactTurn: null,
      stopped: false,
      compactRow: null,
    };
    this.live.set(thread.id, live);
    try {
      live.session = adapter.start({
        provider,
        bin: provider.path!,
        env,
        cwd: thread.cwd,
        model: thread.model,
        effort: thread.effort,
        mode: thread.mode,
        resume: thread.sessionId,
        mcp: this.deps.mcp?.(thread, provider) ?? null,
        // Not only untrusted: Codex can start to trust them by itself.
        switches: out.length ? { ...switches, hooks: { ...switches.hooks, ...Object.fromEntries(out.map((hook) => [hook, false])) } } : switches,
        emit: (event) => {
          // Events from a session that was replaced, such as after a handoff, are dropped.
          if (this.live.get(thread.id) === live) this.onEvent(thread.id, live, event);
        },
      });
    } catch (error) {
      this.live.delete(thread.id);
      throw error;
    }
    return live;
  }

  private onEvent(id: string, live: Live, event: AdapterEvent) {
    switch (event.type) {
      case "item": {
        const { item } = event;
        if (item.type === "text") {
          // What the CLI itself says about compacting, which its row already does.
          if (live.compactTurn) {
            live.compactTurn.said = item.text || live.compactTurn.said;
            return;
          }
          if (item.text === "") live.texts.set(item.id, "");
          else {
            live.texts.delete(item.id);
            live.lastText = item.text;
          }
        }
        if (item.type === "tool") live.lastText = null;
        if (item.type === "thinking") {
          if (item.endedAt === null) live.thoughts.set(item.id, item);
          else live.thoughts.delete(item.id);
        }
        if (item.type === "approval") {
          if (item.decision === null) live.pending.set(item.id, item);
          else live.pending.delete(item.id);
        }
        if (item.type === "question") {
          if (item.state === "waiting") live.asked.set(item.id, item);
          else live.asked.delete(item.id);
        }
        this.add(id, item.type === "tool" && item.kind === "run" ? this.withFiles(id, live, item) : item);
        this.refreshStatus(id, live);
        return;
      }
      case "delta": {
        if (live.compactTurn) return;
        const thought = live.thoughts.get(event.id);
        if (thought) live.thoughts.set(event.id, { ...thought, text: thought.text + event.text });
        else live.texts.set(event.id, (live.texts.get(event.id) ?? "") + event.text);
        this.deps.notify(id, event);
        return;
      }
      case "step":
        if (!live.compactTurn) this.deps.notify(id, event);
        return;
      case "session":
        this.save(id, { sessionId: event.sessionId });
        return;
      case "turnStarted":
        live.running = true;
        if (live.carries) {
          if (live.carries.handoff) this.deps.store.updateThread(id, { handoffFrom: null }, false);
          this.keepUnsaid(id, null);
          live.carries = null;
        }
        live.problem = null;
        live.question = null;
        live.lastText = null;
        this.refreshStatus(id, live);
        return;
      case "turnEnded": {
        live.running = false;
        live.sent = false;
        live.commands.clear();
        live.pending.clear();
        live.asked.clear();
        this.flushTexts(id, live);
        void this.nameIt(id);
        if (live.compactRow?.open) {
          this.add(id, STOPPED(live.compactRow.item));
          live.compactRow = null;
        }
        const compacted = live.compactTurn;
        const { stopped } = live;
        // It never began, such as with too little to sum up.
        if (compacted && !live.compactRow && compacted.said && !live.stopped)
          this.onCompaction(id, live, { type: "compaction", state: "failed", error: compacted.said });
        live.stopped = false;
        // Compacting answers nothing, so a question from before it still stands.
        live.question = compacted ? compacted.question : endingQuestion(live.lastText);
        const changed = uncommittedFiles(this.deps.store.items(id)).length;
        if (changed > 0) this.save(id, { outcome: `${plural(changed, "file")} changed, not committed` });
        const next = live.compactNext;
        const goOn = compacted?.goOn;
        // An agent that goes on by itself isn't done, so the person isn't told it is.
        if (!next?.goOn && !goOn) this.refreshStatus(id, live);
        live.compactTurn = null;
        const after = this.require(id).next;
        // Whoever comes next waits until this agent has done all it was asked.
        if (after && !next && !goOn && !live.session.busy?.()) {
          if (!this.handOver(id, after)) this.through(id, live, stopped);
          return;
        }
        if (!after && this.afterCompacting(id)) {
          this.settle(id);
          return;
        }
        if (this.carryBack(id, live)) {
          this.through(id, live, stopped);
          this.settle(id);
          return;
        }
        if (goOn) {
          live.question = null;
          live.sent = true;
          live.session.send(goOnNote(goOn, live.compactRow?.item.kind === "compactFailed"));
          return;
        }
        // A message the agent has yet to get to goes first.
        if (next && !live.session.busy?.()) {
          if (!next.goOn) this.through(id, live, stopped);
          this.startCompacting(live, next);
          return;
        }
        // Compacting alone is no news, unless it was all that was left of what was asked.
        if (!next?.goOn && (!compacted || this.atWork.has(id))) this.through(id, live, stopped);
        void this.hear(id);
        this.settle(id);
        return;
      }
      case "unsaid":
        this.keepUnsaid(id, event.text);
        return;
      case "context":
        this.onContext(id, live, event.context);
        return;
      case "compaction":
        this.onCompaction(id, live, event);
        return;
      case "problem":
        live.problem = event.title;
        this.add(id, {
          type: "notice",
          id: `notice:${Bun.randomUUIDv7()}`,
          kind: event.kind,
          title: event.title,
          detail: event.detail,
          resetsAt: event.resetsAt,
        });
        this.refreshStatus(id, live);
        return;
      case "exit":
        this.flushTexts(id, live);
        if (live.compactRow?.open) this.add(id, STOPPED(live.compactRow.item));
        this.live.delete(id);
        this.carryBack(id, live);
        const after = this.require(id).next;
        if (this.busy.has(id) && !after) this.settle(id);
        const ran = live.running;
        if (ran) {
          live.running = false;
          this.refreshStatus(id, live);
        }
        // What waited for it goes now, so the thread isn't through yet.
        if (!(after ? this.handOver(id, after) : this.afterCompacting(id)) && (ran || this.atWork.has(id))) this.through(id, live, live.stopped);
        return;
    }
  }

  /** A command with the files it is on, which it doesn't say itself. */
  private withFiles(id: string, live: Live, item: ItemOf<"tool">): ItemOf<"tool"> {
    const cwd = this.deps.store.thread(id)?.cwd;
    if (!item.target || !cwd) return item;
    const begun = live.commands.get(item.id);
    if (item.status === "running") {
      const files = begun?.files ?? designsNamed(item.target, cwd);
      if (!begun) live.commands.set(item.id, { at: Date.now(), files });
      return files.length ? { ...item, files } : item;
    }
    live.commands.delete(item.id);
    if (!begun) return item;
    const alone = ![...this.live].some(([other, one]) => other !== id && one.running && this.deps.store.thread(other)?.cwd === cwd);
    const files = changedBy(item.target, cwd, begun.at, alone);
    return files.length ? { ...item, files } : item;
  }

  /** Saves streamed text and thinking that never got a final item, so nothing shown is lost. */
  private flushTexts(id: string, live: Live) {
    for (const [itemId, text] of live.texts) {
      if (text) this.deps.store.appendItem(id, { type: "text", id: itemId, text });
    }
    live.texts.clear();
    // Thinking left open ends here, or it would look like it never stopped.
    for (const thought of live.thoughts.values()) this.add(id, { ...thought, endedAt: new Date().toISOString() });
    live.thoughts.clear();
  }

  private refreshStatus(id: string, live: Live) {
    const waiting = [...live.pending.values()].pop();
    const asked = live.asked.values().next().value;
    let attention: Attention | null = null;
    if (waiting) {
      attention = {
        kind: "approval",
        approvalId: waiting.id,
        title: waiting.title,
        text: waiting.command ?? waiting.diff?.path ?? waiting.detail ?? waiting.title,
      };
    } else if (asked) {
      attention = { kind: "choice", itemId: asked.id, questions: asked.questions, text: asked.questions[0]!.question };
    } else if (live.problem) {
      attention = { kind: "problem", text: live.problem };
    } else if (!live.running && live.question) {
      attention = { kind: "question", text: live.question };
    }
    const status: Thread["status"] = attention ? "needsYou" : live.running ? "running" : "done";
    const current = this.deps.store.thread(id);
    if (current?.status !== status || JSON.stringify(current.attention) !== JSON.stringify(attention)) {
      // Compacting isn't work on the thread: it keeps its place in lists, and the Inbox says nothing.
      const thread = this.save(id, { status, attention }, !live.compactTurn, !live.compactTurn);
      if (live.compactTurn && attention?.kind === "problem") this.deps.inbox?.syncThread(thread, current);
      // One that waits on the person holds up no news of the others.
      const by = this.atWork.get(id);
      if (by && (waiting || asked)) void this.hear(by);
    }
  }

  private add(id: string, item: Item) {
    const live = this.live.get(id);
    // The end of a path says which file, and a command's first line says which command.
    if (live && item.type === "tool") live.doing = `${item.title} ${item.target?.split("\n")[0]!.replace(/^\S*\/(?=\S+$)/, "") ?? ""}`.trim().slice(0, 80);
    this.deps.store.appendItem(id, item);
    this.deps.notify(id, { type: "item", item });
  }

  private save(id: string, patch: ThreadPatch, touch = true, tell = true): Thread {
    const before = this.deps.store.thread(id);
    const thread = this.deps.store.updateThread(id, patch, touch);
    if (tell) this.deps.inbox?.syncThread(thread, before);
    this.deps.notify(id, { type: "thread", thread });
    return thread;
  }
}

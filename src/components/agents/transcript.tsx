// A thread's transcript, item by item.
import { createContext, lazy, Suspense, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  Brain,
  ChevronRight,
  ArrowRightLeft,
  CircleSlash,
  CornerDownLeft,
  Component,
  Download,
  GitCommitHorizontal,
  GitPullRequest,
  File,
  FileCode,
  FilePen,
  Globe,
  ListChecks,
  Moon,
  Search,
  SquareTerminal,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { AgentIcon } from "@/components/agent-icon";
import type {
  Answers,
  Attachment,
  Decision,
  Item,
  ItemOf,
  ToolKind,
} from "@shared/protocol";
import { openWeb } from "@/lib/browser";
import { Button } from "@/components/ui";
import { Blob } from "@/components/blob";
import { useAppearance } from "@/lib/appearance";
import { useAtWork } from "@/lib/at-work";
import { Counts, DiffCard } from "./parts";
import { CompactRow } from "./context-meter";
import { ContinuedDivider } from "./continued";
import { FromThread, SubThreadNews } from "./family";
import { HookLine, TrustHooks } from "./hooks";
import { QuestionItem } from "./question";
import { ImageThumb } from "./images";
import { ShownDocument } from "./shown-document";
import { ease, spring } from "@/lib/motion";
import { openFile, useProjectFolders } from "@/lib/files";
import { isAroundStep } from "@/lib/extensions";
import { useReveal } from "@/lib/search";
import {
  foldSteps,
  isLive,
  summarize,
  type Step,
} from "@/lib/steps";
import { ThreadCards } from "@/components/board/thread-cards";
import { withDesigns } from "@/lib/shown-designs";

const Prose = lazy(() => import("./prose"));
const ShownArtifact = lazy(() => import("./shown-artifact"));
const ShownDesigns = lazy(() => import("./shown-designs").then((all) => ({ default: all.ShownDesigns })));

export const TOOL_ICONS: Record<ToolKind, LucideIcon> = {
  read: File,
  write: FilePen,
  edit: FilePen,
  run: SquareTerminal,
  search: Search,
  fetch: Globe,
  task: AgentIcon,
  other: Wrench,
};

export type NoticeActions = {
  signIn: () => void;
  switchProvider: ReactNode;
  chooseModel: () => void;
  restart: () => void;
};

export function Transcript({
  threadId,
  items,
  providerName,
  onRespond,
  onAnswer,
  onTrust,
  notice,
  running = false,
}: {
  threadId: string;
  items: Item[];
  providerName: string;
  /** A turn is under way: the transcript ends with how long it has been working. */
  running?: boolean;
  onRespond: (approvalId: string, decision: Decision) => void;
  /** Null answers skip the question. */
  onAnswer: (itemId: string, answers: Answers | null) => Promise<unknown>;
  /** Whether hooks a message waits on may run. */
  onTrust: (itemId: string, trust: boolean) => Promise<unknown>;
  notice: NoticeActions;
}) {
  // Only the last notice offers its fix; older ones are history.
  const lastNotice = items.findLast((item) => item.type === "notice")?.id;
  const lastUser = items.findLastIndex((item) => item.type === "user");
  const cwd = useContext(ThreadFolder);
  const blocks = useMemo(() => foldSteps(items), [items]);
  const shown = useMemo(() => withDesigns(blocks, cwd, running), [blocks, cwd, running]);
  const last = blocks.at(-1);
  const waiting =
    last?.kind === "item" &&
    last.item.type === "approval" &&
    last.item.decision === null;
  // It says it is done for a moment. When it needs the person, a card in the thread says so.
  const ended = useAtWork((s) => /^(done|failed)$/.test(s.byThread[threadId]?.is ?? ""));
  const doing = running || ended;
  return (
    <div className="flex flex-col gap-3">
      {shown.map((block, at) => {
        if (block.kind === "designs") {
          return (
            <Suspense key={block.id} fallback={null}>
              <ShownDesigns named={block.named} latest={block.latest} />
            </Suspense>
          );
        }
        if (block.kind === "steps") {
          return (
            <Steps
              key={block.id}
              steps={block.steps}
              live={running && block === last}
            />
          );
        }
        const { item } = block;
        switch (item.type) {
          case "user":
            return (
              <Reveal key={item.id} id={item.id}>
                <UserMessage text={item.text} images={item.images} about={item.about} from={item.from} to={item.to} />
              </Reveal>
            );
          case "text":
            return (
              <Reveal key={item.id} id={item.id}>
                <AgentText text={item.text} />
              </Reveal>
            );
          case "artifact":
            return (
              <Suspense key={item.id} fallback={null}>
                <ShownArtifact item={item} threadId={threadId} running={running} />
              </Suspense>
            );
          case "cards":
            return <ThreadCards key={item.id} item={item} threadId={threadId} />;
          case "document":
            return <ShownDocument key={item.id} item={item} />;
          case "approval":
            return (
              <Approval
                key={item.id}
                item={item}
                providerName={providerName}
                onRespond={onRespond}
              />
            );
          case "question":
            return (
              <QuestionItem key={item.id} item={item} onAnswer={onAnswer} />
            );
          case "hook": {
            // The agent doesn't say which step it was, so it is under the one it came after.
            const before = shown.slice(0, at).findLast((one) => one.kind === "steps" || (one.kind === "item" && one.item.type !== "hook"));
            const last = before?.kind === "steps" ? before.steps.at(-1) : undefined;
            // A step that was blocked isn't one that went well. Codex doesn't show a blocked one at all.
            const its = last !== undefined && isAroundStep(item.event) && !(item.outcome === "blocked" && last.type === "tool" && last.status === "done");
            return <HookLine key={item.id} item={item} under={its} />;
          }
          case "trust":
            return <TrustHooks key={item.id} item={item} agentName={providerName} onTrust={onTrust} />;
          case "notice":
            return (
              <Notice
                key={item.id}
                item={item}
                actions={
                  item.id === lastNotice && items.indexOf(item) > lastUser
                    ? notice
                    : null
                }
              />
            );
        }
      })}
      <AnimatePresence>
        {doing && !waiting && (
          <Doing key="doing" threadId={threadId} items={items} since={running ? turnStart(items) : null} />
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * Everything the agent did between two messages, as one line that counts it. Opening it lists
 * each step. The one under way is in the last line of the thread instead.
 */
function Steps({ steps: all, live }: { steps: Step[]; live: boolean }) {
  const [open, setOpen] = useState(false);
  const steps = live ? all.filter((step) => !isLive(step)) : all;
  const summary = summarize(steps);
  const tools = steps.filter((step) => step.type === "tool");
  // Thinking on its own is already one line.
  if (!summary) {
    return steps.map(
      (step) =>
        step.type === "thinking" && <Thinking key={step.id} item={step} />,
    );
  }
  const only = tools.length === 1 ? tools[0]! : null;
  const target = only?.target ?? null;
  const words = only?.title ?? summary;
  const failed = tools.filter((tool) => tool.status === "failed").length;
  const done = tools.filter((tool) => tool.diff && tool.status === "done");
  const added = done.reduce((sum, tool) => sum + tool.diff!.added, 0);
  const removed = done.reduce((sum, tool) => sum + tool.diff!.removed, 0);
  const Icon = only ? TOOL_ICONS[only.kind] : ListChecks;
  return (
    <div className="flex min-w-0 flex-col">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="group flex h-6 max-w-full min-w-0 items-center gap-2 self-start text-left"
      >
        <Icon
          size={13}
          strokeWidth={1.75}
          className={`shrink-0 ${only?.status === "failed" ? "text-bad" : "text-ink-3"}`}
        />
        <span
          className={`text-[12.5px] text-ink-2 group-hover:text-ink ${target ? "shrink-0" : "min-w-0 truncate"}`}
        >
          {words}
        </span>
        {target && (
          <span className="min-w-0 truncate font-mono text-[11.5px] text-ink">
            {target}
          </span>
        )}
        {done.length > 0 && (
          <Counts added={added} removed={removed} />
        )}
        {failed > 0 && (
          <span className="shrink-0 text-[11px] text-bad">
            {only ? "failed" : `${failed} failed`}
          </span>
        )}
        <motion.span
          animate={{ rotate: open ? 90 : 0 }}
          transition={ease}
          className="flex shrink-0 text-ink-3"
        >
          <ChevronRight size={12} strokeWidth={1.75} />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={spring}
            className="overflow-hidden"
          >
            <div className="mt-1.5 ml-[6px] flex flex-col gap-1 border-l border-line-strong pl-3.5">
              {steps.map((step) =>
                step.type === "tool" ? (
                  <ToolRow key={step.id} item={step} />
                ) : (
                  <Thinking key={step.id} item={step} />
                ),
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * A message search can point at. When search opened the thread at it, it scrolls into
 * view and its background flashes once.
 */
function Reveal({ id, children }: { id: string; children: ReactNode }) {
  const target = useReveal((s) => s.itemId === id);
  const [flash, setFlash] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!target) return;
    // After the transcript has laid out, which a newly opened thread is still doing.
    const timer = setTimeout(() => {
      ref.current?.scrollIntoView({ block: "center", behavior: "smooth" });
      setFlash((n) => n + 1);
      useReveal.getState().set(null);
    }, 120);
    return () => clearTimeout(timer);
  }, [target]);
  return (
    <div ref={ref} data-item-id={id} className="relative flex flex-col">
      {flash > 0 && (
        <motion.span
          key={flash}
          aria-hidden
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 1, 0] }}
          transition={{ duration: 1.6, times: [0, 0.15, 0.6, 1] }}
          className="pointer-events-none absolute -inset-x-2 -inset-y-1.5 rounded-control bg-accent-soft"
        />
      )}
      <div className="relative flex flex-col">{children}</div>
    </div>
  );
}

/** "14s", or "1m 04s" past a minute. */
export function duration(ms: number) {
  const seconds = Math.max(0, Math.round(ms / 1000));
  if (seconds < 60) return `${seconds}s`;
  return `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, "0")}s`;
}

/** Re-renders every second while `on`, for counters. */
function useSecondTick(on: boolean) {
  const [, tick] = useState(0);
  useEffect(() => {
    if (!on) return;
    const timer = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(timer);
  }, [on]);
}

function turnStart(items: Item[]): string | null {
  // News of sub threads sets the agent to work too.
  const start = items.findLast((item) => item.type === "user" || (item.type === "notice" && item.kind === "subThread" && item.told));
  return (start && "at" in start && start.at) || null;
}

/** The last line while a turn runs: what the agent does and to what. The agent itself is the message box, or here when that is plain. */
function Doing({ threadId, items, since }: { threadId: string; items: Item[]; since: string | null }) {
  useSecondTick(since !== null);
  const plain = useAppearance((s) => s.box === "plain");
  const now = useAtWork((s) => s.byThread[threadId]);
  // While it fades out it stays as it was.
  const work = useRef(now);
  if (now) work.current = now;
  const { is, says, target } = work.current ?? { is: "think" as const, says: "Working", target: null };
  const last = items.at(-1);
  const thought = is === "think" && last?.type === "thinking" && !last.endedAt ? last.text.split("\n").findLast((line) => line.trim())?.replace(/\*\*/g, "") : null;
  const about = thought ?? target?.split("\n")[0];
  return (
    <motion.div
      role="status"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={ease}
      className={`flex h-11 min-w-0 items-center ${plain ? "-ml-1 gap-2.5" : ""}`}
    >
      {plain && <Blob is={is} size={44} />}
      <span className="flex min-w-0 flex-col leading-[1.4]">
        <span className="flex items-baseline gap-2">
          <span className="font-semibold text-ink">{says}</span>
          {since && (
            // Read out once, not every second.
            <span aria-hidden className="text-[11.5px] text-ink-3 tabular-nums">
              {duration(Date.now() - Date.parse(since))}
            </span>
          )}
        </span>
        {about && <span className={`truncate text-ink-2 ${thought ? "text-[12px]" : "font-mono text-[11.5px]"}`}>{about}</span>}
      </span>
    </motion.div>
  );
}

/** One stretch of thinking: live while it lasts, then folded to how long it took. */
function Thinking({ item }: { item: ItemOf<"thinking"> }) {
  const live = Boolean(item.startedAt && !item.endedAt);
  const [open, setOpen] = useState(false);
  useSecondTick(live);
  const text = item.text.trim();
  if (!live && !text && !item.startedAt) return null;
  if (live) {
    const latest = text
      .split("\n")
      .filter((line) => line.trim())
      .at(-1);
    return (
      <div className="flex min-w-0 flex-col gap-0.5">
        <div className="flex h-6 items-center gap-2">
          <Brain
            size={13}
            strokeWidth={1.75}
            className="shrink-0 animate-pulse text-accent"
          />
          <span className="text-[12.5px] text-accent">Thinking</span>
          <span className="text-[11.5px] text-ink-3 tabular-nums">
            {duration(Date.now() - Date.parse(item.startedAt!))}
          </span>
        </div>
        {latest && (
          <p className="m-0 truncate pl-[21px] text-[12.5px] text-ink-3">
            {latest.replace(/\*\*/g, "")}
          </p>
        )}
      </div>
    );
  }
  const took =
    item.startedAt && item.endedAt
      ? Date.parse(item.endedAt) - Date.parse(item.startedAt)
      : null;
  return (
    <div className="flex min-w-0 flex-col">
      <button
        type="button"
        disabled={!text}
        onClick={() => setOpen((value) => !value)}
        className="group flex h-6 items-center gap-2 self-start text-left text-ink-3 enabled:hover:text-ink-2"
      >
        <Brain size={13} strokeWidth={1.75} className="shrink-0" />
        <span className="text-[12.5px]">
          {took !== null ? `Thought for ${duration(took)}` : "Thought"}
        </span>
        {text && (
          <motion.span
            animate={{ rotate: open ? 90 : 0 }}
            transition={ease}
            className="flex"
          >
            <ChevronRight size={12} strokeWidth={1.75} />
          </motion.span>
        )}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={spring}
            className="overflow-hidden"
          >
            <div className="mt-1.5 ml-[6px] border-l border-line-strong pl-3.5 text-[12.5px] leading-[1.55] whitespace-pre-wrap text-ink-2 select-text">
              {text.replace(/\*\*/g, "")}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function UserMessage({
  text,
  images,
  about,
  from,
  to,
}: {
  text: string;
  images?: Attachment[];
  about?: string[];
  from?: ItemOf<"user">["from"];
  /** The agent it is for, when another one was at work. */
  to?: string;
}) {
  return (
    <div className="flex justify-end pl-16">
      <div className={`flex max-w-full flex-col gap-2 rounded-card px-3 py-2 ${from ? "border border-line-strong" : "bg-fill"}`}>
        {from && <FromThread from={from} />}
        {to && (
          <span className="flex items-center gap-1.5 text-[12px] text-ink-3">
            <ArrowRightLeft size={12} strokeWidth={1.75} className="shrink-0" />
            For {to}
          </span>
        )}
        {about && about.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {about.map((name, i) => (
              <span key={i} className="flex h-6 max-w-[240px] min-w-0 items-center gap-1.5 rounded-control bg-accent-soft px-2 text-[12px] font-medium text-accent-ink">
                <Component size={12} strokeWidth={1.75} className="shrink-0" />
                <span className="truncate">{name}</span>
              </span>
            ))}
          </div>
        )}
        {images && images.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {images.map((image) => (
              <ImageThumb
                key={image.id}
                attachment={image}
                {...sentSize(image)}
              />
            ))}
          </div>
        )}
        {text && (
          <div className="leading-[1.55] whitespace-pre-wrap text-ink select-text">
            {text}
          </div>
        )}
      </div>
    </div>
  );
}

/** A sent image or video keeps its shape, within 136 by 96. */
function sentSize(image: Attachment) {
  if (!image.width || !image.height) return { width: 136, height: 85 };
  const scale = Math.min(136 / image.width, 96 / image.height, 1);
  return {
    width: Math.max(40, Math.round(image.width * scale)),
    height: Math.max(32, Math.round(image.height * scale)),
  };
}

export function AgentText({ text }: { text: string }) {
  return (
    <div className="thread-prose leading-[1.6] text-ink select-text">
      <Suspense fallback={<p className="whitespace-pre-wrap">{text}</p>}>
        <Prose text={text} />
      </Suspense>
    </div>
  );
}

/** Where the thread works, so the files it names can be opened. */
export const ThreadFolder = createContext<string | null>(null);

/** The file a step read or changed, when it is in one of the project's folders. */
function useStepFile({ kind, target, diff }: ItemOf<"tool">) {
  const cwd = useContext(ThreadFolder);
  const roots = useProjectFolders();
  const named = diff?.path ?? (kind === "read" || kind === "edit" || kind === "write" ? target : null);
  if (!named || !cwd) return null;
  const path = named.startsWith("/") ? named : `${cwd}/${named}`;
  const root = roots.find((r) => path.startsWith(`${r}/`));
  return root ? { root, path: path.slice(root.length + 1) } : null;
}

function ToolRow({ item }: { item: ItemOf<"tool"> }) {
  const file = useStepFile(item);
  const hasDiff = Boolean(item.diff?.patch);
  const [open, setOpen] = useState(false);
  const Icon = TOOL_ICONS[item.kind];
  const expandable = hasDiff || Boolean(item.output);
  return (
    <div className="group/step flex flex-col gap-2">
      <div className="flex min-w-0 items-center gap-1">
      <button
        type="button"
        disabled={!expandable}
        onClick={() => setOpen((value) => !value)}
        className="group flex h-6 min-w-0 items-center gap-2 text-left"
      >
        <Icon
          size={13}
          strokeWidth={1.75}
          className={`shrink-0 ${item.status === "failed" ? "text-bad" : "text-ink-3"}`}
        />
        <span
          className={`shrink-0 text-[12.5px] ${item.status === "running" ? "text-ink-3" : "text-ink-2"}`}
        >
          {item.title}
        </span>
        {item.target && (
          <span className="min-w-0 truncate font-mono text-[11.5px] text-ink group-enabled:group-hover:underline">
            {item.target}
          </span>
        )}
        {item.diff && (
          <Counts added={item.diff.added} removed={item.diff.removed} />
        )}
        {item.status === "running" && (
          <span className="size-1.5 shrink-0 animate-pulse rounded-full bg-accent" />
        )}
        {item.status === "failed" && (
          <span className="shrink-0 text-[11px] text-bad">failed</span>
        )}
      </button>
      {file && (
        <button
          type="button"
          title={`Open ${file.path}`}
          aria-label={`Open ${file.path}`}
          onClick={() => openFile(file)}
          className="flex size-6 shrink-0 items-center justify-center rounded-control text-ink-3 opacity-0 outline-none group-hover/step:opacity-100 hover:bg-fill hover:text-ink focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-accent"
        >
          <FileCode size={13} strokeWidth={1.75} />
        </button>
      )}
      </div>
      {open && item.diff && <DiffCard diff={item.diff} />}
      {open && !item.diff && item.output && (
        <pre className="m-0 max-h-56 overflow-auto rounded-control bg-sunken px-3 py-2 font-mono text-[11.5px] leading-[1.5] whitespace-pre-wrap text-ink-2 select-text">
          {item.output}
        </pre>
      )}
    </div>
  );
}

const DECISION_TEXT: Record<Decision, string> = {
  allowOnce: "Allowed once",
  always: "Always allowed",
  deny: "Denied",
};

function Approval({
  item,
  providerName,
  onRespond,
}: {
  item: ItemOf<"approval">;
  providerName: string;
  onRespond: (approvalId: string, decision: Decision) => void;
}) {
  if (item.decision) {
    // Settled approvals shrink to a line; the tool row shows what happened.
    return item.decision === "deny" ? (
      <div className="flex h-6 items-center gap-2 text-[12.5px] text-ink-3">
        <CircleSlash size={13} strokeWidth={1.75} />
        {DECISION_TEXT.deny}
        <span className="truncate font-mono text-[11.5px]">
          {item.command ?? item.detail ?? item.title}
        </span>
      </div>
    ) : null;
  }
  const title = item.title.replace(/^(Claude|Codex)/, providerName);
  return (
    <div className="flex flex-col gap-3 rounded-card border border-line-strong bg-lifted p-3.5 shadow-panel">
      <div className="flex items-center gap-2 font-medium text-ink">
        <span className="flex size-[15px] items-center justify-center rounded-full bg-warn text-[10px] font-bold text-surface">
          !
        </span>
        {title}
      </div>
      {item.reason && (
        <p className="m-0 text-[12.5px] leading-[1.5] text-ink-2 select-text">
          {item.reason}
        </p>
      )}
      {item.command && (
        <div className="flex items-start gap-2 rounded-control bg-sunken px-3 py-2">
          <SquareTerminal
            size={13}
            strokeWidth={1.75}
            className="mt-[3px] shrink-0 text-ink-3"
          />
          <code className="font-mono text-[12px] leading-[1.5] break-all whitespace-pre-wrap text-ink select-text">
            {item.command}
          </code>
        </div>
      )}
      {item.diff && <DiffCard diff={item.diff} maxLines={24} />}
      {item.detail && !item.diff && item.kind !== "command" && (
        <p className="m-0 text-[12.5px] text-ink-2 select-text">
          {item.detail}
        </p>
      )}
      <div className="flex items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-[12px] text-ink-3">
          {item.cwd
            ? `in ${item.cwd.replace(/^\/Users\/[^/]+/, "~")}`
            : item.kind === "command"
              ? item.detail
              : ""}
        </span>
        <Button variant="ghost" onClick={() => onRespond(item.id, "deny")}>
          Deny
        </Button>
        {!item.onceOnly && (
          <Button onClick={() => onRespond(item.id, "always")}>
            Always allow
          </Button>
        )}
        <Button
          variant="primary"
          onClick={() => onRespond(item.id, "allowOnce")}
        >
          <CornerDownLeft size={12} strokeWidth={2} />
          Allow once
        </Button>
      </div>
    </div>
  );
}

function Notice({
  item,
  actions,
}: {
  item: ItemOf<"notice">;
  actions: NoticeActions | null;
}) {
  if (item.kind === "subThread") return <SubThreadNews item={item} />;
  if (item.kind === "continued") return <ContinuedDivider item={item} />;
  if (item.kind === "compacting" || item.kind === "compacted" || item.kind === "compactFailed") return <CompactRow item={item} />;
  if (item.kind === "committed" || item.kind === "pullRequest") {
    const Icon =
      item.kind === "committed" ? GitCommitHorizontal : GitPullRequest;
    return (
      <div className="flex items-start gap-2 py-1 text-[12.5px] leading-[1.45] text-ink-3">
        <Icon
          size={13}
          strokeWidth={1.75}
          className="mt-[2px] shrink-0 text-ok"
        />
        <p className="m-0 min-w-0">
          {item.url ? (
            <button
              type="button"
              onClick={() => void openWeb(item.url!)}
              className="text-accent hover:underline"
            >
              {item.title}
            </button>
          ) : (
            <span className="text-ink-2">{item.title}</span>
          )}{" "}
          <span className="font-mono text-[11.5px] select-text">
            {item.detail}
          </span>
        </p>
      </div>
    );
  }
  if (
    item.kind === "handoff" ||
    item.kind === "interrupted" ||
    item.kind === "imported"
  ) {
    const Icon =
      item.kind === "handoff"
        ? ArrowRightLeft
        : item.kind === "imported"
          ? Download
          : Moon;
    return (
      <div className="flex items-start gap-2 py-1 text-[12.5px] leading-[1.45] text-ink-3">
        <Icon size={13} strokeWidth={1.75} className="mt-[2px] shrink-0" />
        <p className="m-0">
          <span className="text-ink-2">{item.title}.</span> {item.detail}
        </p>
      </div>
    );
  }
  const bad =
    item.kind === "signedOut" ||
    item.kind === "crashed" ||
    item.kind === "error";
  let action: ReactNode = null;
  if (actions) {
    if (item.kind === "signedOut") {
      action = (
        <Button variant="primary" onClick={actions.signIn}>
          Sign in
        </Button>
      );
    } else if (item.kind === "usageLimit") {
      action = actions.switchProvider;
    } else if (item.kind === "modelNotOnPlan") {
      action = <Button onClick={actions.chooseModel}>Choose model</Button>;
    } else if (item.kind === "crashed") {
      action = <Button onClick={actions.restart}>Restart</Button>;
    }
  }
  return (
    <div
      className={`flex items-center gap-3 rounded-card px-3.5 py-3 ${bad ? "bg-bad-soft" : "bg-warn-soft"}`}
    >
      <AlertTriangle
        size={15}
        strokeWidth={1.75}
        className={`shrink-0 self-start mt-0.5 ${bad ? "text-bad" : "text-warn"}`}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-medium text-ink">{item.title}</span>
        <span className="text-[12px] leading-[1.45] text-ink-2 select-text">
          {item.detail}
        </span>
      </div>
      {action}
    </div>
  );
}

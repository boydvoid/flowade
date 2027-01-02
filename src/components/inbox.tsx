// The Inbox: everything the person should review, from every part of the app.
// Threads ask for approvals and answers, projects report problems, and notes, design,
// import, sync and other devices post here too as they arrive.
import { useState } from "react";
import { ItemMenu } from "@/components/item-menu";
import { useInboxMenu } from "@/components/menus";
import {
  CheckCheck,
  Download,
  FileText,
  Folder,
  Hash,
  Inbox as InboxIcon,
  MessageSquare,
  Monitor,
  RefreshCw,
  X,
  type LucideIcon,
} from "lucide-react";
import type { InboxItem } from "@shared/protocol";
import { StatusMark } from "@/components/agents/parts";
import { QuestionCard } from "@/components/agents/question";
import { Button, EmptyState } from "@/components/ui";
import { hostCall } from "@/lib/host";
import { rowQuestions } from "@/lib/questions";
import { useApp } from "@/lib/store";
import { ago, needsAnswer, projectColor, useInbox, useProjects, useThreads } from "@/lib/threads";

const SOURCE_ICONS: Record<InboxItem["source"]["kind"], LucideIcon> = {
  thread: MessageSquare,
  project: Folder,
  note: FileText,
  design: Hash,
  import: Download,
  device: Monitor,
  sync: RefreshCw,
};

const isUpdate = (item: InboxItem) => !needsAnswer(item) && !(item.resolvedAt && item.kind !== "finished");

export function Inbox() {
  const inbox = useInbox();
  const items = inbox.data ?? [];
  // Oldest waiting first: it has waited longest.
  const waiting = items.filter(needsAnswer).sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));
  const unread = items.filter((item) => isUpdate(item) && !item.readAt);
  const earlier = items.filter((item) => isUpdate(item) && item.readAt).slice(0, 20);

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <header data-own-header data-drag-region className="flex h-[44px] shrink-0 items-center gap-3 border-b border-line pr-2 pl-4">
        <span className="flex-1 font-semibold">Inbox</span>
        <span className="text-[12px] text-ink-3">{waiting.length > 0 ? `${waiting.length} waiting` : ""}</span>
      </header>
      <div className="flex flex-1 flex-col overflow-y-auto">
        {inbox.isSuccess && waiting.length === 0 && unread.length === 0 && earlier.length === 0 && (
          <div className="flex flex-1 items-center justify-center px-6">
            <EmptyState
              icon={InboxIcon}
              headline="Nothing to review"
              detail="Approvals, questions, finished work and anything else that needs a look from threads, projects, notes and designs shows up here."
            />
          </div>
        )}
        {waiting.map((item) => (
          <WaitingRow key={item.id} item={item} />
        ))}
        {unread.length > 0 && (
          <Section
            label="Since you last looked"
            count={unread.length}
            action={
              <button
                type="button"
                onClick={() => void hostCall("inbox.read", {})}
                className="flex h-6 items-center gap-1.5 rounded-xs px-1.5 text-[12px] text-ink-2 hover:bg-fill"
              >
                <CheckCheck size={13} strokeWidth={1.75} />
                Mark all read
              </button>
            }
          >
            {unread.map((item) => (
              <UpdateRow key={item.id} item={item} />
            ))}
          </Section>
        )}
        {earlier.length > 0 && (
          <Section label="Earlier this week" count={earlier.length}>
            {earlier.map((item) => (
              <UpdateRow key={item.id} item={item} />
            ))}
          </Section>
        )}
      </div>
    </div>
  );
}

function Section({ label, count, action, children }: { label: string; count: number; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="flex flex-col px-2 pt-4 pb-1">
      <div className="flex h-7 items-center gap-1.5 px-2 text-[11.5px] font-medium">
        <span className="text-ink-2">{label}</span>
        <span className="flex-1 text-ink-3">{count}</span>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Opens what an item is about. */
function useOpen() {
  const { openThread, openSection, openProjects, openImport, openNote } = useApp();
  return (item: InboxItem) => {
    if (item.source.kind === "thread" && item.source.id) {
      openThread(item.source.id);
      return;
    }
    // Opening Import resolves its row itself.
    if (item.source.kind === "import") {
      openImport();
      return;
    }
    void hostCall("inbox.read", { ids: [item.id] });
    if (item.source.kind === "project") {
      openProjects();
    } else if (item.source.kind === "note") {
      // An agent's change opens the note, where its history can undo it.
      if (item.source.id) openNote(item.source.id);
      else openSection("notes");
    }
    else if (item.source.kind === "design") openSection("design");
  };
}

function Source({ item }: { item: InboxItem }) {
  const projects = useProjects();
  const Icon = SOURCE_ICONS[item.source.kind];
  const project = projects.data?.find((p) => p.id === item.projectId);
  return (
    <span className="flex w-[150px] shrink-0 items-center gap-2 truncate text-[12px] text-ink-2" title={item.source.label}>
      {project ? (
        <span className="size-2 shrink-0 rounded-[2px]" style={{ background: projectColor(project.color) }} />
      ) : (
        <Icon size={12} strokeWidth={1.75} className="shrink-0 text-ink-3" />
      )}
      <span className="truncate">{project?.name ?? item.source.label}</span>
    </span>
  );
}

/** The agent of the thread an item is from. */
const useAgentOf = ({ source }: InboxItem) => useThreads().data?.find((t) => source.kind === "thread" && t.id === source.id)?.providerId ?? null;

function WaitingRow({ item }: { item: InboxItem }) {
  const agent = useAgentOf(item);
  const open = useOpen();
  const menu = useInboxMenu();
  const [replying, setReplying] = useState(false);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const threadId = item.source.kind === "thread" ? item.source.id : null;
  const asked = threadId ? rowQuestions(item.data) : null;

  const act = async (work: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await work();
      setReplying(false);
      setReply("");
    } catch (failure) {
      setError(String(failure instanceof Error ? failure.message : failure));
    } finally {
      setBusy(false);
    }
  };
  // Threads and outside agents both wait on approvals; the host routes the answer.
  const respond = (decision: "allowOnce" | "deny") =>
    item.data.approvalId && act(() => hostCall("inbox.respond", { id: item.id, decision }));
  const send = () => threadId && reply.trim() && act(() => hostCall("threads.send", { id: threadId, text: reply.trim() }));

  return (
    <ItemMenu entries={() => menu(item)}>
    <div className="flex flex-col gap-2 border-b border-line px-4 py-3 data-[state=open]:bg-sunken">
      <div className="flex min-w-0 items-center gap-3">
        <StatusMark status="needsYou" agent={agent} />
        <button type="button" onClick={() => open(item)} className="flex min-w-0 flex-1 flex-col text-left">
          <span className="truncate text-ink hover:underline">{item.title}</span>
          <span
            className={`truncate text-[12px] text-ink-2 ${item.mono ? "font-mono text-[11.5px]" : ""}`}
            title={item.data.approvalTitle}
          >
            {item.detail}
          </span>
        </button>
        <Source item={item} />
        <span className="w-8 shrink-0 text-right text-[11.5px] text-ink-3">{ago(item.updatedAt)}</span>
        <div className="flex w-[168px] shrink-0 justify-end gap-2">
          {item.kind === "approval" ? (
            <>
              <Button disabled={busy} onClick={() => void respond("deny")}>
                Deny
              </Button>
              <Button variant="primary" disabled={busy} onClick={() => void respond("allowOnce")}>
                Allow once
              </Button>
            </>
          ) : item.data.trustId ? (
            // What they run has to be read first, which is in the thread.
            <Button onClick={() => open(item)}>See what runs</Button>
          ) : (
            !replying &&
            !asked && <Button onClick={() => setReplying(true)}>Reply</Button>
          )}
        </div>
      </div>
      {asked && threadId && (
        <div className="ml-[27px]">
          <QuestionCard
            bare
            key={asked.itemId}
            questions={asked.questions}
            onAnswer={(answers) =>
              hostCall("threads.answer", { id: threadId, itemId: asked.itemId, answers }).catch((failure) => {
                setError(String(failure instanceof Error ? failure.message : failure));
                throw failure;
              })
            }
          />
        </div>
      )}
      {replying && (
        <div className="ml-[27px] flex items-center gap-2">
          <input
            autoFocus
            value={reply}
            disabled={busy}
            onChange={(event) => setReply(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") void send();
              if (event.key === "Escape") setReplying(false);
            }}
            placeholder="Reply"
            className="h-control min-w-0 flex-1 rounded-control border border-line-control bg-surface px-3 text-ink outline-none select-text focus:border-accent focus:ring-1 focus:ring-accent"
          />
          <Button variant="primary" disabled={busy || !reply.trim()} onClick={() => void send()}>
            Send
          </Button>
          <Button variant="ghost" onClick={() => setReplying(false)}>
            Cancel
          </Button>
        </div>
      )}
      {error && <p className="m-0 ml-[27px] text-[12px] text-bad select-text">{error}</p>}
    </div>
    </ItemMenu>
  );
}

function UpdateRow({ item }: { item: InboxItem }) {
  const agent = useAgentOf(item);
  const open = useOpen();
  const menu = useInboxMenu();
  const read = Boolean(item.readAt);
  const mark =
    item.kind === "problem" ? (
      <span className="flex size-[15px] shrink-0 items-center justify-center rounded-full bg-bad text-surface">
        <X size={9} strokeWidth={3.5} />
      </span>
    ) : item.kind === "finished" ? (
      <StatusMark status="done" agent={agent} />
    ) : (
      <span className="flex size-[15px] shrink-0 items-center justify-center">
        <span className={`size-[7px] rounded-full ${read ? "bg-ink-3" : "bg-accent"}`} />
      </span>
    );
  return (
    <ItemMenu entries={() => menu(item)}>
    <button
      type="button"
      onClick={() => open(item)}
      className={`flex min-h-[34px] min-w-0 items-center gap-3 rounded-control px-2 py-1.5 text-left hover:bg-fill data-[state=open]:bg-fill ${read ? "opacity-70" : ""}`}
    >
      {mark}
      <span className="min-w-0 flex-1 truncate">
        <span className="text-ink">{item.title}</span>
        {item.detail && <span className={`text-ink-2 ${item.mono ? "font-mono text-[11.5px]" : ""}`}> · {item.detail}</span>}
      </span>
      <Source item={item} />
      <span className="w-8 shrink-0 text-right text-[11.5px] text-ink-3">{ago(item.updatedAt)}</span>
    </button>
    </ItemMenu>
  );
}

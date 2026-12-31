// Another thread can't go on without the person. It asks over the message box, in the chat they are
// in, so they can answer and carry on (design/components/FromThread.html).
import { useState } from "react";
import { X } from "lucide-react";
import type { Thread } from "@shared/protocol";
import { StatusMark } from "@/components/agents/parts";
import { Button } from "@/components/ui";
import { usePanels } from "@/lib/panels";
import { useThreadActions, useThreads } from "@/lib/threads";

/** What a thread asks, so one that was put aside comes back when it asks something else. */
const asked = ({ id, attention }: Thread) =>
  attention?.kind === "approval" ? `${id}:${attention.approvalId}` : attention?.kind === "choice" || attention?.kind === "trust" ? `${id}:${attention.itemId}` : null;

/** `own`: the thread of the chat asks here too, while it isn't on the screen. */
export function FromThread({ own = false }: { own?: boolean }) {
  const threads = useThreads().data ?? [];
  const current = usePanels((s) => s.chat.threadId);
  const [aside, setAside] = useState<string[]>([]);
  const waiting = threads.filter((t) => {
    const key = asked(t);
    return (own || t.id !== current) && !t.finishedAt && key !== null && !aside.includes(key);
  });
  const thread = waiting[0];
  if (!thread) return null;
  return <Card key={asked(thread)} thread={thread} more={waiting.length - 1} onAside={() => setAside([...aside, asked(thread)!])} />;
}

function Card({ thread, more, onAside }: { thread: Thread; more: number; onAside: () => void }) {
  const { respond } = useThreadActions(thread.id);
  const [error, setError] = useState<string | null>(null);
  const attention = thread.attention!;
  const answer = (approvalId: string, decision: "allowOnce" | "deny") =>
    respond.mutate({ approvalId, decision }, { onError: (failure) => setError(failure.message) });
  return (
    <section aria-live="polite" aria-label={`${thread.title} needs you`} className="mb-1 flex flex-col gap-1.5 rounded-card border border-warn bg-warn-soft p-2 pl-3 text-ink">
      <p className="m-0 flex min-w-0 items-center gap-2">
        <span className="flex shrink-0 scale-[0.87]">
          <StatusMark status="needsYou" agent={thread.providerId} />
        </span>
        <span className="min-w-0 flex-1 truncate">
          <b className="font-semibold">{thread.title}</b> {attention.kind === "approval" ? "needs your OK" : attention.kind === "trust" ? "waits to send your message" : "has a question"}
        </span>
        <button type="button" title="Not now" onClick={onAside} className="flex size-6 shrink-0 items-center justify-center rounded-control text-ink-2 hover:bg-fill hover:text-ink">
          <X size={13} strokeWidth={1.75} />
        </button>
      </p>
      <p className={`m-0 line-clamp-3 pr-1 text-[12px] break-words select-text ${attention.kind === "approval" ? "font-mono" : ""}`}>{attention.text}</p>
      {error && <p className="m-0 text-[12px] text-bad">{error}</p>}
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        {more > 0 && <span className="mr-auto text-[12px] text-ink-2">{more === 1 ? "One more is waiting" : `${more} more are waiting`}</span>}
        <Button variant="ghost" onClick={() => usePanels.getState().open({ kind: "thread", id: thread.id })}>
          Go to it
        </Button>
        {attention.kind === "approval" && (
          <>
            <Button disabled={respond.isPending} onClick={() => answer(attention.approvalId, "deny")}>
              Deny
            </Button>
            <Button variant="primary" disabled={respond.isPending} onClick={() => answer(attention.approvalId, "allowOnce")}>
              Allow once
            </Button>
          </>
        )}
      </div>
    </section>
  );
}

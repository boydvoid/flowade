// Work done on a thread's session in its own app (Claude Code, Codex), brought into
// FlowADE: the mark on a thread row, the line the new messages start under, and the
// notice for a copied session whose original kept going.
import { Download, GitBranch } from "lucide-react";
import { motion } from "motion/react";
import { elsewhereApp, type ItemOf, type Thread } from "@shared/protocol";
import { Button } from "@/components/ui";
import { ease } from "@/lib/motion";
import { ago, useOriginActions } from "@/lib/threads";
import { useApp } from "@/lib/store";

/** On a thread row: work done in the session's own app came in since the thread was last opened. */
export function ElsewhereTag({ providerId }: { providerId: string }) {
  return (
    <motion.span
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={ease}
      title={`Continued in ${elsewhereApp(providerId)}. Open it to see what was done there.`}
      className="flex h-[18px] shrink-0 items-center gap-1 rounded-full bg-accent-soft pr-[7px] pl-1.5 text-[11px] font-semibold text-accent"
    >
      <span className="size-1.5 rounded-full bg-accent" />
      {elsewhereApp(providerId)}
    </motion.span>
  );
}

/** Where the messages brought in from the session's own app start. */
export function ContinuedDivider({ item }: { item: ItemOf<"notice"> }) {
  const when = item.at ? ago(item.at) : null;
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={ease}
      className="flex h-6 items-center gap-3 py-1"
    >
      <motion.span
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ ...ease, duration: 0.35 }}
        className="h-px flex-1 origin-right bg-accent-soft"
      />
      <span className="flex shrink-0 items-center gap-1.5 text-[11.5px] font-medium text-accent">
        <Download size={13} strokeWidth={1.75} />
        {[item.title, item.detail, when && (when === "now" ? "just now" : `${when} ago`)].filter(Boolean).join(" · ")}
      </span>
      <motion.span
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ ...ease, duration: 0.35 }}
        className="h-px flex-1 origin-left bg-accent-soft"
      />
    </motion.div>
  );
}

const home = (path: string) => path.replace(/^\/Users\/[^/]+/, "~");

/** A thread on a copy of a session whose original kept going in its own app. The two can't merge. */
export function ForkNotice({ thread, projectName }: { thread: Thread; projectName: string | undefined }) {
  const { dismiss, importOriginal } = useOriginActions(thread.id);
  const openThread = useApp((state) => state.openThread);
  const origin = thread.origin;
  if (!origin) return null;
  const app = elsewhereApp(thread.providerId);
  const added =
    origin.count === null
      ? "The original was used since"
      : `${origin.count} ${origin.count === 1 ? "message was" : "messages were"} added to the original since`;
  const error = importOriginal.error ?? dismiss.error;
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={ease}
      className="flex flex-col gap-2.5 rounded-card border border-line-strong bg-lifted px-3.5 py-3 shadow-panel"
    >
      <div className="flex items-center gap-2 font-semibold text-ink">
        <GitBranch size={14} strokeWidth={1.75} className="shrink-0 text-accent" />
        The original continued in {app}
      </div>
      <p className="m-0 text-[12.5px] leading-[1.5] text-ink-2">
        This thread works on a copy of the session, made when it joined {projectName ?? "this project"}. {added}, in{" "}
        <span className="font-mono text-[11.5px]">{home(origin.cwd)}</span>. They stay there.
      </p>
      {error && <p className="m-0 text-[12px] text-bad">{error instanceof Error ? error.message : String(error)}</p>}
      <div className="flex items-center justify-end gap-2">
        <Button variant="ghost" disabled={dismiss.isPending} onClick={() => dismiss.mutate()}>
          Dismiss
        </Button>
        <Button
          variant="primary"
          disabled={importOriginal.isPending}
          onClick={() =>
            importOriginal.mutate(undefined, { onSuccess: ({ thread: made }) => openThread(made.id, { mode: "beside" }) })
          }
        >
          {importOriginal.isPending ? "Importing…" : "Import the original as a new thread"}
        </Button>
      </div>
    </motion.div>
  );
}

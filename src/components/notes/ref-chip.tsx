// A link to a thread or note inside a note, showing the target's live status. Clicking
// it opens the target.
import { FileText, Hash } from "lucide-react";
import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import { StatusMark } from "@/components/agents/parts";
import { useNotes } from "@/lib/notes";
import { useApp } from "@/lib/store";
import { useThreads } from "@/lib/threads";

export function RefChip({ node, selected }: ReactNodeViewProps) {
  const { kind, id, label } = node.attrs as { kind: string; id: string; label: string };
  const threads = useThreads();
  const notes = useNotes();
  const openThread = useApp((s) => s.openThread);
  const openNote = useApp((s) => s.openNote);
  const thread = kind === "thread" ? threads.data?.find((t) => t.id === id) : undefined;
  const note = kind === "note" ? notes.data?.find((n) => n.id === id) : undefined;
  const gone = (kind === "thread" && threads.isSuccess && !thread) || (kind === "note" && notes.isSuccess && !note);
  const text = thread?.title ?? note?.title ?? label;

  return (
    <NodeViewWrapper
      as="span"
      title={gone ? `${label} no longer exists` : text}
      onClick={() => {
        if (gone) return;
        if (kind === "thread") openThread(id);
        else if (kind === "note") openNote(id);
      }}
      className={`mx-px inline-flex max-w-[320px] translate-y-[1px] items-center gap-1.5 rounded-xs px-1.5 align-baseline leading-[22px] ${
        gone ? "bg-fill text-ink-3 line-through" : "cursor-pointer bg-fill text-ink hover:bg-fill-strong"
      } ${selected ? "ring-2 ring-accent/50" : ""}`}
    >
      {thread ? (
        <StatusMark status={thread.status} agent={thread.providerId} />
      ) : kind === "design" ? (
        <Hash size={12} strokeWidth={1.75} className="shrink-0 text-ink-3" />
      ) : (
        <FileText size={12} strokeWidth={1.75} className="shrink-0 text-ink-3" />
      )}
      <span className="truncate text-[13px] font-medium">{text}</span>
    </NodeViewWrapper>
  );
}

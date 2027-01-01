// A document the agent wrote or changed, in its thread (design/components/ShownDocument.html). Pressing it opens it beside the thread.
import { ChevronRight } from "lucide-react";
import type { ItemOf } from "@shared/protocol";
import { documentIcon } from "@/components/documents";
import { useDocuments, useDocumentsPanel, useShownDocument } from "@/lib/documents";

export function ShownDocument({ item }: { item: ItemOf<"document"> }) {
  const { data } = useDocuments();
  const document = data?.find((one) => one.id === item.documentId);
  const shown = useShownDocument();
  const Icon = documentIcon(item.format);
  if (data && !document) return <p className="m-0 text-[12.5px] text-ink-3">“{item.title}” was deleted.</p>;
  const newest = document?.version === item.version;
  const on = shown?.id === item.documentId && (shown.version ?? document?.version) === item.version;
  return (
    <button
      type="button"
      disabled={!document}
      aria-pressed={on}
      onClick={() => {
        const { show, close } = useDocumentsPanel.getState();
        if (on) close(document!.projectId);
        else show(document!.projectId, { id: item.documentId, version: newest ? null : item.version });
      }}
      className={`flex h-[42px] w-full items-center gap-2.5 rounded-card border bg-lifted px-[13px] text-left outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${on ? "border-accent" : "border-line hover:border-line-strong"}`}
    >
      <Icon size={14} strokeWidth={1.75} className="shrink-0 text-accent" />
      <strong className="min-w-0 truncate font-semibold text-ink">{item.title}</strong>
      <span className="flex-1 text-[12px] whitespace-nowrap text-ink-3">
        {item.format === "html" ? "Web page" : "Document"}
        {item.version > 1 && ` · Version ${item.version}`}
      </span>
      <ChevronRight size={13} strokeWidth={1.75} className="shrink-0 text-ink-3" />
    </button>
  );
}

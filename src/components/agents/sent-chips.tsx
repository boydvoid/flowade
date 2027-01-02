// What was sent to a chat from a design, in its message box until the message goes (design/components/SelectBench.html).
import { AnimatePresence, motion } from "motion/react";
import { Component, X } from "lucide-react";
import { spring } from "@/lib/motion";
import { takeOut, useSent, type Sent } from "@/lib/sent";

const NONE: Sent[] = [];

export function SentChips({ chat }: { chat: string }) {
  const parts = useSent((s) => s.byChat[chat] ?? NONE);
  return (
    <AnimatePresence initial={false}>
      {parts.map(({ key, label }) => (
        <motion.span
          key={key}
          data-sent
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.92 }}
          transition={spring}
          className="flex h-6 max-w-[240px] min-w-0 items-center gap-1.5 rounded-control bg-accent-soft px-2 text-[12px] text-accent-ink"
        >
          <Component size={12} strokeWidth={1.75} className="shrink-0" />
          <span className="min-w-0 truncate font-medium">{label}</span>
          <button type="button" title="Remove" aria-label={`Remove ${label}`} onClick={() => takeOut(chat, key)} className="text-accent/60 hover:text-accent">
            <X size={11} strokeWidth={2} />
          </button>
        </motion.span>
      ))}
    </AnimatePresence>
  );
}

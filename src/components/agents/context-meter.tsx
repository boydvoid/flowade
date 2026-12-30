// How full a thread's context window is, beside the send button: a ring that fills up. It
// opens to what takes the room, and to compacting, which swaps the conversation for a summary.
import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { ChevronRight, FoldVertical } from "lucide-react";
import { canCompact, compactTakesNote, tokenCount, type ItemOf, type Thread } from "@shared/protocol";
import { REACH, usePopShift, useToggle } from "@/components/menu";
import { toast } from "@/components/overlays";
import { Button } from "@/components/ui";
import { hostCall } from "@/lib/host";
import { ease, pop, spring } from "@/lib/motion";
import { AgentText } from "./transcript";

/** From here on the ring asks to be noticed. */
const NEARLY = 0.8;
const WIDTH = 300;
const SHADES = ["bg-accent", "bg-accent/65", "bg-accent/40", "bg-accent/25"];

export function useCompact() {
  return useMutation({
    mutationFn: (params: { id: string; keep?: string }) => hostCall("threads.compact", params),
    onSuccess: ({ waits }) => {
      if (waits) toast("Compacts when this turn ends");
    },
    onError: (failure) => toast(failure.message),
  });
}

export function ContextMeter({ thread, compacting }: { thread: Thread; compacting: boolean }) {
  const [open, setOpen] = useState(false);
  const toggle = useToggle(open, setOpen);
  const [keep, setKeep] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const shift = usePopShift(ref, open, "right", WIDTH);
  const compact = useCompact();
  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);
  if (!canCompact(thread)) return null;

  const { context } = thread;
  const share = context?.window ? Math.min(1, context.used / context.window) : null;
  const percent = share === null ? null : `${Math.round(share * 100)}%`;
  // Compacting by itself comes before the window is full, so that is what is near.
  const limit = context?.compactAt ?? context?.window;
  const nearly = Boolean(context && limit && context.used >= limit * NEARLY);
  const label = percent ?? (context ? tokenCount(context.used) : null);
  const start = () => {
    setOpen(false);
    compact.mutate({ id: thread.id, keep: keep.trim() || undefined }, { onSuccess: () => setKeep("") });
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        title="Context"
        aria-label={`Context${label ? `, ${label}${percent ? " full" : " tokens"}` : ""}`}
        aria-expanded={open}
        onClick={toggle}
        className={`${REACH} flex h-6 shrink-0 items-center gap-1.5 rounded-xs px-1.5 text-[12px] tabular-nums hover:bg-fill ${nearly ? "text-warn" : "text-ink-2"}`}
      >
        <Ring share={share ?? 0} busy={compacting} />
        {label && <span className="in-data-[tight~=meter]:hidden">{label}</span>}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ ...pop.initial, opacity: 1, y: 4 }}
            animate={pop.animate}
            exit={{ ...pop.exit, y: 2 }}
            transition={pop.transition}
            data-menu
            role="dialog"
            aria-label="Context"
            style={{ width: WIDTH, marginRight: -shift, transformOrigin: "bottom right" }}
            className="absolute right-0 bottom-full z-30 mb-1.5 flex flex-col gap-3 rounded-card border border-line bg-lifted p-3.5 text-[12.5px] shadow-sheet"
          >
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-medium text-ink">Context</span>
              {context && (
                <span className="text-ink-2 tabular-nums">
                  {context.window ? `${tokenCount(context.used)} of ${tokenCount(context.window)} tokens` : `${tokenCount(context.used)} tokens`}
                </span>
              )}
            </div>
            {context ? (
              <>
                {context.window && (
                  <div className="flex h-1.5 gap-px overflow-hidden rounded-full bg-fill-strong">
                    {(context.parts.length ? context.parts : [{ name: "Used", tokens: context.used }]).map((part, i) => (
                      <motion.span
                        key={part.name}
                        initial={false}
                        animate={{ width: `${(part.tokens / context.window!) * 100}%` }}
                        transition={spring}
                        className={`shrink-0 ${SHADES[i] ?? SHADES.at(-1)}`}
                      />
                    ))}
                  </div>
                )}
                {context.parts.length > 0 && (
                  <ul className="m-0 flex list-none flex-col gap-1 p-0">
                    {context.parts.map((part, i) => (
                      <li key={part.name} className="flex items-center gap-2 text-ink-2">
                        <span className={`size-2 shrink-0 rounded-[2px] ${SHADES[i] ?? SHADES.at(-1)}`} />
                        <span className="flex-1">{part.name}</span>
                        <span className="text-ink-3 tabular-nums">{tokenCount(part.tokens)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            ) : (
              <p className="m-0 leading-[1.5] text-ink-3">Shows after the next reply.</p>
            )}
            <div className="flex flex-col gap-2 border-t border-line pt-3">
              <p className="m-0 text-[12px] leading-[1.5] text-ink-3">
                Compacting swaps the conversation for a summary, so the agent has room to go on. You still see all of it here.
                {context?.compactAt ? ` It happens by itself at ${tokenCount(context.compactAt)}.` : ""}
              </p>
              {compactTakesNote(thread.providerId) && !compacting && (
                <input
                  value={keep}
                  placeholder="Anything it must keep (optional)"
                  aria-label="Anything the summary must keep"
                  onChange={(event) => setKeep(event.target.value)}
                  onKeyDown={(event) => event.key === "Enter" && !event.nativeEvent.isComposing && start()}
                  className="h-7 rounded-control bg-fill px-2 text-[12.5px] text-ink outline-none select-text placeholder:text-ink-3"
                />
              )}
              <Button onClick={start} disabled={compacting || compact.isPending}>
                {compacting ? "Compacting…" : thread.status === "running" ? "Compact after this turn" : "Compact now"}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Ring({ share, busy }: { share: number; busy: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden className={`-rotate-90 ${busy ? "animate-pulse" : ""}`}>
      <circle cx="7" cy="7" r="5.25" fill="none" strokeWidth="2" className="stroke-line-strong" />
      <motion.circle
        cx="7"
        cy="7"
        r="5.25"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        initial={false}
        animate={{ pathLength: share, opacity: share > 0 ? 1 : 0 }}
        transition={spring}
      />
    </svg>
  );
}

/** Where the conversation was compacted, which opens to the summary the agent goes on from. */
export function CompactRow({ item }: { item: ItemOf<"notice"> }) {
  const [open, setOpen] = useState(false);
  const running = item.kind === "compacting";
  const text = (
    <>
      <FoldVertical size={13} strokeWidth={1.75} className={`mt-[2px] shrink-0 ${running ? "animate-pulse" : ""}`} />
      <span>
        <span className="text-ink-2">
          {item.title}
          {running ? "…" : "."}
        </span>{" "}
        <span className="tabular-nums">{item.detail}</span>
      </span>
    </>
  );
  if (!item.body) return <div className="flex items-start gap-2 py-1 text-[12.5px] leading-[1.45] text-ink-3">{text}</div>;
  return (
    <div className="flex flex-col text-[12.5px] leading-[1.45] text-ink-3">
      <button
        type="button"
        aria-expanded={open}
        title={open ? "Hide the summary" : "Show the summary the agent goes on from"}
        onClick={() => setOpen(!open)}
        className="flex items-start gap-2 self-start py-1 text-left hover:text-ink-2"
      >
        {text}
        <ChevronRight size={12} strokeWidth={2} className={`mt-[3px] shrink-0 transition-transform duration-150 ${open ? "rotate-90" : ""}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={ease} className="overflow-hidden">
            <div className="mt-1 max-h-[360px] overflow-y-auto rounded-card bg-sunken px-3.5 py-3 text-ink-2 select-text">
              <AgentText text={item.body} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

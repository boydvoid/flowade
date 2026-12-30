// The branch a thread is on. Pressing it makes a new one and goes there (design/components/NewBranch.html).
import { useEffect, useRef, useState } from "react";
import { GitBranch } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { Thread } from "@shared/protocol";
import { FIELD } from "@/components/changes/parts";
import { usePopShift, useToggle } from "@/components/menu";
import { toast } from "@/components/overlays";
import { Button } from "@/components/ui";
import { branchFrom, useChanges, useDo } from "@/lib/changes";
import { pop } from "@/lib/motion";

const WIDTH = 300;

export function BranchMenu({ thread, placement, align, className }: { thread: Thread; placement: "below" | "above"; align: "left" | "right"; className: string }) {
  const [open, setOpen] = useState(false);
  const toggle = useToggle(open, setOpen);
  const ref = useRef<HTMLDivElement>(null);
  const shift = usePopShift(ref, open, align, WIDTH);
  useEffect(() => setOpen(false), [thread.id]);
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
  return (
    <div ref={ref} className="relative min-w-0">
      <button
        type="button"
        title={`${thread.worktree ? "Worktree on " : ""}${thread.branch}. Make a new branch`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={toggle}
        className={className}
      >
        <GitBranch size={13} strokeWidth={1.75} className="shrink-0" />
        <span className="min-w-0 truncate">{thread.branch}</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ ...pop.initial, opacity: 1, y: placement === "below" ? -4 : 4 }}
            animate={pop.animate}
            exit={{ ...pop.exit, y: placement === "below" ? -2 : 2 }}
            transition={pop.transition}
            data-menu
            role="dialog"
            aria-label="New branch"
            style={{ width: WIDTH, [align === "left" ? "marginLeft" : "marginRight"]: align === "left" ? shift : -shift, transformOrigin: `${placement === "below" ? "top" : "bottom"} ${align}` }}
            className={`absolute z-30 rounded-card border border-line bg-lifted p-3.5 text-[12.5px] shadow-sheet ${placement === "below" ? "top-full mt-1.5" : "bottom-full mb-1.5"} ${align === "left" ? "left-0" : "right-0"}`}
          >
            <NewBranch thread={thread} onClose={() => setOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function NewBranch({ thread, onClose }: { thread: Thread; onClose: () => void }) {
  const at = { threadId: thread.id, root: null };
  // Another thread or a terminal can have moved the folder to another branch since.
  const from = useChanges(at).data?.branch ?? thread.branch;
  const act = useDo(at);
  const [name, setName] = useState(() => branchFrom(thread.title));
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const make = async () => {
    if (busy || !name) return;
    setBusy(true);
    setProblem(null);
    try {
      await act("git.newBranch", { name });
      toast(`You are on ${name}`);
      onClose();
    } catch (error) {
      setProblem(error instanceof Error ? error.message : String(error));
      setBusy(false);
    }
  };
  return (
    <form className="flex flex-col gap-2.5" onSubmit={(event) => (event.preventDefault(), void make())}>
      <span className="font-medium break-words text-ink">New branch from {from}</span>
      <input
        autoFocus
        onFocus={(event) => event.target.select()}
        value={name}
        onChange={(event) => setName(event.target.value.replace(/\s/g, "-"))}
        aria-label="Name of the branch"
        placeholder="feat/something"
        spellCheck={false}
        className={`${FIELD} font-mono text-[12px]`}
      />
      {problem && <p role="alert" className="m-0 leading-[1.5] break-words whitespace-pre-line text-bad select-text">{problem}</p>}
      <p className="m-0 leading-[1.5] text-ink-3">What isn't committed comes with you.</p>
      <Button type="submit" variant="primary" className="self-end" disabled={busy || !name}>{busy ? "Making it" : "Make branch"}</Button>
    </form>
  );
}

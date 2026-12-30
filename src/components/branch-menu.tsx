// The branch a thread is on. Pressing it makes a new one and goes there (design/components/NewBranch.html).
// Beside it at the top right are fetch, and pull when there is something new (design/components/Fetch.html).
import { useEffect, useRef, useState } from "react";
import { ArrowDown, GitBranch } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { Thread } from "@shared/protocol";
import { FIELD } from "@/components/changes/parts";
import { FetchIcon } from "@/components/fetch-icon";
import { usePopShift, useToggle } from "@/components/menu";
import { toast } from "@/components/overlays";
import { Button, Spinner } from "@/components/ui";
import { branchFrom, useChanges, useDo } from "@/lib/changes";
import { goMode } from "@/lib/modes";
import { pop } from "@/lib/motion";

const WIDTH = 300;

/** The branch its folder is on now. Another thread or a terminal can have moved it since the thread began. */
function useBranch(thread: Thread) {
  const data = useChanges({ threadId: thread.id, root: null }, 12_000).data;
  return data?.isRepo ? (data.branch ?? "No branch") : thread.branch;
}

export function BranchMenu({ thread, placement, align, className }: { thread: Thread; placement: "below" | "above"; align: "left" | "right"; className: string }) {
  const branch = useBranch(thread);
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
        title={`${thread.worktree ? "Worktree on " : ""}${branch}. Make a new branch`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={toggle}
        className={className}
      >
        <GitBranch size={13} strokeWidth={1.75} className="shrink-0" />
        <span className="min-w-0 truncate">{branch}</span>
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

const commits = (n: number) => (n === 1 ? "1 commit" : `${n} commits`);

/** Fetching changes no files. What is new goes in when the person pulls it. */
export function FetchButtons({ thread }: { thread: Thread }) {
  const at = { threadId: thread.id, root: null };
  const data = useChanges(at, 12_000).data;
  const act = useDo(at);
  const [busy, setBusy] = useState<"fetch" | "pull" | null>(null);
  if (!data?.hasRemote) return null;
  const run = async (what: "fetch" | "pull", work: () => Promise<string>) => {
    if (busy) return;
    setBusy(what);
    try {
      toast(await work());
    } catch (error) {
      toast(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(null);
    }
  };
  const fetch = async () => {
    const { branch, baseBranch, behind, behindBase } = await act("git.fetch", {});
    if (behind) return `${commits(behind)} to pull on ${branch}`;
    if (behindBase) return `Fetched. ${baseBranch} has ${commits(behindBase)} this branch doesn't`;
    return "Fetched. Nothing new";
  };
  const pull = async () => {
    const { branch, got, clashes } = await act("git.get", {});
    if (clashes) {
      goMode("changes");
      return `${clashes === 1 ? "1 file has" : `${clashes} files have`} to be put together`;
    }
    return got ? `Pulled ${commits(got)} on ${branch}` : `${branch} is up to date`;
  };
  return (
    <>
      <button type="button" title="Fetch" aria-label="Fetch" aria-busy={busy === "fetch"} className="on-branch" onClick={() => void run("fetch", fetch)}>
        {busy === "fetch" ? <Spinner /> : <FetchIcon size={15} strokeWidth={1.75} />}
      </button>
      {data.behind > 0 && (
        <button type="button" title={`Pull ${commits(data.behind)}`} aria-label={`Pull ${commits(data.behind)}`} aria-busy={busy === "pull"} className="on-branch to-pull" onClick={() => void run("pull", pull)}>
          {busy === "pull" ? <Spinner /> : <ArrowDown size={15} strokeWidth={1.75} />}
          {data.behind}
        </button>
      )}
    </>
  );
}

function NewBranch({ thread, onClose }: { thread: Thread; onClose: () => void }) {
  const at = { threadId: thread.id, root: null };
  const from = useBranch(thread);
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

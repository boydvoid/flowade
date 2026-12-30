// The Changes (design/changes): how work gets from your files to main. The line at the top is that
// way, what it stops at is under it, and the bottom always holds the next step.
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Download, FileCode, GitBranch, RotateCcw, TriangleAlert } from "lucide-react";
import { AgentIcon } from "@/components/agent-icon";
import { ProjectTile, projectName, useInOrder } from "@/components/project-pick";
import { Button, Spinner } from "@/components/ui";
import { askConfirm, toast } from "@/components/overlays";
import { atKey, branchFrom, firstStop, forgetChoices, leftToDo, picksOf, takeChange, takeFile, useChanges, useChangesAt, useDiff, useDo, usePull, useTaken, type Stop } from "@/lib/changes";
import { allOf, countOf, ofKind, type Kind } from "@/lib/design-changes";
import { openFile } from "@/lib/files";
import { hostCall } from "@/lib/host";
import { usePanels, type PanelContent } from "@/lib/panels";
import { useThreads } from "@/lib/threads";
import type { ChangedFile, Changes, ChangesAt, Commit, More, PullRequest } from "@shared/protocol";
import { AskLines, useAsk } from "./ask";
import { Clashes } from "./clashes";
import { KindsReview, useKind } from "./kinds";
import { Banner, CommitRow, FIELD, IconButton, Mono, NextStep, Nothing, Trail } from "./parts";
import { OpenPull, PullView } from "./pull";
import { AllPulls, PullPlaces } from "./open-pulls";
import { OnePull } from "./one-pull";

type Content = Extract<PanelContent, { kind: "changes" }>;

export function ChangesPanel({ content }: { content: Content }) {
  const chat = usePanels((s) => s.chat.threadId);
  const threadId = content.threadId ?? (content.root ? null : chat);
  const threads = useThreads();
  const thread = threads.data?.find((t) => t.id === threadId);
  const at = useChangesAt(content);
  if (content.all) return <AllPulls content={content} />;
  if (threadId && !thread && !threads.isSuccess) return null;
  if (at && content.pull) return <OnePull key={`${atKey(at)}:${content.pull}`} at={at} number={content.pull} />;
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <PullPlaces content={content} />
      {at ? <Ship key={atKey(at)} at={at} title={thread?.title ?? ""} file={content.file} /> : <PickPlace />}
    </div>
  );
}

/** Without a thread in the chat: the projects, to look at the changes of one. */
function PickPlace() {
  const open = usePanels((s) => s.open);
  const only = usePanels((s) => s.project);
  const folders = useInOrder().filter((project) => !only || project.id === only).flatMap((project) => project.folders.map((root) => ({ project, root })));
  if (!folders.length) return <Nothing title="Nothing has changed" detail="What you or an agent changes shows here." />;
  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-lifted p-4">
      <p className="m-0 px-2 pb-2 text-ink-2">Open a thread to see what it changed, or look at a project's folder.</p>
      {folders.map(({ project, root }) => (
        <button key={root} type="button" onClick={() => open({ kind: "changes", threadId: null, root, file: null })} className="flex h-9 w-full items-center gap-2.5 rounded-control px-2 text-left hover:bg-fill">
          <ProjectTile project={project} />
          <span className="shrink-0 font-medium">{projectName(project)}</span>
          {project.folders.length > 1 && <span className="truncate text-ink-3">{root.split("/").at(-1)}</span>}
        </button>
      ))}
    </div>
  );
}

/** What went wrong, and what tries it again. */
export type Problem = { title: string; detail: string; again?: () => void } | null;
export const reasonOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Runs one thing at a time, and shows why it didn't work. */
export function useRun() {
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<Problem>(null);
  const run = async <T,>(name: string, title: string, work: () => Promise<T>): Promise<T | undefined> => {
    if (busy) return;
    setBusy(name);
    setProblem(null);
    try {
      return await work();
    } catch (error) {
      setProblem({ title, detail: reasonOf(error) });
    } finally {
      setBusy(null);
    }
  };
  return { busy, problem, setProblem, run };
}

export const ProblemBanner = ({ problem, onClose }: { problem: Problem; onClose: () => void }) =>
  problem && (
    <div className="shrink-0 border-b border-line p-3">
      <Banner tone="bad" icon={TriangleAlert} title={problem.title} detail={problem.detail}>
        {problem.again ? <Button onClick={problem.again}>Try again</Button> : <Button onClick={onClose}>OK</Button>}
      </Banner>
    </div>
  );

function Ship({ at, title, file }: { at: ChangesAt; title: string; file: string | null }) {
  const changes = useChanges(at);
  const data = changes.data;
  const onBase = Boolean(data?.branch && data.branch === data.baseBranch);
  const found = usePull(at, null, Boolean(data?.isRepo && data.hasRemote && !onBase && data.branch));
  const pull = found.data?.pull ?? null;
  const act = useDo(at);
  const { busy, problem, setProblem, run } = useRun();
  const [chosen, setChosen] = useState<Stop | null>(null);
  // It begins where there is something to do, and then stays until the person goes elsewhere.
  const settled = data && (found.isFetched || !found.isLoading);
  useEffect(() => {
    if (settled && !chosen) setChosen(firstStop(data, pull));
  }, [settled, chosen]); // eslint-disable-line react-hooks/exhaustive-deps
  // Asked for a file by name.
  useEffect(() => {
    if (file) setChosen("work");
  }, [file]);

  if (!data) return changes.isError ? <Nothing title="The changes couldn't be read" detail={reasonOf(changes.error)}><Button onClick={() => void changes.refetch()}>Try again</Button></Nothing> : <div className="flex-1 bg-lifted" />;
  if (data.gone) return <Nothing title="Its folder isn't there any more" detail={at.threadId ? "The thread's branch was tidied up, or the folder was moved. What was said is still here." : "It was moved or deleted."} />;
  if (!data.isRepo)
    return (
      <Nothing title="FlowADE can't tell what changed" detail={problem?.detail ?? "This folder isn't kept in Git yet."}>
        <Button disabled={Boolean(busy)} onClick={() => void run("start", "Git couldn't start here", () => act("git.start", {}))}>Start keeping changes</Button>
      </Nothing>
    );

  const stop = chosen ?? firstStop(data, pull);
  const merged = pull?.state === "merged";
  const left = pull && !merged ? leftToDo(pull, data.behindBase) : 0;
  const base = data.baseBranch ?? "main";
  const push = (then?: () => void) => void run("push", "Your commits weren't pushed", () => act("git.push", {}).then(then));

  return (
    <div className="@container flex min-h-0 min-w-0 flex-1 flex-col">
      <Trail
        base={base}
        behind={merged ? 0 : data.behindBase}
        merged={merged}
        stops={[
          { key: "work", name: "Not committed", is: data.clashes ? "bad" : data.files.length ? "here" : null, count: allOf(data.files, data.more) || null, on: stop === "work", onSelect: () => setChosen("work") },
          { key: "commits", name: "Commits", is: data.commits.length ? (merged ? "ok" : "here") : null, count: data.commits.length || null, on: stop === "commits", onSelect: () => setChosen("commits") },
          { key: "pull", name: "Pull request", is: !pull ? null : merged ? "ok" : pull.checks.some((c) => c.is === "bad") || pull.reviews.some((r) => r.is === "changes") || pull.clashes ? "bad" : left ? "here" : "ok", count: pull?.number ?? null, on: stop === "pull", onSelect: () => setChosen("pull") },
        ]}
      />
      <ProblemBanner problem={problem} onClose={() => setProblem(null)} />
      {!data.clashes && data.behind > 0 && (
        <div className="shrink-0 border-b border-line p-3">
          <Banner icon={Download} title={`Someone else pushed to ${data.branch}`} detail={`${data.behind === 1 ? "1 commit is" : `${data.behind} commits are`} new. Get ${data.behind === 1 ? "it" : "them"} before you push yours.`}>
            <Button disabled={Boolean(busy)} onClick={() => void run("get", "The new commits weren't put in", () => act("git.get", {}))}>{busy === "get" ? "Getting it…" : data.behind === 1 ? "Get it" : "Get them"}</Button>
          </Banner>
        </div>
      )}
      {data.clashes ? (
        <Clashes key={data.clashes.map((c) => c.path).join()} at={at} clashes={data.clashes} base={base} act={act} busy={busy} run={run} setProblem={setProblem} />
      ) : stop === "work" ? (
        <Work {...{ at, data, title, file, pull, act, busy, run, setProblem }} onOpenPull={() => setChosen("pull")} />
      ) : stop === "commits" ? (
        <Commits {...{ at, data, onBase, base, busy }} hasPull={Boolean(pull)} onPush={() => push()} onOpenPull={() => setChosen("pull")} />
      ) : pull ? (
        <PullView {...{ at, data, pull, act, busy, run }} onWork={() => setChosen("work")} />
      ) : (
        <OpenPull {...{ at, data, onBase, base, title, act, busy, run }} github={found.data?.github ?? null} failed={found.isError ? reasonOf(found.error) : null} loading={found.isLoading} onRetry={() => void found.refetch()} onWork={() => setChosen("work")} />
      )}
    </div>
  );
}

export type Act = ReturnType<typeof useDo>;
export type Run = ReturnType<typeof useRun>["run"];

const WORK = { kind: "work" } as const;
/** What isn't committed yet, to make commits from (design/changes/pages/Changes.html). */
function Work({ at, data, title, file, pull, act, busy, run, setProblem, onOpenPull }: { at: ChangesAt; data: Changes; title: string; file: string | null; pull: PullRequest | null; act: Act; busy: string | null; run: Run; setProblem: (problem: Problem) => void; onOpenPull: () => void }) {
  const { files } = data;
  const taken = useTaken(at, files);
  // The thread's name is a fair start for its first commit, and not for the next.
  const [messages, setMessages] = useState<Record<Kind, string>>(() => {
    const first = data.commits.length ? "" : title.replace(/…$/, "");
    return { code: first, design: ofKind(files, "code").length ? "" : first };
  });
  // The code and the designs each have their own list and their own commit.
  const kinds = useKind(files, file);
  const { both, kind } = kinds;
  const message = messages[kind];
  const setMessage = (text: string) => setMessages((was) => ({ ...was, [kind]: text }));
  /** Whether the code was committed here. */
  const [done, setDone] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const [naming, setNaming] = useState(false);
  const [branch, setBranch] = useState("");
  const ask = useAsk(at);
  const picked = useMemo(() => ({ code: picksOf(ofKind(files, "code"), taken), design: picksOf(ofKind(files, "design"), taken) }), [files, taken]);
  const picks = picked[kind];
  const shown = countOf(files, data.more, kind);
  const other = both ? countOf(files, data.more, kind === "code" ? "design" : "code") : 0;
  const onBase = Boolean(data.branch && data.branch === data.baseBranch);
  // With a pull request, or a branch that is on GitHub already, a commit only counts once it is there too.
  const pushes = data.hasRemote && !onBase && data.unpushed >= 0 && Boolean(pull && pull.state !== "merged");

  const commit = async (thenOpen: boolean, all = false) => {
    const picks = all ? [...picked.code, ...picked.design] : picked[kind];
    const made = await run("commit", "The commit wasn't made", () => act("git.commit", { message, picks, push: pushes && !thenOpen }));
    if (!made) return;
    forgetChoices(at, all ? undefined : ofKind(files, kind).map((one) => one.path));
    setMessages((was) => (all ? { code: "", design: "" } : { ...was, [kind]: "" }));
    if (all || kind === "code") setDone(true);
    if (made.unsent) setProblem({ title: "Your commits weren't pushed", detail: `${made.unsent}\nThey are safe on this computer.`, again: () => void run("push", "Your commits weren't pushed", () => act("git.push", {})) });
    else if (thenOpen) onOpenPull();
    else toast(pushes ? `Committed and pushed ${made.sha}` : `Committed ${made.sha}`);
  };
  const write = () =>
    void run("write", "The message couldn't be written", async () => {
      const { title, body } = await act("git.write", { what: "commit", paths: picks.map((pick) => pick.path) });
      setMessage(body ? `${title}\n\n${body}` : title);
      box.current?.focus();
    });
  const putBack = async (one: ChangedFile, change: number) => {
    const done = await run("back", "It wasn't put back", () => act("git.putBack", { path: one.path, patch: one.patch, change }));
    if (done) toast("Put back as it was", { label: "Bring it back", run: () => void run("back", "It wasn't brought back", () => act("git.restore", done.undo)) });
  };

  if (!files.length)
    return (
      <Nothing title="Nothing has changed" detail={data.commits.length ? "Everything is committed." : "What you or an agent changes shows here."}>
        {data.commits.length > 0 && !onBase && !pull && data.hasRemote && <Button variant="primary" onClick={onOpenPull}>Open a pull request</Button>}
      </Nothing>
    );

  const mine = files.filter((one) => one.byThread);
  const others = files.filter((one) => !one.byThread);
  const move = () => void run("branch", "The branch wasn't made", () => act("git.newBranch", { name: branch }).then(() => setNaming(false)));
  return (
    <>
      {onBase && data.hasRemote && at.threadId && (
        <div className="shrink-0 border-b border-line p-3">
          <Banner icon={GitBranch} title={`These changes are on ${data.branch}`} detail={naming ? undefined : "A pull request needs a branch of its own. Your changes move with you."}>
            {naming ? (
              <form className="flex shrink-0 gap-2" onSubmit={(event) => (event.preventDefault(), move())}>
                <input autoFocus value={branch} onChange={(event) => setBranch(event.target.value.replace(/\s/g, "-"))} aria-label="Name of the branch" placeholder="feat/something" className={`${FIELD} w-[180px] font-mono text-[12px]`} />
                <Button type="submit" variant="primary" disabled={Boolean(busy) || !branch}>Move</Button>
              </form>
            ) : (
              <Button onClick={() => { setBranch(branchFrom(title)); setNaming(true); }}>Move to a new branch</Button>
            )}
          </Banner>
        </div>
      )}
      <KindsReview
        at={at}
        of={WORK}
        kinds={kinds}
        done={done}
        files={files}
        more={data.more}
        says={data.commits.length || data.branch ? "Since the last commit" : "Before the first commit"}
        start={file}
        groups={mine.length && others.length ? [{ name: "From this thread", files: mine }, { name: "From somewhere else", files: others, note: "Not from this thread" }] : [{ name: at.threadId && mine.length ? "From this thread" : "Changed files", files }]}
        editing={{
          taken,
          onFile: (path, on) => takeFile(at, path, on),
          onChange: (one, how, rows, on) => takeChange(at, one, how, rows, on),
          onPutBack: (one, change) => void putBack(one, change),
          onType: async (path, line, was, text) => (await run("type", "What you typed wasn't saved", () => act("git.editLine", { path, line, was, text }))) !== undefined,
        }}
        linesOf={(path, from, to) => hostCall("git.lines", { at, path, from, to })}
        ask={(lines, text, close) => <AskLines lines={lines} agent={ask.agent} onClose={close} onAsk={(said) => ask.send(lines, text, said)} onLater={(said) => ask.later(lines, text, said)} />}
        onAskFile={(path) => ask.file(path)}
        menu={(one) => [
          one.status !== "deleted" && { label: "Open the file", icon: FileCode, onSelect: () => openFile({ root: data.top, path: one.path }) },
          { label: "Ask about this file", icon: AgentIcon, onSelect: () => ask.file(one.path) },
          "-",
          (one.status === "modified" || one.status === "deleted") && one.patch && {
            label: "Put the whole file back…",
            icon: RotateCcw,
            danger: true,
            onSelect: () => askConfirm({ title: `Put ${one.path} back?`, detail: "It goes back to how it was in the last commit. You can bring it back right after.", confirmLabel: "Put it back", run: () => putBack(one, -1) }),
          },
        ]}
      />
      {shown > 0 && <NextStep
        above={
          <>
            <textarea ref={box} value={message} rows={Math.min(5, message.split("\n").length)} onChange={(event) => setMessage(event.target.value)} aria-label="Commit message" placeholder="What did it change?" onKeyDown={(event) => { if (event.key === "Enter" && event.metaKey && picks.length && message.trim()) void commit(false); }} className={`${FIELD} resize-none`} />
            {busy === "write" ? <span className="flex size-[26px] shrink-0 items-center justify-center"><Spinner /></span> : <IconButton icon={AgentIcon} title="Write the message for me" disabled={Boolean(busy) || !picks.length} onClick={write} />}
          </>
        }
        about={<><GitBranch size={14} strokeWidth={1.75} className="shrink-0" /><span className="shrink-0">{picks.length} of {ofKind(files, kind).length} {kind === "design" ? (shown === 1 ? "design" : "designs") : shown === 1 ? "file" : "files"}</span>{data.branch && <span className="flex min-w-0 gap-1.5 @max-[620px]:hidden">to <Mono>{data.branch}</Mono></span>}{other > 0 && <span className="truncate text-ink-3 @max-[620px]:hidden">{kind === "code" ? `${other} design ${other === 1 ? "change stays" : "changes stay"}` : `${other} code ${other === 1 ? "file stays" : "files stay"}`}</span>}</>}
      >
        {other > 0 && <Button title="One commit, with the code and the designs that are ticked" disabled={Boolean(busy) || !picked.code.length || !picked.design.length || !message.trim()} onClick={() => void commit(false, true)}>Commit both</Button>}
        {!pull && data.hasRemote && !onBase && data.branch && (
          <Button disabled={Boolean(busy) || !picks.length || !message.trim()} onClick={() => void commit(true)}><span className={other ? "hidden" : "@max-[620px]:hidden"}>Commit and open a pull request</span><span className={other ? "" : "hidden @max-[620px]:inline"}>Open a pull request</span></Button>
        )}
        <Button variant="primary" disabled={Boolean(busy) || !picks.length || !message.trim()} onClick={() => void commit(false)}>{busy === "commit" ? "Committing…" : `Commit${both ? (kind === "code" ? " code" : " designs") : ""}${pushes ? " and push" : ""}`}</Button>
      </NextStep>}
    </>
  );
}

function InCommit({ at, sha, files, more }: { at: ChangesAt; sha: string; files: ChangedFile[]; more: More }) {
  return <KindsReview at={at} of={{ kind: "commit", sha }} files={files} more={more} kinds={useKind(files)} says="In this commit" />;
}

/** The commits of this branch, and what each one changed. */
function Commits({ at, data, onBase, base, busy, hasPull, onPush, onOpenPull }: { at: ChangesAt; data: Changes; onBase: boolean; base: string; busy: string | null; hasPull: boolean; onPush: () => void; onOpenPull: () => void }) {
  const [open, setOpen] = useState<Commit | null>(null);
  const diff = useDiff(at, open?.sha ?? null, "");
  const unsent = data.unpushed < 0 ? data.commits.length : data.unpushed;
  return (
    <>
      {open ? (
        <>
          <div className="flex h-10 shrink-0 items-center gap-2 border-b border-line px-2">
            <IconButton icon={ArrowLeft} title="All commits" onClick={() => setOpen(null)} />
            <span className="min-w-0 flex-1 truncate font-medium" title={open.title}>{open.title}</span>
            <span className="shrink-0 pr-2 text-ink-2">{open.by} <Mono>{open.short}</Mono></span>
          </div>
          {diff.data ? <InCommit key={open.sha} at={at} sha={open.sha} files={diff.data.files} more={diff.data.more} /> : <div className="flex-1 bg-lifted p-4 text-bad">{diff.isError && reasonOf(diff.error)}</div>}
        </>
      ) : data.commits.length ? (
        <div className="min-h-0 flex-1 overflow-y-auto bg-lifted *:border-b *:border-line">{data.commits.map((commit) => <CommitRow key={commit.sha} commit={commit} onOpen={() => setOpen(commit)} />)}</div>
      ) : (
        <Nothing title="No commits yet" detail={onBase ? (data.hasRemote ? "Everything here is pushed." : `You are on ${base}. Its commits are in Git's history.`) : `This branch has nothing that ${base} doesn't.`} />
      )}
      {data.commits.length > 0 && (
        <NextStep about={<><GitBranch size={14} strokeWidth={1.75} className="shrink-0" /><Mono>{data.branch}</Mono><span className="truncate">{!data.hasRemote ? "" : unsent ? `${unsent} not pushed` : "Everything is pushed"}</span></>}>
          {data.hasRemote && unsent > 0 && <Button variant={onBase || hasPull ? "primary" : "default"} disabled={Boolean(busy)} onClick={() => (onBase ? askConfirm({ title: `Push ${unsent === 1 ? "1 commit" : `${unsent} commits`} to ${base}?`, detail: "They go to everyone who uses it, without a pull request.", confirmLabel: "Push", safe: true, run: async () => onPush() }) : onPush())}>{busy === "push" ? "Pushing…" : "Push"}</Button>}
          {!hasPull && !onBase && data.hasRemote && <Button variant="primary" onClick={onOpenPull}>Open a pull request</Button>}
        </NextStep>
      )}
    </>
  );
}


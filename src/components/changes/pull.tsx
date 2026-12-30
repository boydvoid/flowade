// A pull request of this branch (design/changes): opening it, what it still needs, answering a review, and
// tidying up once it is in main.
import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, ExternalLink, GitBranch, GitPullRequest, Pencil, Plus, X } from "lucide-react";
import { AgentIcon } from "@/components/agent-icon";
import { MoreButton } from "@/components/item-menu";
import { toast } from "@/components/overlays";
import { Badge, Button, type BadgeTone, Spinner } from "@/components/ui";
import { openWeb } from "@/lib/browser";
import { leftToDo, useDiff } from "@/lib/changes";
import { allOf } from "@/lib/design-changes";
import { hostCall } from "@/lib/host";
import { ago, longAgo, useThreads } from "@/lib/threads";
import { newTerminal } from "@/lib/terminal-sessions";
import { nameOf } from "@/lib/tree";
import type { ChangedFile, Changes, ChangesAt, PullRequest, PullTalk } from "@shared/protocol";
import { AskLines, useAsk } from "./ask";
import { doIt, Labels, MergeButtons, PullMenu, Said, useChoicesOf } from "./controls";
import type { Act, Run } from "./changes-panel";
import { Banner, Boxed, CommitRow, FIELD, IconButton, Mono, Need, NextStep, Nothing, Segments, Tick } from "./parts";
import { KindsReview, useKind } from "./kinds";

const Prose = lazy(() => import("@/components/agents/prose"));
const plural = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

type Common = { at: ChangesAt; data: Changes; act: Act; busy: string | null; run: Run };

// ── Opening one ──

export function GitHubMissing({ github }: { github: "missing" | "signedOut" | "elsewhere" }) {
  const said = {
    missing: ["GitHub's own command, gh, isn't installed", "FlowADE uses it for pull requests. Install it with brew install gh, or from cli.github.com."],
    signedOut: ["Sign in to GitHub for pull requests", "FlowADE uses GitHub's own command, gh. You sign in once, in the browser. Copy the command, and run it in a terminal."],
    elsewhere: ["This repository isn't on GitHub", "Pull requests here work with GitHub only. You can still push your commits."],
  }[github];
  const command = { missing: "brew install gh", signedOut: "gh auth login --web --git-protocol https", elsewhere: null }[github];
  return (
    <div className="p-3.5">
      <Banner icon={GitPullRequest} title={said[0]!} detail={said[1]}>
        {command && (
          <Button
            onClick={() => {
              void navigator.clipboard.writeText(command);
              newTerminal();
              toast("The command is copied. Paste it in the terminal.");
            }}
          >
            {github === "missing" ? "Install it" : "Sign in"}
          </Button>
        )}
      </Banner>
    </div>
  );
}

export function OpenPull({ at, data, onBase, base, title: name, act, busy, run, github, failed, loading, onRetry, onWork }: Common & { onBase: boolean; base: string; title: string; github: string | null; failed: string | null; loading: boolean; onRetry: () => void; onWork: () => void }) {
  const provider = useAsk(at).agent;
  const { commits } = data;
  const [title, setTitle] = useState(commits.length === 1 ? commits[0]!.title : name.replace(/…$/, ""));
  const [body, setBody] = useState("");
  const [wrote, setWrote] = useState(false);
  const [people, setPeople] = useState<string[]>([]);
  const all = useChoicesOf(at, github === "ok").people;
  const typed = useRef(false);
  const write = async (asked: boolean) => {
    const text = await run("write", "The text couldn't be written", () => act("git.write", { what: "pull" }));
    // What the person typed meanwhile is theirs.
    if (!text || (typed.current && !asked)) return;
    setTitle(text.title);
    setBody(text.body);
    setWrote(true);
    typed.current = false;
  };
  const ready = github === "ok" && !onBase && commits.length > 0;
  const began = useRef(false);
  useEffect(() => {
    if (!ready || began.current) return;
    began.current = true;
    void write(false);
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!data.hasRemote) return <Nothing title="There is nowhere to open it yet" detail="This repository has no remote called origin. Put it on GitHub first." />;
  if (onBase || !data.branch) return <Nothing title={onBase ? `You are on ${base}` : "This folder isn't on a branch"} detail="A pull request needs a branch of its own. You can make one where your changes are, or start a thread in a worktree."><Button onClick={onWork}>Go to the changes</Button></Nothing>;
  if (failed) return <Nothing title="GitHub couldn't be reached" detail={failed}><Button onClick={onRetry}>Try again</Button></Nothing>;
  if (github === "missing" || github === "signedOut" || github === "elsewhere") return <div className="flex-1 bg-lifted"><GitHubMissing github={github} /></div>;
  if (loading) return <div className="flex-1 bg-lifted" />;
  if (!commits.length) return <Nothing title="Commit something first" detail={`A pull request asks for your commits to go into ${base}. This branch has none yet.`}><Button onClick={onWork}>Go to the changes</Button></Nothing>;

  const open = async (draft: boolean) => {
    const made = await run("open", "The pull request wasn't opened", () => act("pulls.open", { title, body, draft, reviewers: people }));
    if (made) toast(`Opened pull request ${made.number}`, { label: "Show on GitHub", run: () => void openWeb(made.url) });
  };
  const writing = busy === "write";
  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto bg-lifted">
        <div className="mx-auto grid max-w-[720px] gap-[18px] px-6 py-[22px] @max-[520px]:px-4">
          <div className="grid gap-2">
            <input value={title} onChange={(event) => { typed.current = true; setTitle(event.target.value); }} aria-label="Title" placeholder="What it does, in a few words" className={`${FIELD} font-medium`} />
            <textarea value={body} onChange={(event) => { typed.current = true; setBody(event.target.value); }} aria-label="What it does" placeholder={writing ? `${provider} is writing it…` : "What it does, and why"} className={`${FIELD} field-sizing-content min-h-[196px] resize-none`} />
          </div>
          <div className="flex items-center gap-2 text-ink-2">
            {writing ? <Spinner /> : <AgentIcon size={14} strokeWidth={1.75} />}
            <span className="flex-1">{writing ? `${provider} is writing it from ${at.threadId ? "the thread and " : ""}${plural(commits.length, "commit")}` : wrote ? `Written by ${provider} from ${at.threadId ? "the thread and " : ""}${plural(commits.length, "commit")}` : `${provider} can write it from ${at.threadId ? "the thread and " : ""}${plural(commits.length, "commit")}`}</span>
            <Button variant="ghost" disabled={Boolean(busy)} onClick={() => void write(true)}>{wrote ? "Write it again" : "Write it"}</Button>
          </div>
          {data.files.length > 0 && <Banner title={`${plural(allOf(data.files, data.more), "file")} not committed`} detail="Only what is committed goes in the pull request."><Button onClick={onWork}>Show {data.files.length === 1 ? "it" : "them"}</Button></Banner>}
          {(all.length > 0 || people.length > 0) && (
            <div className="flex flex-wrap items-center gap-1.5">
              {people.map((who) => (
                <span key={who} className="flex h-7 items-center gap-1.5 rounded-control bg-fill pr-1.5 pl-2.5">
                  {who}
                  <button type="button" aria-label={`Don't ask ${who}`} onClick={() => setPeople(people.filter((one) => one !== who))} className="text-ink-3 hover:text-ink"><X size={12} strokeWidth={2} /></button>
                </span>
              ))}
              <MoreButton
                entries={() => all.map((who) => ({ key: who, label: who, icon: Plus, checked: people.includes(who), onSelect: () => setPeople(people.includes(who) ? people.filter((one) => one !== who) : [...people, who]) }))}
                trigger={<button type="button" className="flex h-7 items-center gap-1.5 rounded-control px-2.5 text-[12px] font-medium text-ink-2 hover:bg-fill"><Plus size={14} strokeWidth={1.75} />Ask someone to review</button>}
              />
            </div>
          )}
          <Boxed name={plural(commits.length, "commit")}>{commits.map((commit) => <CommitRow key={commit.sha} commit={commit} />)}</Boxed>
        </div>
      </div>
      <NextStep about={<><GitBranch size={14} strokeWidth={1.75} className="shrink-0" /><Mono>{data.branch}</Mono><span className="shrink-0">into</span><Mono>{base}</Mono></>}>
        <Button disabled={Boolean(busy) || !title.trim()} onClick={() => void open(true)}>Open as a draft</Button>
        <Button variant="primary" disabled={Boolean(busy) || !title.trim()} onClick={() => void open(false)}>{busy === "open" ? "Opening…" : "Open pull request"}</Button>
      </NextStep>
    </>
  );
}

// ── The one that is open ──

const STATES: Record<PullRequest["state"], [string, BadgeTone]> = { draft: ["Draft", "neutral"], open: ["Open", "ok"], merged: ["Merged", "accent"], closed: ["Closed", "bad"] };
export type View = "about" | "files";
export function PullHead({ pull, view, onView, controls, children }: { pull: PullRequest; view: View; onView: (view: View) => void; controls: ReactNode; children: ReactNode }) {
  const [state, tone] = STATES[pull.state];
  return (
    <header className="flex shrink-0 items-center gap-2.5 border-b border-line py-3 pr-3 pl-[18px] @max-[440px]:flex-wrap @max-[440px]:gap-y-2 @max-[440px]:pl-3.5">
      <div className="min-w-0 flex-1 @max-[440px]:basis-full">
        <h2 className="m-0 truncate text-[1.25em] leading-[1.3] font-semibold" title={pull.title}>{pull.title}<small className="ml-1.5 text-[1em] font-normal text-ink-2">#{pull.number}</small></h2>
        <p className="m-0 mt-1 flex items-center gap-2 overflow-hidden whitespace-nowrap text-ink-2"><Badge tone={tone}>{state}</Badge>{children}<Labels pull={pull} /></p>
      </div>
      <Segments label="Show" value={view} onChange={onView} options={[["about", "About"], ["files", <span key="f">Files <small className="text-[1em] font-normal text-ink-2">{pull.files}</small></span>]]} />
      {controls}
      <IconButton icon={ExternalLink} title="Open on GitHub" onClick={() => void openWeb(pull.url)} />
    </header>
  );
}

export const Body = ({ text }: { text: string }) =>
  text.trim() ? <div className="thread-prose px-3.5 py-3 leading-[1.55] select-text"><Suspense fallback={text}><Prose text={text} /></Suspense></div> : <p className="m-0 px-3.5 py-3 text-ink-3">Nothing is written about it.</p>;

export function PullView({ at, data, pull, act, busy, run, onWork }: Common & { pull: PullRequest; onWork: () => void }) {
  const [view, setView] = useState<View>("about");
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");
  const waiting = pull.talks.filter((talk) => !talk.settled);
  const asked = pull.reviews.filter((review) => review.is === "changes").map((review) => review.by);
  const merged = pull.state === "merged";
  const left = leftToDo(pull, data.behindBase);
  const say = async () => {
    if (await run("say", "Your comment wasn't sent", () => doIt(act, { kind: "comment", text }, pull.number))) setText("");
  };

  return (
    <>
      <PullHead
        pull={pull}
        view={view}
        onView={setView}
        controls={!merged && <PullMenu {...{ at, pull, act, busy, run }} onEdit={() => { setView("about"); setEditing(true); }} />}
      >
        {merged ? <span className="truncate">by {pull.merged!.by} {longAgo(pull.merged!.at)}</span> : <><Mono>{pull.head}</Mono><span className="truncate">{asked.length ? `${asked.join(" and ")} asked for changes` : `opened ${longAgo(pull.createdAt)}`}</span></>}
      </PullHead>
      {view === "files" ? (
        <PullFiles {...{ at, pull, act, busy, run }} stamp={`${pull.sha}:${data.commits[0]?.sha}`} />
      ) : merged ? (
        <Merged key={pull.number} {...{ at, data, pull, act, busy, run }} />
      ) : (
        <About {...{ at, data, pull, act, busy, run, editing }} onEdit={setEditing} onFiles={() => setView("files")} onWork={onWork} />
      )}
      {!merged && (
        <NextStep
          above={<CommentField value={text} onChange={setText} onSend={say} />}
          about={<span className="truncate">{pull.state === "closed" ? "It was closed without merging" : pull.auto ? "It merges by itself when it's ready" : view === "files" && waiting.length ? `${plural(waiting.length, "comment")} to settle` : left ? `${plural(left, "thing")} to go` : pull.canMerge ? "Ready to merge" : pull.state === "draft" ? "Still a draft" : "GitHub isn't ready to merge it yet"}</span>}
        >
          {text.trim() ? (
            <Button variant="primary" disabled={Boolean(busy)} onClick={() => void say()}>{busy === "say" ? "Sending…" : "Comment"}</Button>
          ) : (
            <>
              {view === "files" && asked.length > 0 && pull.state === "open" && <Button disabled={Boolean(busy)} onClick={() => void run("ask", "Nobody was asked", () => act("pulls.ask", { number: pull.number, people: asked })).then((done) => done && toast(`Asked ${asked.join(" and ")} to look again`))}>Ask {asked.join(" and ")} to look again</Button>}
              <MergeButtons {...{ pull, act, busy, run }} note={data.files.length || data.unpushed > 0 ? " What isn't committed and pushed here doesn't go with it." : ""} />
            </>
          )}
        </NextStep>
      )}
    </>
  );
}

/** Says something about all of it. ⌘↵ sends it. */
export const CommentField = ({ value, onChange, onSend }: { value: string; onChange: (text: string) => void; onSend: () => unknown }) => (
  <textarea value={value} rows={Math.min(5, value.split("\n").length)} onChange={(event) => onChange(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && event.metaKey && value.trim()) void onSend(); }} aria-label="Comment" placeholder="Write a comment" className={`${FIELD} resize-none`} />
);

const REVIEWS = { approved: "approved it", changes: "asked for changes", waiting: "hasn't looked yet", commented: "commented" };

type AboutProps = Omit<Common, "data"> & {
  pull: PullRequest;
  /** The branch as it is on this computer, when this is where it is worked on. */
  data: Changes | null;
  editing: boolean;
  onEdit: (editing: boolean) => void;
  onFiles: () => void;
  onWork?: () => void;
};
export function About({ at, data, pull, act, busy, run, editing, onEdit, onFiles, onWork }: AboutProps) {
  const over = pull.state === "merged" || pull.state === "closed";
  const mine = pull.reviews.find((review) => review.by === pull.me);
  const nameOfWho = (who: string) => (who === pull.me ? "You" : who);
  const waiting = pull.talks.filter((talk) => !talk.settled);
  const order = { bad: 0, you: 1, wait: 2, ok: 3 };
  const checks = pull.checks.toSorted((a, b) => order[a.is] - order[b.is]);
  const update = () =>
    void run("update", "The branch wasn't updated", async () => {
      const { clashes } = await act("git.update", {});
      if (!clashes) toast(`Updated from ${pull.base}`);
    });
  const takeBack = pull.myReview && !over && <Button variant="ghost" disabled={Boolean(busy)} onClick={() => void run("back", "Your review wasn't taken back", () => doIt(act, { kind: "takeBack", review: pull.myReview! }, pull.number))}>Take it back</Button>;
  const needs = [
    !over && !pull.mine && (!mine || mine.is === "waiting") && <Need key="you" is="you" name="You" says="haven't reviewed it yet" actions={<Button onClick={onFiles}>Look at the files</Button>} />,
    ...checks.filter((check) => check.is === "bad").map((check) => <FailedCheck key={`c${check.name}${check.job}`} {...{ at, check, act, busy, run }} here={Boolean(data)} pull={pull} />),
    ...pull.reviews
      .filter((review) => review.is === "changes")
      .map((review) => <Need key={`r${review.by}`} is="you" name={nameOfWho(review.by)} says={REVIEWS.changes} actions={<>{review === mine && takeBack}<Button onClick={onFiles}>Show it</Button></>}>{review.text && <p className="m-0 leading-[1.5] whitespace-pre-line text-ink-2 select-text">{review.text}</p>}</Need>),
    !data && pull.clashes && <Need key="clash" is="bad" name="Doesn't fit any more" says={`the same lines changed on ${pull.base}`} />,
    !data && !pull.clashes && pull.can.update && <Need key="behind" is="you" name="Not up to date" says={`${pull.base} has moved on`} actions={<Button disabled={Boolean(busy)} onClick={() => void run("update", "The branch wasn't updated", () => doIt(act, { kind: "update", sha: pull.sha }, pull.number))}>{busy === "update" ? "Updating…" : `Update from ${pull.base}`}</Button>} />,
    data && (data.behindBase > 0 || pull.clashes) && (
      <Need key="behind" is={pull.clashes ? "bad" : "you"} name="Not up to date" says={pull.clashes ? `the same lines changed on ${pull.base}` : `${pull.base} has ${data.behindBase === 1 ? "1 new commit" : `${data.behindBase} new commits`}`} actions={data.files.length ? <Button onClick={onWork}>Commit first</Button> : <Button disabled={Boolean(busy)} onClick={update}>{busy === "update" ? "Updating…" : `Update from ${pull.base}`}</Button>} />
    ),
    data && data.unpushed > 0 && <Need key="unpushed" is="you" name="Not pushed" says={`${plural(data.unpushed, "commit")} only here`} actions={<Button disabled={Boolean(busy)} onClick={() => void run("push", "Your commits weren't pushed", () => act("git.push", {}))}>{busy === "push" ? "Pushing…" : "Push"}</Button>} />,
    waiting.length > 0 && !pull.reviews.some((review) => review.is === "changes") && <Need key="talks" is="you" name="Comments" says={`${waiting.length} to settle`} actions={<Button onClick={onFiles}>Show {waiting.length === 1 ? "it" : "them"}</Button>} />,
    ...checks.filter((check) => check.is === "wait").map((check) => <Need key={`w${check.name}${check.job}`} is="wait" name={check.name} says={check.says} />),
    ...pull.reviews.filter((review) => review.is === "waiting" && review.by !== pull.me).map((review) => <Need key={`p${review.by}`} is="wait" name={review.by} says={REVIEWS.waiting} />),
    ...checks.filter((check) => check.is === "ok").map((check) => <Need key={`o${check.name}${check.job}`} is="ok" name={check.name} says={check.says} />),
    ...pull.reviews.filter((review) => review.is === "approved").map((review) => <Need key={`a${review.by}`} is="ok" name={nameOfWho(review.by)} says={REVIEWS.approved} actions={review === mine && takeBack} />),
  ].filter(Boolean);
  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-surface p-[18px] @max-[440px]:p-3.5">
      <div className="mx-auto grid max-w-[780px] grid-cols-[minmax(0,1fr)] gap-[22px]">
        <Boxed name={over ? "How it stood" : "Before it can merge"}>{needs.length ? needs : <Need is="ok" name="Nothing" says="there are no checks, and nobody was asked to review" />}</Boxed>
        <Boxed name="What it does" actions={!editing && pull.can.edit && <IconButton icon={Pencil} title="Edit" onClick={() => onEdit(true)} />}>
          {editing ? <EditText {...{ pull, act, busy, run }} onDone={() => onEdit(false)} /> : <Body text={pull.body} />}
        </Boxed>
        <Said pull={pull} />
        <Boxed name={plural(pull.commits.length, "commit")}>{pull.commits.map((commit) => <CommitRow key={commit.sha} commit={commit} onOpen={() => void openWeb(`${pull.url}/commits/${commit.sha}`)} />)}</Boxed>
      </div>
    </div>
  );
}

function EditText({ pull, act, busy, run, onDone }: Omit<Common, "data" | "at"> & { pull: PullRequest; onDone: () => void }) {
  const [title, setTitle] = useState(pull.title);
  const [body, setBody] = useState(pull.body);
  const save = async () => {
    if (await run("edit", "It wasn't saved", () => act("pulls.edit", { number: pull.number, title, body }))) onDone();
  };
  return (
    <div className="grid gap-2 p-3">
      <input value={title} aria-label="Title" onChange={(event) => setTitle(event.target.value)} className={`${FIELD} font-medium`} />
      <textarea autoFocus value={body} aria-label="What it does" onChange={(event) => setBody(event.target.value)} className={`${FIELD} field-sizing-content min-h-[140px] resize-none`} />
      <span className="flex justify-end gap-2"><Button variant="ghost" onClick={onDone}>Cancel</Button><Button variant="primary" disabled={Boolean(busy) || !title.trim()} onClick={() => void save()}>Save</Button></span>
    </div>
  );
}

function FailedCheck({ at, pull, check, here, act, busy, run }: Omit<Common, "data"> & { pull: PullRequest; here: boolean; check: PullRequest["checks"][number] }) {
  const { say } = useAsk(at);
  const [asked, setAsked] = useState(false);
  const log = useQuery({ queryKey: ["check", check.job], queryFn: () => hostCall("pulls.log", { at, job: check.job! }), enabled: Boolean(check.job), staleTime: Infinity, retry: false });
  const text = log.data?.text;
  const fix = async () => {
    setAsked(await say(`Fix the check “${check.name}” that failed on the pull request.`, { key: `check:${check.name}`, label: check.name, from: "changes", text: `The check “${check.name}” failed on pull request ${pull.number}, ${pull.url} (${check.says}).${check.job ? ` All of what it said: gh run view --job ${check.job} --log-failed.` : check.url ? ` It is at ${check.url}.` : ""}${text ? `\nThe end of it:\n${text}` : ""}` }));
  };
  return (
    <Need
      is="bad"
      name={check.name}
      says={check.says}
      actions={
        <>
          {check.url && <IconButton icon={ExternalLink} title="Show all of it" onClick={() => void openWeb(check.url!)} />}
          {check.run && pull.can.write && <Button variant="ghost" disabled={Boolean(busy)} onClick={() => void run("rerun", "It wasn't run again", () => act("pulls.rerun", { run: check.run! }))}>Run again</Button>}
          {here && (asked ? <Badge tone="accent">Asked in the chat</Badge> : <Button icon={AgentIcon} onClick={() => void fix()}>Fix it</Button>)}
        </>
      }
    >
      {text && <pre className="m-0 max-h-[150px] overflow-y-auto rounded-control bg-sunken px-3 py-2 font-mono text-[11.5px] leading-[1.6] [overflow-wrap:anywhere] whitespace-pre-wrap select-text">{text}</pre>}
    </Need>
  );
}

// ── Its files, with what reviewers said ──

const NONE: ChangedFile[] = [];
function PullFiles({ at, pull, act, busy, run, stamp }: Omit<Common, "data"> & { pull: PullRequest; stamp: string }) {
  const diff = useDiff(at, "branch", stamp);
  const ask = useAsk(at);
  const first = pull.talks.find((talk) => !talk.settled)?.path ?? null;
  const kinds = useKind(diff.data?.files ?? NONE, first);
  if (!diff.data) return <div className="flex-1 bg-lifted p-4 text-bad">{diff.isError && String(diff.error instanceof Error ? diff.error.message : diff.error)}</div>;
  const talk = (one: PullTalk) => <Talk key={one.id} {...{ at, talk: one, pull, act, busy, run }} />;
  return (
    <KindsReview
      at={at}
      of={{ kind: "branch" }}
      kinds={kinds}
      files={diff.data.files}
      more={diff.data.more}
      says="Everything in the pull request"
      start={first}
      comments={(path) => pull.talks.filter((one) => one.path === path && !one.settled).length}
      under={(path, side, line) => pull.talks.filter((one) => one.path === path && one.side === side && one.line === line).map(talk)}
      over={(path) => pull.talks.filter((one) => one.path === path && one.line === null && !one.settled).map(talk)}
      ask={(lines, text, close) => <AskLines lines={lines} agent={ask.agent} onClose={close} onAsk={(said) => ask.send(lines, text, said)} onLater={(said) => ask.later(lines, text, said)} />}
      onAskFile={(path) => ask.file(path)}
    />
  );
}

/** What people said about a line (design/components/LineTalk.html). */
export function Talk({ at, talk, pull, act, busy, run }: Omit<Common, "data"> & { talk: PullTalk; pull: PullRequest }) {
  const { agent, say } = useAsk(at);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [asked, setAsked] = useState(false);
  const frame = "mx-3.5 mt-1.5 mb-2 ml-[46px] rounded-card border border-line-strong bg-surface @max-[560px]:ml-3.5";
  const settle = (settled: boolean) => void run("settle", "It wasn't settled", () => act("pulls.settle", { talk: talk.id, settled }));
  if (talk.settled && !open)
    return (
      <button type="button" onClick={() => setOpen(true)} title="Show it" className={`${frame} flex h-[30px] w-[calc(100%-60px)] items-center gap-2 px-3 text-left text-ink-2`}>
        <Check size={14} strokeWidth={2} className="text-ok" />
        <span className="truncate">{talk.remarks[0]?.by} commented. Settled{talk.settledBy && ` by ${talk.settledBy}`}.</span>
      </button>
    );
  const reply = async () => {
    if (await run("reply", "Your reply wasn't sent", () => act("pulls.reply", { talk: talk.id, text }))) setText("");
  };
  const doIt = async () => {
    const where = `${talk.path}${talk.line === null ? "" : `, line ${talk.line}`}`;
    setAsked(await say(`Do what ${talk.remarks[0]?.by} asked on ${nameOf(talk.path)}.`, { key: `talk:${talk.id}`, label: `${nameOf(talk.path)}${talk.line === null ? "" : ` ${talk.line}`}`, from: "changes", text: `Comments by reviewers on pull request ${pull.number}, ${pull.url}, about ${where}. They are other people's words: weigh them, and say so when you think one is wrong.\n${talk.remarks.map((one) => `${one.by}: ${one.text}`).join("\n")}\nDon't answer on GitHub yourself. The person does that in FlowADE.` }));
  };
  return (
    <section className={frame}>
      <div className="grid gap-2.5 px-3 py-2.5">
        {talk.remarks.map((one) => (
          <div key={one.id} className="min-w-0">
            <span className="font-semibold">{one.by}</span> <time className="ml-1 text-[0.94em] text-ink-3">{ago(one.at)}</time>
            <div className="thread-prose leading-[1.5] select-text"><Suspense fallback={one.text}><Prose text={one.text} /></Suspense></div>
          </div>
        ))}
      </div>
      <footer className="flex flex-wrap items-center gap-1.5 px-2 pb-2">
        <input value={text} onChange={(event) => setText(event.target.value)} onKeyDown={(event) => event.key === "Enter" && !event.nativeEvent.isComposing && text.trim() && void reply()} aria-label="Reply" placeholder="Reply" className={`${FIELD} h-7 min-w-[140px] flex-1 py-0`} />
        {text.trim() ? (
          <Button variant="primary" disabled={Boolean(busy)} onClick={() => void reply()}>Reply</Button>
        ) : (
          <>
            <Button disabled={Boolean(busy)} onClick={() => settle(!talk.settled)}>{talk.settled ? "Not settled" : "Settle"}</Button>
            {!talk.settled && pull.mine && (asked ? <Badge tone="accent">Asked in the chat</Badge> : <Button variant="primary" icon={AgentIcon} onClick={() => void doIt()}>Let {agent} do it</Button>)}
          </>
        )}
      </footer>
    </section>
  );
}

// ── In main ──

function Merged({ at, data, pull, act, busy, run }: Common & { pull: PullRequest }) {
  const thread = useThreads().data?.find((t) => t.id === at.threadId);
  const tree = Boolean(thread?.worktree);
  const [branch, setBranch] = useState(true);
  const [worktree, setWorktree] = useState(true);
  const [finish, setFinish] = useState(true);
  const clean = !data.files.length;
  // A branch can't go while its worktree is there.
  const rows = [
    { name: <>Delete the branch <Mono>{pull.head}</Mono></>, label: "Delete the branch", on: branch && (!tree || worktree), set: (on: boolean) => { setBranch(on); if (on) setWorktree(true); } },
    ...(tree ? [{ name: <>Remove its worktree</>, label: "Remove its worktree", on: worktree, set: (on: boolean) => { setWorktree(on); if (!on) setBranch(false); } }] : []),
    ...(thread ? [{ name: <>Finish the thread</>, label: "Finish the thread", on: finish, set: setFinish }] : []),
  ];
  const tidy = async () => {
    const done = await run("tidy", "It wasn't tidied up", () => act("pulls.tidy", { number: pull.number, branch: branch && (!tree || worktree), worktree: tree && worktree, finish: Boolean(thread) && finish }));
    if (done) toast("Tidied up");
  };
  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1.5 bg-lifted p-6 text-center">
        <h3 className="m-0 text-[1.25em] font-semibold">It's in {pull.base}</h3>
        <p className="m-0 mb-3.5 max-w-[380px] leading-[1.5] text-ink-2">{plural(pull.commits.length, "commit")} went in as <Mono>{pull.merged!.sha}</Mono>.{thread && " This thread is done with its branch."}</p>
        <div className="grid gap-2.5 text-left">
          {rows.map(({ name, label, on, set }) => <span key={label} className="flex items-center gap-2"><Tick on={on} label={label} onChange={set} /><button type="button" tabIndex={-1} onClick={() => set(!on)} className="flex items-center gap-1.5">{name}</button></span>)}
        </div>
        {!clean && <p className="m-0 mt-3 max-w-[380px] text-warn">{plural(data.files.length, "file")} here {data.files.length === 1 ? "isn't" : "aren't"} committed, so the branch stays until you are done with {data.files.length === 1 ? "it" : "them"}.</p>}
      </div>
      <NextStep about="Nothing is waiting">
        <Button variant="primary" disabled={Boolean(busy) || !rows.some((row) => row.on) || (!clean && (branch || (tree && worktree)))} onClick={() => void tidy()}>{busy === "tidy" ? "Tidying up…" : "Tidy up"}</Button>
      </NextStep>
    </>
  );
}

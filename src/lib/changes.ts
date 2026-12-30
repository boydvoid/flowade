// The changes (design/changes): reading them, what goes in the next commit, and doing things
// with them. Whose they are is a thread's, where it works, or a project folder's.
import { useMemo } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { blocksOf, type Block, type Row } from "@shared/diff";
import type { ChangedFile, Changes, ChangesAt, CommitPick, Method, Params, PullListed, PullRequest, Result, ReviewComment } from "@shared/protocol";
import { hostCall } from "./host";
import { usePanels } from "./panels";
import { useThreads } from "./threads";

export const atKey = (at: ChangesAt) => at.threadId ?? at.root ?? "";
export const changesKey = (at: ChangesAt) => ["changes", atKey(at)] as const;

/** Agents and editors change files all the time, and the host can't watch a worktree, so it looks again while it is on screen. */
export function useChanges(at: ChangesAt | null, every = 4_000) {
  return useQuery({
    queryKey: changesKey(at ?? { threadId: null, root: null }),
    queryFn: () => hostCall("git.changes", { at: at! }),
    enabled: Boolean(at),
    refetchInterval: every,
    refetchOnWindowFocus: true,
  });
}

/** Whose changes a panel shows: a folder's, or those of its thread or the one in the chat. */
export function useChangesAt(content: { threadId: string | null; root?: string | null } | null): ChangesAt | null {
  const chat = usePanels((s) => s.chat.threadId);
  const root = content?.root ?? null;
  const id = root ? null : (content?.threadId ?? chat);
  const known = useThreads().data?.some((t) => t.id === id) ?? false;
  return useMemo(() => (root ? { threadId: null, root } : id && known ? { threadId: id, root: null } : null), [root, id, known]);
}

/** How many lines aren't committed yet. */
export const linesIn = (files: Pick<ChangedFile, "added" | "removed">[]) => files.reduce((sum, file) => ({ added: sum.added + file.added, removed: sum.removed + file.removed }), { added: 0, removed: 0 });
/** A count with little room. */
export const short = (n: number) => (n < 10_000 ? String(n) : `${Math.floor(n / 1000)}k`);

export function useDiff(at: ChangesAt, of: string | null, stamp: string) {
  return useQuery({ queryKey: [...changesKey(at), "diff", of, stamp], queryFn: () => hostCall("git.diff", { at, of: of! }), enabled: Boolean(of), staleTime: Infinity });
}

const SOON = 15_000;
/** The branch's pull request, or the one with a number. Asked for again while a check runs. */
export function usePull(at: ChangesAt | null, number: number | null, enabled = true) {
  return useQuery({
    queryKey: ["pull", at ? atKey(at) : "", number],
    queryFn: () => hostCall("pulls.get", { at: at!, number }),
    enabled: Boolean(at) && enabled,
    staleTime: 10_000,
    refetchInterval: ({ state }) => (state.data?.pull?.checks.some((c) => c.is === "wait") ? SOON : 60_000),
    refetchOnWindowFocus: true,
    retry: 1,
  });
}

/** An open pull request, and the project's folder it was found in. */
export type OpenPull = PullListed & { root: string };
/** Those of every folder. One that can't be read doesn't hide the others. */
export function useOpenPulls(roots: string[]) {
  return useQueries({
    queries: roots.map((root) => ({
      queryKey: ["pulls", root],
      queryFn: () => hostCall("pulls.list", { at: { threadId: null, root } }),
      staleTime: 60_000,
      refetchInterval: 120_000,
      refetchOnWindowFocus: true,
      retry: false,
    })),
    combine: (all) => {
      // Two folders can be of the same repository.
      const byUrl = new Map(all.flatMap(({ data }, i) => (data?.pulls ?? []).map((pull): [string, OpenPull] => [pull.url, { ...pull, root: roots[i]! }])).toReversed());
      const failed = all.filter((one) => one.isError);
      return {
        pulls: [...byUrl.values()].toSorted((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
        loading: all.some((one) => one.isLoading),
        looking: all.some((one) => one.isFetching),
        // Missing or signed out is the same for every folder.
        github: all.map((one) => one.data?.github).find((state) => state === "missing" || state === "signedOut") ?? null,
        onGitHub: all.some((one) => one.data?.github === "ok" || one.isError),
        failed: failed.length ? { count: failed.length, reason: String(failed[0]!.error instanceof Error ? failed[0]!.error.message : failed[0]!.error) } : null,
        again: () => void all.forEach((one) => void one.refetch()),
      };
    },
  });
}

export const needsYou = (pull: PullListed) => pull.wantsYou || (pull.mine && pull.changes.length > 0);
/** The one thing to know about a pull request now (design/components/PullRow.html). */
export function standOf(pull: PullListed): { says: string; tone: "ok" | "warn" | "bad" | "neutral" } {
  if (pull.wantsYou) return { says: "Wants your review", tone: "warn" };
  if (pull.draft) return { says: "Draft", tone: "neutral" };
  if (pull.changes.length) return { says: `${pull.changes[0]} asked for changes`, tone: pull.mine ? "warn" : "neutral" };
  if (pull.checks === "bad") return { says: "Checks failed", tone: "bad" };
  if (pull.clashes) return { says: "Doesn't fit any more", tone: "bad" };
  if (pull.checks === "wait") return { says: "Checks running", tone: "neutral" };
  if (pull.canMerge) return { says: "Ready to merge", tone: "ok" };
  if (pull.asked.length) return { says: `Waiting for ${pull.asked[0]}${pull.asked.length > 1 ? ` and ${pull.asked.length - 1} more` : ""}`, tone: "neutral" };
  return { says: "Open", tone: "neutral" };
}
/** What waits for the person first, then their own. */
export const groupsOf = <T extends PullListed>(pulls: T[]) =>
  [
    { name: "Waiting for you", pulls: pulls.filter(needsYou) },
    { name: "Yours", pulls: pulls.filter((pull) => pull.mine && !needsYou(pull)) },
    { name: "Everyone else's", pulls: pulls.filter((pull) => !pull.mine && !needsYou(pull)) },
  ].filter((group) => group.pulls.length > 0);

/** All a pull request changes, or with `from` only what is new since that commit. */
export function usePullDiff(at: ChangesAt, pull: PullRequest, from: string | null = null) {
  return useQuery({ queryKey: ["pull", atKey(at), pull.number, "diff", pull.sha, from], queryFn: () => hostCall("pulls.diff", { at, number: pull.number, since: from ? { from, to: pull.sha } : null }), staleTime: Infinity });
}

/** A name for a branch, from what a thread is called. */
export const branchFrom = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").split("-").slice(0, 5).join("-");

/** Asks the host to do something here, and then reads it all again. */
export function useDo(at: ChangesAt) {
  const client = useQueryClient();
  return async <M extends Method>(method: M, params: Omit<Params<M>, "at">): Promise<Result<M>> => {
    try {
      return await hostCall(method, { at, ...params } as unknown as Params<M>);
    } finally {
      void client.invalidateQueries({ queryKey: ["changes"] });
      if (method === "git.newBranch") void client.invalidateQueries({ queryKey: ["branches"] });
      if (method.startsWith("pulls.") || method === "git.commit" || method === "git.push" || method === "git.finishUpdate" || method === "git.update") {
        void client.invalidateQueries({ queryKey: ["pull", atKey(at)] });
        void client.invalidateQueries({ queryKey: ["pulls"] });
      }
    }
  };
}

// ── What goes in the commit ──

type ChangeBlock = Extract<Block, { kind: "change" }>;
export const changesIn = (file: Pick<ChangedFile, "patch">) => blocksOf(file.patch).filter((b): b is ChangeBlock => b.kind === "change");
/** A change is known by what it says, so its tick stays when the lines around it move. */
export const changeId = (rows: Row[]) => rows.map((row) => `${row.was ?? ""}\0${row.now ?? ""}`).join("\n");

/** What the person ticked themselves. `true` and `false` are for all of a file, and a list has the changes that stay out. */
type Choice = boolean | string[];
export const useChoices = create<{ byPlace: Record<string, Record<string, Choice>> }>(() => ({ byPlace: {} }));
const choose = (at: ChangesAt, path: string, choice: Choice) =>
  useChoices.setState(({ byPlace }) => ({ byPlace: { ...byPlace, [atKey(at)]: { ...byPlace[atKey(at)], [path]: choice } } }));
/** Forgets what was ticked, of some files or all of them. */
export const forgetChoices = (at: ChangesAt, paths?: string[]) =>
  useChoices.setState(({ byPlace }) => ({ byPlace: { ...byPlace, [atKey(at)]: paths ? Object.fromEntries(Object.entries(byPlace[atKey(at)] ?? {}).filter(([path]) => !paths.includes(path))) : {} } }));

/** How much of a file goes in: all of it, none, or all but some changes. */
export type Taken = { on: boolean | "mixed"; out: Set<string> };
const ALL: Taken = { on: true, out: new Set() };
const NONE: Taken = { on: false, out: new Set() };

/** Files a thread didn't touch stay out until the person says so, when it did touch others. */
export function takenOf(files: ChangedFile[], choices: Record<string, Choice> = {}): Map<string, Taken> {
  const some = files.some((file) => file.byThread);
  return new Map(
    files.map((file) => {
      const choice = choices[file.path];
      if (Array.isArray(choice)) {
        const ids = changesIn(file).map((change) => changeId(change.rows));
        const out = new Set(ids.filter((id) => choice.includes(id)));
        return [file.path, !out.size ? ALL : out.size === new Set(ids).size ? NONE : { on: "mixed", out }];
      }
      return [file.path, (choice ?? (!some || file.byThread)) ? ALL : NONE];
    }),
  );
}

export function useTaken(at: ChangesAt, files: ChangedFile[]) {
  const choices = useChoices((s) => s.byPlace[atKey(at)]);
  return useMemo(() => takenOf(files, choices), [files, choices]);
}

export const takeFile = (at: ChangesAt, path: string, on: boolean) => choose(at, path, on);
export function takeChange(at: ChangesAt, file: ChangedFile, taken: Taken, rows: Row[], on: boolean) {
  const out = new Set(taken.on === false ? changesIn(file).map((change) => changeId(change.rows)) : taken.out);
  if (on) out.delete(changeId(rows));
  else out.add(changeId(rows));
  choose(at, file.path, [...out]);
}

export const picksOf = (files: ChangedFile[], taken: Map<string, Taken>): CommitPick[] =>
  files.flatMap((file): CommitPick[] => {
    const { on, out } = taken.get(file.path) ?? NONE;
    if (!on) return [];
    const whole = { path: file.path, from: file.from };
    return on === true ? [whole] : [{ ...whole, patch: file.patch, keep: changesIn(file).filter((change) => !out.has(changeId(change.rows))).map((change) => change.index) }];
  });

// ── What is left ──

export type Stop = "work" | "commits" | "pull";
/** Where to begin: at the first place on the way to main that has something to do. */
export function firstStop(data: Changes, pull: PullRequest | null): Stop {
  if (data.clashes || (data.files.length && pull?.state !== "merged")) return "work";
  if (pull) return "pull";
  return data.commits.length ? "commits" : "work";
}

/** What stands between a pull request and main. */
export const leftToDo = (pull: PullRequest, behind: number) =>
  pull.checks.filter((check) => check.is !== "ok").length + pull.reviews.filter((review) => review.is === "changes" || review.is === "waiting").length + (behind > 0 || pull.clashes ? 1 : 0) + (!pull.mine && !pull.reviews.some((review) => review.by === pull.me) ? 1 : 0);

// ── A review of someone else's, until it is sent ──

type Draft = { comments: ReviewComment[]; text: string; seen: string[]; /** The commit the comments are about. */ sha?: string };
const BLANK: Draft = { comments: [], text: "", seen: [] };
/** Kept when FlowADE closes, so half a review isn't lost. */
const useDrafts = create<{ byPull: Record<string, Draft> }>()(persist(() => ({ byPull: {} }), { name: "flowade.reviews", version: 1 }));
export function useDraft(url: string) {
  const draft = useDrafts((s) => s.byPull[url] ?? BLANK);
  const set = (patch: Partial<Draft>) => useDrafts.setState(({ byPull }) => ({ byPull: { ...byPull, [url]: { ...(byPull[url] ?? BLANK), ...patch } } }));
  const clear = () => useDrafts.setState(({ byPull }) => ({ byPull: Object.fromEntries(Object.entries(byPull).filter(([key]) => key !== url)) }));
  return { draft, set, clear };
}

// What can be done with a pull request, yours or someone else's (design/pull-requests/pages/Control.html and
// Approved.html). Only what the person's account may do is there, and nothing happens without their click.
import { lazy, Suspense, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CircleSlash, Copy, Download, EyeOff, GitBranch, GitPullRequest, MessageSquare, Pencil, RotateCcw, Tag, UserRound, X } from "lucide-react";
import { AgentIcon } from "@/components/agent-icon";
import { MoreButton, type MenuEntry } from "@/components/item-menu";
import { Menu, Picker } from "@/components/menu";
import { askConfirm, toast } from "@/components/overlays";
import { Button } from "@/components/ui";
import { hostCall } from "@/lib/host";
import { ago } from "@/lib/threads";
import type { ChangesAt, PullAct, PullRequest } from "@shared/protocol";
import type { Act, Run } from "./changes-panel";
import { Boxed } from "./parts";

const Prose = lazy(() => import("@/components/agents/prose"));
type Props = { at: ChangesAt; pull: PullRequest; act: Act; busy: string | null; run: Run };

export const useChoicesOf = (at: ChangesAt, enabled = true) =>
  useQuery({ queryKey: ["choices", at], queryFn: () => hostCall("pulls.choices", { at }), enabled, staleTime: 10 * 60_000, retry: false }).data ?? { people: [], labels: [], branches: [] };

export function PullMenu({ at, pull, act, run, onEdit, onLook, thread }: Props & { onEdit: () => void; onLook?: { label: string; run: () => void }; thread?: { label: string; run: () => void } }) {
  const { can, number } = pull;
  const choices = useChoicesOf(at, can.write || can.edit);
  const open = pull.state === "open" || pull.state === "draft";
  const failed = [...new Set(pull.checks.filter((check) => check.is === "bad" && check.run).map((check) => check.run!))];
  const asked = pull.reviews.filter((review) => review.is === "waiting").map((review) => review.by);
  const go = (failedTitle: string, work: PullAct) => () => void run("menu", failedTitle, () => doIt(act, work, number));
  const some = (items: MenuEntry[]) => (items.length ? items : [{ label: "None", icon: CircleSlash, disabled: true }]);
  const entries = (): MenuEntry[] => [
    ...(open ? [
      can.update && { label: `Update from ${pull.base}`, icon: Download, onSelect: go("The branch wasn't updated", { kind: "update", sha: pull.sha }) },
      can.write && failed.length > 0 && { label: "Run the failed checks again", icon: RotateCcw, onSelect: () => void run("menu", "They weren't run again", async () => { for (const one of failed) await act("pulls.rerun", { run: one }); toast("Running them again"); }) },
      "-" as const,
      can.write && { label: "Ask someone to review", icon: UserRound, items: some(choices.people.filter((who) => who !== pull.by).map((who) => ({ key: who, label: who, icon: UserRound, checked: asked.includes(who), disabled: asked.includes(who), onSelect: () => void run("menu", "Nobody was asked", () => act("pulls.ask", { number, people: [who] })).then((done) => done && toast(`Asked ${who} to review it`)) }))) },
      can.write && { label: "Labels", icon: Tag, items: some(choices.labels.map((name) => ({ key: name, label: name, icon: Tag, checked: pull.labels.includes(name), onSelect: go("The label wasn't changed", { kind: "label", name, on: !pull.labels.includes(name) }) }))) },
      can.edit && { label: "Change its title and text", icon: Pencil, onSelect: onEdit },
      can.edit && { label: "Merge into another branch", icon: GitBranch, items: some(choices.branches.filter((name) => name !== pull.head).map((name) => ({ key: name, label: name, icon: GitBranch, checked: name === pull.base, onSelect: () => name !== pull.base && void run("menu", "It still goes to the same branch", () => doIt(act, { kind: "base", name }, number)).then((done) => done && toast(`It goes into ${name} now`)) }))) },
      can.edit && pull.state === "open" && { label: "Turn into a draft", icon: EyeOff, onSelect: go("It isn't a draft", { kind: "draft" }) },
    ] : []),
    "-",
    thread && { label: thread.label, icon: MessageSquare, onSelect: thread.run },
    open && onLook && { label: onLook.label, icon: AgentIcon, onSelect: onLook.run },
    { label: "Copy link", icon: Copy, onSelect: () => void navigator.clipboard.writeText(pull.url).then(() => toast("Copied the link")) },
    "-",
    open && can.close && {
      label: "Close without merging…",
      icon: X,
      danger: true,
      onSelect: () => askConfirm({ title: `Close pull request ${number}?`, detail: `“${pull.title}” doesn't go into ${pull.base}. The branch stays, and it can be opened again.`, confirmLabel: "Close it", run: async () => void (await run("menu", "It wasn't closed", () => doIt(act, { kind: "close" }, number))) }),
    },
    pull.state === "closed" && can.reopen && { label: "Open it again", icon: GitPullRequest, onSelect: go("It wasn't opened", { kind: "reopen" }) },
  ];
  return <MoreButton entries={entries} className="size-[26px] rounded-control" />;
}

export const doIt = (act: Act, what: PullAct, number: number) => act("pulls.act", { number, act: what });

const WAYS = { squash: "Squash into one commit", merge: "Keep every commit", rebase: "Put the commits on top" };
/** The last step: merge it now, or as soon as it is ready. */
export function MergeButtons({ pull, act, busy, run, note = "" }: Omit<Props, "at"> & { note?: string }) {
  const [way, setWay] = useState<keyof typeof WAYS | null>(null);
  const how = way && pull.ways.includes(way) ? way : (pull.ways[0] ?? "squash");
  const { number, base, sha } = pull;
  if (pull.state === "draft") return pull.can.edit ? <Button variant="primary" disabled={Boolean(busy)} onClick={() => void run("ready", "It is still a draft", () => act("pulls.ready", { number }))}>Ready for review</Button> : null;
  if (pull.state !== "open" || !pull.can.write) return null;
  if (pull.auto) return <Button disabled={Boolean(busy)} onClick={() => void run("merge", "It still merges by itself", () => doIt(act, { kind: "stopAuto" }, number))}>Don't merge by itself</Button>;
  const later = !pull.canMerge && pull.can.auto;
  const merge = () =>
    askConfirm({
      title: later ? `Merge pull request ${number} when it's ready?` : `Merge pull request ${number}?`,
      detail: `“${pull.title}” goes into ${base}, for everyone who uses it${later ? ", as soon as its checks and reviews are done. You can stop it until then" : ""}.${note}`,
      confirmLabel: later ? "Merge when it's ready" : `Merge into ${base}`,
      safe: true,
      run: async () => void (await run("merge", "It wasn't merged", () => (later ? doIt(act, { kind: "auto", way: how, sha }, number) : act("pulls.merge", { number, sha, way: how })))),
    });
  return (
    <>
      {pull.ways.length > 1 && (
        <Menu
          align="right"
          placement="above"
          width={230}
          entries={pull.ways.map((one) => ({ key: one, label: WAYS[one], checked: one === how, onSelect: () => setWay(one) }))}
          trigger={({ toggle }) => <Picker onClick={toggle} title="How the commits go in">{WAYS[how]}</Picker>}
        />
      )}
      <Button variant="primary" disabled={Boolean(busy) || !(pull.canMerge || later)} title={pull.canMerge || later ? undefined : "GitHub doesn't let it be merged yet"} onClick={merge}>{busy === "merge" ? "Merging…" : later ? "Merge when it's ready" : `Merge into ${base}`}</Button>
    </>
  );
}

/** What people said about all of it. */
export const Said = ({ pull }: { pull: PullRequest }) =>
  pull.said.length > 0 && (
    <Boxed name="Said about it">
      {pull.said.map((one) => (
        <div key={one.id} className="px-3.5 py-2.5">
          <span className="font-semibold">{one.by === pull.me ? "You" : one.by}</span> <time className="ml-1 text-[0.94em] text-ink-3">{ago(one.at)}</time>
          <div className="thread-prose leading-[1.5] select-text"><Suspense fallback={one.text}><Prose text={one.text} /></Suspense></div>
        </div>
      ))}
    </Boxed>
  );

export const Labels = ({ pull }: { pull: PullRequest }) => pull.labels.map((name) => <span key={name} className="flex shrink-0 items-center gap-1 rounded-xs bg-fill px-1.5 text-[0.92em]">{name}</span>);

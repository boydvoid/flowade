// Every open pull request of every project, with what waits for you first (design/pull-requests).
import { useMemo, useState, type ReactNode } from "react";
import { FileCode, GitBranch, MessageSquare, RotateCw, Search, TriangleAlert } from "lucide-react";
import { MoreButton } from "@/components/item-menu";
import { ProjectTile, projectName, useInOrder } from "@/components/project-pick";
import { Badge, Button } from "@/components/ui";
import { groupsOf, needsYou, standOf, useOpenPulls, type OpenPull } from "@/lib/changes";
import { usePanels, type PanelContent } from "@/lib/panels";
import { ago } from "@/lib/threads";
import { Banner, IconButton, Nothing, Segments } from "./parts";
import { GitHubMissing } from "./pull";

type Content = Extract<PanelContent, { kind: "changes" }>;

/** The projects' folders, and the open pull requests in them. */
export function useEveryPull() {
  const every = useInOrder();
  const only = usePanels((s) => s.project);
  const projects = useMemo(() => every.filter((p) => !only || p.id === only), [every, only]);
  const folders = useMemo(() => projects.flatMap((project) => project.folders.map((root) => ({ project, root }))), [projects]);
  const roots = useMemo(() => folders.map((one) => one.root), [folders]);
  return { folders, ...useOpenPulls(roots) };
}

/** What the changes show: a thread's or a folder's own, or every open pull request (design/components/PullPlaces.html). */
export function PullPlaces({ content, children }: { content: Content; children?: ReactNode }) {
  const { folders, pulls } = useEveryPull();
  const open = usePanels((s) => s.open);
  const waiting = pulls.filter(needsYou).length;
  const root = content.root ?? null;
  const here = root ? folders.find((one) => one.root === root) : null;
  const go = (more: Partial<Content>) => open({ kind: "changes", threadId: content.threadId, root, file: null, ...more });
  return (
    <div className="@container flex min-h-[46px] shrink-0 items-center gap-1.5 border-b border-line px-3 py-[7px]">
      <Segments
        label="What to show"
        value={content.all ? "all" : "own"}
        onChange={(place) => go({ all: place === "all" })}
        options={[
          ["own", here ? projectName(here.project) : "This thread"],
          ["all", <span key="all" className="flex items-center gap-1.5"><span><span className="@max-[330px]:hidden">Open pull</span><span className="hidden @max-[330px]:inline">Pull</span> requests</span>{waiting > 0 && <small title={`${waiting} waiting for you`} className="text-[1em] font-semibold text-warn">{waiting}</small>}</span>],
        ]}
      />
      <span className="flex min-w-0 flex-1 items-center justify-end gap-1">
        {children}
        {!content.all && (
          <MoreButton
            className="size-[26px] rounded-control"
            entries={() => [
              { label: "The thread in the chat", icon: GitBranch, checked: !root, onSelect: () => go({ threadId: null, root: null }) },
              "-",
              ...folders.map(({ project, root: folder }) => ({ key: folder, label: project.folders.length > 1 ? `${projectName(project)}, ${folder.split("/").at(-1)}` : projectName(project), icon: FileCode, checked: root === folder, onSelect: () => go({ threadId: null, root: folder }) })),
            ]}
          />
        )}
      </span>
    </div>
  );
}

export function AllPulls({ content }: { content: Content }) {
  const { folders, pulls, loading, looking, github, onGitHub, failed, again } = useEveryPull();
  const open = usePanels((s) => s.open);
  const [text, setText] = useState("");
  const projectOf = (root: string) => folders.find((one) => one.root === root)?.project;
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const found = pulls.filter((pull) => {
    const project = projectOf(pull.root);
    const all = `${pull.title} #${pull.number} ${pull.by} ${pull.head} ${project ? projectName(project) : ""}`.toLowerCase();
    return words.every((word) => all.includes(word));
  });
  return (
    <div className="@container flex min-h-0 min-w-0 flex-1 flex-col">
      <PullPlaces content={content}>
        <label className="flex h-[26px] w-[230px] min-w-0 shrink items-center gap-1.5 rounded-control border border-line-control bg-lifted px-2 focus-within:border-accent focus-within:ring-1 focus-within:ring-accent">
          <Search size={13} strokeWidth={1.75} className="shrink-0 text-ink-3" />
          <input value={text} onChange={(event) => setText(event.target.value)} onKeyDown={(event) => event.key === "Escape" && text && (event.stopPropagation(), setText(""))} aria-label="Find a pull request" placeholder="Name, person or project" className="w-full min-w-0 bg-transparent outline-none placeholder:text-ink-3" />
        </label>
        <IconButton icon={RotateCw} title="Look again" onClick={again} className={looking ? "[&>svg]:animate-spin motion-reduce:[&>svg]:animate-none" : ""} />
      </PullPlaces>
      {github ? (
        <div className="flex-1 bg-lifted"><GitHubMissing github={github} /></div>
      ) : (
        <>
          {failed && (
            <div className="shrink-0 px-[18px] pt-3.5">
              <Banner tone="bad" icon={TriangleAlert} title={failed.count === 1 ? "1 folder couldn't be read" : `${failed.count} folders couldn't be read`} detail={`${failed.reason}\n${pulls.length ? "What shows here may be from before." : ""}`.trim()}><Button onClick={again}>Try again</Button></Banner>
            </div>
          )}
          {found.length ? (
            <div className="min-h-0 flex-1 overflow-y-auto bg-surface px-[18px] pt-1.5 pb-5 @max-[520px]:px-3">
              {groupsOf(found).map((group) => (
                <section key={group.name} aria-label={group.name}>
                  <h3 className="m-0 px-0.5 pt-3.5 pb-[7px] text-[0.92em] font-medium text-ink-2">{group.name}</h3>
                  <div className="overflow-hidden rounded-card border border-line bg-lifted *:border-t *:border-line *:first:border-t-0">
                    {group.pulls.map((pull) => (
                      <PullRow key={pull.url} pull={pull} tile={<ProjectTile project={projectOf(pull.root)} size={22} />} onOpen={() => open({ kind: "changes", threadId: null, root: pull.root, file: null, pull: pull.number })} />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          ) : loading ? (
            <div className="flex-1 bg-surface" />
          ) : text ? (
            <Nothing title="No pull request like that" detail="It looks at names, people, branches and projects."><Button onClick={() => setText("")}>Show all</Button></Nothing>
          ) : !failed ? (
            <Nothing title="No open pull requests" detail={onGitHub ? "Those of all your projects show here." : "None of your projects are on GitHub. Other hosts aren't here yet."} />
          ) : null}
        </>
      )}
    </div>
  );
}

function PullRow({ pull, tile, onOpen }: { pull: OpenPull; tile: ReactNode; onOpen: () => void }) {
  const { says, tone } = standOf(pull);
  return (
    <button type="button" onClick={onOpen} title={pull.title} className="grid min-h-[50px] w-full grid-cols-[auto_minmax(0,1fr)_auto_34px_30px] items-center gap-3 px-3.5 py-1.5 text-left outline-none hover:bg-fill focus-visible:bg-fill @max-[520px]:grid-cols-[auto_minmax(0,1fr)_auto]">
      {tile}
      <span className="min-w-0">
        <b className={`block truncate ${needsYou(pull) ? "font-semibold" : "font-medium"}`}>{pull.title}<small className="ml-1.5 text-[1em] font-normal text-ink-2">#{pull.number}</small></b>
        <span className="block truncate text-[0.94em] text-ink-2">{pull.mine ? "You" : pull.by}, {pull.head}</span>
      </span>
      <Badge tone={tone}>{says}</Badge>
      <span title={pull.talks ? "Comments to settle" : undefined} className={`flex items-center gap-1 text-ink-2 tabular-nums @max-[520px]:hidden ${pull.talks ? "" : "invisible"}`}><MessageSquare size={13} strokeWidth={1.75} />{pull.talks}</span>
      <time className="text-right text-[0.94em] text-ink-2 @max-[520px]:hidden">{ago(pull.updatedAt)}</time>
    </button>
  );
}

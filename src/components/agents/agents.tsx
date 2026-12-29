// The Agents section: the thread list, the open thread (or a new one), and its
// details, as in design/screens/agents-thread.elyx and agents-new-thread.elyx.
import { SentChips } from "@/components/agents/sent-chips";
import { takeSent } from "@/lib/sent";
import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { ContextMeter } from "./context-meter";
import {
  ChevronRight,
  Download,
  File,
  FileText,
  GitBranch,
  GitCompareArrows,
  Link,
  Lock,
  MoreHorizontal,
  PanelRight,
  Trash2,
  X,
} from "lucide-react";
import type { BranchChoice, Effort, Mode, Project, Provider, Thread } from "@shared/protocol";
import { useQuery } from "@tanstack/react-query";
import { ThreadPicker } from "@/components/agents/thread-picker";
import { Menu, type MenuEntry } from "@/components/menu";
import { hostCall } from "@/lib/host";
import { Badge, Button, ConfirmSheet, EmptyState } from "@/components/ui";
import { hasConnectedProvider, useProviders } from "@/lib/providers";
import { useApp } from "@/lib/store";
import {
  ago,
  changedFiles,
  continuedUnseen,
  projectColor,
  useCreateThread,
  useDeleteThread,
  useMarkSeen,
  useProjects,
  useThread,
  useThreadActions,
  useThreads,
} from "@/lib/threads";
import {
  BranchPicker,
  Composer,
  ModePicker,
  EffortPicker,
  ProviderModelPicker,
  modelName,
  shortName,
  useRunnableProviders,
} from "./composer";
import { STATUS_LABELS, StatusMark, Counts } from "./parts";
import { ProjectContext, usePanelKey, usePanels, useOpenIds, useProjectId } from "@/lib/panels";
import { askProject, ProjectPick, projectName, TileOf } from "@/components/project-pick";
import { ThreadFolder, Transcript } from "./transcript";
import { ElsewhereTag, ForkNotice } from "./continued";
import { ItemMenu } from "@/components/item-menu";
import { useThreadMenu } from "@/components/menus";

const SignInSheet = lazy(() =>
  import("@/components/settings/sign-in-sheet").then((m) => ({ default: m.SignInSheet })),
);

/** First run: with nothing connected there is nothing to start a thread with. */
export function ConnectProvider() {
  const openSettings = useApp((s) => s.openSettings);
  return (
    <div className="flex flex-1 items-center justify-center px-6">
      <EmptyState
        icon={Link}
        headline="Connect a provider"
        detail="FlowADE works through the agent CLIs on this device, signed in to your own subscriptions. None are connected yet."
        action={
          <Button variant="primary" onClick={() => openSettings("providers")}>
            Open Connect
          </Button>
        }
      />
    </div>
  );
}

/** A thread has no tab to close it by, so its header has this when there is something beside it. */
function CloseThread() {
  const key = usePanelKey();
  const beside = usePanels((s) => s.panes.length > 1);
  const close = usePanels((s) => s.close);
  if (!key || !beside) return null;
  return (
    <button
      type="button"
      title="Close (⌘W)"
      onClick={() => close(key)}
      className="flex size-6 shrink-0 items-center justify-center rounded-xs text-ink-3 hover:bg-fill hover:text-ink-2"
    >
      <X size={14} strokeWidth={1.75} />
    </button>
  );
}

// ── Thread list ──

/** Imported and not continued here yet: it sits under Imported until it is. */
const untouchedImport = (t: Thread) => Boolean(t.importedAt && t.updatedAt <= t.importedAt);

export function ThreadList() {
  const threadMenu = useThreadMenu();
  const threads = useThreads();
  const { openThread, openImport } = useApp();
  const openIds = useOpenIds("thread");
  const { list: providers } = useRunnableProviders();
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(timer);
  }, []);

  const visible = threads.data ?? [];
  const ended = (t: Thread) => t.status === "done" || t.status === "idle";
  const current = visible.filter((t) => !t.finishedAt);
  const groups: { label: string; threads: Thread[] }[] = [
    { label: "Needs you", threads: current.filter((t) => t.status === "needsYou") },
    { label: "Running", threads: current.filter((t) => t.status === "running") },
    { label: "Done", threads: current.filter((t) => ended(t) && !untouchedImport(t)) },
    { label: "Imported", threads: current.filter((t) => ended(t) && untouchedImport(t)) },
    { label: "Finished", threads: visible.filter((t) => t.finishedAt) },
  ];
  return (
    <section className="flex min-w-0 flex-1 flex-col">
      <header data-drag-region className="flex h-[44px] shrink-0 items-center gap-2 border-b border-line pr-2 pl-4">
        <span className="flex-1 font-semibold">Agents</span>
        <button
          type="button"
          title="Import threads"
          onClick={openImport}
          className="flex size-6 items-center justify-center rounded-xs text-ink-3 hover:bg-fill hover:text-ink-2"
        >
          <Download size={13} strokeWidth={1.75} />
        </button>
        <CloseThread />
      </header>
      <div className="flex flex-1 flex-col overflow-y-auto px-2 pb-3">
        {visible.length === 0 && (
          <p className="m-0 px-2 py-6 text-center text-[12.5px] leading-[1.5] text-ink-3">
            {threads.isLoading ? (
              "Loading threads…"
            ) : (
              <>
                No threads yet. Start one with New thread, or{" "}
                <button type="button" onClick={openImport} className="text-accent hover:underline">
                  import your Claude Code and Codex sessions
                </button>
                .
              </>
            )}
          </p>
        )}
        {groups
          .filter((group) => group.threads.length > 0)
          .map((group) => (
            <div key={group.label} className="flex flex-col pt-3">
              <div className="flex h-6 items-center gap-1.5 px-2 text-[11px] font-medium">
                <span className="text-ink-2">{group.label}</span>
                <span className="text-ink-3">{group.threads.length}</span>
              </div>
              {group.threads.map((thread) => (
                <ItemMenu key={thread.id} entries={() => threadMenu(thread, { rename: false })}>
                <button
                  type="button"
                  onClick={(event) => openThread(thread.id, { mode: event.metaKey ? "split" : "beside" })}
                  className={`flex h-[34px] items-center gap-2.5 rounded-control px-2 text-left ${
                    openIds.includes(thread.id) ? "bg-fill-strong" : "hover:bg-fill data-[state=open]:bg-fill"
                  }`}
                >
                  <StatusMark status={thread.status} />
                  <span className="min-w-0 flex-1 truncate text-ink">{thread.title}</span>
                  <TileOf id={thread.projectId} size={14} />
                  {continuedUnseen(thread) ? (
                    <ElsewhereTag providerId={thread.providerId} />
                  ) : (
                    <span className="shrink-0 text-[11.5px] text-ink-3">
                      {shortName(providers.find((p) => p.id === thread.providerId), thread.providerId)}
                    </span>
                  )}
                  <span className="w-7 shrink-0 text-right text-[11.5px] text-ink-3">{ago(thread.updatedAt)}</span>
                </button>
                </ItemMenu>
              ))}
            </div>
          ))}
      </div>
    </section>
  );
}

// ── Header ──

function Breadcrumb({ project, title, projectMenu }: { project: Project | undefined; title: ReactNode; projectMenu?: MenuEntry[] }) {
  const crumb = (
    <span className="flex items-center gap-2 text-ink-2">
      <span className="size-2 rounded-[2px]" style={{ background: projectColor(project?.color) }} />
      {project?.name ?? "Choose a project"}
    </span>
  );
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2">
      {projectMenu ? (
        <Menu
          entries={projectMenu}
          width={240}
          trigger={({ toggle }) => (
            <button type="button" onClick={toggle} className="flex h-6 items-center rounded-xs px-1 hover:bg-fill">
              {crumb}
            </button>
          )}
        />
      ) : (
        crumb
      )}
      <ChevronRight size={13} strokeWidth={1.75} className="shrink-0 text-ink-3" />
      {typeof title === "string" ? <span className="min-w-0 truncate font-medium text-ink">{title}</span> : title}
    </div>
  );
}

// ── New thread ──

export function usePreferredProvider() {
  const { usable } = useRunnableProviders();
  return usable.find((p) => p.state === "connected") ?? usable[0] ?? null;
}

export function defaultModel(models: { id: string; isDefault: boolean }[] | undefined) {
  const found = models?.find((m) => m.isDefault);
  // Claude's "default" is an alias the CLI resolves itself.
  return found && found.id !== "default" ? found.id : null;
}

export function NewThread() {
  const providers = useProviders();
  if (providers.isSuccess && !hasConnectedProvider(providers.data)) return <ConnectProvider />;
  return <NewThreadForm />;
}

function NewThreadForm() {
  const projects = useProjects();
  const { openThread } = useApp();
  const setProject = usePanels((s) => s.setProject);
  const projectId = useProjectId();
  const panelKey = usePanelKey();
  const openPanel = usePanels((s) => s.open);
  const create = useCreateThread();
  const preferred = usePreferredProvider();
  const { modelsFor } = useRunnableProviders();
  const [choice, setChoice] = useState<{ providerId: string | null; model: string | null }>({ providerId: null, model: null });
  const [mode, setMode] = useState<Mode>("canEdit");
  const [effort, setEffort] = useState<Effort | null>(null);
  const [branch, setBranch] = useState<BranchChoice>({ kind: "current" });
  const [error, setError] = useState<string | null>(null);

  const project = projects.data?.find((p) => p.id === projectId);
  const providerId = choice.providerId ?? preferred?.id ?? null;
  useEffect(() => setBranch({ kind: "current" }), [project?.id]);

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <header data-drag-region className="flex h-[44px] shrink-0 items-center border-b border-line pr-2 pl-4">
        <Breadcrumb
          project={project}
          title={
            <ThreadPicker
              current={null}
              onPick={(t) => openPanel({ kind: "thread", id: t.id }, { mode: "here", from: panelKey })}
            />
          }
        />
        <span className="flex-1" />
        <CloseThread />
      </header>
      <div className="flex flex-1 justify-center overflow-y-auto px-8">
        <div className="flex w-full max-w-[600px] flex-col gap-5 pt-[min(120px,14vh)]">
              <div className="flex flex-col gap-1">
                <h1 className="m-0 text-[22px] font-semibold tracking-[-0.015em] text-ink">What should I do?</h1>
                <p className="m-0 text-ink-2">{project ? `I'll work in ${projectName(project)}. You can choose another project below.` : "Choose the project I should work in, or add one."}</p>
              </div>
              <Composer
                autoFocus
                keep="new"
                drafts={false}
                top={
                  <>
                  <span className="flex min-w-0 items-center gap-0.5">
                    <ProjectPick placement="below" projectId={project?.id ?? null} onPick={setProject} />
                    <BranchPicker placement="below" folder={project?.folders[0] ?? null} choice={branch} onChange={setBranch} />
                  </span>
                  <SentChips chat="new" />
                  </>
                }
                placeholder="Ask for a change, or describe a task"
                busy={create.isPending}
                disabled={!providerId}
                onSubmit={async (prompt, images) => {
                  setError(null);
                  if (!project) {
                    askProject();
                    throw new Error("No project was chosen");
                  }
                  const sent = takeSent("new", undefined);
                  try {
                    const thread = await create.mutateAsync({
                      projectId: project.id,
                      prompt,
                      images,
                      providerId: providerId!,
                      // Send the model the picker shows. Left empty, a CLI falls back to its own
                      // config default, which may not be one the plan includes.
                      model: choice.model ?? defaultModel(modelsFor(providerId!)),
                      effort,
                      mode,
                      branch,
                      context: sent.context,
                      about: sent.about,
                    });
                    openThread(thread.id, { mode: "here" });
                  } catch (failure) {
                    sent.back();
                    setError(String(failure instanceof Error ? failure.message : failure));
                    throw failure;
                  }
                }}
                pickers={
                  <>
                    <ProviderModelPicker
                      placement="below"
                      providerId={providerId}
                      model={choice.model}
                      onChange={(id, model) => setChoice({ providerId: id, model })}
                    />
                    <ModePicker placement="below" mode={mode} onChange={setMode} />
                  </>
                }
                beforeSend={
                  <EffortPicker
                    placement="below"
                    providerId={providerId}
                    model={choice.model}
                    effort={effort}
                    onChange={setEffort}
                  />
                }
              />
              {create.isPending && <p className="m-0 text-[12.5px] text-ink-3">Starting the thread…</p>}
              {error && <p className="m-0 text-[12.5px] text-bad select-text">{error}</p>}
        </div>
      </div>
    </div>
  );
}

// ── Thread view ──

/**
 * One thread. In a panel it has its own header; in the chat column (`bare`) the column
 * draws the header, and `context` says what the person is looking at.
 */
export function ThreadView({
  id,
  bare = false,
  context,
  onDeleted,
  composerTop,
  aboveComposer,
  drafts,
}: {
  composerTop?: ReactNode;
  /** Whether its message box takes the messages that buttons elsewhere start. */
  drafts?: boolean;
  /** Something that needs the person, over the message box. */
  aboveComposer?: ReactNode;
  id: string;
  bare?: boolean;
  context?: () => string | undefined;
  onDeleted?: () => void;
}) {
  const data = useThread(id);
  const projects = useProjects();
  const { list: providers, usable, modelsFor } = useRunnableProviders();
  const { send, respond, answer, stop, update } = useThreadActions(id);
  const panelKey = usePanelKey();
  const openPanel = usePanels((s) => s.open);
  const closePanel = usePanels((s) => s.close);
  const [details, setDetails] = useState(false);
  const openChanges = (file: string | null = null) =>
    openPanel({ kind: "changes", threadId: id, file }, { from: panelKey });
  const remove = useDeleteThread();
  const [deleting, setDeleting] = useState(false);
  const [signIn, setSignIn] = useState<Provider | null>(null);
  const [modelMenu, setModelMenu] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);

  const items = data.data?.items ?? [];
  useMarkSeen(data.data?.thread);
  useEffect(() => {
    const el = scroller.current;
    if (el && pinned.current) el.scrollTop = el.scrollHeight;
  }, [items]);
  // It stays at the end when its panel changes size, as when the terminal opens under it.
  const loaded = Boolean(data.data);
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const watch = new ResizeObserver(() => {
      if (pinned.current) el.scrollTop = el.scrollHeight;
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, [loaded]);

  if (!data.data) {
    return (
      <div className="flex flex-1 items-center justify-center text-ink-3">
        {data.isError ? "This thread couldn't be opened." : "Loading…"}
      </div>
    );
  }

  const { thread } = data.data;
  const project = projects.data?.find((p) => p.id === thread.projectId);
  const provider = providers.find((p) => p.id === thread.providerId);
  const name = shortName(provider, thread.providerId);
  const pending = items.findLast((item) => item.type === "approval" && item.decision === null);
  const asking = items.some((item) => item.type === "question" && item.state === "waiting");
  const run = (promise: Promise<unknown>) =>
    promise.catch((failure) => setError(String(failure instanceof Error ? failure.message : failure)));

  const switchEntries: MenuEntry[] = usable
    .filter((p) => p.id !== thread.providerId)
    .map((p) => ({ key: p.id, label: p.name, onSelect: () => void run(update.mutateAsync({ providerId: p.id })) }));

  return (
    <ProjectContext.Provider value={thread.projectId}>
    <div data-thread className="flex min-h-0 min-w-0 flex-1">
      <div className="flex min-w-0 flex-1 flex-col">
        {!bare && (
        <header data-drag-region className="flex h-[44px] shrink-0 items-center gap-2 border-b border-line pr-2 pl-4">
          <Breadcrumb
            project={project}
            title={
              <ThreadPicker
                current={thread}
                onPick={(t) => openPanel({ kind: "thread", id: t.id }, { mode: "here", from: panelKey })}
                onNew={() => openPanel({ kind: "thread", id: null }, { mode: "here", from: panelKey })}
              />
            }
          />
          {thread.status === "done" && <Badge tone="ok">Done</Badge>}
          <button
            type="button"
            title="Changes"
            onClick={() => openChanges()}
            className="flex size-6 items-center justify-center rounded-xs text-ink-3 hover:bg-fill"
          >
            <GitCompareArrows size={15} strokeWidth={1.75} />
          </button>
          <button
            type="button"
            title={details ? "Hide details" : "Show details"}
            onClick={() => setDetails(!details)}
            className={`flex size-6 items-center justify-center rounded-xs hover:bg-fill ${details ? "bg-fill-strong text-ink" : "text-ink-3"}`}
          >
            <PanelRight size={15} strokeWidth={1.75} />
          </button>
          <Menu
            align="right"
            width={200}
            entries={[{ key: "delete", label: "Delete thread…", icon: Trash2, onSelect: () => setDeleting(true) }]}
            trigger={({ toggle }) => (
              <button
                type="button"
                title="More"
                onClick={toggle}
                className="flex size-6 items-center justify-center rounded-xs text-ink-3 hover:bg-fill"
              >
                <MoreHorizontal size={15} strokeWidth={1.75} />
              </button>
            )}
          />
          <CloseThread />
        </header>
        )}
        {deleting && (
          <ConfirmSheet
            title={`Delete “${thread.title}”?`}
            detail={
              thread.importedAt
                ? `The thread and its transcript are deleted. The original ${name} session stays, and Import offers it again.`
                : `The thread and its transcript are deleted.${thread.worktree ? " Its worktree folder and branch stay on disk." : ""}`
            }
            confirmLabel="Delete thread"
            onConfirm={async () => {
              await remove.mutateAsync(thread.id);
              if (onDeleted) onDeleted();
              else if (panelKey) closePanel(panelKey);
            }}
            onClose={() => setDeleting(false)}
          />
        )}
        <div
          ref={scroller}
          data-said
          onScroll={(event) => {
            const el = event.currentTarget;
            pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
          }}
          className={`flex flex-1 items-start justify-center overflow-y-auto ${bare ? "px-4" : "px-6"}`}
        >
          <div className={`w-full max-w-[640px] ${bare ? "pt-4 pb-8" : "pt-6 pb-10"}`}>
            <ThreadFolder.Provider value={thread.cwd}>
            <Transcript
              threadId={thread.id}
              items={items}
              providerName={name}
              running={thread.status === "running"}
              onRespond={(approvalId, decision) => void run(respond.mutateAsync({ approvalId, decision }))}
              onAnswer={(itemId, answers) => {
                setError(null);
                return answer.mutateAsync({ itemId, answers }).catch((failure) => {
                  setError(String(failure instanceof Error ? failure.message : failure));
                  throw failure;
                });
              }}
              notice={{
                signIn: () => provider && setSignIn(provider),
                chooseModel: () => setModelMenu(true),
                restart: () => void run(send.mutateAsync("Continue from where you left off.")),
                switchProvider: switchEntries.length ? (
                  <Menu
                    align="right"
                    width={220}
                    entries={[{ kind: "header", label: "Hand this thread to" }, ...switchEntries]}
                    trigger={({ toggle }) => <Button onClick={toggle}>Switch provider</Button>}
                  />
                ) : null,
              }}
            />
            </ThreadFolder.Provider>
            {thread.origin && (
              <div className="mt-3">
                <ForkNotice thread={thread} projectName={project?.name} />
              </div>
            )}
          </div>
        </div>
        {/* The transcript fades out above the composer, which keeps clear of the split's bottom edge. */}
        <div
          data-write
          className={`relative flex justify-center pt-1 ${bare ? "px-3 pb-5" : "px-6 pb-6"} before:pointer-events-none before:absolute ${bare ? "before:inset-x-3" : "before:inset-x-0"} before:-top-8 before:h-8 before:bg-gradient-to-t before:from-surface before:to-transparent`}
        >
          <div className="flex w-full max-w-[640px] flex-col gap-1.5">
            {aboveComposer}
            {error && (
              <p className="m-0 text-[12.5px] text-bad select-text">
                {error}{" "}
                <button type="button" className="text-ink-3 underline" onClick={() => setError(null)}>
                  Dismiss
                </button>
              </p>
            )}
            <Composer
              threadId={thread.id}
              keep={thread.id}
              top={
                <>
                  <span className="flex min-w-0 items-center gap-0.5">
                    <ProjectPick fixed projectId={thread.projectId} />
                    {thread.branch && (
                      <span title={thread.worktree ? `Worktree on ${thread.branch}` : thread.branch} className="flex min-w-0 items-center gap-1 px-1.5 font-mono text-[11.5px] text-ink-3">
                        <GitBranch size={12} strokeWidth={1.75} className="shrink-0" />
                        <span className="max-w-[200px] min-w-0 truncate">{thread.branch}</span>
                      </span>
                    )}
                  </span>
                  {composerTop}
                  <SentChips chat={thread.id} />
                </>
              }
              drafts={drafts ?? Boolean(composerTop)}
              placeholder={pending ? "Reply, or press Return to allow" : asking ? "Answer in your own words" : "Reply, or ask for something else"}
              running={thread.status === "running"}
              onStop={() => void run(stop.mutateAsync())}
              onEmptySubmit={() => pending && void run(respond.mutateAsync({ approvalId: pending.id, decision: "allowOnce" }))}
              onSubmit={(text, images) => {
                setError(null);
                pinned.current = true;
                const sent = takeSent(thread.id, context?.());
                return send.mutateAsync({ text, context: sent.context, images, about: sent.about }).catch((failure) => {
                  sent.back();
                  setError(String(failure instanceof Error ? failure.message : failure));
                  throw failure;
                });
              }}
              pickers={
                <>
                  <ProviderModelPicker
                    placement="above"
                    providerId={thread.providerId}
                    model={thread.model}
                    open={modelMenu}
                    onOpenChange={setModelMenu}
                    onChange={(providerId, model) =>
                      void run(
                        update.mutateAsync(providerId === thread.providerId ? { model } : { providerId, model }),
                      )
                    }
                  />
                  <ModePicker placement="above" mode={thread.mode} onChange={(mode) => void run(update.mutateAsync({ mode }))} />
                </>
              }
              beforeSend={
                <>
                  <ContextMeter thread={thread} compacting={items.some((item) => item.type === "notice" && item.kind === "compacting")} />
                  <EffortPicker
                    placement="above"
                    providerId={thread.providerId}
                    model={thread.model}
                    effort={thread.effort}
                    onChange={(effort) => void run(update.mutateAsync({ effort }))}
                  />
                </>
              }
            />
          </div>
        </div>
      </div>
      {details && !bare && (
        <Details
          openChanges={openChanges}
          thread={thread}
          project={project}
          providerLabel={`${name} · ${modelName(modelsFor(thread.providerId), thread.model) || "Default"}`}
          files={changedFiles(items)}
        />
      )}
      {signIn && (
        <Suspense fallback={null}>
          <SignInSheet provider={signIn} onClose={() => setSignIn(null)} />
        </Suspense>
      )}
    </div>
    </ProjectContext.Provider>
  );
}

// ── Details ──

function Details({
  thread,
  project,
  providerLabel,
  files,
  openChanges,
}: {
  openChanges: (file: string) => void;
  thread: Thread;
  project: Project | undefined;
  providerLabel: string;
  files: { path: string; added: number; removed: number }[];
}) {
  const openNote = useApp((s) => s.openNote);
  // Agents link notes during a turn; the thread changing is the cue to look again.
  const links = useQuery({
    queryKey: ["links", thread.id, thread.updatedAt],
    queryFn: async () => (await hostCall("links.forThread", { threadId: thread.id })).links,
    placeholderData: (previous) => previous,
  });
  const rows: [string, ReactNode][] = [
    [
      "Status",
      <span className="flex items-center gap-2">
        <StatusMark status={thread.status} />
        {STATUS_LABELS[thread.status]}
      </span>,
    ],
    [
      "Project",
      <span className="flex items-center gap-2">
        <span className="size-2 rounded-[2px]" style={{ background: projectColor(project?.color) }} />
        {project?.name ?? "—"}
      </span>,
    ],
    ["Provider", providerLabel],
    ["Branch", <span className="font-mono text-[12px]">{thread.branch ?? "—"}</span>],
    ["Runs on", "This device"],
    [
      "Linked",
      links.data?.length ? (
        <span className="flex min-w-0 flex-col gap-1">
          {links.data.map((link) => (
            <button
              key={link.id}
              type="button"
              title={link.title}
              onClick={() => link.kind === "note" && openNote(link.targetId)}
              className="flex min-w-0 items-center gap-1.5 text-left hover:underline"
            >
              <FileText size={13} strokeWidth={1.75} className="shrink-0 text-ink-3" />
              <span className="truncate">{link.title}</span>
            </button>
          ))}
        </span>
      ) : (
        <span className="text-ink-3">No notes or designs yet</span>
      ),
    ],
  ];
  return (
    <aside className="flex w-[272px] shrink-0 flex-col border-l border-line">
      <header data-drag-region className="flex h-[44px] shrink-0 items-center border-b border-line px-4 font-semibold">
        Details
      </header>
      <div className="flex flex-col gap-3 border-b border-line px-4 py-4">
        {rows.map(([label, value]) => (
          <div key={label} className="flex min-h-5 items-center">
            <span className="w-[82px] shrink-0 text-[12.5px] text-ink-3">{label}</span>
            <span className="min-w-0 truncate text-[12.5px] text-ink">{value}</span>
          </div>
        ))}
      </div>
      <div className="flex flex-1 flex-col gap-2 overflow-y-auto px-4 py-4">
        <div className="flex items-center">
          <span className="flex-1 font-semibold">Changes</span>
          <span className="text-[11.5px] text-ink-3">
            {files.length} {files.length === 1 ? "file" : "files"}
          </span>
        </div>
        {files.length === 0 && <p className="m-0 text-[12.5px] text-ink-3">Nothing changed yet.</p>}
        {files.map((file) => (
          <button
            key={file.path}
            type="button"
            onClick={() => openChanges(file.path)}
            className="-mx-1.5 flex h-6 min-w-0 items-center gap-2 rounded-xs px-1.5 text-left hover:bg-fill"
          >
            <File size={12} strokeWidth={1.75} className="shrink-0 text-ink-3" />
            <span className="min-w-0 flex-1 truncate font-mono text-[11.5px] text-ink-2" title={file.path}>
              {file.path}
            </span>
            <Counts added={file.added} removed={file.removed} />
          </button>
        ))}
      </div>
      <div className="flex h-10 shrink-0 items-center gap-2 border-t border-line px-4 text-[12px] text-ink-3">
        <Lock size={12} strokeWidth={1.75} />
        Transcript stays on this device
      </div>
    </aside>
  );
}


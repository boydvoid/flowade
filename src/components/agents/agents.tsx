// A thread.
import { SentChips } from "@/components/agents/sent-chips";
import { takeSent } from "@/lib/sent";
import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { ContextMeter } from "./context-meter";
import { Link } from "lucide-react";
import type { Provider } from "@shared/protocol";
import { BranchMenu } from "@/components/branch-menu";
import { Menu, type MenuEntry } from "@/components/menu";
import { Button, EmptyState } from "@/components/ui";
import { useApp } from "@/lib/store";
import {
  useMarkSeen,
  useProjects,
  useThread,
  useThreadActions,
} from "@/lib/threads";
import {
  Composer,
  ModePicker,
  EffortPicker,
  ProviderModelPicker,
  shortName,
  useRunnableProviders,
} from "./composer";
import { ProjectContext } from "@/lib/panels";
import { ProjectPick } from "@/components/project-pick";
import { ThreadFolder, Transcript } from "./transcript";
import { ForkNotice } from "./continued";
import { Brief, Family } from "./family";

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

// ── What a new thread starts with ──

export function usePreferredProvider() {
  const { usable } = useRunnableProviders();
  return usable.find((p) => p.state === "connected") ?? usable[0] ?? null;
}

export function defaultModel(models: { id: string; isDefault: boolean }[] | undefined) {
  const found = models?.find((m) => m.isDefault);
  // Claude's "default" is an alias the CLI resolves itself.
  return found && found.id !== "default" ? found.id : null;
}

// ── Thread view ──

/** One thread. `context` says what the person is looking at. */
export function ThreadView({
  id,
  context,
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
  context?: () => string | undefined;
}) {
  const data = useThread(id);
  const projects = useProjects();
  const { list: providers, usable, modelsFor } = useRunnableProviders();
  const { send, respond, answer, trust, stop, update } = useThreadActions(id);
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
  // The agent the next message is for: the one at work, or the one that takes over after it.
  const { next } = thread;
  const to = next ?? thread;
  const toName = shortName(providers.find((p) => p.id === to.providerId), to.providerId);
  const pending = items.findLast((item) => item.type === "approval" && item.decision === null);
  const asking = items.some((item) => item.type === "question" && item.state === "waiting");
  const run = (promise: Promise<unknown>) =>
    promise.catch((failure) => setError(String(failure instanceof Error ? failure.message : failure)));

  const switchEntries: MenuEntry[] = usable
    .filter((p) => p.id !== thread.providerId)
    .map((p) => ({ key: p.id, label: p.name, onSelect: () => void run(update.mutateAsync({ providerId: p.id, model: defaultModel(modelsFor(p.id)) })) }));

  return (
    <ProjectContext.Provider value={thread.projectId}>
    <div data-thread className="flex min-h-0 min-w-0 flex-1">
      <div className="flex min-w-0 flex-1 flex-col">
        <Family thread={thread} />
        <div
          ref={scroller}
          data-said
          onScroll={(event) => {
            const el = event.currentTarget;
            pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
          }}
          className="flex flex-1 items-start justify-center overflow-y-auto px-4"
        >
          <div className="w-full max-w-[640px] pt-4 pb-8">
            {thread.brief && <Brief text={thread.brief} parentId={thread.parentId} />}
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
              onTrust={(itemId, may) => {
                setError(null);
                return run(trust.mutateAsync({ itemId, trust: may }));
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
        {/* The transcript fades out above the composer, which keeps clear of the bottom edge. */}
        <div
          data-write
          className="relative flex justify-center px-3 pt-1 pb-5 before:pointer-events-none before:absolute before:inset-x-3 before:-top-8 before:h-8 before:bg-gradient-to-t before:from-surface before:to-transparent"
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
              skillsOf={{ providerId: to.providerId, threadId: thread.id, project: project ?? null, agentName: toName }}
              top={
                <>
                  <span className="flex min-w-0 items-center gap-0.5">
                    <ProjectPick fixed projectId={thread.projectId} />
                    {thread.branch && (
                      <BranchMenu thread={thread} placement="above" align="left" className="flex h-6 max-w-[220px] min-w-0 items-center gap-1 rounded-xs px-1.5 font-mono text-[11.5px] text-ink-3 hover:bg-fill hover:text-ink-2" />
                    )}
                  </span>
                  {composerTop}
                  <SentChips chat={thread.id} />
                </>
              }
              drafts={drafts ?? Boolean(composerTop)}
              placeholder={next ? `Ask ${toName}, once ${name} is done` : pending ? "Reply, or press Return to allow" : asking ? "Answer in your own words" : "Reply, or ask for something else"}
              // A message that waits for an answer about hooks can be stopped too.
              running={thread.status === "running" || thread.attention?.kind === "trust"}
              onStop={() => void run(stop.mutateAsync())}
              onEmptySubmit={() => pending && !next && void run(respond.mutateAsync({ approvalId: pending.id, decision: "allowOnce" }))}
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
                    providerId={to.providerId}
                    model={to.model}
                    open={modelMenu}
                    onOpenChange={setModelMenu}
                    onChange={(providerId, model) => {
                      setError(null);
                      void run(update.mutateAsync(providerId === thread.providerId && !next ? { model } : { providerId, model }));
                    }}
                  />
                  <ModePicker placement="above" mode={thread.mode} onChange={(mode) => void run(update.mutateAsync({ mode }))} />
                </>
              }
              beforeSend={
                <>
                  <ContextMeter thread={thread} compacting={items.some((item) => item.type === "notice" && item.kind === "compacting")} />
                  <EffortPicker
                    placement="above"
                    providerId={to.providerId}
                    model={to.model}
                    effort={to.effort}
                    onChange={(effort) => void run(update.mutateAsync(next ? { providerId: next.providerId, model: next.model, effort } : { effort }))}
                  />
                </>
              }
            />
          </div>
        </div>
      </div>
      {signIn && (
        <Suspense fallback={null}>
          <SignInSheet provider={signIn} onClose={() => setSignIn(null)} />
        </Suspense>
      )}
    </div>
    </ProjectContext.Provider>
  );
}

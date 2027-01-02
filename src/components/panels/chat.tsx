// The chat: a thread, or a new one, with what it works on in its message box. src/components/modes/box.tsx has it on the screen.
import { forwardRef, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ease, spring } from "@/lib/motion";
import { Pin, Plus, X } from "lucide-react";
import { DEFAULT_MODE, PERSONAL_PROJECT, type BranchChoice, type Effort, type Mode, type Thread } from "@shared/protocol";
import { Menu } from "@/components/menu";
import { ThreadView, defaultModel, usePreferredProvider } from "@/components/agents/agents";
import { BranchPicker, Composer, EffortPicker, ModePicker, ProviderModelPicker, shortName, useRunnableProviders } from "@/components/agents/composer";
import { BriefField } from "@/components/agents/family";
import { SentChips } from "@/components/agents/sent-chips";
import { takeSent } from "@/lib/sent";
import { inSight, usePlaces } from "@/lib/places";
import { usePanels, useProjectId } from "@/lib/panels";
import { askProject, ProjectPick } from "@/components/project-pick";
import { useDescribe, type Described } from "./describe";
import { useApp } from "@/lib/store";
import { useCreateThread, useProjects, useThreads } from "@/lib/threads";

/** The hidden note sent ahead of each message: what the person is looking at. */
export function contextText(items: Pick<Described, "text">[]): string | undefined {
  const parts = items.map((d) => d.text).filter(Boolean);
  if (!parts.length) return undefined;
  const [first, ...rest] = parts;
  return [
    "<flowade-context>",
    `This message comes from the chat in FlowADE. The person has ${first} open on the screen, under this chat. When they say "this" without naming something, they mean it.`,
    ...rest.map((part) => `They also added ${part}`),
    "</flowade-context>",
  ].join("\n");
}

/** The panel the chat works on: the pinned one, or the one on the screen. */
function useMain(): string | null {
  const place = usePlaces(inSight);
  return usePanels(({ chat, panes }) => chat.pinned ?? panes.find((p) => p.id === place)?.active ?? null);
}

/** The thread, or a new one. */
export function ChatThread({ above, focus = true }: { above: React.ReactNode; /** Whether a new thread gets the keyboard. */ focus?: boolean }) {
  const threadId = usePanels((s) => s.chat.threadId);
  const threads = useThreads();
  const thread = threads.data?.find((t) => t.id === threadId);
  const targets = useTargets();
  const context = () => contextText(targets.current);
  const projectId = useProjectId();
  const subOf = useApp((s) => s.subOf);
  const parent = threads.data?.find((t) => t.id === subOf && t.projectId === projectId && !t.parentId);
  // Once it has started, or another thread was opened, the next new one is no sub thread.
  useEffect(() => {
    if (threadId) useApp.setState({ subOf: null });
  }, [threadId]);
  if (threadId && threads.isLoading) return null;
  return (
    <motion.div key={thread?.id ?? `new:${parent?.id ?? ""}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={ease} className="flex min-h-0 flex-1 flex-col">
      {thread ? (
        <ThreadView id={thread.id} context={context} composerTop={<ContextChips />} aboveComposer={above} />
      ) : (
        <NewChat context={context} above={above} focus={focus} parent={parent} />
      )}
    </motion.div>
  );
}

/** The panels the chat works on: the pinned one or the one on the screen first, then any added. Kept in a ref for send time. */
function useTargets() {
  const chat = usePanels((s) => s.chat);
  const panels = usePanels((s) => s.panels);
  const main = useMain();
  const describe = useDescribe();
  const keys = [main, ...chat.extra].filter((k, i, all): k is string => Boolean(k) && all.indexOf(k) === i);
  const described = keys.flatMap((key) => {
    const panel = panels.find((p) => p.key === key);
    return panel ? [describe(panel)] : [];
  });
  const ref = useRef(described);
  ref.current = described;
  return ref;
}

function ContextChips() {
  const chat = usePanels((s) => s.chat);
  const panels = usePanels((s) => s.panels);
  const setChat = usePanels((s) => s.setChat);
  const describe = useDescribe();
  const mainKey = useMain();
  const main = panels.find((p) => p.key === mainKey);
  // While another one is pinned, the one on the screen can be added.
  const place = usePlaces(inSight);
  const shown = usePanels((s) => s.panes.find((p) => p.id === place)?.active);
  const addable = panels.filter((p) => p.key === shown && p.key !== mainKey && !chat.extra.includes(p.key));

  return (
    <AnimatePresence initial={false} mode="popLayout">
      {main && (
        <Chip
          key={`main:${main.key}`}
          described={describe(main)}
          action={
            <button
              type="button"
              title={chat.pinned ? "Follow what is on the screen" : "Keep the chat on this one"}
              onClick={() => setChat({ pinned: chat.pinned ? null : main.key })}
              className={chat.pinned ? "text-accent" : "text-accent/50 hover:text-accent"}
            >
              <Pin size={11} strokeWidth={2} />
            </button>
          }
        />
      )}
      {chat.extra.map((key) => {
        const panel = panels.find((p) => p.key === key);
        if (!panel) return null;
        return (
          <Chip
            key={key}
            described={describe(panel)}
            action={
              <button
                type="button"
                title="Remove"
                onClick={() => setChat({ extra: chat.extra.filter((k) => k !== key) })}
                className="text-accent/60 hover:text-accent"
              >
                <X size={11} strokeWidth={2} />
              </button>
            }
          />
        );
      })}
      {addable.length > 0 && (
        <motion.span
          key="add"
          layout="position"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={spring}
        >
        <Menu
          placement="above"
          width={260}
          entries={[
            { kind: "header", label: "Add an open panel" },
            ...addable.map((panel) => {
              const d = describe(panel);
              return { key: panel.key, label: d.label, icon: d.icon, onSelect: () => setChat({ extra: [...chat.extra, panel.key] }) };
            }),
          ]}
          trigger={({ toggle }) => (
            <button
              type="button"
              title="Add another open panel"
              onClick={toggle}
              className="flex size-6 items-center justify-center rounded-control border border-line text-ink-3 hover:bg-fill"
            >
              <Plus size={12} strokeWidth={1.75} />
            </button>
          )}
        />
        </motion.span>
      )}
    </AnimatePresence>
  );
}

/** What the chat works on. A new one pops in, and the rest slide to make room. */
const Chip = forwardRef<HTMLSpanElement, { described: Described; action: React.ReactNode }>(function Chip(
  { described, action },
  ref,
) {
  const Icon = described.icon;
  return (
    <motion.span
      ref={ref}
      layout="position"
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.92 }}
      transition={spring}
      className="flex h-6 max-w-[240px] min-w-0 items-center gap-1.5 rounded-control bg-accent-soft px-2 text-[12px] text-accent-ink"
    >
      <Icon size={12} strokeWidth={1.75} className="shrink-0" />
      <span className="min-w-0 truncate font-medium">{described.label}</span>
      {action}
    </motion.span>
  );
});

/** A chat with nothing sent yet. The first message starts a thread, in the project the box says, or a sub thread of `parent`. */
function NewChat({ context, above, focus, parent }: { parent?: Thread; focus: boolean; context: () => string | undefined; above: React.ReactNode }) {
  const projects = useProjects();
  const projectId = useProjectId();
  const setChat = usePanels((s) => s.setChat);
  const newThread = useApp((s) => s.newThread);
  const create = useCreateThread();
  const preferred = usePreferredProvider();
  const { list, modelsFor } = useRunnableProviders();
  const [choice, setChoice] = useState<{ providerId: string | null; model: string | null }>({ providerId: parent?.providerId ?? null, model: parent?.model ?? null });
  const [mode, setMode] = useState<Mode>(parent?.mode ?? DEFAULT_MODE);
  const [effort, setEffort] = useState<Effort | null>(parent?.effort ?? null);
  const brief = useRef("");
  const [error, setError] = useState<string | null>(null);
  const providerId = choice.providerId ?? preferred?.id ?? null;
  const project = projects.data?.find((p) => p.id === projectId);
  const [branch, setBranch] = useState<BranchChoice>({ kind: "current" });
  useEffect(() => setBranch({ kind: "current" }), [projectId]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div data-said className="flex min-h-0 flex-1 flex-col justify-end overflow-y-auto px-5 pb-1.5">
        <div className="mx-auto w-full max-w-[624px]">
          <strong className="text-[1.25em] font-[650] text-ink">What should I do?</strong>
          <p className="m-0 mt-1 leading-[1.5] text-ink-2">
            {!project
              ? "Choose the project I should work in, or add one."
              : parent
                ? `I'll work beside “${parent.title}”, in the same folder. I know only this brief and what you write.`
              : project.id === PERSONAL_PROJECT
                ? "I won't have one of your folders to work in, so this is only for talking."
                : `I'll work in ${project.name}. You can choose another project below.`}
          </p>
          {parent && <BriefField parent={parent} value={brief} />}
        </div>
      </div>
      <div data-write className="mx-auto flex w-full max-w-[664px] flex-col gap-1.5 px-3 pb-5">
        {above}
        {error && <p className="m-0 text-[12.5px] text-bad select-text">{error}</p>}
        <Composer
          keep={parent ? `new:${parent.id}` : "new"}
          skillsOf={providerId ? { providerId, projectId: project?.id, project: project ?? null, agentName: shortName(list.find((p) => p.id === providerId), providerId) } : undefined}
          top={
            <>
              <span className="flex min-w-0 items-center gap-0.5">
                {/* Another project has threads of its own. */}
                <ProjectPick fixed={Boolean(parent)} projectId={project?.id ?? null} onPick={newThread} />
                {!parent && <BranchPicker placement="above" folder={project?.folders[0] ?? null} choice={branch} onChange={setBranch} />}
              </span>
              <ContextChips />
              <SentChips chat="new" />
            </>
          }
          drafts
          autoFocus={focus}
          placeholder={"Ask for a change, or anything"}
          busy={create.isPending}
          disabled={!providerId}
          onSubmit={async (prompt, images) => {
            setError(null);
            if (!project) {
              askProject();
              throw new Error("No project was chosen");
            }
            const sent = takeSent("new", context());
            try {
              const thread = await create.mutateAsync({
                projectId: project.id,
                prompt,
                images,
                providerId: providerId!,
                model: choice.model ?? defaultModel(modelsFor(providerId!)),
                effort,
                mode,
                branch,
                context: sent.context,
                about: sent.about,
                ...(parent ? { parentId: parent.id, brief: brief.current } : {}),
              });
              setChat({ threadId: thread.id });
            } catch (failure) {
              sent.back();
              setError(String(failure instanceof Error ? failure.message : failure));
              throw failure;
            }
          }}
          pickers={
            <>
              <ProviderModelPicker
                placement="above"
                providerId={providerId}
                model={choice.model}
                onChange={(id, model) => setChoice({ providerId: id, model })}
              />
              <ModePicker placement="above" mode={mode} onChange={setMode} />
            </>
          }
          beforeSend={
            <EffortPicker placement="above" providerId={providerId} model={choice.model} effort={effort} onChange={setEffort} />
          }
        />
      </div>
    </div>
  );
}

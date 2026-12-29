// The agent chat column, from design/screens/panels-chat.elyx: always on the right,
// outside the splits. It switches between chats, and works on the focused panel.
import { forwardRef, useContext, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ease, spring } from "@/lib/motion";
import { ExternalLink, Pin, Plus, X, type LucideIcon } from "lucide-react";
import { PERSONAL_PROJECT, type BranchChoice, type Effort, type Mode } from "@shared/protocol";
import { Menu } from "@/components/menu";
import {
  ConnectProvider,
  ThreadView,
  defaultModel,
  usePreferredProvider,
} from "@/components/agents/agents";
import { BranchPicker, Composer, EffortPicker, ModePicker, ProviderModelPicker, useRunnableProviders } from "@/components/agents/composer";
import { SentChips } from "@/components/agents/sent-chips";
import { takeSent } from "@/lib/sent";
import { ThreadPicker } from "@/components/agents/thread-picker";
import { useShallow } from "zustand/react/shallow";
import { inSight, useBench, type Place } from "@/lib/bench";
import { askFor, ProjectContext, usePanels } from "@/lib/panels";
import { askProject, ProjectPick } from "@/components/project-pick";
import { useDescribe, type Described } from "./describe";
import { hasConnectedProvider, useProviders } from "@/lib/providers";
import { useApp } from "@/lib/store";
import { useCreateThread, useProjects, useThreads } from "@/lib/threads";

const MIN_WIDTH = 320;
const MAX_WIDTH = 520;

/** The hidden note sent ahead of each message: what the person is looking at. */
export function contextText(items: Pick<Described, "text">[], bench: boolean, where = "on the bench beside the chat"): string | undefined {
  const parts = items.map((d) => d.text).filter(Boolean);
  if (!parts.length) return undefined;
  const [first, ...rest] = parts;
  return [
    "<flowade-context>",
    `This message comes from the FlowADE chat column. The person has ${first} open ${bench ? where : "in the focused panel"}. When they say "this" without naming something, they mean it.`,
    ...rest.map((part) => `They also added ${part}`),
    "</flowade-context>",
  ].join("\n");
}

export function ChatColumn() {
  const chat = usePanels((s) => s.chat);
  const setChat = usePanels((s) => s.setChat);
  const providers = useProviders();
  const dragging = useRef<{ x: number; width: number } | null>(null);
  // While the edge is dragged the column follows the pointer exactly; otherwise it springs.
  const [resizing, setResizing] = useState(false);

  return (
    <AnimatePresence initial={false}>
      {chat.open && (
        <motion.aside
          key="chat"
          data-panel
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: chat.width, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={resizing ? { duration: 0 } : spring}
          className="relative flex shrink-0 overflow-hidden rounded-panel border border-line bg-surface shadow-panel"
        >
          {/* Drag the left edge to resize. */}
          <div
            className="absolute inset-y-0 left-0 z-10 w-1.5 cursor-col-resize"
            onPointerDown={(event) => {
              dragging.current = { x: event.clientX, width: chat.width };
              setResizing(true);
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={(event) => {
              if (!dragging.current) return;
              const width = dragging.current.width + (dragging.current.x - event.clientX);
              setChat({ width: Math.round(Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, width))) });
            }}
            onPointerUp={() => {
              dragging.current = null;
              setResizing(false);
            }}
          />
          {/* The content keeps the column's full width while it slides, so it doesn't reflow. */}
          <div className="flex shrink-0 flex-col" style={{ width: chat.width - 2 }}>
            {providers.isSuccess && !hasConnectedProvider(providers.data) ? <ConnectProvider /> : <ChatBody />}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

function ChatBody() {
  const chat = usePanels((s) => s.chat);
  const setChat = usePanels((s) => s.setChat);
  const openPanel = usePanels((s) => s.open);
  const threads = useThreads();
  const thread = threads.data?.find((t) => t.id === chat.threadId) ?? null;
  const targets = useTargets();

  const chip = <ContextChips />;
  const context = () => contextText(targets.current, false);

  return (
    <>
      <header data-drag-region className="flex h-[44px] shrink-0 items-center gap-1 border-b border-line pr-2 pl-2">
        <ThreadPicker
          current={thread}
          emptyTitle="New chat"
          newLabel="New chat"
          onPick={(t) => setChat({ threadId: t.id })}
          onNew={() => setChat({ threadId: null })}
        />
        <span className="flex-1" />
        <IconButton title="New chat" icon={Plus} onClick={() => setChat({ threadId: null })} />
        {thread && (
          <IconButton
            title="Open in Agents"
            icon={ExternalLink}
            onClick={() => {
              openPanel({ kind: "thread", id: thread.id }, { mode: "tab" });
              setChat({ threadId: null });
            }}
          />
        )}
      </header>
      {/* Switching chats crossfades. */}
      <motion.div
        key={thread?.id ?? "new"}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={ease}
        className="flex min-h-0 flex-1 flex-col"
      >
        {thread ? (
          <ThreadView
            id={thread.id}
            bare
            context={context}
            composerTop={chip}
            onDeleted={() => setChat({ threadId: null })}
          />
        ) : (
          <NewChat chip={chip} context={context} />
        )}
      </motion.div>
    </>
  );
}

/** The panel the chat works on: the pinned one, or the focused one. On a workbench it is always one that is out. */
function useMain(): string | null {
  const sight = useBench(useShallow(inSight));
  return usePanels(({ chat, focused, bench, panes }) => {
    if (chat.pinned || !bench) return chat.pinned ?? focused;
    const out = sight.flatMap((id) => panes.find((p) => p.id === id)?.active ?? []);
    return focused && out.includes(focused) ? focused : (out[0] ?? null);
  });
}

/** The chat of a workbench: the thread, or a new one. The bar over the window names it and switches it. */
export function ChatThread({ above, focus = true, where }: { above: React.ReactNode; /** Whether a new thread gets the keyboard. */ focus?: boolean; /** Where what it works on is, as the agent is told. */ where?: string }) {
  const threadId = usePanels((s) => s.chat.threadId);
  const setChat = usePanels((s) => s.setChat);
  const threads = useThreads();
  const thread = threads.data?.find((t) => t.id === threadId);
  const targets = useTargets();
  const context = () => contextText(targets.current, true, where);
  if (threadId && threads.isLoading) return null;
  return (
    <motion.div key={thread?.id ?? "new"} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={ease} className="flex min-h-0 flex-1 flex-col">
      {thread ? (
        <ThreadView id={thread.id} bare context={context} composerTop={<ContextChips />} aboveComposer={above} onDeleted={() => setChat({ threadId: null })} />
      ) : (
        <NewChat chip={<ContextChips />} context={context} above={above} bench focus={focus} />
      )}
    </motion.div>
  );
}

/** The panels the chat works on: the focused or pinned one first, then any added. Kept in a ref for send time. */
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
  const bench = usePanels((s) => s.bench);
  const setChat = usePanels((s) => s.setChat);
  const describe = useDescribe();
  const mainKey = useMain();
  const main = panels.find((p) => p.key === mainKey);
  // From a workbench, what is out.
  const panes = usePanels((s) => s.panes);
  const sight = useBench(useShallow(inSight));
  const addable = panels.filter(
    (p) => p.key !== mainKey && !chat.extra.includes(p.key) && (!bench || (sight.includes(p.pane as Place) && panes.some((pane) => pane.active === p.key))),
  );

  return (
    <AnimatePresence initial={false} mode="popLayout">
      {main && (
        <Chip
          key={`main:${main.key}`}
          described={describe(main)}
          note={bench ? undefined : chat.pinned ? "pinned" : "focused"}
          action={
            <button
              type="button"
              title={chat.pinned ? "Follow what I touch last" : "Keep the chat on this one"}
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
const Chip = forwardRef<HTMLSpanElement, { described: Described; note?: string; action: React.ReactNode }>(function Chip(
  { described, note, action },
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
      className="flex h-6 max-w-[240px] min-w-0 items-center gap-1.5 rounded-control bg-accent-soft px-2 text-[12px] text-accent"
    >
      <Icon size={12} strokeWidth={1.75} className="shrink-0" />
      <span className="min-w-0 truncate font-medium">{described.label}</span>
      {note && <span className="shrink-0 opacity-80">· {note}</span>}
      {action}
    </motion.span>
  );
});

function IconButton({ title, icon: Icon, onClick }: { title: string; icon: LucideIcon; onClick: () => void }) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className="flex size-[26px] items-center justify-center rounded-control text-ink-3 hover:bg-fill hover:text-ink-2"
    >
      <Icon size={14} strokeWidth={1.75} />
    </button>
  );
}

/** A chat with nothing sent yet. The first message starts a thread, in the project the box says: the one of the panel it is over, or the one used last. */
export function NewChat({
  chip,
  context,
  above,
  bench = false,
  focus = bench,
  over,
}: {
  focus?: boolean;
  chip?: React.ReactNode;
  /** Over a panel: what it says before you write, what it says in the box, and where the thread goes once it starts. */
  over?: { intro: React.ReactNode; hint: string; onStart: (threadId: string) => void };
  context: () => string | undefined;
  above?: React.ReactNode;
  bench?: boolean;
}) {
  const projects = useProjects();
  const last = usePanels((s) => s.project);
  const setProject = usePanels((s) => s.setProject);
  const under = useContext(ProjectContext);
  // Over a panel it is for what the panel shows, unless another was asked for.
  const asked = useBench((s) => (over ? (s.talk?.projectId ?? null) : null));
  const projectId = asked ?? under ?? last;
  const setChat = usePanels((s) => s.setChat);
  const newThread = useApp((s) => s.newThread);
  const create = useCreateThread();
  const preferred = usePreferredProvider();
  const { modelsFor } = useRunnableProviders();
  const [choice, setChoice] = useState<{ providerId: string | null; model: string | null }>({ providerId: null, model: null });
  const [mode, setMode] = useState<Mode>("canEdit");
  const [effort, setEffort] = useState<Effort | null>(null);
  const [error, setError] = useState<string | null>(null);
  const providerId = choice.providerId ?? preferred?.id ?? null;
  const project = projects.data?.find((p) => p.id === projectId);
  const [branch, setBranch] = useState<BranchChoice>({ kind: "current" });
  useEffect(() => setBranch({ kind: "current" }), [projectId]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {over ? over.intro : (
        <div data-said className="flex min-h-0 flex-1 flex-col justify-end overflow-y-auto px-5 pb-1.5">
          <div className={bench ? "mx-auto w-full max-w-[624px]" : ""}>
            <strong className="text-[1.25em] font-[650] text-ink">What should I do?</strong>
            <p className="m-0 mt-1 leading-[1.5] text-ink-2">
              {!project
                ? "Choose the project I should work in, or add one."
                : project.id === PERSONAL_PROJECT
                  ? "I won't have one of your folders to work in, so this is only for talking."
                  : `I'll work in ${project.name}. You can choose another project below.`}
            </p>
          </div>
        </div>
      )}
      <div data-write className={`flex flex-col gap-1.5 px-3 ${over ? "pb-3" : "pb-5"} ${bench ? "mx-auto w-full max-w-[664px]" : ""}`}>
        {above}
        {error && <p className="m-0 text-[12.5px] text-bad select-text">{error}</p>}
        <Composer
          keep="new"
          top={
            <>
              <span className="flex min-w-0 items-center gap-0.5">
                <ProjectPick
                  projectId={project?.id ?? null}
                  onPick={(id) => {
                    if (over) askFor(id);
                    // With modes that is another project, with threads of its own.
                    if (useBench.getState().modes) return newThread(id);
                    setProject(id);
                  }}
                />
                <BranchPicker placement="above" folder={project?.folders[0] ?? null} choice={branch} onChange={setBranch} />
              </span>
              {chip}
              <SentChips chat="new" />
            </>
          }
          drafts
          autoFocus={focus}
          placeholder={over?.hint ?? "Ask for a change, or anything"}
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
              });
              if (over) over.onStart(thread.id);
              else setChat({ threadId: thread.id });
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

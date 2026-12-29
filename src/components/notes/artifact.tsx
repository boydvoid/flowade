// An artifact block, from design/screens/notes-artifact.elyx and notes-editor.elyx: a
// small app an agent writes for the note. Before it's asked for, the block is a prompt.
// While the agent works, it shows the request and the agent's steps, with Stop. Once
// saved, it runs the app in a sandboxed frame, with Change (ask again) and Open.
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Check, Code2, ExternalLink, Square, Trash2, X } from "lucide-react";
import { AgentIcon } from "@/components/agent-icon";
import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import { isBuilt, type Artifact, type Note } from "@shared/protocol";
import type { ArtifactTheme } from "@shared/themes";
import { ArtifactFrame } from "@/components/artifact-frame";
import { toast } from "@/components/overlays";
import { ProviderModelPicker, shortName, useRunnableProviders } from "@/components/agents/composer";
import { QuestionCard } from "@/components/agents/question";
import { TOOL_ICONS } from "@/components/agents/transcript";
import { Counts } from "@/components/agents/parts";
import { Menu, Picker } from "@/components/menu";
import { Button, Spinner } from "@/components/ui";
import { useArtifacts, useAskArtifact } from "@/lib/notes";
import { themeOf, useSetArtifactTheme, useThemes } from "@/lib/themes";
import { useApp } from "@/lib/store";
import { ago, projectColor, useProjects, useThread, useThreadActions } from "@/lib/threads";

/** The note the editor shows, for blocks that need it. */
export const NoteContext = createContext<Note | null>(null);

export function ArtifactBlock({ node, deleteNode, selected }: ReactNodeViewProps) {
  const id = node.attrs.id as string | null;
  const note = useContext(NoteContext);
  const artifacts = useArtifacts(note?.id ?? null);
  const artifact = artifacts.data?.find((a) => a.id === id);

  return (
    <NodeViewWrapper
      contentEditable={false}
      data-drag-handle
      className={`my-4 overflow-hidden rounded-card border bg-lifted ${
        selected ? "border-accent" : artifact && !isBuilt(artifact) ? "border-accent" : "border-line"
      }`}
    >
      {!id || !note ? (
        <div className="px-4 py-3 text-[12.5px] text-ink-3">This artifact is missing its id.</div>
      ) : artifacts.isLoading ? (
        <div className="flex h-24 items-center justify-center text-ink-3">
          <Spinner />
        </div>
      ) : !artifact ? (
        <AskForm id={id} note={note} onCancel={deleteNode} />
      ) : (
        <Live artifact={artifact} onRemove={deleteNode} />
      )}
    </NodeViewWrapper>
  );
}

/** What to build: the request, and where and with which agent when the note doesn't say. */
function AskForm({ id, note, onCancel }: { id: string; note: Note; onCancel: () => void }) {
  const ask = useAskArtifact();
  const projects = useProjects();
  const { usable } = useRunnableProviders();
  const preferred = usable.find((p) => p.id === "claude" && p.state === "connected") ?? usable[0];
  const [choice, setChoice] = useState<{ providerId: string | null; model: string | null }>({ providerId: null, model: null });
  const [projectId, setProjectId] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => input.current?.focus(), []);

  const providerId = choice.providerId ?? preferred?.id ?? null;
  const project = projects.data?.find((p) => p.id === (note.projectId ?? projectId ?? projects.data?.[0]?.id));
  const submit = async () => {
    if (!text.trim() || ask.isPending) return;
    setError(null);
    try {
      await ask.mutateAsync({
        id,
        noteId: note.id,
        prompt: text.trim(),
        providerId: providerId ?? undefined,
        model: choice.model,
        projectId: note.projectId ? undefined : project?.id,
      });
    } catch (failure) {
      setError(String(failure instanceof Error ? failure.message : failure));
    }
  };

  return (
    <div className="flex flex-col">
      <Header icon={<Code2 size={14} strokeWidth={1.75} className="text-accent" />} title="New artifact">
        <span className="text-[11.5px] text-ink-3">An agent builds a live view, chart or tool</span>
      </Header>
      <div className="flex flex-col gap-2 px-3.5 py-3">
        <textarea
          ref={input}
          value={text}
          rows={2}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            event.stopPropagation();
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              void submit();
            }
            if (event.key === "Escape") onCancel();
          }}
          placeholder="Describe what to build, such as a table of every edge case above with a real row for each"
          className="w-full resize-none bg-transparent text-[13px] leading-[1.5] text-ink outline-none select-text placeholder:text-ink-3"
        />
        {error && <p className="m-0 text-[12px] text-bad select-text">{error}</p>}
        <div className="flex items-center gap-1">
          <ProviderModelPicker
            placement="below"
            providerId={providerId}
            model={choice.model}
            onChange={(p, model) => setChoice({ providerId: p, model })}
          />
          {!note.projectId && (
            <Menu
              width={220}
              entries={[
                { kind: "header", label: "Work in" },
                ...(projects.data ?? []).map((p) => ({
                  key: p.id,
                  label: p.name,
                  checked: p.id === project?.id,
                  onSelect: () => setProjectId(p.id),
                })),
              ]}
              trigger={({ toggle }) => (
                <Picker onClick={toggle}>
                  <span className="size-2 rounded-[2px]" style={{ background: projectColor(project?.color) }} />
                  <span className="ml-1">{project?.name ?? "Choose a project"}</span>
                </Picker>
              )}
            />
          )}
          <span className="flex-1" />
          <Button onClick={onCancel} disabled={ask.isPending}>
            Cancel
          </Button>
          <Button variant="primary" disabled={!text.trim() || ask.isPending || !providerId} onClick={() => void submit()}>
            {ask.isPending && <Spinner />}
            Build
          </Button>
        </div>
      </div>
    </div>
  );
}

function Live({ artifact, onRemove }: { artifact: Artifact; onRemove: () => void }) {
  const data = useThread(artifact.threadId);
  const { list } = useRunnableProviders();
  const thread = data.data?.thread;
  const items = data.data?.items ?? [];
  const { stop, send, respond, answer } = useThreadActions(artifact.threadId ?? "");
  const ask = useAskArtifact();
  const openThread = useApp((s) => s.openThread);
  const [changing, setChanging] = useState(false);
  const [full, setFull] = useState(false);
  const themes = useThemes();
  const setTheme = useSetArtifactTheme();
  const theme = themeOf(themes.data, artifact.themeId);
  const built = isBuilt(artifact);
  const running = thread?.status === "running" || thread?.status === "needsYou";
  const provider = thread ? shortName(list.find((p) => p.id === thread.providerId), thread.providerId) : null;
  const byline = [provider, thread?.model, ago(artifact.updatedAt)].filter(Boolean).join(" · ");
  const pending = items.findLast((item) => item.type === "approval" && item.decision === null);
  const asked = items.findLast((item) => item.type === "question" && item.state === "waiting");
  // Steps since the latest request: everything after the last message the person sent.
  const lastAsk = items.findLastIndex((item) => item.type === "user");
  const steps = items.slice(lastAsk + 1).filter((item) => item.type === "tool");

  const actions = (
    <>
      {running && (
        <button
          type="button"
          onClick={() => void stop.mutateAsync()}
          className="flex h-6 items-center gap-1.5 rounded-xs px-1.5 text-[12px] text-ink-2 hover:bg-fill"
        >
          <Square size={10} strokeWidth={0} fill="currentColor" className="text-ink-3" />
          Stop
        </button>
      )}
      {built && !running && (
        <button
          type="button"
          onClick={() => setChanging((value) => !value)}
          className="flex h-6 items-center gap-1.5 rounded-xs px-1.5 text-[12px] text-ink-2 hover:bg-fill"
        >
          <AgentIcon size={12} strokeWidth={1.75} className="text-ink-3" />
          Change
        </button>
      )}
      {built && (
        <button
          type="button"
          onClick={() => setFull(true)}
          className="flex h-6 items-center gap-1.5 rounded-xs px-1.5 text-[12px] text-ink-2 hover:bg-fill"
        >
          <ExternalLink size={12} strokeWidth={1.75} className="text-ink-3" />
          Open
        </button>
      )}
      <Menu
        align="right"
        width={200}
        entries={[
          ...(artifact.threadId
            ? [{ key: "thread", label: "Open its thread", onSelect: () => openThread(artifact.threadId!) }]
            : []),
          ...(artifact.js && themes.data
            ? [
                { kind: "divider" as const },
                { kind: "header" as const, label: "Theme" },
                {
                  key: "theme:default",
                  label: "Default",
                  hint: themeOf(themes.data, null)?.name,
                  checked: !artifact.themeId,
                  onSelect: () => setTheme.mutate({ id: artifact.id, themeId: null }),
                },
                ...themes.data.themes.map((t) => ({
                  key: `theme:${t.id}`,
                  label: t.name,
                  checked: t.id === artifact.themeId,
                  onSelect: () => setTheme.mutate({ id: artifact.id, themeId: t.id }),
                })),
                { kind: "divider" as const },
              ]
            : []),
          { key: "remove", label: "Remove from note", icon: Trash2, onSelect: onRemove },
        ]}
        trigger={({ toggle }) => (
          <button
            type="button"
            title="More"
            onClick={toggle}
            className="flex size-6 items-center justify-center rounded-xs text-ink-3 hover:bg-fill"
          >
            <span className="text-[13px] leading-none">⋯</span>
          </button>
        )}
      />
    </>
  );

  return (
    <div className="flex flex-col">
      <Header
        icon={<Code2 size={14} strokeWidth={1.75} className="text-accent" />}
        title={built ? artifact.title : "New artifact"}
        byline={byline}
      >
        {actions}
      </Header>

      {changing && (
        <ChangeForm
          busy={ask.isPending}
          onCancel={() => setChanging(false)}
          onSubmit={async (text) => {
            await ask.mutateAsync({ id: artifact.id, noteId: artifact.noteId, prompt: text });
            setChanging(false);
          }}
        />
      )}

      {(running || !built) && (
        <div className="flex flex-col gap-3 px-3.5 py-3">
          <div className="ml-auto max-w-[85%] rounded-card bg-fill px-3 py-2 text-[12.5px] leading-[1.5] text-ink select-text">
            {artifact.prompt}
          </div>
          {steps.slice(-6).map((step) =>
            step.type === "tool" ? (
              <div key={step.id} className="flex h-5 min-w-0 items-center gap-2">
                {(() => {
                  const Icon = TOOL_ICONS[step.kind];
                  return <Icon size={13} strokeWidth={1.75} className={step.status === "failed" ? "text-bad" : "text-ink-3"} />;
                })()}
                <span className="shrink-0 text-[12.5px] text-ink-2">{step.title}</span>
                {step.target && <span className="min-w-0 truncate font-mono text-[11.5px] text-ink">{step.target}</span>}
                {step.diff && <Counts added={step.diff.added} removed={step.diff.removed} />}
                {step.status === "running" && <span className="size-1.5 shrink-0 animate-pulse rounded-full bg-accent" />}
              </div>
            ) : null,
          )}
          {pending && pending.type === "approval" && (
            <div className="flex items-center gap-2 rounded-control border border-line bg-sunken px-3 py-2">
              <span className="min-w-0 flex-1 truncate text-[12.5px] text-ink">{pending.title}</span>
              <Button onClick={() => void respond.mutateAsync({ approvalId: pending.id, decision: "deny" })}>Deny</Button>
              <Button variant="primary" onClick={() => void respond.mutateAsync({ approvalId: pending.id, decision: "allowOnce" })}>
                Allow once
              </Button>
            </div>
          )}
          {asked?.type === "question" && (
            <QuestionCard
              key={asked.id}
              questions={asked.questions}
              onAnswer={(answers) => answer.mutateAsync({ itemId: asked.id, answers })}
            />
          )}
          {running && !built && (
            <div className="flex flex-col gap-2 rounded-control bg-sunken p-3">
              <div className="h-2 w-full animate-pulse rounded-full bg-fill-strong" />
              <div className="h-2 w-4/5 animate-pulse rounded-full bg-fill-strong" />
              <div className="h-2 w-3/5 animate-pulse rounded-full bg-fill-strong" />
            </div>
          )}
          {!running && !built && (
            <div className="flex items-center gap-2 text-[12.5px] text-ink-2">
              <span className="flex-1">
                {artifact.threadId ? "The agent stopped before saving the artifact." : "Its thread was deleted before it saved anything."}
              </span>
              {artifact.threadId ? (
                <Button onClick={() => void send.mutateAsync("Finish the artifact and save it with save_artifact.")}>
                  Continue
                </Button>
              ) : (
                <Button onClick={() => void ask.mutateAsync({ id: artifact.id, noteId: artifact.noteId, prompt: artifact.prompt })}>
                  Try again
                </Button>
              )}
            </div>
          )}
        </div>
      )}

      {built && (
        <ArtifactFrame
          artifact={artifact}
          theme={theme}
          title={artifact.title}
          onFix={
            running || !artifact.threadId
              ? undefined
              : (error) =>
                  void ask
                    .mutateAsync({ id: artifact.id, noteId: artifact.noteId, prompt: `Fix the error it hits when it runs: ${error}` })
                    .catch((failure: unknown) => toast(failure instanceof Error ? failure.message : String(failure)))
          }
        />
      )}
      {full && built && <FullView artifact={artifact} theme={theme} onClose={() => setFull(false)} />}
    </div>
  );
}

function Header({
  icon,
  title,
  byline,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  byline?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex h-10 items-center gap-2 border-b border-line pr-2 pl-3.5">
      <span className="flex shrink-0">{icon}</span>
      <span className="min-w-0 shrink truncate font-medium text-ink">{title}</span>
      {byline && <span className="min-w-0 shrink-[2] truncate text-[11.5px] whitespace-nowrap text-ink-3">{byline}</span>}
      <span className="flex-1" />
      {children}
    </div>
  );
}

function ChangeForm({
  busy,
  onCancel,
  onSubmit,
}: {
  busy: boolean;
  onCancel: () => void;
  onSubmit: (text: string) => Promise<void>;
}) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const submit = () =>
    text.trim() && void onSubmit(text.trim()).catch((failure) => setError(String(failure instanceof Error ? failure.message : failure)));
  return (
    <div className="flex flex-col gap-1.5 border-b border-line bg-sunken px-3.5 py-2.5">
      <div className="flex items-center gap-2">
        <input
          autoFocus
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            event.stopPropagation();
            if (event.key === "Enter") submit();
            if (event.key === "Escape") onCancel();
          }}
          placeholder="What should change?"
          className="h-7 min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none select-text placeholder:text-ink-3"
        />
        <button type="button" title="Cancel" onClick={onCancel} className="flex size-6 items-center justify-center rounded-xs text-ink-3 hover:bg-fill">
          <X size={13} strokeWidth={1.75} />
        </button>
        <Button variant="primary" disabled={!text.trim() || busy} onClick={submit}>
          {busy ? <Spinner /> : <Check size={13} strokeWidth={2} />}
          Ask
        </Button>
      </div>
      {error && <p className="m-0 text-[12px] text-bad select-text">{error}</p>}
    </div>
  );
}

function FullView({ artifact, theme, onClose }: { artifact: Artifact; theme: ArtifactTheme | undefined; onClose: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-scrim p-8" onMouseDown={onClose}>
      <div
        onMouseDown={(event) => event.stopPropagation()}
        className="flex h-full w-full max-w-[1200px] flex-col overflow-hidden rounded-sheet border border-line bg-lifted shadow-sheet"
      >
        <div className="flex h-11 shrink-0 items-center gap-2 border-b border-line pr-2 pl-4">
          <Code2 size={14} strokeWidth={1.75} className="text-accent" />
          <span className="flex-1 font-medium">{artifact.title}</span>
          <button type="button" title="Close" onClick={onClose} className="flex size-7 items-center justify-center rounded-control text-ink-3 hover:bg-fill">
            <X size={14} strokeWidth={1.75} />
          </button>
        </div>
        <ArtifactFrame fill artifact={artifact} theme={theme} title={artifact.title} />
      </div>
    </div>
  );
}

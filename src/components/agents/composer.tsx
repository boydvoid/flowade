// The composer: the text box and its three pickers (provider and model, permission
// mode, branch).
import { unsent, useChatDraft } from "@/lib/chat-draft";
import { useSent } from "@/lib/sent";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, Brain, Check, Download, GitBranch, LoaderCircle, Mic, MicOff, Paperclip, Plus, Square, X } from "lucide-react";
import { openDialog } from "@/lib/native";
import type {
  Attachment,
  BranchChoice,
  Effort,
  Mode,
  Model,
  Provider,
} from "@shared/protocol";
import {
  IMAGE_EXTENSIONS,
  ImageThumb,
  keepBlob,
  ThumbPlaceholder,
  useFileDrop,
} from "./images";
import { useSkillMenu, type SkillsOf } from "./skill-menu";
import { useAppearance } from "@/lib/appearance";
import { useAtWork } from "@/lib/at-work";
import { useCharacter } from "@/lib/characters";
import { newFeel, pressed, sent as sentOff, type Mood } from "@/lib/box/feel";
import type { Shape } from "@/lib/blob/shapes";
import { spring } from "@/lib/motion";
import { openMicrophoneSettings } from "@/lib/speech";
import { useDictation } from "@/lib/use-dictation";
import { cn } from "@/lib/utils";
import { keepPath, VIDEO_EXTENSIONS } from "@/lib/video";
import { Blob } from "@/components/blob";
import { BoxBody } from "@/components/box";
import { Menu, Picker, type MenuEntry } from "@/components/menu";
import { hostCall } from "@/lib/host";
import { providersKey, useProviders } from "@/lib/providers";
import { useApp } from "@/lib/store";
import { MODE_LABELS, useBranches } from "@/lib/threads";

/** "Claude" for Claude Code: the composer names the provider, not its CLI. */
export function shortName(provider: Provider | undefined, id: string) {
  if (!provider) return id;
  return provider.name.replace(/ (Code|CLI|Agent)$/, "");
}

const runnable = (p: Provider) =>
  p.adapter !== "acp" &&
  p.state !== "notInstalled" &&
  p.state !== "unsupported" &&
  p.state !== "updateNeeded";

/** The providers threads can run on, with their models once loaded. */
export function useRunnableProviders() {
  const providers = useProviders();
  const list = (providers.data?.providers ?? []).filter(runnable);
  const usable = list.filter(
    (p) => p.state === "connected" || p.state === "unknown",
  );
  const models = useQueries({
    queries: usable.map((p) => ({
      queryKey: ["models", p.id],
      queryFn: async () =>
        (await hostCall("models.list", { providerId: p.id })).models,
      staleTime: 10 * 60_000,
    })),
  });
  const modelsFor = (id: string): Model[] | undefined =>
    models[usable.findIndex((p) => p.id === id)]?.data;
  return { list, usable, modelsFor, loading: providers.isLoading };
}

/** The models listed at the top: the current ones, not the default alias or pinned older versions. */
export function menuModels(models: Model[]): Model[] {
  return models.filter((m) => m.id !== "default" && !m.older);
}

export function modelName(models: Model[] | undefined, model: string | null) {
  if (!models) return model ?? "";
  const found = model
    ? models.find((m) => m.id === model)
    : models.find((m) => m.isDefault);
  return found?.name ?? model ?? models[0]?.name ?? "";
}

/** The model a thread runs: the one chosen, or the provider's default. */
export function currentModel(models: Model[] | undefined, model: string | null): Model | undefined {
  if (!models) return undefined;
  const chosen = model ? models.find((m) => m.id === model) : models.find((m) => m.isDefault);
  if (!chosen?.isDefault || chosen.id !== "default") return chosen;
  // Claude's "default" stands for one of its aliases; the alias has the details.
  return models.find((m) => m.id !== "default" && !m.older && m.name === chosen.name) ?? chosen;
}

/** Updating a provider's CLI from the model menu, when a newer one is out. */
function useCliUpdate(provider: Provider | undefined) {
  const client = useQueryClient();
  const latest = useQuery({
    queryKey: ["providerLatest", provider?.id, provider?.version],
    queryFn: () => hostCall("providers.latest", { id: provider!.id }),
    enabled: Boolean(provider && provider.state === "connected" && provider.id === "claude"),
    staleTime: 6 * 60 * 60_000,
  });
  const update = useMutation({
    mutationFn: () => hostCall("providers.update", { id: provider!.id }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: providersKey });
      void client.invalidateQueries({ queryKey: ["models"] });
      void client.invalidateQueries({ queryKey: ["providerLatest"] });
    },
  });
  return { latest: latest.data, update };
}

export function ProviderModelPicker({
  providerId,
  model,
  onChange,
  placement,
  open,
  onOpenChange,
}: {
  providerId: string | null;
  model: string | null;
  onChange: (providerId: string, model: string | null) => void;
  placement: "below" | "above";
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const { list, modelsFor } = useRunnableProviders();
  const openSettings = useApp((s) => s.openSettings);
  const current = list.find((p) => p.id === providerId);
  const [older, setOlder] = useState<Record<string, boolean>>({});
  const claude = list.find((p) => p.id === "claude");
  const { latest, update } = useCliUpdate(claude);

  const entries = (query: string): MenuEntry[] => {
    const out: MenuEntry[] = [];
    const matches = (m: Model) => m.name.toLowerCase().includes(query) || m.id.toLowerCase().includes(query);
    for (const provider of list) {
      const section: MenuEntry[] = [];
      const models = modelsFor(provider.id);
      const choose = (m: Model): MenuEntry => {
        const defaultName = models?.find((x) => x.isDefault)?.name;
        const chosen = provider.id === providerId && (model === m.id || (!model && (m.isDefault || m.name === defaultName)));
        return {
          key: `${provider.id}:${m.id}`,
          label: m.name,
          hint: m.available ? (m.name === defaultName ? "Default" : m.hint) : "Not on your plan",
          disabled: !m.available,
          checked: chosen,
          onSelect: () => onChange(provider.id, m.id),
        };
      };
      if (provider.state === "signedOut") {
        if (!query) section.push({ key: `${provider.id}:signin`, label: "Sign in to use", onSelect: () => openSettings("providers") });
      } else if (!models) {
        if (!query) section.push({ key: `${provider.id}:loading`, label: "Loading models…", disabled: true, onSelect: () => {} });
      } else if (models.length === 0) {
        if (!query || "default model".includes(query))
          section.push({
            key: `${provider.id}:default`,
            label: "Default model",
            checked: provider.id === providerId && !model,
            onSelect: () => onChange(provider.id, null),
          });
      } else if (query) {
        // A search looks through every model, older versions included, newest first.
        section.push(...[...menuModels(models), ...models.filter((m) => m.older)].filter(matches).map(choose));
      } else {
        if (provider === claude && latest?.canUpdate)
          section.push({
            key: "update",
            label: update.isPending ? "Updating Claude Code…" : update.isError ? "Couldn't update. Try again" : "Update Claude Code",
            hint: update.isPending ? "" : `${latest.latest ?? ""} has newer models`,
            icon: Download,
            tone: "accent",
            keepOpen: true,
            disabled: update.isPending,
            onSelect: () => update.mutate(),
          });
        section.push(...menuModels(models).map(choose));
        const pinned = models.filter((m) => m.older);
        const chosenOlder = pinned.some((m) => provider.id === providerId && m.id === model);
        if (pinned.length) {
          const shown = older[provider.id] ?? chosenOlder;
          section.push({
            key: `${provider.id}:older`,
            label: "Older models",
            hint: shown ? "" : String(pinned.length),
            expander: shown ? "open" : "closed",
            keepOpen: true,
            onSelect: () => setOlder((o) => ({ ...o, [provider.id]: !shown })),
          });
          if (shown) section.push(...pinned.map(choose));
        }
      }
      if (!section.length) continue;
      if (out.length) out.push({ kind: "divider" });
      const shownModels = section.filter((e) => e.kind === undefined && "label" in e && !String(e.key).endsWith(":older")).length;
      out.push({
        kind: "header",
        label: query && models ? `${provider.name} · ${shownModels} of ${models.filter((m) => m.id !== "default").length}` : provider.plan ? `${provider.name} · ${provider.plan}` : provider.name,
      });
      out.push(...section);
    }
    if (!query) {
      out.push({ kind: "divider" });
      out.push({ key: "connect", label: "Connect another provider", icon: Plus, onSelect: () => openSettings("providers") });
    }
    return out;
  };

  return (
    <Menu
      placement={placement}
      width={320}
      entries={entries}
      search="Search models"
      open={open}
      onOpenChange={onOpenChange}
      trigger={({ toggle }) => (
        <Picker onClick={toggle}>
          {current ? (
            <>
              <span className="text-ink in-data-[tight~=provider]:hidden">{shortName(current, current.id)}</span>
              <span className="text-ink-2">{modelName(modelsFor(current.id), model)}</span>
            </>
          ) : (
            <span className="text-ink-2">Choose a provider</span>
          )}
        </Picker>
      )}
    />
  );
}

export const EFFORT_LABELS: Record<Effort, { label: string; hint: string }> = {
  low: { label: "Low", hint: "Fastest, lighter reasoning" },
  medium: { label: "Medium", hint: "Everyday tasks" },
  high: { label: "High", hint: "Complex problems" },
  xhigh: { label: "Extra", hint: "Deeper reasoning" },
  max: { label: "Max", hint: "Hardest problems, slowest" },
};

/**
 * How hard the model thinks, beside the send button so it can change per message. The
 * level holds for the messages after it until changed. ⇧⌘E steps to the next level.
 */
export function EffortPicker({
  providerId,
  model,
  effort,
  onChange,
  placement,
}: {
  providerId: string | null;
  model: string | null;
  effort: Effort | null;
  onChange: (effort: Effort | null) => void;
  placement: "below" | "above";
}) {
  const { modelsFor } = useRunnableProviders();
  const chosen = currentModel(providerId ? modelsFor(providerId) : undefined, model);
  const levels = chosen?.efforts ?? [];
  const ref = useRef<HTMLDivElement>(null);
  // A level the model doesn't take shows as the nearest one it does.
  const shown = effort && !levels.includes(effort) ? nearest(levels, effort) : effort;

  useEffect(() => {
    if (!levels.length) return;
    const onKey = (event: KeyboardEvent) => {
      if (!(event.metaKey && event.shiftKey && event.key.toLowerCase() === "e")) return;
      // Only the composer being typed in.
      const composer = ref.current?.closest("[data-composer]");
      if (!composer?.contains(document.activeElement)) return;
      event.preventDefault();
      const at = shown ? levels.indexOf(shown) : -1;
      onChange(levels[(at + 1) % levels.length]!);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [levels, shown, onChange]);

  if (!levels.length) return null;
  const fallback = chosen?.defaultEffort;
  const entries: MenuEntry[] = [
    { kind: "header", label: `Effort · ${chosen?.name ?? ""}` },
    {
      key: "default",
      label: "Default",
      hint: fallback ? EFFORT_LABELS[fallback].label : "The model's own",
      checked: !shown,
      onSelect: () => onChange(null),
    },
    ...levels.map((level) => ({
      key: level,
      label: EFFORT_LABELS[level].label,
      hint: EFFORT_LABELS[level].hint,
      checked: shown === level,
      onSelect: () => onChange(level),
    })),
  ];
  return (
    <div ref={ref}>
      <Menu
        placement={placement}
        align="right"
        width={280}
        entries={entries}
        trigger={({ toggle }) => (
          <Picker onClick={toggle} title="Effort for the next message (⇧⌘E)">
            <Brain size={13} strokeWidth={1.75} className="text-ink-3" />
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={shown ?? "default"}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={spring}
                className="text-ink-2 in-data-[tight~=effort]:hidden"
              >
                {shown ? EFFORT_LABELS[shown].label : fallback ? EFFORT_LABELS[fallback].label : "Effort"}
              </motion.span>
            </AnimatePresence>
          </Picker>
        )}
      />
    </div>
  );
}

const ORDER: Effort[] = ["low", "medium", "high", "xhigh", "max"];

function nearest(levels: Effort[], effort: Effort): Effort | null {
  const want = ORDER.indexOf(effort);
  let best: Effort | null = null;
  for (const level of levels) if (ORDER.indexOf(level) <= want) best = level;
  return best ?? levels[0] ?? null;
}

export function ModePicker({
  mode,
  onChange,
  placement,
}: {
  mode: Mode;
  onChange: (mode: Mode) => void;
  placement: "below" | "above";
}) {
  const entries: MenuEntry[] = (Object.keys(MODE_LABELS) as Mode[]).map(
    (key) => ({
      key,
      label: MODE_LABELS[key].label,
      hint: MODE_LABELS[key].hint,
      checked: key === mode,
      onSelect: () => onChange(key),
    }),
  );
  return (
    <Menu
      placement={placement}
      width={300}
      entries={entries}
      trigger={({ toggle }) => (
        <Picker onClick={toggle}>{MODE_LABELS[mode].label}</Picker>
      )}
    />
  );
}

export function BranchPicker({
  folder,
  choice,
  onChange,
  placement,
}: {
  folder: string | null;
  choice: BranchChoice;
  onChange: (choice: BranchChoice) => void;
  placement: "below" | "above";
}) {
  const git = useBranches(folder);
  if (!git.data?.isRepo) return null;
  const { current, branches } = git.data;
  const label =
    choice.kind === "worktree"
      ? "new worktree"
      : choice.kind === "existing"
        ? choice.name
        : (current ?? "detached");
  const entries: MenuEntry[] = [{ kind: "header", label: "Branches" }];
  for (const name of branches.slice(0, 12)) {
    const isCurrent = name === current;
    entries.push({
      key: name,
      label: name,
      mono: true,
      icon: GitBranch,
      hint: isCurrent ? undefined : "worktree",
      checked: isCurrent
        ? choice.kind === "current"
        : choice.kind === "existing" && choice.name === name,
      onSelect: () =>
        onChange(isCurrent ? { kind: "current" } : { kind: "existing", name }),
    });
  }
  entries.push({ kind: "divider" });
  entries.push({
    key: "worktree",
    label: "New worktree",
    icon: Plus,
    hint: "Its own copy and branch",
    checked: choice.kind === "worktree",
    onSelect: () => onChange({ kind: "worktree", base: current }),
  });
  return (
    <Menu
      placement={placement}
      entries={entries}
      trigger={({ toggle }) => (
        <Picker onClick={toggle}>
          <GitBranch size={12} strokeWidth={1.75} className="text-ink-3" />
          <span className="font-mono text-[11.5px] text-ink-2">{label}</span>
        </Picker>
      )}
    />
  );
}

/** The agent's mood in the box, from what its thread does. */
function useMood(threadId: string | undefined, busy: boolean | undefined): Mood {
  const is = useAtWork((s) => (threadId ? s.byThread[threadId]?.is : undefined));
  return is && is !== "rest" ? is : busy ? "think" : "rest";
}

/** What its head is colored by when it has something to say. */
const TONES: Partial<Record<Mood, string>> = { ask: "var(--warn)", done: "var(--ok)", failed: "var(--bad)" };
/** The mood as the character without a box has it, which has no shape for some. */
const asShape = (mood: Mood): Shape => (mood === "work" ? "think" : /^(sleep|listen|finish|lost)$/.test(mood) ? "rest" : (mood as Shape));
/** Moods in which its head is its own. In the others it is what the agent does, and has more room, always the same so nothing moves between two steps. */
const OWN: Mood[] = ["rest", "sleep", "listen", "finish", "work", "failed", "lost"];

/** What gives way in the row under the text when there is little room, one after the other. At last it takes two lines. */
const TIGHT = ["branch", "meter", "effort", "provider", "arrows", "wrap"];

/** Keeps the row under the text inside the box, whatever the font and however long its words are. */
function useFit() {
  const row = useRef<HTMLDivElement>(null);
  const theme = useAppearance((s) => s.worn.theme);
  useLayoutEffect(() => {
    const el = row.current!;
    const fit = () => {
      delete el.dataset.tight;
      for (let i = 1; i <= TIGHT.length; i++) {
        if (el.lastElementChild!.getBoundingClientRect().right <= el.getBoundingClientRect().right + 0.5) return;
        el.dataset.tight = TIGHT.slice(0, i).join(" ");
      }
    };
    fit();
    const size = new ResizeObserver(fit);
    size.observe(el);
    // Another model, more context used, or its buttons while you speak.
    const words = new MutationObserver(fit);
    words.observe(el, { childList: true, characterData: true, subtree: true });
    document.fonts.addEventListener("loadingdone", fit);
    return () => {
      size.disconnect();
      words.disconnect();
      document.fonts.removeEventListener("loadingdone", fit);
    };
  }, [theme]);
  return row;
}

/** Whether the box is put away, with only the agent's head over the edge of the screen, and how to change that. Null where it can't be. */
export const Tucked = createContext<{ is: boolean; set: (is: boolean) => void } | null>(null);

const ROUND = "flex size-7 shrink-0 items-center justify-center rounded-full";

/**
 * Where you write to an agent, as the agent itself or a plain box, with the pickers underneath (design/components/Alive.html).
 * Return sends; Shift-Return is a new line.
 */
export function Composer({
  placeholder: hint,
  pickers,
  onSubmit,
  onEmptySubmit,
  running,
  onStop,
  disabled,
  autoFocus,
  busy,
  top,
  beforeSend,
  initial = "",
  threadId,
  skillsOf,
  plain: small = false,
  keep,
  drafts = Boolean(top),
}: {
  /** Keeps what is typed under this name while the box is gone, as when the chat goes somewhere else. */
  keep?: string;
  /** Whether it takes the messages that buttons elsewhere start. The chat does. */
  drafts?: boolean;
  /** The thread it writes to, whose agent it is. */
  threadId?: string;
  /** Whose skills a slash lists. */
  skillsOf?: SkillsOf;
  /** Only a box, where there is no room for the agent. */
  plain?: boolean;
  /** The text it starts with. */
  initial?: string;
  /** Controls beside the send button, such as effort, which can change per message. */
  beforeSend?: ReactNode;
  /** A row above the text, such as what the chat column is working on. */
  top?: ReactNode;
  placeholder: string;
  pickers: ReactNode;
  /** The text, and any images and videos pasted, dropped or picked. Throwing keeps both in the box. */
  onSubmit: (text: string, images: Attachment[]) => void | Promise<unknown>;
  /** Return on an empty box, such as allowing a waiting approval. */
  onEmptySubmit?: () => void;
  running?: boolean;
  onStop?: () => void;
  disabled?: boolean;
  autoFocus?: boolean;
  busy?: boolean;
}) {
  const [text, setText] = useState(() => initial || (keep && unsent.get(keep)) || "");
  useEffect(() => {
    if (!keep) return;
    if (text) unsent.set(keep, text);
    else unsent.delete(keep);
  }, [keep, text]);
  const [images, setImages] = useState<Attachment[]>([]);
  /** Images still being read, shown as placeholders. */
  const [reading, setReading] = useState(0);
  const [refused, setRefused] = useState<string | null>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  /** The same text behind the box, which says where the caret is, and shows what is being said. */
  const mirror = useRef<HTMLDivElement>(null);
  const [feel] = useState(newFeel);
  /** Without WebGL it is a plain box. */
  const [undrawn, setUndrawn] = useState(false);
  const chosen = useAppearance((s) => s.box);
  const plain = small || undrawn || chosen === "plain";
  const row = useFit();
  const { voice, listening, blocked, time, start, finish, discard } = useDictation({ box, text, setText, feel, onError: setRefused });
  const skills = useSkillMenu({ of: skillsOf, text, setText, box });
  const mood = useMood(threadId, busy);
  feel.is = voice ?? mood;
  const who = useCharacter(skillsOf?.providerId);
  const tucked = useContext(Tucked);
  const away = Boolean(tucked?.is);
  feel.tucked = away;
  const back = useRef(() => {});
  back.current = () => away && tucked!.set(false);
  // You see what you say.
  useEffect(() => {
    if (voice) back.current();
  }, [voice]);
  const draft = useChatDraft((s) => (drafts ? s.text : null));
  useEffect(() => {
    if (draft === null) return;
    useChatDraft.setState({ text: null });
    discard();
    back.current();
    setText(draft);
    requestAnimationFrame(() => {
      box.current?.focus();
      box.current?.setSelectionRange(draft.length, draft.length);
    });
  }, [draft, discard]);
  // Something sent here from a design gets the keyboard, to say what to do with it.
  const sentHere = useSent((s) => (keep ? (s.byChat[keep]?.length ?? 0) : 0));
  const asked = useSent((s) => (keep && s.asked?.chat === keep ? s.asked.n : 0));
  const answered = useRef(asked);
  useEffect(() => {
    if (answered.current === asked) return;
    answered.current = asked;
    if (!asked) return;
    back.current();
    // Once it is back, as it can't be typed in before.
    requestAnimationFrame(() => box.current?.focus({ preventScroll: true }));
  }, [asked]);
  const placeholder = sentHere ? `What should I do with ${sentHere > 1 ? "these" : "this"}?` : hint;
  const frame = useRef<HTMLDivElement>(null);

  const attach = (work: Promise<Attachment>[]) => {
    if (!work.length) return;
    setRefused(null);
    setReading((n) => n + work.length);
    // Added together, in the order they were dropped or pasted; any refused one is named.
    void Promise.allSettled(work).then((results) => {
      const kept = results.flatMap((r) =>
        r.status === "fulfilled" ? [r.value] : [],
      );
      const failed = results.find(
        (r): r is PromiseRejectedResult => r.status === "rejected",
      );
      setImages((list) => [...list, ...kept]);
      if (failed)
        setRefused(
          failed.reason instanceof Error
            ? failed.reason.message
            : String(failed.reason),
        );
      setReading((n) => n - work.length);
    });
    box.current?.focus();
  };
  const { over, dropProps } = useFileDrop({
    onPaths: (paths) =>
      attach(paths.map(keepPath)),
    onFiles: (files) => attach(files.map(keepBlob)),
  });
  const pick = async () => {
    const chosen = await openDialog({
      multiple: true,
      title: "Attach images or videos",
      filters: [{ name: "Images and videos", extensions: [...IMAGE_EXTENSIONS, ...VIDEO_EXTENSIONS] }],
    });
    const paths = Array.isArray(chosen) ? chosen : chosen ? [chosen] : [];
    attach(paths.map(keepPath));
  };

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => {
      el.style.height = "auto";
      el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
    };
    fit();
    // The text wraps differently as a split slides open or its edge is dragged.
    let width = el.clientWidth;
    const watch = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      fit();
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, [text]);

  const see = useCallback(() => {
    const [area, behind, whole] = [box.current, mirror.current, frame.current];
    const words = behind?.firstChild;
    if (!area || !words || !whole) return;
    const at = voice ? words.textContent!.length - 1 : Math.min(area.selectionEnd, words.textContent!.length - 1);
    const range = document.createRange();
    range.setStart(words, at);
    range.setEnd(words, at + 1);
    const caret = range.getClientRects()[0];
    const from = whole.getBoundingClientRect();
    const by = from.width / whole.offsetWidth || 1;
    if (caret) feel.caret = [(caret.left - from.left) / by, (caret.top + caret.height / 2 - from.top) / by - (voice ? 0 : area.scrollTop)];
  }, [feel, voice]);
  useLayoutEffect(see, [see, text]);
  useEffect(() => {
    const onMove = () => document.activeElement === box.current && see();
    document.addEventListener("selectionchange", onMove);
    return () => document.removeEventListener("selectionchange", onMove);
  }, [see]);

  const submit = async () => {
    // What is still being said goes along.
    const value = (voice ? await finish() : text)?.trim();
    if (value === undefined) return;
    if (!value && !images.length) {
      onEmptySubmit?.();
      return;
    }
    if (disabled || busy || reading > 0) return;
    const sent = images;
    sentOff(feel);
    setText("");
    setImages([]);
    setRefused(null);
    try {
      await onSubmit(value, sent);
    } catch {
      if (keep) unsent.set(keep, value);
      setText(value);
      setImages(sent);
    }
  };

  const canSend =
    (voice === "listen" || text.trim().length > 0 || images.length > 0) &&
    voice !== "finish" &&
    reading === 0 &&
    !disabled &&
    !busy;

  return (
    <div
      ref={frame}
      data-composer
      data-plain={plain || undefined}
      {...dropProps}
      onFocus={() => (feel.focus = true)}
      onBlur={() => (feel.focus = false)}
      className={cn(
        "group/box relative",
        plain
          ? cn(
              "rounded-card border bg-lifted shadow-panel transition-colors duration-150",
              over ? "border-dashed border-accent bg-accent-soft" : "border-line-control focus-within:border-accent focus-within:ring-1 focus-within:ring-accent",
            )
          : cn("transition-[margin] duration-350 ease-[cubic-bezier(0.3,0.8,0.3,1)] motion-reduce:transition-none", voice === "listen" ? "mt-[62px]" : voice || OWN.includes(mood) ? (who ? "mt-[54px]" : "mt-9") : "mt-[66px]"),
      )}
    >
      {!plain && <BoxBody box={frame} feel={feel} over={over} tone={voice ? undefined : TONES[mood]} who={who} onPlain={() => setUndrawn(true)} />}
      {!away && !voice && skills.menu}
      {/* Its head. A plain box has none, so it gets one while it is away. */}
      {tucked && (away || !plain) && (
        <button
          type="button"
          data-box-head
          title={away ? "Show the message box (⌘J)" : "Hide the message box"}
          aria-label={away ? "Show the message box" : "Hide the message box"}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => tucked.set(!away)}
          className="absolute -top-[46px] left-[30px] flex h-12 w-16 items-end justify-center rounded-card outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          {plain && <Blob is={asShape(mood)} size={44} />}
        </button>
      )}
      <div
        data-room
        inert={away}
        // A click beside the text is for the text.
        onMouseDown={(event) => {
          if (!(event.target as Element).hasAttribute("data-room")) return;
          event.preventDefault();
          box.current?.focus();
        }}
        className={cn("relative flex cursor-text flex-col", plain ? "pt-3 pr-2 pb-2 pl-3.5" : "pt-[19px] pr-3 pb-[11px] pl-[18px]")}
      >
        {top && <div data-box-extra className="relative mb-2.5 -ml-1 flex cursor-default flex-wrap items-center gap-1 empty:hidden">{top}</div>}
        <AnimatePresence initial={false}>
          {(images.length > 0 || reading > 0) && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={spring}
              className="overflow-hidden"
            >
              <div className="flex flex-wrap gap-2 pb-2.5">
                <AnimatePresence initial={false}>
                  {images.map((image) => (
                    <ImageThumb
                      key={image.id}
                      attachment={image}
                      width={88}
                      height={56}
                      onRemove={() => setImages((list) => list.filter((i) => i.id !== image.id))}
                    />
                  ))}
                </AnimatePresence>
                {Array.from({ length: reading }, (_, i) => (
                  <ThumbPlaceholder key={`reading-${i}`} width={88} height={56} />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div data-box-text className="relative mb-3 overflow-hidden">
          <textarea
            ref={box}
            value={text}
            rows={1}
            autoFocus={autoFocus}
            readOnly={voice !== null}
            aria-label="Message"
            placeholder={over ? "Drop images or videos to attach them" : voice === "listen" ? "Listening" : placeholder}
            onChange={(event) => {
              setText(event.target.value);
              skills.look();
              const { inputType, data } = event.nativeEvent as InputEvent;
              pressed(feel, inputType?.startsWith("delete") ? "less" : /[\s.,!?]/.test(data ?? " ") ? "word" : "letter");
            }}
            onPaste={(event) => {
              const files = [...event.clipboardData.items]
                .filter((item) => item.kind === "file" && /^(image|video)\//.test(item.type))
                .map((item) => item.getAsFile())
                .filter((file): file is File => file !== null);
              if (!files.length) return;
              event.preventDefault();
              attach(files.map(keepBlob));
            }}
            onSelect={skills.look}
            {...skills.aria}
            onKeyDown={(event) => {
              if (skills.onKey(event)) return;
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                if (voice !== "finish") void submit();
              }
            }}
            className={cn(
              "block max-h-[220px] min-h-[1.5em] w-full resize-none bg-transparent p-0 leading-[1.5] wrap-anywhere outline-none [scrollbar-width:none] select-text",
              voice ? "text-transparent caret-transparent" : "text-ink",
              over ? "placeholder:text-accent" : "placeholder:text-ink-3",
            )}
          />
          {/* Kept to the end while you speak, as the words come in there. */}
          <div aria-hidden className={cn("pointer-events-none absolute inset-0 flex flex-col", voice ? "justify-end" : "invisible")}>
            <div ref={mirror} className="w-full leading-[1.5] wrap-anywhere whitespace-pre-wrap text-ink">
              {`${listening ? listening.before : text}\u200b`}
              {listening?.maybe && <span className="text-ink-3">{listening.maybe}</span>}
              {listening?.after}
            </div>
          </div>
        </div>
        {refused && <p className="m-0 pb-2 text-[12px] text-bad">{refused}</p>}
        {blocked && (
          <p role="status" className="m-0 pb-2 text-[12.5px] leading-[1.5] text-ink-2">
            FlowADE isn't allowed to use the microphone.{" "}
            <button type="button" onClick={() => void openMicrophoneSettings().catch(() => {})} className="text-ink underline underline-offset-2">
              Open System Settings
            </button>
          </p>
        )}
        <div data-box-extra className="-ml-1.5">
          <div ref={row} data-room className="flex min-w-0 items-center gap-1 data-[tight~=wrap]:flex-wrap">
            {voice ? (
              <>
                <button
                  type="button"
                  title="Discard what you said (esc)"
                  disabled={voice === "finish"}
                  onClick={discard}
                  className={cn(ROUND, "text-ink-2 hover:bg-fill hover:text-ink disabled:invisible")}
                >
                  <X size={15} strokeWidth={1.75} />
                </button>
                <time className="text-ink-2 tabular-nums">{time}</time>
                <div data-room className="flex-1" />
              </>
            ) : (
              <>
                {pickers}
                <div data-room className="min-w-2 flex-1 self-stretch" />
              </>
            )}
            <div className="ml-auto flex shrink-0 items-center gap-1">
              {!voice && (
                <>
                  {beforeSend}
                  <button type="button" title="Attach images or videos" onClick={() => void pick()} className={cn(ROUND, "text-ink-2 transition-colors hover:bg-fill hover:text-ink")}>
                    <Paperclip size={15} strokeWidth={1.75} />
                  </button>
                </>
              )}
              <button
                type="button"
                title={voice ? "Done (⇧⌘D)" : "Dictate (⇧⌘D)"}
                aria-pressed={voice === "listen"}
                disabled={voice === "finish"}
                // The keyboard stays with the text.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => void (voice ? finish() : start())}
                className={cn(ROUND, voice ? "bg-fill-strong text-ink" : "text-ink-2 transition-colors hover:bg-fill hover:text-ink")}
              >
                {voice === "listen" ? (
                  <Check size={15} strokeWidth={1.75} />
                ) : voice ? (
                  <LoaderCircle size={15} strokeWidth={1.75} className="animate-spin" />
                ) : blocked ? (
                  <MicOff size={15} strokeWidth={1.75} />
                ) : (
                  <Mic size={15} strokeWidth={1.75} />
                )}
              </button>
              {running && onStop && !canSend && !voice ? (
                <button type="button" title="Stop" onClick={onStop} className={cn(ROUND, "bg-accent text-on-accent hover:opacity-85")}>
                  <Square size={10} fill="currentColor" strokeWidth={0} />
                </button>
              ) : (
                <button
                  type="button"
                  title="Send"
                  disabled={!canSend}
                  onClick={() => void submit()}
                  className={cn(ROUND, "bg-accent text-on-accent disabled:bg-fill-strong disabled:text-ink-3")}
                >
                  <ArrowUp size={15} strokeWidth={2} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Comments and agent chats on the canvas, each with a pin on what it is about. A comment is
// a note with replies, and no agent reads it. A chat is a thread like any other.
import { forwardRef, useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, Check, Component, MessageCircle, PanelRight, Plus, Trash2, X, type LucideIcon } from "lucide-react";
import { AgentIcon } from "@/components/agent-icon";
import { Button } from "@/components/ui";
import { useOpenChat } from "@/lib/sent";
import { DEFAULT_MODE, type Canvas, type CanvasFrame, type DesignComment, type DesignPin } from "@shared/protocol";
import { defaultModel, ThreadView, usePreferredProvider } from "@/components/agents/agents";
import { Composer, ProviderModelPicker, shortName, useRunnableProviders } from "@/components/agents/composer";
import { STATUS_LABELS, StatusMark } from "@/components/agents/parts";
import { askConfirm, toast } from "@/components/overlays";
import { askText, hitName, pickedIn, pinOf, useCommentActions, useComments, type Selection } from "@/lib/designs";
import { hostCall } from "@/lib/host";
import { ease, pop } from "@/lib/motion";
import { usePanels } from "@/lib/panels";
import { ago, useCreateThread, useProjects, useThreads } from "@/lib/threads";
import { toScreen, type Box, type Viewport } from "@/lib/viewport";

/** What the bubble on the canvas holds: something being written, or a comment or chat that is there. `text` is what it starts with. */
export type Talk = { kind: "new"; to: "agent" | "people"; text?: string } | { kind: "thread"; id: string } | { kind: "comment"; id: string };

/** How big a pin is. */
export const PIN = 30;
const NEW_WIDTH = 320;
/** How far the model menu of a new chat goes to the right. */
const MENU_REACH = 400;
const CHAT_WIDTH = 420;
const CHAT_HEIGHT = 480;
const COMMENT_HEIGHT = 360;

type Pinned = { kind: "thread" | "comment"; id: string; pin: DesignPin; createdAt: string; title: string; note: string; face: ReactNode };

/** The comments and chats with a pin on a canvas, oldest first. */
export function usePins(canvasId: string): Pinned[] {
  const threads = useThreads().data ?? [];
  const comments = useComments(canvasId).data ?? [];
  return [
    ...threads.flatMap((t): Pinned[] =>
      t.pin?.canvasId === canvasId && !t.pin.resolvedAt
        ? [{ kind: "thread", id: t.id, pin: t.pin, createdAt: t.createdAt, title: t.title, note: t.outcome ?? STATUS_LABELS[t.status], face: <StatusMark status={t.status} agent={t.providerId} /> }]
        : [],
    ),
    ...comments.map((c): Pinned => {
      const replies = c.messages.length - 1;
      return {
        kind: "comment",
        id: c.id,
        pin: c.pin,
        createdAt: c.createdAt,
        title: c.messages[0]!.text,
        note: `${ago(c.updatedAt)}${replies ? ` · ${replies} ${replies === 1 ? "reply" : "replies"}` : ""}`,
        face: <MessageCircle size={15} strokeWidth={2} className="text-accent" />,
      };
    }),
  ].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/** Where a pin points, on the screen, and the elements it is about. */
export type Spot = Pinned & { x: number; y: number; boxes: Box[] };

const within = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/** Pins go on the top right corner of their first element, and beside each other when they share it. */
export function pinSpots(
  pins: Pinned[],
  frames: CanvasFrame[],
  found: Record<string, Record<string, Box | null>>,
  view: Viewport,
): Spot[] {
  const taken = new Map<string, number>();
  return pins.flatMap((pinned) => {
    const boxes = pinned.pin.elements.flatMap((element, i) => {
      const frame = frames.find((f) => f.id === element.frameId);
      if (!frame) return [];
      const box = !element.anchor
        ? { x: 0, y: 0, width: frame.width, height: frame.height }
        : (found[frame.id]?.[`${pinned.id}/${i}`] ?? element.box);
      // An element scrolled out of its frame keeps its pin at the edge.
      const left = within(box.x, 0, frame.width);
      const top = within(box.y, 0, frame.height);
      const right = within(box.x + box.width, 0, frame.width);
      const bottom = within(box.y + box.height, 0, frame.height);
      return [toScreen(view, { x: frame.x + left, y: frame.y + top, width: right - left, height: bottom - top })];
    });
    const [first] = boxes;
    if (!first) return [];
    const key = `${Math.round((first.x + first.width) / 8)}:${Math.round(first.y / 8)}`;
    const beside = taken.get(key) ?? 0;
    taken.set(key, beside + 1);
    return [{ ...pinned, boxes, x: first.x + first.width + beside * (PIN + 4), y: first.y }];
  });
}

/** The shape of a comment: round, with the corner that points at its element. */
const SHAPE = "rounded-full rounded-bl-[4px]";

export function Pin({ spot, open, onPeek, onOpen }: { spot: Spot; open: boolean; onPeek: (on: boolean) => void; onOpen: () => void }) {
  const { kind, id, title, note, face, x, y } = spot;
  const [near, setNear] = useState(false);
  const peek = (on: boolean) => {
    setNear(on);
    onPeek(on);
  };
  return (
    <motion.button
      type="button"
      data-pin={id}
      aria-label={`${kind === "thread" ? "Chat" : "Comment"}: ${title}. ${note}`}
      initial={{ opacity: 0, scale: 0.6 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={ease}
      onPointerDown={(event) => event.stopPropagation()}
      onPointerMove={(event) => event.stopPropagation()}
      onPointerEnter={() => peek(true)}
      onPointerLeave={() => peek(false)}
      onClick={onOpen}
      className={`absolute flex origin-bottom-left items-center border bg-lifted p-[7px] text-left shadow-sheet ${near || open ? "z-10" : ""} ${open ? "border-accent ring-1 ring-accent" : "border-line-strong"} ${near && !open ? "rounded-[15px] rounded-bl-[4px]" : SHAPE}`}
      // The corner stays on its element while it grows.
      style={{ left: x, bottom: `calc(100% - ${y}px)`, minHeight: PIN, minWidth: PIN }}
    >
      <span className="self-start">
        {face}
      </span>
      {near && !open && (
        <span className="flex max-w-[220px] flex-col pr-1.5 pl-2">
          <span className="line-clamp-2 text-[12.5px] leading-[1.35] font-medium text-ink">{title}</span>
          <span className="pt-0.5 text-[11.5px] text-ink-3">{note}</span>
        </span>
      )}
    </motion.button>
  );
}

/** What can be done with a selection: put it in the chat that is open, start a new one about it, or comment on it. */
export type Start = "send" | "agent" | "people";

/** How big the menu beside the selection is, with and without an open chat to send to, and what going to a component adds. */
const MENU = { width: 224, height: 112, short: 70, component: 43 };

/** Beside the selection, what can be done with it (design/components/Starter.html). */
export function StartMenu({
  target,
  room,
  pins,
  chat,
  component,
  onStart,
  onGo,
}: {
  target: Box;
  room: { width: number; height: number };
  /** The pins on the canvas, to stay clear of. */
  pins: { x: number; y: number }[];
  /** The name of the chat that is open, if one is. */
  chat: string | null;
  /** The name of the component it is, when that can be gone to. */
  component: string | null;
  onStart: (to: Start) => void;
  onGo: () => void;
}) {
  // Off the screen when what it is about is.
  if (target.x > room.width || target.y > room.height || target.x + target.width < 0 || target.y + target.height < 0) return null;
  const { width } = MENU;
  const height = (chat === null ? MENU.short : MENU.height) + (component === null ? 0 : MENU.component);
  let left = target.x + target.width + 12;
  let top = Math.max(target.y - 4, 8);
  for (const pin of pins.toSorted((a, b) => a.x - b.x))
    if (pin.y > top && pin.y - PIN < top + height && pin.x < left + width && pin.x + PIN > left) left = pin.x + PIN + 6;
  // With no room beside it, it goes under, or in it at the bottom when that is off the screen as well.
  if (left + width + 10 > room.width) {
    left = target.x;
    top = target.y + target.height + 10;
  }
  const rows: { to: Start | "component"; icon: LucideIcon; label: string; note?: string; keys: string }[] = [
    ...(chat === null ? [] : [{ to: "send" as const, icon: ArrowUp, label: "Send to open chat", note: chat, keys: "/" }]),
    { to: "agent", icon: Plus, label: "Start a new chat", keys: "N" },
    { to: "people", icon: MessageCircle, label: "Comment", keys: "C" },
    ...(component === null ? [] : [{ to: "component" as const, icon: Component, label: "Go to component", note: component, keys: "G" }]),
  ];
  return (
    <motion.div
      role="group"
      aria-label="What to do with the selection"
      data-start-menu
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={ease}
      onPointerDown={(event) => event.stopPropagation()}
      onPointerMove={(event) => event.stopPropagation()}
      className="absolute flex origin-top-left flex-col gap-px rounded-card border border-line-strong bg-lifted p-1 text-ink shadow-sheet"
      // The tools stay clear at the bottom.
      style={{ width, left: within(left, 10, Math.max(10, room.width - width - 10)), top: within(top, 8, Math.max(8, room.height - height - 60)) }}
    >
      {rows.map(({ to, icon: Icon, label, note, keys }, i) => (
        <button
          key={to}
          type="button"
          onClick={() => (to === "component" ? onGo() : onStart(to))}
          className={`flex min-h-[30px] items-center gap-[9px] rounded-control py-1 pr-1.5 pl-[9px] text-left leading-[1.35] outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${i ? "hover:bg-fill-strong" : "bg-accent text-on-accent hover:opacity-90"}`}
        >
          <Icon size={14} strokeWidth={1.75} className={`shrink-0 ${i ? "text-ink-3" : ""}`} />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="font-medium">{label}</span>
            {note && <span className={`truncate text-[0.9em] ${i ? "text-ink-2" : ""}`}>{note}</span>}
          </span>
          <kbd className={`flex h-[18px] min-w-[18px] items-center justify-center rounded-xs font-mono text-[11px] ${i ? "bg-fill text-ink-2" : "bg-on-accent/20"}`}>{keys}</kbd>
        </button>
      ))}
    </motion.div>
  );
}

/** The same in the details. */
export function StartActions({ onStart }: { onStart: (to: Start) => void }) {
  const chat = useOpenChat();
  return (
    <>
      {chat && (
        <Button icon={ArrowUp} onClick={() => onStart("send")} title={`Send to “${chat.title}” (/)`}>
          Send to chat
        </Button>
      )}
      <Button icon={Plus} onClick={() => onStart("agent")} title="Start a new chat about this (N)">
        New chat
      </Button>
      <Button icon={MessageCircle} onClick={() => onStart("people")} title="Comment on this (C)">
        Comment
      </Button>
    </>
  );
}

/** What is being written, or a comment or chat, next to its pin. */
export const Bubble = forwardRef(function Bubble(
  {
    talk,
    at: corner,
    height,
    room,
    canvas,
    selection,
    onStarted,
    onAsk,
    onClose,
  }: {
    talk: Talk;
    /** The corner its pin points at. */
    at: { x: number; y: number };
    /** How tall its element is on the screen. */
    height: number;
    room: { width: number; height: number } | undefined;
    canvas: Canvas;
    selection: Selection | null;
    onStarted: (talk: Talk) => void;
    /** Hands a comment to an agent. */
    onAsk: (comment: DesignComment) => void;
    onClose: () => void;
  },
  ref: Ref<HTMLDivElement>,
) {
  const width = talk.kind === "thread" ? CHAT_WIDTH : NEW_WIDTH;
  // To the right of the pin, or to its left when there is no space.
  // The corner can be out of sight, on something wider than the canvas.
  const at = { x: room ? within(corner.x, 0, room.width - PIN - 8) : corner.x, y: corner.y };
  const reach = talk.kind === "new" && talk.to === "agent" ? MENU_REACH : width;
  const after = at.x + PIN + 8;
  const fitsAfter = !room || after + reach + 12 <= room.width;
  const fitsBefore = at.x - width - 8 >= 12;
  const left = fitsAfter ? after : at.x - width - 8;
  // With no space on either side it goes above or below, so what it is about stays in sight.
  const beside = fitsAfter || fitsBefore;
  const low = Boolean(room && at.y > room.height / 2);
  return (
    <>
      {talk.kind === "new" && (
        <div
          className={`pointer-events-none absolute z-10 flex items-center justify-center bg-accent text-on-accent shadow-sheet ${SHAPE}`}
          style={{ left: at.x, top: at.y - PIN, width: PIN, height: PIN }}
        >
          {talk.to === "agent" ? <AgentIcon size={14} strokeWidth={2} /> : <MessageCircle size={14} strokeWidth={2} />}
        </div>
      )}
      <motion.div
        ref={ref}
        data-comment={talk.kind}
        {...pop}
        className="absolute z-20 flex"
        style={{
          width,
          left: `clamp(12px, ${left}px, calc(100% - ${reach + 12}px))`,
          ...(talk.kind === "thread"
            ? { height: `min(${CHAT_HEIGHT}px, calc(100% - 24px))`, top: `clamp(12px, ${at.y - PIN}px, max(12px, calc(100% - ${CHAT_HEIGHT + 12}px)))` }
            : low
              ? { bottom: `max(12px, calc(100% - ${beside ? at.y : at.y - PIN - 8}px))` }
              : { top: Math.max(12, beside ? at.y - PIN : at.y + Math.min(height, 80) + 8) }),
        }}
        onKeyDown={(event) => {
          // A menu that is open in it closes first.
          if (event.key !== "Escape" || event.currentTarget.querySelector("[data-menu]")) return;
          event.stopPropagation();
          onClose();
        }}
      >
        {talk.kind === "thread" ? (
          <Chat id={talk.id} onClose={onClose} />
        ) : talk.kind === "comment" ? (
          <Comment id={talk.id} canvas={canvas} onAsk={onAsk} onClose={onClose} />
        ) : !selection ? null : talk.to === "agent" ? (
          <NewChat canvas={canvas} selection={selection} text={talk.text} menus={low ? "above" : "below"} onStarted={(id) => onStarted({ kind: "thread", id })} />
        ) : (
          <NewComment canvas={canvas} selection={selection} onStarted={(id) => onStarted({ kind: "comment", id })} />
        )}
      </motion.div>
    </>
  );
});

const aboutText = (canvas: Canvas, selection: Selection) => {
  const picked = pickedIn(selection);
  if (picked.length > 1) return `these ${picked.length} elements`;
  return picked[0] ? hitName(picked[0].hit) : canvas.frames.find((f) => f.id === selection.frameId)?.name;
};

function NewChat({
  canvas,
  selection,
  text,
  menus,
  onStarted,
}: {
  canvas: Canvas;
  selection: Selection;
  text?: string;
  menus: "above" | "below";
  onStarted: (threadId: string) => void;
}) {
  const create = useCreateThread();
  const preferred = usePreferredProvider();
  const { list, modelsFor } = useRunnableProviders();
  const project = useProjects().data?.find((p) => p.id === canvas.projectId);
  const [choice, setChoice] = useState<{ providerId: string; model: string | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const providerId = choice?.providerId ?? preferred?.id ?? null;
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
      <Composer
        plain
        autoFocus
        skillsOf={providerId ? { providerId, projectId: canvas.projectId, project: project ?? null, agentName: shortName(list.find((p) => p.id === providerId), providerId) } : undefined}
        initial={text}
        placeholder={providerId ? `Ask about ${aboutText(canvas, selection)}` : "Connect a provider in Settings first"}
        busy={create.isPending}
        disabled={!providerId}
        onSubmit={async (prompt, images) => {
          setError(null);
          try {
            const thread = await create.mutateAsync({
              projectId: canvas.projectId,
              prompt,
              images,
              providerId: providerId!,
              model: choice?.model ?? defaultModel(modelsFor(providerId!)),
              mode: DEFAULT_MODE,
              branch: { kind: "current" },
              context: askText(canvas, selection),
              pin: pinOf(canvas, selection) ?? undefined,
            });
            onStarted(thread.id);
          } catch (failure) {
            setError(failure instanceof Error ? failure.message : String(failure));
            throw failure;
          }
        }}
        pickers={
          <ProviderModelPicker
            placement={menus}
            providerId={providerId}
            model={choice?.model ?? null}
            onChange={(id, model) => setChoice({ providerId: id, model })}
          />
        }
      />
      <AnimatePresence>
        {error && (
          <motion.p {...pop} className="m-0 rounded-control border border-line bg-lifted px-3 py-2 text-[12.5px] text-bad shadow-panel select-text">
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

/** A box for a comment or a reply. Return sends, Shift and Return starts a line. */
function Write({ placeholder, busy, onSend }: { placeholder: string; busy: boolean; onSend: (text: string) => Promise<unknown> }) {
  const [text, setText] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => box.current?.focus({ preventScroll: true }), []);
  useEffect(() => {
    const el = box.current!;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [text]);
  const ready = Boolean(text.trim()) && !busy;
  const send = () => {
    if (ready) void onSend(text.trim()).then(() => setText(""), say);
  };
  return (
    <div className="flex items-end gap-1 py-1.5 pr-1.5 pl-3.5">
      <textarea
        ref={box}
        rows={1}
        value={text}
        placeholder={placeholder}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
          event.preventDefault();
          send();
        }}
        className="max-h-[160px] min-w-0 flex-1 resize-none bg-transparent py-[3px] leading-[1.5] text-ink outline-none select-text placeholder:text-ink-3"
      />
      <button
        type="button"
        title="Send"
        disabled={!ready}
        onClick={send}
        className="flex size-[26px] shrink-0 items-center justify-center rounded-full bg-accent text-on-accent disabled:bg-fill-strong disabled:text-ink-3"
      >
        <ArrowUp size={14} strokeWidth={2} />
      </button>
    </div>
  );
}

function NewComment({ canvas, selection, onStarted }: { canvas: Canvas; selection: Selection; onStarted: (id: string) => void }) {
  const { create } = useCommentActions(canvas.id);
  return (
    <div className="min-w-0 flex-1 rounded-card border border-line-strong bg-lifted shadow-sheet">
      <Write
        placeholder={`Comment on ${aboutText(canvas, selection)}`}
        busy={create.isPending}
        onSend={async (text) => {
          const pin = pinOf(canvas, selection);
          if (pin) onStarted((await create.mutateAsync({ pin, text })).id);
        }}
      />
    </div>
  );
}

function Comment({ id, canvas, onAsk, onClose }: { id: string; canvas: Canvas; onAsk: (comment: DesignComment) => void; onClose: () => void }) {
  const comment = useComments(canvas.id).data?.find((c) => c.id === id);
  const { reply, resolve, remove } = useCommentActions(canvas.id);
  const list = useRef<HTMLDivElement>(null);
  const count = comment?.messages.length;
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [count]);
  if (!comment) return null;
  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-sheet border border-line bg-lifted shadow-sheet" style={{ maxHeight: COMMENT_HEIGHT }}>
      <header className="flex h-[40px] shrink-0 items-center gap-0.5 border-b border-line pr-1.5 pl-3.5">
        <span className="min-w-0 flex-1 truncate font-medium text-ink">Comment</span>
        <HeaderButton title="Hand it to an agent" onClick={() => onAsk(comment)}>
          <AgentIcon size={14} strokeWidth={1.75} />
        </HeaderButton>
        <HeaderButton
          title="Delete"
          onClick={() =>
            askConfirm({
              title: "Delete this comment?",
              detail: comment.messages.length > 1 ? "Its replies go with it." : "This can't be undone.",
              confirmLabel: "Delete comment",
              run: async () => {
                await remove.mutateAsync(id);
                onClose();
              },
            })
          }
        >
          <Trash2 size={14} strokeWidth={1.75} />
        </HeaderButton>
        <HeaderButton
          title="Resolve"
          onClick={() =>
            resolve.mutate(
              { id, resolved: true },
              {
                onError: say,
                onSuccess: () => {
                  onClose();
                  toast("Resolved", { label: "Undo", run: () => resolve.mutate({ id, resolved: false }, { onError: say }) });
                },
              },
            )
          }
        >
          <Check size={14} strokeWidth={2} />
        </HeaderButton>
        <HeaderButton title="Close" onClick={onClose}>
          <X size={14} strokeWidth={1.75} />
        </HeaderButton>
      </header>
      <div ref={list} className="flex min-h-0 flex-col gap-3 overflow-y-auto px-3.5 py-3">
        {comment.messages.map((message) => (
          <div key={message.id} className="flex flex-col gap-0.5">
            {/* Only this device writes them for now. */}
            <span className="text-[12px] text-ink-3">
              <span className="font-medium text-ink">You</span> · {ago(message.createdAt)}
            </span>
            <span className="leading-[1.5] break-words whitespace-pre-wrap text-ink select-text">{message.text}</span>
          </div>
        ))}
      </div>
      <div className="shrink-0 border-t border-line">
        <Write placeholder="Reply" busy={reply.isPending} onSend={(text) => reply.mutateAsync({ id, text })} />
      </div>
    </div>
  );
}

const say = (failure: unknown) => toast(failure instanceof Error ? failure.message : String(failure));

function Chat({ id, onClose }: { id: string; onClose: () => void }) {
  const thread = useThreads().data?.find((t) => t.id === id);
  const setChat = usePanels((s) => s.setChat);
  const mark = (pinResolved: boolean) => hostCall("threads.update", { id, pinResolved });
  const resolve = () =>
    mark(true).then(() => {
      onClose();
      toast("Resolved. The chat is still in Agents.", { label: "Undo", run: () => void mark(false).catch(say) });
    }, say);
  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-sheet border border-line bg-lifted shadow-sheet">
      <header className="flex h-[40px] shrink-0 items-center gap-0.5 border-b border-line pr-1.5 pl-3.5">
        <span className="min-w-0 flex-1 truncate font-medium text-ink">{thread?.title}</span>
        <HeaderButton title="Resolve" onClick={() => void resolve()}>
          <Check size={14} strokeWidth={2} />
        </HeaderButton>
        <HeaderButton
          title="Open in the chat"
          onClick={() => {
            setChat({ threadId: id });
            onClose();
          }}
        >
          <PanelRight size={14} strokeWidth={1.75} />
        </HeaderButton>
        <HeaderButton title="Close" onClick={onClose}>
          <X size={14} strokeWidth={1.75} />
        </HeaderButton>
      </header>
      <div className="flex min-h-0 flex-1">
        <ThreadView id={id} />
      </div>
    </div>
  );
}

function HeaderButton({ title, onClick, children }: { title: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" title={title} onClick={onClick} className="flex size-[26px] items-center justify-center rounded-control text-ink-3 hover:bg-fill hover:text-ink">
      {children}
    </button>
  );
}

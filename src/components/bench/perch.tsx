// The agents on a panel, in the middle of its header (design/components/Perch.html). One is asleep while
// nothing goes on, and awake with a few words while it works. A click makes it grow into a chat over the
// panel: its thread, a new one, or a list to pick from. For who chose the plain look it is a small button
// and a card that do the same. How it looks and grows is in src/styles/perch.css.
import { useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { ChevronsUpDown, MessageSquare, PanelRight, Plus, X, type LucideIcon } from "lucide-react";
import type { Thread } from "@shared/protocol";
import { ConnectProvider, ThreadView } from "@/components/agents/agents";
import { StatusMark } from "@/components/agents/parts";
import { contextText, NewChat } from "@/components/panels/chat-column";
import { useAppearance } from "@/lib/appearance";
import { useBench, type Piece } from "@/lib/bench";
import { newFeel } from "@/lib/box/feel";
import { ProjectContext, talkTo, turnTalk, usePanels } from "@/lib/panels";
import { TileOf } from "@/components/project-pick";
import { hasConnectedProvider, useProviders } from "@/lib/providers";
import { seated, standsOf, type Agent, type Stands } from "@/lib/standing";
import { ago, useThreads } from "@/lib/threads";
import { focusChat, talkAside } from "./tools";

/** How much smaller it is than the message box. */
const SIZE = 0.55;
/** How tall it is with words, and the line it stands on in the header. */
const [TALL, STANDS] = [21, 35];
/** The chat, where there is room for it. */
const CHAT = { width: 384, height: 560 };
/** The one that sleeps, or has a chat that hasn't started. */
const REST = "rest";

type PanelInfo = { piece: Piece; about: string; name: string; text: string | null };

export function Perches({ piece, room, about, name, text, agents }: PanelInfo & { room: RefObject<HTMLElement | null>; agents: Agent[] }) {
  const talk = useBench((s) => (s.talk?.over === piece ? s.talk : null));
  const theme = useAppearance((s) => s.worn.theme);
  const chosen = useAppearance((s) => s.box);
  /** Without WebGL it is the plain one. */
  const [undrawn, setUndrawn] = useState(false);
  const plain = undrawn || chosen === "plain";
  const open = talk ? (talk.threadId ?? REST) : null;

  const now = agents.map((one) => one.id);
  if (open && !now.includes(open)) now.push(open);
  if (!now.length) now.push(REST);
  // The chat stays with the one it grew from, also when its thread starts or another is picked.
  const was = useRef<{ seats: (string | null)[]; open: string | null }>({ seats: [], open: null });
  const same = was.current.open && open && was.current.open !== open && !now.includes(was.current.open) ? ([was.current.open, open] as [string, string]) : undefined;
  const seats = seated(was.current.seats, now, same);
  useEffect(() => {
    was.current = { seats, open };
  });

  /** Puts them side by side in the middle of what the panel's name leaves free. */
  const place = useCallback(() => {
    const box = room.current;
    if (!box?.offsetWidth) return;
    const wide = box.offsetWidth;
    const from = box.getBoundingClientRect().left;
    const named = box.querySelector("[data-piece-name]")!.getBoundingClientRect().right - from;
    const all = [...box.querySelectorAll<HTMLElement>(":scope > .perch")].sort((a, b) => Number(a.dataset.nth) - Number(b.dataset.nth));
    const free = (wide - 2 * Math.max(named + 10, 74) - 10 * (all.length - 1)) / all.length;
    const sizes = all.map((el) => {
      const words = el.querySelector<HTMLElement>(".perch-says")!;
      const shows = el.dataset.wants !== undefined && free > 84;
      el.toggleAttribute("data-words", shows);
      const need = measure(words) + (plain ? 38 : 26);
      return { shows, wide: shows ? Math.min(need, free) : plain ? 34 : 46 };
    });
    const sum = sizes.reduce((total, one) => total + one.wide + 10, -10);
    let before = 0;
    all.forEach((el, i) => {
      const { shows, wide: own } = sizes[i]!;
      const tall = shows || plain ? TALL : el.dataset.is === "sleep" ? 14 : 16;
      const at = el.dataset.open
        ? { wide: Math.min(CHAT.width, wide - 24), tall: Math.min(CHAT.height, box.offsetHeight - 32), top: STANDS - TALL, aside: 0 }
        : { wide: own, tall, top: plain ? (38 - tall) / 2 : STANDS - tall, aside: before + own / 2 - sum / 2 };
      before += own + 10;
      for (const [key, value] of Object.entries(at)) el.style.setProperty(`--${key}`, `${value}px`);
      el.style.setProperty("--chat-wide", `${Math.min(CHAT.width, wide - 24)}px`);
      el.style.setProperty("--chat-tall", `${Math.min(CHAT.height, box.offsetHeight - 32)}px`);
    });
  }, [room, plain]);
  useLayoutEffect(place);
  useEffect(() => {
    const watch = new ResizeObserver(place);
    watch.observe(room.current!);
    void document.fonts.ready.then(place);
    return () => watch.disconnect();
  }, [place, room, theme]);

  return seats.map((id, seat) => {
    if (!id) return null;
    const agent = agents.find((one) => one.id === id);
    return (
      <Perch
        key={seat}
        nth={now.indexOf(id)}
        agent={agent ?? null}
        threadId={id === REST ? null : id}
        open={id === open}
        view={talk?.view ?? "chat"}
        plain={plain}
        panel={{ piece, about, name, text }}
        onWants={place}
        onPlain={() => setUndrawn(true)}
      />
    );
  });
}

/** How wide its words are, whatever of them shows. */
function measure(words: HTMLElement): number {
  const range = document.createRange();
  range.selectNodeContents(words);
  return Math.ceil(range.getBoundingClientRect().width);
}

const MARKS = { sleep: "idle", work: "running", ask: "needsYou", done: "done", failed: "failed" } as const satisfies Record<Stands, string>;

function Perch({ nth, agent, threadId, open, view, plain, panel, onWants, onPlain }: {
  nth: number;
  agent: Agent | null;
  threadId: string | null;
  open: boolean;
  view: "chat" | "list";
  plain: boolean;
  panel: PanelInfo;
  onWants: () => void;
  onPlain: () => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [over, setOver] = useState(false);
  const [feel] = useState(newFeel);
  const is = agent?.is ?? "sleep";
  // The chat is there until it has faded.
  const [there, setThere] = useState(open);
  useEffect(() => {
    if (open) return setThere(true);
    const timer = setTimeout(() => setThere(false), 180);
    return () => clearTimeout(timer);
  }, [open]);
  const was = useRef(open);
  useEffect(() => {
    // The keyboard was in the chat, which is gone.
    if (was.current && !open && (document.activeElement === document.body || el.current?.contains(document.activeElement))) button.current?.focus({ preventScroll: true });
    was.current = open;
  }, [open]);

  const threads = useThreads();
  const project = useContext(ProjectContext);
  const connected = useProviders();
  const signedOut = connected.isSuccess && !hasConnectedProvider(connected.data);
  feel.is = is;
  // Under the pointer, and while you talk to it, it is awake. Its face is on the box you write in, while there is one.
  feel.awake = over || open;
  feel.away = open && view === "chat" && !signedOut;

  const wants = is === "sleep" ? (over ? `Ask about ${panel.about}` : "") : agent!.says;
  // Words that go keep what they said until they are gone.
  const words = useRef("");
  if (wants) words.current = wants;
  useLayoutEffect(onWants, [over]); // eslint-disable-line react-hooks/exhaustive-deps

  // It is there at once, and only grows from then on.
  useLayoutEffect(() => {
    const box = el.current!;
    box.style.transition = "none";
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => (box.style.transition = "")));
    return () => cancelAnimationFrame(frame);
  }, []);

  const press = () => {
    const { chat } = usePanels.getState();
    const { last } = useBench.getState();
    // Asleep, it goes on with what was last talked about here, if that is still around and about the same project.
    const known = threads.data?.find((t) => t.id === last[panel.piece] && (!project || t.projectId === project) && !t.finishedAt);
    const id = agent?.id ?? known?.id ?? null;
    // One whose chat is at the side has it there.
    if (id && chat.open && chat.threadId === id) return focusChat();
    talkTo(id, panel.piece);
  };

  return (
    <div
      ref={el}
      className={`perch ${plain ? "plain" : ""}`}
      data-is={is}
      data-nth={nth}
      data-hue={agent?.hue ?? undefined}
      data-open={open || undefined}
      data-wants={wants ? "" : undefined}
      onPointerEnter={() => setOver(true)}
      onPointerLeave={() => setOver(false)}
      onPointerDown={(event) => event.stopPropagation()}
    >
      {!plain && <Body box={el} feel={feel} onPlain={onPlain} />}
      <button ref={button} type="button" className="perch-button" tabIndex={open ? -1 : 0} aria-expanded={open} title={agent?.title ? `${agent.title}. Open the chat` : "Open the chat"} onClick={press}>
        <span className="perch-reach" />
        {plain && (is === "sleep" ? <MessageSquare size={13} strokeWidth={1.75} className="shrink-0 text-ink-3" /> : <StatusMark status={MARKS[is]} />)}
        <span className="perch-says">{words.current}</span>
      </button>
      {there && <Chat threadId={threadId} open={open} view={view} is={is} signedOut={signedOut} panel={panel} />}
    </div>
  );
}

/** Its body, drawn behind the words and the chat. */
function Body({ box, feel, onPlain }: { box: RefObject<HTMLElement | null>; feel: ReturnType<typeof newFeel>; onPlain: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const failed = useRef(onPlain);
  failed.current = onPlain;
  useEffect(() => {
    let gone = false;
    let stop = () => {};
    import("@/lib/box/draw").then(
      ({ show }) => {
        if (!gone && canvas.current && box.current) stop = show({ box: box.current, canvas: canvas.current, feel, perch: SIZE });
      },
      () => !gone && failed.current(),
    );
    return () => {
      gone = true;
      stop();
    };
  }, [box, feel]);
  return <canvas ref={canvas} aria-hidden />;
}

function Chat({ threadId, open, view, is, signedOut, panel }: { threadId: string | null; open: boolean; view: "chat" | "list"; is: Stands; signedOut: boolean; panel: PanelInfo }) {
  const ref = useRef<HTMLElement>(null);
  const project = useContext(ProjectContext);
  const threads = useThreads();
  const thread = threads.data?.find((t) => t.id === threadId) ?? null;
  const latest = useRef(panel.text);
  latest.current = panel.text;
  const context = useCallback(() => contextText([{ text: latest.current }], true, "on the bench, under this chat"), []);
  const list = (to: boolean) => useBench.setState((s) => (s.talk ? { talk: { ...s.talk, view: to ? "list" : "chat" } } : {}));
  const close = () => useBench.setState({ talk: null });

  // The message box comes a moment later, once its thread is here.
  useEffect(() => {
    if (!open || view === "list") return;
    let frame = 0;
    let left = 90;
    const look = () => {
      const box = ref.current?.querySelector<HTMLTextAreaElement>("[data-composer] textarea");
      if (box) box.focus({ preventScroll: true });
      else if (left--) frame = requestAnimationFrame(look);
    };
    look();
    return () => cancelAnimationFrame(frame);
  }, [open, view, threadId]);

  const title = view === "list" ? "Threads" : (thread?.title ?? "New thread");
  return (
    <section ref={ref} className="perch-chat" aria-label={`Chat: ${title}`} inert={!open}>
      <header>
        <button type="button" className="perch-thread" title="Threads" aria-expanded={view === "list"} onClick={() => list(view !== "list")}>
          {thread && view === "chat" && <StatusMark status={is === "failed" ? "failed" : thread.status} />}
          <b>{title}</b>
          <ChevronsUpDown size={12} strokeWidth={1.75} className="shrink-0 text-ink-3" />
        </button>
        <ChatButton title="New thread here" icon={Plus} onClick={() => turnTalk(null)} />
        <ChatButton title="Put the chat at the side (⌘J)" icon={PanelRight} onClick={talkAside} />
        <ChatButton title="Close (Esc)" icon={X} onClick={close} />
      </header>
      {view === "list" ? (
        <div className="perch-list">
          <Threads limit={40} current={threadId} empty="No threads yet." />
        </div>
      ) : signedOut ? (
        <ConnectProvider />
      ) : threadId && !thread ? (
        // It has only just started, or is being read.
        <div className="flex-1" />
      ) : thread ? (
        <ThreadView key={thread.id} id={thread.id} bare drafts context={context} onDeleted={() => turnTalk(null)} />
      ) : (
        <NewChat
          bench
          context={context}
          over={{
            hint: `Ask about ${panel.about}, or anything`,
            onStart: turnTalk,
            intro: (
              <div className="perch-new">
                <strong>What should I do?</strong>
                <p>I have {panel.about} open here. Start something new{threads.data?.length ? ", or go on with one of these." : "."}</p>
                <Threads limit={3} current={null} of={project} />
              </div>
            ),
          }}
        />
      )}
    </section>
  );
}

/** The threads, or only those of one project: the ones that need the person first, then those at work, then the last ones. */
function Threads({ limit, current, empty, of }: { limit: number; current: string | null; empty?: string; of?: string | null }) {
  const data = useThreads().data;
  const rows = useMemo(() => {
    const first = ({ status }: Thread) => (status === "needsYou" ? 0 : status === "running" ? 1 : 2);
    return (data ?? [])
      .filter((t) => (!of || t.projectId === of) && !t.finishedAt)
      .toSorted((a, b) => first(a) - first(b) || b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, limit);
  }, [data, of, limit]);
  if (!rows.length) return empty ? <p className="m-0 px-2 py-1.5 text-ink-3">{empty}</p> : null;
  return rows.map((thread) => (
    <button
      key={thread.id}
      type="button"
      aria-current={thread.id === current || undefined}
      onClick={() => turnTalk(thread.id)}
      className="flex h-8 w-full shrink-0 items-center gap-2 rounded-control px-2 text-left text-ink outline-none hover:bg-fill focus-visible:bg-fill aria-[current]:bg-fill"
    >
      <StatusMark status={standsOf(thread, undefined) === "failed" ? "failed" : thread.status} />
      <span className="min-w-0 flex-1 truncate">{thread.title}</span>
      {!of && <TileOf id={thread.projectId} size={14} />}
      <span className="shrink-0 text-[11.5px] text-ink-3">{ago(thread.updatedAt)}</span>
    </button>
  ));
}

function ChatButton({ title, icon: Icon, onClick }: { title: string; icon: LucideIcon; onClick: () => void }) {
  return (
    <button type="button" title={title} aria-label={title} onClick={onClick} className="flex size-7 shrink-0 items-center justify-center rounded-control text-ink-3 outline-none hover:bg-fill hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/40">
      <Icon size={14} strokeWidth={1.75} />
    </button>
  );
}

// The chat. In the thread it is all there is on the screen. In the other modes only its box
// is there, and it grows into a small chat over the mode while you write in it. What the agent says meanwhile shows
// over the small box. The small box can be put away: it goes down until only the agent's head is over the edge.
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Maximize2, MessageSquare } from "lucide-react";
import { ConnectProvider } from "@/components/agents/agents";
import { Tucked } from "@/components/agents/composer";
import { FromThread } from "./from-thread";
import { ThreadName } from "./thread-menu";
import { ChatThread } from "@/components/panels/chat";
import { focusBox, goMode, useMode } from "@/lib/modes";
import { usePanels } from "@/lib/panels";
import { hasConnectedProvider, useProviders } from "@/lib/providers";
import { useThread } from "@/lib/threads";
import { useWindow } from "@/lib/window";

/** Whether the box is in use: it has the keyboard, or one of its menus is out. What was written in it stays in the small box. */
const inUse = (el: HTMLElement) =>
  el.contains(document.activeElement) ||
  Boolean(el.querySelector("[data-composer] :is([data-menu], [data-state=open], [aria-expanded=true], [aria-pressed=true])"));

export function ModesBox() {
  const mode = useMode();
  const providers = useProviders();
  const signedOut = providers.isSuccess && !hasConnectedProvider(providers.data);
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const kept = useRef(false);
  // Another thread was picked in the small chat, which stays open for it.
  const picked = useRef(false);
  const small = mode !== null && mode !== "thread";
  const away = !useWindow((s) => s.box) && small;
  const setBox = useWindow((s) => s.setBox);
  const tucked = useMemo(
    () =>
      small
        ? {
            is: away,
            set: (is: boolean) => {
              if (is) {
                kept.current = false;
                if (ref.current!.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
                setOpen(false);
              }
              setBox(!is);
            },
          }
        : null,
    [small, away, setBox],
  );

  useEffect(() => {
    const el = ref.current!;
    let due = 0;
    const settle = () => {
      clearTimeout(due);
      due = window.setTimeout(() => setOpen(kept.current || inUse(el)));
    };
    // A press in the open chat keeps it, so it can be read and copied from. One beside it puts it away.
    const onPress = ({ target }: PointerEvent) => {
      if (!(target as Element).isConnected) return;
      kept.current = el.contains(target as Element) && el.dataset.open !== undefined;
      settle();
    };
    settle();
    document.addEventListener("pointerdown", onPress, true);
    for (const type of ["focusin", "focusout", "input", "pointerup", "keyup"]) document.addEventListener(type, settle);
    return () => {
      clearTimeout(due);
      document.removeEventListener("pointerdown", onPress, true);
      for (const type of ["focusin", "focusout", "input", "pointerup", "keyup"]) document.removeEventListener(type, settle);
    };
  }, []);

  // Another thread or mode has a field of its own, and one that goes away with the keyboard in it tells nobody.
  const threadId = usePanels((s) => s.chat.threadId);
  useEffect(() => {
    kept.current = picked.current;
    picked.current = false;
    const due = setTimeout(() => setOpen(kept.current || inUse(ref.current!)), 60);
    return () => clearTimeout(due);
  }, [mode, threadId]);

  // Esc leaves the box, and the mode is all there again.
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== "Escape" || !small || event.defaultPrevented) return;
    kept.current = false;
    (document.activeElement as HTMLElement | null)?.blur();
    setOpen(inUse(ref.current!));
    event.preventDefault();
  };

  return (
    <div ref={ref} data-modes-box data-small={small || undefined} data-open={(open && !away) || undefined} data-tucked={away || undefined} hidden={mode === null} onKeyDown={onKeyDown}>
      {small && open && !away && !signedOut && <Head onPick={() => (picked.current = true)} onHide={() => tucked!.set(true)} />}
      {signedOut ? (
        !small && <ConnectProvider />
      ) : (
        <Tucked value={tucked}>
          <ChatThread above={<Above small={small} open={open && !away} />} focus={!small} />
        </Tucked>
      )}
    </div>
  );
}

function Above({ small, open }: { small: boolean; open: boolean }) {
  return (
    <>
      {small && <LastSaid open={open} />}
      <FromThread own={small && !open} />
    </>
  );
}

/** What the small chat is, with the way to another thread and to all of this one. */
function Head({ onPick, onHide }: { onPick: () => void; onHide: () => void }) {
  return (
    <header className="small-chat-head">
      <ThreadName onPick={onPick} />
      <button type="button" title="Go to the thread (⌘1)" aria-label="Go to the thread" onMouseDown={(event) => event.preventDefault()} onClick={() => goMode("thread")}>
        <Maximize2 size={13} strokeWidth={1.75} />
      </button>
      <button type="button" title="Hide the message box" aria-label="Hide the message box" onMouseDown={(event) => event.preventDefault()} onClick={onHide}>
        <ChevronDown size={15} strokeWidth={1.75} />
      </button>
    </header>
  );
}

/** The last thing the agent said, while that is new and the chat isn't open. */
function LastSaid({ open }: { open: boolean }) {
  const threadId = usePanels((s) => s.chat.threadId);
  const data = useThread(threadId).data;
  const last = data?.items.findLast((item) => item.type === "text" && item.text.trim() !== "");
  const running = data?.thread.status === "running";
  // It was seen when the person left the thread.
  const [seen, setSeen] = useState<{ thread: string | null; id: string | null } | null>(null);
  useEffect(() => {
    if (data && seen?.thread !== threadId) setSeen({ thread: threadId, id: last?.id ?? null });
  }, [data, last?.id, threadId, seen]);
  // What the open chat shows is seen.
  useEffect(() => {
    if (open && last && seen?.id !== last.id) setSeen({ thread: threadId, id: last.id });
  }, [open, last, seen, threadId]);
  if (open || !last || last.type !== "text") return null;
  const told = !running && seen?.thread === threadId && seen.id !== last.id;
  if (!told) return null;
  return (
    <button type="button" className="last-said" title="Open the chat" onMouseDown={(event) => event.preventDefault()} onClick={focusBox}>
      <MessageSquare size={13} strokeWidth={1.75} className="shrink-0" />
      <span>{plain(last.text)}</span>
    </button>
  );
}

/** The start of what was said, without its Markdown. */
const plain = (text: string) =>
  text
    .split("\n")
    .map((line) => line.replace(/^[\s#>*-]+/, "").replace(/[*_`]/g, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").trim())
    .find((line) => line !== "") ?? "";

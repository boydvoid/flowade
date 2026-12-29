// Asking the agent about lines of the changes (design/components/LineAsk.html). In a thread it goes there at once,
// with the lines. "For later" waits in the thread's message box, so several can go together.
import { useRef, useState, type ReactNode } from "react";
import { ArrowUp, X } from "lucide-react";
import { toast } from "@/components/overlays";
import { Button } from "@/components/ui";
import { hostCall } from "@/lib/host";
import { useProviders } from "@/lib/providers";
import { openChatIn, putIn, type Sent } from "@/lib/sent";
import { useBench } from "@/lib/bench";
import { bringChat, usePanels } from "@/lib/panels";
import { useThreads } from "@/lib/threads";
import { nameOf } from "@/lib/tree";
import type { ChangesAt } from "@shared/protocol";
import { FIELD, IconButton } from "./parts";
import { inWords, type Lines } from "./review";

const quote = (text: string) => (text.length > 6_000 ? `${text.slice(0, 6_000)}…` : text);

export function useAsk(at: ChangesAt) {
  const thread = useThreads().data?.find((t) => t.id === at.threadId);
  const agent = useProviders().data?.providers.find((p) => p.id === (thread?.providerId ?? "claude"))?.name ?? "the agent";

  /** Sends to the thread these changes are of. Without one, it waits in the chat that is open. */
  const say = async (text: string, part: Sent): Promise<boolean> => {
    if (!thread) {
      const chat = openChatIn(usePanels.getState(), useBench.getState().talk) ?? "new";
      if (chat === "new") bringChat(null);
      putIn(chat, [{ ...part, text: `${part.text}\nAbout it, the person says: ${text}` }]);
      return true;
    }
    try {
      const context = `<flowade-context>\nThe person sent this from FlowADE's Changes. It is what the message is about, and what "this" means:\n${part.text}\n</flowade-context>`;
      await hostCall("threads.send", { id: thread.id, text, context, images: [], about: [part.label] });
      bringChat(thread.id);
      return true;
    } catch (error) {
      toast(error instanceof Error ? error.message : String(error));
      return false;
    }
  };
  const partOf = (lines: Lines, code: string): Sent => ({
    key: `changes:${lines.path}:${lines.side}:${lines.from}-${lines.to}`,
    label: `${nameOf(lines.path)} ${lines.from === lines.to ? lines.from : `${lines.from} to ${lines.to}`}`,
    text: `- ${inWords(lines)} of ${lines.path}${lines.side === "was" ? ", as it was before the change" : ""}:\n${quote(code)}`,
    from: "changes",
  });
  /** Puts something in the box of the thread, for the person to say more. */
  const wait = (part: Sent) => {
    const chat = thread?.id ?? openChatIn(usePanels.getState(), useBench.getState().talk) ?? "new";
    if (thread) bringChat(thread.id);
    else if (chat === "new") bringChat(null);
    putIn(chat, [part]);
  };
  return {
    agent,
    say,
    send: (lines: Lines, code: string, text: string) => say(text, partOf(lines, code)),
    later: (lines: Lines, code: string, text: string) => {
      const part = partOf(lines, code);
      wait({ ...part, text: `${part.text}\nAbout these, the person says: ${text}` });
    },
    file: (path: string) => wait({ key: `changes:${path}`, label: nameOf(path), text: `- The changes to ${path}. Use git diff to see them.`, from: "changes" }),
  };
}

/** Opens under the lines that are picked. */
export function LineBox({ title, hint, value, onChange, onClose, onEnter, children }: { title: ReactNode; hint: string; value: string; onChange: (text: string) => void; onClose: () => void; onEnter: () => void; children: ReactNode }) {
  const box = useRef<HTMLTextAreaElement>(null);
  return (
    <section className="mx-3.5 mt-1.5 mb-2 ml-[46px] rounded-card border border-line-strong bg-lifted py-2.5 pr-2.5 pl-3 shadow-sheet @max-[560px]:ml-3.5">
      <header className="mb-1.5 flex items-center justify-between text-ink-2">
        <span>{title}</span>
        <IconButton icon={X} title="Close (Esc)" onClick={onClose} />
      </header>
      <textarea
        ref={box}
        autoFocus
        rows={2}
        value={value}
        placeholder={hint}
        aria-label={hint}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            onClose();
          } else if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            if (value.trim()) onEnter();
          }
        }}
        className={`${FIELD} field-sizing-content max-h-[200px] resize-none`}
      />
      <footer className="mt-2 flex justify-end gap-1.5">{children}</footer>
    </section>
  );
}

export function AskLines({ lines, agent, onClose, onAsk, onLater }: { lines: Lines; agent: string; onClose: () => void; onAsk: (text: string) => Promise<boolean>; onLater: (text: string) => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const ask = async () => {
    if (busy) return;
    setBusy(true);
    if (await onAsk(text.trim())) onClose();
    else setBusy(false);
  };
  return (
    <LineBox title={inWords(lines)} hint="Ask for a change to these lines, or ask what they do" value={text} onChange={setText} onClose={onClose} onEnter={() => void ask()}>
      <Button variant="ghost" disabled={busy || !text.trim()} onClick={() => { onLater(text.trim()); onClose(); }}>Comment for later</Button>
      <Button variant="primary" icon={ArrowUp} disabled={busy || !text.trim()} onClick={() => void ask()}>Ask {agent}</Button>
    </LineBox>
  );
}

// What was sent to a chat from a design (design/components/Starter.html) or from the changes
// (design/components/LineAsk.html). It waits in the chat's message
// box until the next message goes, which is about it.
import { create } from "zustand";
import type { Canvas } from "@shared/protocol";
import { useBench } from "./bench";
import { DESIGN_FORMAT, hitName, pickedIn, pickedText, type Hit, type Selection } from "./designs";
import { usePanels } from "./panels";
import { useThreads } from "./threads";

/** `chat` is a thread, or "new" for one that isn't started, as its message box is known. */
export type Sent = { key: string; label: string; text: string; /** Where it is from. A design, unless it says so. */ from?: "changes" };
type State = { byChat: Record<string, Sent[]>; /** The box that gets the keyboard, and how many times one did. */ asked: { chat: string; n: number } | null };

export const useSent = create<State>(() => ({ byChat: {}, asked: null }));

type Panels = Pick<ReturnType<typeof usePanels.getState>, "bench" | "chat" | "panes" | "panels" | "focused">;

/** The chat the person has open: the one over a panel, the one at the side, or a thread in a split. */
export function openChatIn({ bench, chat, panes, panels }: Panels, talk: { threadId: string | null } | null): string | null {
  if (bench && talk) return talk.threadId ?? "new";
  if (chat.open) return chat.threadId ?? "new";
  if (bench) return null;
  for (const pane of panes) {
    const content = panels.find((p) => p.key === pane.active)?.content;
    if (content?.kind === "thread") return content.id ?? "new";
  }
  return null;
}

/** That chat, with its name. */
export function useOpenChat(): { id: string; title: string } | null {
  const talk = useBench((s) => s.talk);
  const id = usePanels((s) => openChatIn(s, talk));
  const threads = useThreads().data;
  return id ? { id, title: threads?.find((t) => t.id === id)?.title ?? "New chat" } : null;
}

const keyOf = (canvas: Canvas, frameId: string, path: string | null) => `${canvas.id}/${frameId}/${path ?? ""}`;

/** A plain element's words tell it apart from the next one, "h2 Same on your Mac?". */
const labelOf = (hit: Hit) => {
  const name = hitName(hit);
  const words = hit.text.replace(/\s+/g, " ").trim();
  return name === hit.tag && words ? `${name} ${words.length > 32 ? `${words.slice(0, 31).trimEnd()}…` : words}` : name;
};

/** Each selected element, or the page or component when that is what is selected. */
export function partsOf(canvas: Canvas, selection: Selection): Sent[] {
  const picked = pickedIn(selection);
  if (picked.length)
    return picked.map((one) => ({ key: keyOf(canvas, one.frameId, one.hit.path), label: labelOf(one.hit), text: pickedText(canvas, one.frameId, one.hit) }));
  const frame = canvas.frames.find((f) => f.id === selection.frameId);
  return frame ? [{ key: keyOf(canvas, frame.id, null), label: frame.name, text: pickedText(canvas, frame.id, null) }] : [];
}

const setChat = (chat: string, parts: Sent[]) => useSent.setState(({ byChat }) => ({ byChat: { ...byChat, [chat]: parts } }));

/** Puts the selection in a chat's message box. */
export function sendTo(chat: string, canvas: Canvas, selection: Selection) {
  putIn(chat, partsOf(canvas, selection));
}

/** Puts these in a chat's message box, with what is there already, and the keyboard with it. */
export function putIn(chat: string, parts: Sent[]) {
  if (!parts.length) return;
  const has = useSent.getState().byChat[chat] ?? [];
  // Sent again, it is as it is now.
  setChat(chat, [...has.filter((one) => !parts.some((part) => part.key === one.key)), ...parts]);
  useSent.setState(({ asked }) => ({ asked: { chat, n: (asked?.n ?? 0) + 1 } }));
  if (useBench.getState().talk?.view === "list") useBench.setState(({ talk }) => ({ talk: talk && { ...talk, view: "chat" } }));
}

export const takeOut = (chat: string, key: string) => setChat(chat, (useSent.getState().byChat[chat] ?? []).filter((one) => one.key !== key));

/**
 * Takes what waits in a chat along with a message: what the agent is told, and the names that stay with
 * the message. `back` puts it back when the message couldn't be sent.
 */
export function takeSent(chat: string, context: string | undefined): { context?: string; about?: string[]; back: () => void } {
  const parts = useSent.getState().byChat[chat] ?? [];
  if (!parts.length) return { context, back: () => {} };
  setChat(chat, []);
  const [open, close] = ["<flowade-context>", "</flowade-context>"];
  const lines = [
    `The person sent ${parts.length > 1 ? "these" : "this"} from FlowADE to go with this message. It is what the message is about, and what "this" means, even when something else is selected:`,
    ...parts.map((one) => `- ${one.text}`),
    // They may have another thing open by now.
    ...(parts.every((one) => one.from) || context?.includes(DESIGN_FORMAT[0]!) ? [] : DESIGN_FORMAT),
  ];
  return {
    context: context?.endsWith(close) ? `${context.slice(0, -close.length)}${lines.join("\n")}\n${close}` : [context, open, ...lines, close].filter(Boolean).join("\n"),
    about: parts.map((one) => one.label),
    back: () => setChat(chat, [...parts, ...(useSent.getState().byChat[chat] ?? [])]),
  };
}

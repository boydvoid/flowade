// Starts a message in the chat, for buttons elsewhere that ask an agent for something. Also keeps
// what was typed and not sent, so it is there when its chat is somewhere else.
import { create } from "zustand";
import { useBench } from "./bench";
import { talkTo, usePanels } from "./panels";

export const useChatDraft = create<{ text: string | null }>(() => ({ text: null }));

/** Opens the chat with the start of a message, for the person to finish. */
export function draftChat(text: string) {
  const { bench, chat, setChat } = usePanels.getState();
  // It is about the panel that asks, so without a chat at the side it is over that one.
  // With modes the box is over what asks.
  if (useBench.getState().modes) setChat({ open: true });
  else if (bench) talkTo(chat.threadId, (!chat.open && useBench.getState().at) || undefined);
  else setChat({ open: true });
  useChatDraft.setState({ text });
}

/** By thread, or "new" for one that isn't started. */
export const unsent = new Map<string, string>();

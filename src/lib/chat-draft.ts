// Starts a message in the chat, for buttons elsewhere that ask an agent for something. Also keeps
// what was typed and not sent, so it is there when its chat is somewhere else.
import { create } from "zustand";

export const useChatDraft = create<{ text: string | null }>(() => ({ text: null }));

/** Puts the start of a message in the box, for the person to finish. */
export const draftChat = (text: string) => useChatDraft.setState({ text });

/** By thread, or "new" for one that isn't started. */
export const unsent = new Map<string, string>();

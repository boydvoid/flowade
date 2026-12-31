// Starts a card: its thread gets it as a message, or a new thread begins with it. The board stays on the screen, so
// that several can be started one after the other.
import { useCallback, useRef, useState } from "react";
import { promptOf, threadOf, type Board, type Card } from "@shared/board";
import { DEFAULT_MODE } from "@shared/protocol";
import { defaultModel, usePreferredProvider } from "@/components/agents/agents";
import { useRunnableProviders } from "@/components/agents/composer";
import { toast } from "@/components/overlays";
import { hostCall } from "@/lib/host";
import { talkTo } from "@/lib/panels";
import { useCreateThread } from "@/lib/threads";
import type { Known } from "./tag";

export type Starter = {
  start: (card: Card) => void;
  /** Where it would go, or null when no agent could do it. */
  whereTo: (card: Card) => string | null;
  /** The cards on their way to a thread. */
  starting: ReadonlySet<string>;
};

export function useStarter({ board, threads }: Known): Starter {
  const { list, modelsFor } = useRunnableProviders();
  const preferred = usePreferredProvider();
  const create = useCreateThread();
  const [starting, setStarting] = useState<ReadonlySet<string>>(new Set());

  /** The agent that has it does it, or else the one new threads are with. */
  const agentFor = (card: Card) => {
    const holder = holderOf(board, card);
    return (holder && holder !== "you" ? list.find((one) => one.state === "connected" && one.id.startsWith(holder)) : null) ?? preferred;
  };

  const send = async (card: Card) => {
    const threadId = threadOf(card);
    if (threadId) {
      await hostCall("cards.start", { id: card.id });
      return threadId;
    }
    const provider = agentFor(card);
    if (!provider) throw new Error("No agent is signed in");
    const thread = await create.mutateAsync({ projectId: board.projectId, prompt: promptOf(card), providerId: provider.id, model: defaultModel(modelsFor(provider.id)), mode: DEFAULT_MODE, branch: { kind: "current" }, cardId: card.id });
    return thread.id;
  };

  // The cards aren't drawn again for a new function, so theirs stays the same.
  const now = useRef(send);
  now.current = send;
  const busy = useRef(new Set<string>());
  const start = useCallback((card: Card) => {
    if (busy.current.has(card.id)) return;
    busy.current.add(card.id);
    setStarting(new Set(busy.current));
    now
      .current(card)
      .then(
        (threadId) => toast(`Started ${card.key}`, { label: "Open the thread", run: () => talkTo(threadId) }),
        (failure: Error) => toast(failure.message),
      )
      .finally(() => {
        busy.current.delete(card.id);
        setStarting(new Set(busy.current));
      });
  }, []);

  const whereTo = (card: Card) => {
    const threadId = threadOf(card);
    if (threadId) return `In the thread “${threads.get(threadId)?.title ?? "it has"}”`;
    const provider = agentFor(card);
    return provider ? `In a new thread with ${provider.name}` : null;
  };
  return { start, whereTo, starting };
}

/** Who has a card: "you", an agent, or nobody. */
export const holderOf = (board: Board, card: Card) => {
  const type = board.types.find((one) => one.kind === "assignee");
  return board.tags.find((tag) => tag.typeId === type?.id && card.tagIds.includes(tag.id))?.value ?? null;
};

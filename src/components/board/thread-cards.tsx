// The cards an agent made, in its thread (design/components/ThreadCards.html). They are the plan it made, and each fills
// in as it goes. Pressing one opens it on the board.
import { SquareKanban } from "lucide-react";
import { statusOf } from "@shared/board";
import type { ItemOf } from "@shared/protocol";
import { openBoard, useBoard } from "@/lib/board";
import { useThreads } from "@/lib/threads";
import { CardStatus } from "./tag";

export function ThreadCards({ item, threadId }: { item: ItemOf<"cards">; threadId: string }) {
  const projectId = useThreads().data?.find((thread) => thread.id === threadId)?.projectId ?? null;
  const { board } = useBoard(projectId);
  const cards = item.cardIds.flatMap((id) => board?.cards.find((card) => card.id === id) ?? []);
  if (!board || !cards.length) return null;
  const done = cards.filter((card) => statusOf(board, card) === "done").length;
  return (
    <section className="thread-cards" aria-label="Cards">
      <header>
        <SquareKanban size={14} strokeWidth={1.75} className="text-ink-3" />
        <strong>Cards</strong>
        <small>{done} of {cards.length} done</small>
        <button type="button" onClick={() => openBoard(board, { threadId })}>Open the board</button>
      </header>
      <div>
        {cards.map((card) => {
          const is = statusOf(board, card);
          return (
            <button key={card.id} type="button" data-is={is} title={`Open ${card.key}`} onClick={() => openBoard(board, { card })}>
              <CardStatus is={is} color={board.tags.find((tag) => tag.value === is)?.color} />
              <span>{card.title}</span>
              <small>{card.key}</small>
            </button>
          );
        })}
      </div>
    </section>
  );
}

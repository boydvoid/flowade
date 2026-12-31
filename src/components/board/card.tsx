// A card on the board, and a line in its list: the same thing, laid out by the board (design/components/BoardCard.html).
import { memo } from "react";
import { Ban, Play, User } from "lucide-react";
import { isOwn, NONE, startable, statusOf, tagsOf, threadOf, typeOfTag, waitsFor, type Card } from "@shared/board";
import { IconOf } from "@/components/agent-icon";
import { StatusMark } from "@/components/agents/parts";
import { ago } from "@/lib/threads";
import { Spinner } from "@/components/ui";
import { holderOf } from "./start";
import { CardStatus, Tag, type Known } from "./tag";

export const BoardCard = memo(function BoardCard({ card, known, open, dragged, starting, onOpen, onDrag, onStart }: { card: Card; known: Known; open: boolean; dragged: boolean; /** On its way to a thread. */ starting: boolean; onOpen: (key: string) => void; onDrag: (id: string | null) => void; onStart: (card: Card) => void }) {
  const { board, threads } = known;
  const status = statusOf(board, card);
  const statusTag = board.tags.find((tag) => card.tagIds.includes(tag.id) && tag.value === status);
  const others = card.tagIds.flatMap((id) => {
    const type = typeOfTag(board, id);
    return type && !isOwn(type) ? [{ id, type }] : [];
  });
  const waits = status === "done" ? [] : waitsFor(board, card);
  // One that waits, or that the person has, can still be started when it is open.
  const ready = startable(board, card) && !waits.length && holderOf(board, card) !== "you";
  return (
    <article
      className="board-card"
      tabIndex={0}
      role="button"
      draggable
      aria-label={`${card.key}, ${card.title}`}
      data-card={card.id}
      data-open={open || undefined}
      data-dragged={dragged || undefined}
      onClick={() => onOpen(card.key)}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget || (event.key !== "Enter" && event.key !== " ")) return;
        event.preventDefault();
        onOpen(card.key);
      }}
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", card.key);
        onDrag(card.id);
      }}
      onDragEnd={() => onDrag(null)}
    >
      <CardStatus is={status} color={statusTag?.color} />
      <span className="board-card-title">{card.title}</span>
      {(others.length > 0 || waits.length > 0) && (
        <span className="board-card-tags">
          {waits.length > 0 && (
            <span className="board-card-blocked" title={`Waits for ${waits.map((one) => one.key).join(", ")}`}>
              <Ban size={12} strokeWidth={1.75} />
              Blocked
            </span>
          )}
          {others.map(({ id, type }) => (
            <Tag key={id} id={id} type={type} known={known} quiet />
          ))}
        </span>
      )}
      <Holder card={card} known={known} thread={threads.get(threadOf(card) ?? "")} />
      {(ready || starting) && (
        <button type="button" className="board-card-start" title="Start this card" aria-label={`Start ${card.key}`} disabled={starting} onClick={(event) => (event.stopPropagation(), onStart(card))}>
          {starting ? <Spinner /> : <Play size={12} strokeWidth={2} />}
        </button>
      )}
      <span className="board-card-key">{card.key}</span>
      <time className="board-card-time" title={new Date(card.updatedAt).toLocaleString()}>{ago(card.updatedAt)}</time>
    </article>
  );
});

/** Its thread says who has it. Without one it is the person, or an agent that hasn't begun. */
function Holder({ card, known: { board }, thread }: { card: Card; known: Known; thread: ReturnType<Known["threads"]["get"]> }) {
  if (thread)
    return (
      <span className="board-card-holder" data-needs={thread.status === "needsYou" || undefined}>
        <StatusMark status={thread.status} agent={thread.providerId} />
        <span>{thread.title}</span>
      </span>
    );
  const type = board.types.find((one) => one.kind === "assignee")!;
  const [id] = tagsOf(board, card, type.id);
  if (id === NONE) return <span className="board-card-holder" data-none><span>No one yet</span></span>;
  const tag = board.tags.find((one) => one.id === id);
  return (
    <span className="board-card-holder">
      {tag?.value === "you" ? <User size={13} strokeWidth={1.75} /> : <IconOf agent={tag?.value ?? null} size={13} />}
      <span>{tag?.name}</span>
    </span>
  );
}

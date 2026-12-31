// One card, beside the board (design/components/BoardPanel.html). Every line under its name is a tag, and pressing one
// changes it. The text is what the agent goes by, and what happened to the card is under it.
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Ban, Copy, MessageSquare, Play, Plus, Trash2, X } from "lucide-react";
import { isOwn, startable, tagsOf, threadOf, typeOfTag, waitsFor, type Card, type TagKind } from "@shared/board";
import { toast } from "@/components/overlays";
import { Button, Spinner } from "@/components/ui";
import { useBoardActions, useCardHistory } from "@/lib/board";
import { sayChange } from "@/lib/board-edits";
import { authorName } from "@/lib/notes";
import { talkTo } from "@/lib/panels";
import { ago } from "@/lib/threads";
import type { Starter } from "./start";
import { Tag, type Known } from "./tag";

const Prose = lazy(() => import("@/components/agents/prose"));

export function CardPanel({ card, known, starter, onTag, onClose }: { card: Card; known: Known; starter: Starter; /** Opens the tags at a button, on one type. */ onTag: (at: HTMLElement, typeId: string) => void; onClose: () => void }) {
  const { board } = known;
  const { update, remove } = useBoardActions(board.projectId);
  const threadId = threadOf(card);
  const waits = waitsFor(board, card);
  const typeOf = (kind: TagKind) => board.types.find((type) => type.kind === kind)!;
  const others = card.tagIds.flatMap((id) => {
    const type = typeOfTag(board, id);
    return type && !isOwn(type) ? [{ id, type }] : [];
  });
  return (
    <aside className="board-panel" aria-label={`The card ${card.key}`}>
      <header>
        <span>{card.key}</span>
        <Tool title={`Copy ${card.key}`} onClick={() => void navigator.clipboard.writeText(card.key).then(() => toast(`Copied ${card.key}`), () => toast("It couldn't be copied"))}><Copy size={14} strokeWidth={1.75} /></Tool>
        <Tool title="Delete this card" onClick={() => (onClose(), remove.mutate(card))}><Trash2 size={14} strokeWidth={1.75} /></Tool>
        <Tool title="Close (Esc)" onClick={onClose}><X size={15} strokeWidth={1.75} /></Tool>
      </header>
      <div className="board-panel-in">
        <Title value={card.title} onSave={(title) => update.mutate({ id: card.id, title })} />
        <dl>
          {(["status", "assignee", "thread"] as const).map((kind) => {
            const type = typeOf(kind);
            return (
              <div key={kind}>
                <dt>{type.name}</dt>
                <dd>{tagsOf(board, card, type.id).map((id) => <Tag key={id} id={id} type={type} known={known} onPress={(at) => onTag(at, type.id)} />)}</dd>
              </div>
            );
          })}
          <div>
            <dt>Tags</dt>
            <dd>
              {others.map(({ id, type }) => (
                <Tag key={id} id={id} type={type} known={known} onPress={(at) => onTag(at, type.id)} onRemove={() => update.mutate({ id: card.id, take: [id] })} />
              ))}
              <button type="button" className="tag-add" title="Add a tag" aria-label="Add a tag" onClick={(event) => onTag(event.currentTarget, typeOf("many").id)}>
                <Plus size={13} strokeWidth={1.75} />
              </button>
            </dd>
          </div>
        </dl>
        {waits.length > 0 && (
          <p className="board-waits">
            <Ban size={13} strokeWidth={1.75} />
            <span>Waits for {waits.map((one) => `${one.key}, ${one.title}`).join("; ")}</span>
          </p>
        )}
        <Body value={card.body} onSave={(body) => update.mutate({ id: card.id, body })} />
        <History cardId={card.id} />
      </div>
      {(threadId || startable(board, card)) && (
        <footer>
          {startable(board, card) && <Start card={card} starter={starter} />}
          {threadId && <Button icon={MessageSquare} className="h-8 flex-1" onClick={() => talkTo(threadId)}>Open the thread</Button>}
        </footer>
      )}
    </aside>
  );
}

function Tool({ title, onClick, children }: { title: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" className="board-tool" title={title} aria-label={title} onClick={onClick}>
      {children}
    </button>
  );
}

/** What is typed in a field, kept when it is left in whichever way. While it isn't written in, it follows the card. */
function useWriting(value: string, onSave: (text: string) => void) {
  const [text, setText] = useState<string | null>(null);
  const now = useRef({ text, value, onSave });
  now.current = { text, value, onSave };
  const save = () => {
    const { text: typed, value: was, onSave: keep } = now.current;
    now.current.text = null;
    if (typed !== null && typed.trim() !== was.trim()) keep(typed);
  };
  useEffect(() => save, []);
  return { text, begin: () => setText(value), type: setText, drop: () => ((now.current.text = null), setText(null)), end: () => (save(), setText(null)) };
}

function Title({ value, onSave }: { value: string; onSave: (title: string) => void }) {
  const { text, begin, type, drop, end } = useWriting(value, (title) => title.trim() && onSave(title));
  return (
    <textarea
      className="board-name"
      rows={1}
      aria-label="The card's name"
      spellCheck={false}
      value={text ?? value}
      onFocus={begin}
      onChange={(event) => type(event.target.value)}
      onBlur={end}
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        if (event.key === "Escape") drop();
        event.currentTarget.blur();
      }}
    />
  );
}

/** The card's Markdown: as it reads, and as it is written once it is pressed. */
function Body({ value, onSave }: { value: string; onSave: (body: string) => void }) {
  const { text, begin, type, end } = useWriting(value, onSave);
  if (text !== null)
    return (
      <textarea
        autoFocus
        className="board-text"
        aria-label="What should be done"
        placeholder="What should be done, and how you will know that it is"
        value={text}
        onChange={(event) => type(event.target.value)}
        onBlur={end}
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          event.preventDefault();
          event.stopPropagation();
          event.currentTarget.blur();
        }}
      />
    );
  return (
    <div
      className="board-text thread-prose"
      role="button"
      tabIndex={0}
      title="Press to change it"
      onClick={(event) => !(event.target as Element).closest("a") && !getSelection()?.toString() && begin()}
      onKeyDown={(event) => {
        if (event.key !== "Enter" || event.target !== event.currentTarget) return;
        event.preventDefault();
        begin();
      }}
    >
      {value ? <Suspense fallback={value}><Prose text={value} /></Suspense> : <span className="text-ink-3">What should be done, and how you will know that it is</span>}
    </div>
  );
}

function History({ cardId }: { cardId: string }) {
  const { data } = useCardHistory(cardId);
  return (
    <div className="board-history">
      {data?.map(({ id, author, at, change }) => {
        const name = authorName(author);
        return (
          <p key={id}>
            <span>{name} {sayChange(change, name)}</span>
            <time title={new Date(at).toLocaleString()}>{ago(at)}</time>
          </p>
        );
      })}
    </div>
  );
}

/** Has an agent work on it: in the thread it has, or in a new one. */
function Start({ card, starter: { start, whereTo, starting } }: { card: Card; starter: Starter }) {
  const where = whereTo(card);
  const busy = starting.has(card.id);
  return (
    <Button variant="primary" icon={busy ? undefined : Play} className="h-8 flex-1" disabled={!where || busy} title={where ?? "No agent is signed in"} onClick={() => start(card)}>
      {busy && <Spinner />}
      Start this card
    </Button>
  );
}

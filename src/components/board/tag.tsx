// A tag as it looks everywhere: its mark, and its name (design/components/Tag.html, TagMark.html and CardStatus.html).
import { useState, type CSSProperties } from "react";
import { Check, User, X } from "lucide-react";
import { NONE, noneOf, type Board, type CardTag, type Status, type TagColor, type TagType } from "@shared/board";
import type { Thread } from "@shared/protocol";
import { IconOf } from "@/components/agent-icon";
import { StatusMark } from "@/components/agents/parts";

export const colorOf = (color: TagColor | undefined) => ({ "--tag": `var(--tag-${color ?? "granite"})` }) as CSSProperties;

/** What tags are looked up in. */
export type Known = { board: Board; threads: Map<string, Thread> };

/** How far a card is, as a ring that fills. */
export function CardStatus({ is, color }: { is: Status; color?: TagColor }) {
  return (
    <svg className="card-status" data-is={is} viewBox="0 0 14 14" aria-hidden style={is === "backlog" ? undefined : colorOf(color)}>
      <circle cx="7" cy="7" r="5.6" />
      {is === "progress" && <path className="half" d="M7 3.6a3.4 3.4 0 0 1 0 6.8z" />}
      {is === "done" && <path className="tick" d="M4.6 7.2l1.7 1.7 3.2-3.5" />}
    </svg>
  );
}

/** What stands before a tag's name. Without a tag it is that of the cards that have none of the type. */
export function TagMark({ tag, type, threads }: { tag: CardTag | undefined; type: TagType; threads: Map<string, Thread> }) {
  const mark =
    type.kind === "status" ? (
      <CardStatus is={(tag?.value as Status | undefined) ?? "backlog"} color={tag?.color} />
    ) : !tag ? (
      <i className="tag-dot" data-none />
    ) : type.kind === "thread" ? (
      <StatusMark status={threads.get(tag.value!)?.status ?? "idle"} agent={threads.get(tag.value!)?.providerId} />
    ) : type.kind === "assignee" ? (
      tag.value === "you" ? <User size={13} strokeWidth={1.75} /> : <IconOf agent={tag.value} size={13} />
    ) : (
      <i className="tag-dot" />
    );
  return (
    <span className="tag-mark" style={colorOf(tag?.color)}>
      {mark}
    </span>
  );
}

/** A tag, or with NONE what a card without one is. */
export function Tag({ id, type, known, quiet, onPress, onRemove }: { id: string; type: TagType; known: Known; quiet?: boolean; onPress?: (at: HTMLElement) => void; onRemove?: () => void }) {
  const tag = id === NONE ? undefined : known.board.tags.find((one) => one.id === id);
  const name = tag?.name ?? noneOf(type);
  const inside = (
    <>
      <TagMark tag={tag} type={type} threads={known.threads} />
      <span className="tag-name">{name}</span>
    </>
  );
  return (
    <span className="tag" data-quiet={quiet || undefined} style={colorOf(tag?.color)} title={`${type.name}: ${name}`}>
      {onPress ? (
        <button type="button" className="tag-in" aria-label={`${type.name}: ${name}. Change it`} onClick={(event) => onPress(event.currentTarget)}>
          {inside}
        </button>
      ) : (
        inside
      )}
      {onRemove && (
        <button type="button" className="tag-off" title="Take it off" aria-label={`Take off ${name}`} onClick={onRemove}>
          <X size={10} strokeWidth={2.25} />
        </button>
      )}
    </span>
  );
}

/** One tag in the menu, or among all the tags of the project. */
export function TagLine({ tag, type, threads, count, checked, active, tick, onPress }: { tag: CardTag | undefined; type: TagType; threads: Map<string, Thread>; count?: number; checked: boolean; active?: boolean; /** Ticks it when it is chosen, rather than lighting it up. */ tick?: boolean; onPress: () => void }) {
  return (
    <button type="button" role="menuitemcheckbox" aria-checked={checked} className="tag-line" data-none={!tag || undefined} data-active={active || undefined} data-tick={tick || undefined} onClick={onPress}>
      <TagMark tag={tag} type={type} threads={threads} />
      <span className="tag-name">{tag?.name ?? noneOf(type)}</span>
      {count !== undefined && <small>{count}</small>}
      {tick && <Check size={13} strokeWidth={2} className="tick" />}
    </button>
  );
}

/** A field for the name of a new tag or type. Return makes it, and Esc or leaving it empty doesn't. */
export function NameField({ label, onDone }: { label: string; onDone: (name: string | null) => void }) {
  const [name, setName] = useState("");
  return (
    <input
      autoFocus
      className="tag-field"
      value={name}
      placeholder={label}
      aria-label={label}
      onChange={(event) => setName(event.target.value)}
      onBlur={() => onDone(null)}
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        onDone(event.key === "Enter" && name.trim() ? name.trim() : null);
      }}
    />
  );
}

/** What a type is for, in a few words. */
export function aboutType(type: TagType): string {
  if (type.kind === "status") return "How far a card is";
  if (type.kind === "assignee") return "You and your agents";
  if (type.kind === "thread") return "Kept by FlowADE";
  return type.kind === "one" ? "One on a card" : "As many as you like";
}

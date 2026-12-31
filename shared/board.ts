// The board of a project (design/README.md, "Board"): cards, and the tags that say everything about them.
// The host, its tools for agents and the UI all go by the rules here.
import { z } from "zod";

export const TagColor = z.enum(["granite", "slate", "alpenglow", "ochre", "leaf", "pine", "glacier", "heather"]);
export type TagColor = z.infer<typeof TagColor>;

/**
 * What a type of tag is for. Status, assignee and thread are FlowADE's own. Of the others a card
 * has one at most ("one"), or any number ("many").
 */
export const TagKind = z.enum(["status", "assignee", "thread", "one", "many"]);
export type TagKind = z.infer<typeof TagKind>;

export const TagType = z.object({ id: z.string(), kind: TagKind, name: z.string() });
export type TagType = z.infer<typeof TagType>;

export const CardTag = z.object({
  id: z.string(),
  typeId: z.string(),
  name: z.string(),
  color: TagColor,
  /** What FlowADE knows its own tags by: "todo", "progress" or "done", "you" or an agent, and a thread's id. */
  value: z.string().nullable(),
});
export type CardTag = z.infer<typeof CardTag>;

export const Card = z.object({
  id: z.string(),
  projectId: z.string(),
  /** What people and agents call it, such as "FLO-21". It never changes, and isn't used again. */
  key: z.string(),
  title: z.string(),
  /** Markdown. */
  body: z.string(),
  tagIds: z.array(z.string()),
  createdBy: z.string(),
  updatedBy: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Card = z.infer<typeof Card>;

/** One thing that happened to a card. Tags are kept by name, as they can be renamed or deleted since. */
export const CardChange = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("made") }),
  z.object({ kind: z.literal("title") }),
  z.object({ kind: z.literal("text") }),
  /** Null is none of that type. For a type with many, `was` is one that was taken off. */
  z.object({ kind: z.literal("tag"), of: TagKind, type: z.string(), name: z.string().nullable(), was: z.string().nullable() }),
]);
export type CardChange = z.infer<typeof CardChange>;
export const CardEvent = z.object({ id: z.string(), author: z.string(), at: z.string(), change: CardChange });
export type CardEvent = z.infer<typeof CardEvent>;

/** Everything on a project's board. Cards are in their order. The tags of threads aren't in it: see `threadTags`. */
export const Board = z.object({ projectId: z.string(), types: z.array(TagType), tags: z.array(CardTag), cards: z.array(Card) });
export type Board = z.infer<typeof Board>;

/** `board.changed`: something on a project's board did. `by` is who did it. */
export const BoardChangedMessage = z.object({ projectId: z.string(), by: z.string() });

/** In place of a tag's id: cards that have none of its type. */
export const NONE = "none";

/** The types every board has. Those can't be deleted. */
export const TYPES: { kind: TagKind; name: string; tags: { name: string; color: TagColor; value?: string }[] }[] = [
  {
    kind: "status",
    name: "Status",
    tags: [
      { name: "To do", color: "ochre", value: "todo" },
      { name: "In progress", color: "glacier", value: "progress" },
      { name: "Done", color: "leaf", value: "done" },
    ],
  },
  {
    kind: "assignee",
    name: "Assignee",
    tags: [
      { name: "You", color: "slate", value: "you" },
      { name: "Claude", color: "slate", value: "claude" },
      { name: "Codex", color: "slate", value: "codex" },
      { name: "Antigravity", color: "slate", value: "antigravity" },
    ],
  },
  { kind: "thread", name: "Thread", tags: [] },
  {
    kind: "one",
    name: "Priority",
    tags: [
      { name: "Urgent", color: "alpenglow" },
      { name: "High", color: "ochre" },
      { name: "Medium", color: "slate" },
      { name: "Low", color: "granite" },
    ],
  },
  {
    kind: "one",
    name: "Type",
    tags: [
      { name: "Feature", color: "glacier" },
      { name: "Bug", color: "alpenglow" },
      { name: "Task", color: "granite" },
      { name: "Documentation", color: "pine" },
    ],
  },
  { kind: "many", name: "Label", tags: [] },
];

/** FlowADE looks for these by name, so they only change color. */
export const isOwn = ({ kind }: Pick<TagType, "kind">) => kind === "status" || kind === "assignee" || kind === "thread";
export const isBuiltIn = (type: Pick<TagType, "name">) => TYPES.some((one) => one.name.toLowerCase() === type.name.toLowerCase());

/** What a card without a tag of this type is called. */
export function noneOf({ kind, name }: Pick<TagType, "kind" | "name">): string {
  return kind === "status" ? "Backlog" : kind === "assignee" ? "No one" : `No ${name.toLowerCase()}`;
}

const THREAD = "thread:";
export const threadTagId = (threadId: string) => `${THREAD}${threadId}`;
export const threadOfTag = (tagId: string) => (tagId.startsWith(THREAD) ? tagId.slice(THREAD.length) : null);
export const threadOf = (card: Pick<Card, "tagIds">) => card.tagIds.map(threadOfTag).find((id) => id !== null) ?? null;

/** The assignee tag's value for an agent, by its provider. */
export const agentValue = (providerId: string) => ["claude", "codex", "antigravity"].find((one) => providerId.startsWith(one)) ?? null;

/** The tags of a project's threads: those still open, and those that have a card. */
export function threadTags(board: Board, threads: { id: string; projectId: string; title: string; finishedAt?: string | null }[]): CardTag[] {
  const type = board.types.find((one) => one.kind === "thread");
  if (!type) return [];
  const has = new Set(board.cards.map(threadOf));
  return threads
    .filter((thread) => thread.projectId === board.projectId && (!thread.finishedAt || has.has(thread.id)))
    .map((thread) => ({ id: threadTagId(thread.id), typeId: type.id, name: thread.title, color: "granite", value: thread.id }));
}

/** The type a tag is of, by the tag's id. */
export function typeOfTag(board: Board, tagId: string): TagType | undefined {
  if (threadOfTag(tagId)) return board.types.find((type) => type.kind === "thread");
  const typeId = board.tags.find((tag) => tag.id === tagId)?.typeId;
  return board.types.find((type) => type.id === typeId);
}

/** A card's tags of one type, or NONE. */
export function tagsOf(board: Board, card: Pick<Card, "tagIds">, typeId: string): string[] {
  const has = card.tagIds.filter((id) => typeOfTag(board, id)?.id === typeId);
  return has.length ? has : [NONE];
}

export type Status = "backlog" | "todo" | "progress" | "done";
export function statusOf(board: Board, card: Pick<Card, "tagIds">): Status {
  const type = board.types.find((one) => one.kind === "status");
  const tag = board.tags.find((one) => one.typeId === type?.id && card.tagIds.includes(one.id));
  return (tag?.value as Status | undefined) ?? "backlog";
}

/** Whether a card can be sent to a thread to be worked on. One that a thread is at already, or that is done, can't. */
export function startable(board: Board, card: Card): boolean {
  const status = statusOf(board, card);
  return status !== "done" && !(status === "progress" && threadOf(card));
}

/** The message that starts a card. */
export const promptOf = ({ title, body }: Pick<Card, "title" | "body">) => [title, body].filter(Boolean).join("\n\n");

/** One filter: any of these tags, all of one type. `not` turns it around. */
export type Rule = { typeId: string; not: boolean; tagIds: string[] };

/** Tags of one type are either-or, and every type has to hold. */
export const matches = (board: Board, card: Pick<Card, "tagIds">, rules: Rule[]) =>
  rules.every(({ typeId, not, tagIds }) => tagsOf(board, card, typeId).some((id) => tagIds.includes(id)) !== not);

/** The cards a line "Blocked by: FLO-18, FLO-19" in its text names, that aren't done yet. */
export function waitsFor(board: Board, card: Card): Card[] {
  const line = /^[\s*_-]*Blocked by:?[*_]*:?(.*)$/im.exec(card.body)?.[1] ?? "";
  const keys = new Set(line.toUpperCase().match(/[A-Z][A-Z0-9]*-\d+/g));
  return keys.size ? board.cards.filter((other) => other.id !== card.id && keys.has(other.key) && statusOf(board, other) !== "done") : [];
}

// What the board works out for itself: a change before the host has answered, the filters, and the words for what happened.
import { NONE, typeOfTag, type Board, type Card, type CardChange, type Rule } from "@shared/board";
import type { Params } from "@shared/protocol";

/** The board once a card is changed, to show it before the host has answered. */
export function changed(board: Board, { id, title, body, give = [], take = [], before }: Params<"cards.update">): Board {
  const at = board.cards.findIndex((card) => card.id === id);
  if (at === -1) return board;
  const was = board.cards[at]!;
  let tagIds = was.tagIds.filter((one) => !take.includes(one));
  for (const one of give) {
    const type = typeOfTag(board, one);
    if (type && type.kind !== "many") tagIds = tagIds.filter((other) => typeOfTag(board, other)?.id !== type.id);
    if (!tagIds.includes(one)) tagIds = [...tagIds, one];
  }
  const card: Card = { ...was, title: title ?? was.title, body: body ?? was.body, tagIds };
  if (before === undefined) return { ...board, cards: board.cards.with(at, card) };
  const cards = board.cards.toSpliced(at, 1);
  const to = before === null ? -1 : cards.findIndex((one) => one.id === before);
  return { ...board, cards: cards.toSpliced(to === -1 ? cards.length : to, 0, card) };
}

/** The rules with a tag put in, or taken out when it was there. */
export function toggled(rules: Rule[], typeId: string, tagId: string): Rule[] {
  const rule = rules.find((one) => one.typeId === typeId);
  if (!rule) return [...rules, { typeId, not: false, tagIds: [tagId] }];
  const tagIds = rule.tagIds.includes(tagId) ? rule.tagIds.filter((one) => one !== tagId) : [...rule.tagIds, tagId];
  return rules.flatMap((one) => (one !== rule ? [one] : tagIds.length ? [{ ...one, tagIds }] : []));
}

/** The tags a new card has from the filters: those that say one tag that it must have. */
export const tagsFrom = (rules: Rule[]) => rules.flatMap(({ not, tagIds }) => (!not && tagIds.length === 1 && tagIds[0] !== NONE ? tagIds : []));

/** What happened, after the name of who did it. */
export function sayChange(change: CardChange, author: string): string {
  if (change.kind === "made") return "made this card";
  if (change.kind === "title") return "changed its name";
  if (change.kind === "text") return "changed the text";
  const { of, type, name, was } = change;
  if (of === "status") return `moved it to ${name ?? "Backlog"}`;
  if (of === "assignee") return name === null ? `took it from ${was}` : author.startsWith(name) ? "took it" : `gave it to ${name === "You" ? "you" : name}`;
  if (of === "thread") return name === null ? `took it from the thread “${was}”` : `gave it to the thread “${name}”`;
  if (of === "many") return name === null ? `took off ${was}` : `added ${name}`;
  return name === null ? `took off ${type.toLowerCase()} ${was}` : `set ${type.toLowerCase()} to ${name}`;
}

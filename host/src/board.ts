// The board of each project: its cards and their tags, in the database. The rules for them are in
// shared/board.ts, and what agents do with them in ./board-tools.ts.
import { agentValue, Board, CardChange, isBuiltIn, isOwn, NONE, startable, statusOf, threadOf, threadOfTag, threadTagId, typeOfTag, TYPES, type Card, type CardEvent, type CardTag, type TagColor, type TagType } from "../../shared/board";
import type { Project } from "../../shared/protocol";
import { PERSONAL, type Store } from "./store";

/** Someone who goes on writing a card's text or name does one thing, not one for each time it is saved. */
const SAME_EDIT_MS = 10 * 60_000;

export type BoardsDeps = {
  store: Store;
  changed?: (projectId: string, by: string) => void;
};

type CardRow = { id: string; project_id: string; key: string; title: string; body: string; created_by: string; updated_by: string; created_at: string; updated_at: string };

export type CardPatch = {
  title?: string;
  body?: string;
  /** Tags to put on it. One of a type that a card has one of takes the place of the last. */
  give?: string[];
  take?: string[];
  /** Puts it before this card, or at the end with null. */
  before?: string | null;
};

/** "FlowADE" gives FLO. A name with no letter or digit gives CARD. */
export function prefixFor(name: string, taken: (prefix: string) => boolean): string {
  const plain = name.normalize("NFD").toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^\d+/, "");
  const start = plain.slice(0, 3) || "CARD";
  for (let more = 1; ; more++) {
    const prefix = more === 1 ? start : `${start}${more}`;
    if (!taken(prefix)) return prefix;
  }
}

export class Boards {
  constructor(private deps: BoardsDeps) {}

  private get db() {
    return this.deps.store.db;
  }

  private project(id: string): Project {
    const project = this.deps.store.project(id);
    if (!project) throw new Error("That project no longer exists");
    return project;
  }

  private told(projectId: string, by = this.deps.store.person) {
    this.deps.changed?.(projectId, by);
  }

  /** A project's board, which is made when it is first asked for. */
  get(projectId: string): Board {
    this.project(projectId);
    if (!this.db.query("SELECT 1 FROM boards WHERE project_id = ?").get(projectId)) this.begin(projectId);
    const types = this.db.query("SELECT id, kind, name FROM card_tag_types WHERE project_id = ? ORDER BY position").all(projectId) as TagType[];
    const tags = this.db
      .query("SELECT t.id, t.type_id AS typeId, t.name, t.color, t.value FROM card_tags t JOIN card_tag_types y ON y.id = t.type_id WHERE y.project_id = ? ORDER BY y.position, t.position")
      .all(projectId) as CardTag[];
    const on = new Map<string, string[]>();
    for (const { card_id, tag_id } of this.db
      .query("SELECT c.card_id, c.tag_id FROM cards_tagged c JOIN cards ON cards.id = c.card_id WHERE cards.project_id = ?")
      .all(projectId) as { card_id: string; tag_id: string }[])
      on.set(card_id, [...(on.get(card_id) ?? []), tag_id]);
    // In the order the project has them, whichever was given first.
    const order = new Map(tags.map((tag, at) => [tag.id, at]));
    const rows = this.db.query("SELECT * FROM cards WHERE project_id = ? AND deleted_at IS NULL ORDER BY position, key").all(projectId) as CardRow[];
    const cards = rows.map((row) => toCard(row, (on.get(row.id) ?? []).sort((a, b) => (order.get(a) ?? -1) - (order.get(b) ?? -1))));
    return { projectId, types, tags, cards };
  }

  private begin(projectId: string) {
    const { name } = this.project(projectId);
    this.db.transaction(() => {
      const prefix = prefixFor(name, (one) => this.db.query("SELECT 1 FROM boards WHERE prefix = ?").get(one) !== null);
      this.db.query("INSERT INTO boards (project_id, prefix) VALUES (?, ?)").run(projectId, prefix);
      for (const type of TYPES) {
        const typeId = this.addType(projectId, type);
        for (const tag of type.tags) this.addTag(typeId, tag);
      }
    })();
  }

  private addType(projectId: string, { kind, name }: Pick<TagType, "kind" | "name">): string {
    const id = Bun.randomUUIDv7();
    this.db
      .query("INSERT INTO card_tag_types (id, project_id, kind, name, position) VALUES (?1, ?2, ?3, ?4, (SELECT COALESCE(MAX(position), 0) + 1 FROM card_tag_types WHERE project_id = ?2))")
      .run(id, projectId, kind, name);
    return id;
  }

  private addTag(typeId: string, { name, color, value }: { name: string; color: TagColor; value?: string }): string {
    const id = Bun.randomUUIDv7();
    this.db
      .query("INSERT INTO card_tags (id, type_id, name, color, value, position) VALUES (?1, ?2, ?3, ?4, ?5, (SELECT COALESCE(MAX(position), 0) + 1 FROM card_tags WHERE type_id = ?2))")
      .run(id, typeId, name, color, value ?? null);
    return id;
  }

  // ── Cards ──

  /** The board a card is on, and the card. */
  find(id: string): { board: Board; card: Card } {
    const row = this.db.query("SELECT project_id FROM cards WHERE id = ? AND deleted_at IS NULL").get(id) as { project_id: string } | null;
    const board = row && this.get(row.project_id);
    const card = board?.cards.find((one) => one.id === id);
    if (!board || !card) throw new Error("That card no longer exists");
    return { board, card };
  }

  byKey(key: string): Card | null {
    const row = this.db.query("SELECT id FROM cards WHERE key = ? AND deleted_at IS NULL").get(key.trim().toUpperCase()) as { id: string } | null;
    return row && this.find(row.id).card;
  }

  /** Adds a card: at the top, or at the `end`, which keeps those that are made one after the other in that order. */
  create(projectId: string, fields: { title: string; body?: string; tagIds?: string[]; end?: boolean }, author = this.deps.store.person): Card {
    const title = oneLine(fields.title);
    if (!title) throw new Error("A card needs a name");
    const board = this.get(projectId);
    const tagIds = this.given(board, [], fields.tagIds ?? []);
    const id = Bun.randomUUIDv7();
    const now = new Date().toISOString();
    this.db.transaction(() => {
      const { prefix, last_number } = this.db.query("UPDATE boards SET last_number = last_number + 1 WHERE project_id = ? RETURNING prefix, last_number").get(projectId) as { prefix: string; last_number: number };
      const { first, last } = this.db.query("SELECT MIN(position) AS first, MAX(position) AS last FROM cards WHERE project_id = ?").get(projectId) as { first: number | null; last: number | null };
      this.db
        .query("INSERT INTO cards (id, space_id, project_id, key, title, body, position, created_by, updated_by, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?8, ?9, ?9)")
        .run(id, PERSONAL, projectId, `${prefix}-${last_number}`, title, fields.body?.trim() ?? "", fields.end ? (last ?? 0) + 1 : (first ?? 0) - 1, author, now);
      this.tag(id, tagIds);
      this.note(id, author, { kind: "made" });
    })();
    this.told(projectId, author);
    return this.find(id).card;
  }

  update(id: string, patch: CardPatch, author = this.deps.store.person): Card {
    const { board, card } = this.find(id);
    const title = patch.title === undefined ? card.title : oneLine(patch.title);
    if (!title) throw new Error("A card needs a name");
    const body = patch.body === undefined ? card.body : patch.body.trim();
    // Without whoever has it, it isn't their thread's either.
    const unheld = patch.take?.some((one) => typeOfTag(board, one)?.kind === "assignee");
    const left = card.tagIds.filter((one) => !patch.take?.includes(one) && !(unheld && threadOfTag(one)));
    const tagIds = this.given(board, left, patch.give ?? []);
    const changes: CardChange[] = [...this.retagged(board, card.tagIds, tagIds)];
    if (title !== card.title) changes.push({ kind: "title" });
    if (body !== card.body) changes.push({ kind: "text" });
    if (!changes.length && patch.before === undefined) return card;
    this.db.transaction(() => {
      if (changes.length) {
        this.db.query("UPDATE cards SET title = ?, body = ?, updated_by = ?, updated_at = ? WHERE id = ?").run(title, body, author, new Date().toISOString(), id);
        this.tag(id, tagIds);
        for (const change of changes) this.note(id, author, change);
      }
      if (patch.before !== undefined) this.place(board, id, patch.before);
    })();
    this.told(board.projectId, author);
    return this.find(id).card;
  }

  delete(id: string) {
    const { board } = this.find(id);
    this.db.query("UPDATE cards SET deleted_at = ? WHERE id = ?").run(new Date().toISOString(), id);
    this.told(board.projectId);
  }

  undelete(id: string): Card {
    this.db.query("UPDATE cards SET deleted_at = NULL WHERE id = ?").run(id);
    const { board, card } = this.find(id);
    this.told(board.projectId);
    return card;
  }

  /** What happened to a card, the last first. */
  history(id: string): CardEvent[] {
    const rows = this.db.query("SELECT id, author, at, change FROM card_events WHERE card_id = ? ORDER BY id DESC").all(id) as { id: string; author: string; at: string; change: string }[];
    return rows.flatMap((row) => {
      const change = CardChange.safeParse(JSON.parse(row.change));
      return change.success ? [{ ...row, change: change.data }] : [];
    });
  }

  /** The tags a card has once it is given these, one after the other. */
  private given(board: Board, had: string[], give: string[]): string[] {
    const assignee = board.types.find((type) => type.kind === "assignee")!;
    const isAssignee = (id: string) => typeOfTag(board, id)?.id === assignee.id;
    let has = [...had];
    for (const id of give) {
      const type = typeOfTag(board, id);
      const threadId = threadOfTag(id);
      const thread = threadId ? this.deps.store.thread(threadId) : null;
      if (!type || (threadId && thread?.projectId !== board.projectId)) throw new Error("That tag isn't on this board any more");
      if (type.kind !== "many") has = has.filter((one) => typeOfTag(board, one)?.id !== type.id);
      if (!has.includes(id)) has.push(id);
      // Whoever has the thread has the card. Given to someone else, it is no longer the thread's.
      if (thread) {
        const its = board.tags.find((tag) => tag.typeId === assignee.id && tag.value === agentValue(thread.providerId));
        has = [...has.filter((one) => !isAssignee(one)), ...(its ? [its.id] : [])];
      } else if (type.id === assignee.id) {
        const of = threadOf({ tagIds: has });
        const agent = of && agentValue(this.deps.store.thread(of)?.providerId ?? "");
        if (of && agent !== board.tags.find((tag) => tag.id === id)?.value) has = has.filter((one) => one !== threadTagId(of));
      }
    }
    return has;
  }

  private retagged(board: Board, before: string[], after: string[]): CardChange[] {
    const nameOf = (id: string | undefined) => {
      const threadId = id && threadOfTag(id);
      return threadId ? (this.deps.store.thread(threadId)?.title ?? "a thread") : (board.tags.find((tag) => tag.id === id)?.name ?? null);
    };
    const of = (ids: string[], type: TagType) => ids.filter((id) => typeOfTag(board, id)?.id === type.id);
    const changes = board.types.flatMap((type): CardChange[] => {
      const [had, has] = [of(before, type), of(after, type)];
      const [gone, come] = [had.filter((id) => !has.includes(id)), has.filter((id) => !had.includes(id))];
      const base = { kind: "tag" as const, of: type.kind, type: type.name };
      if (type.kind === "many") return [...gone.map((id) => ({ ...base, name: null, was: nameOf(id) })), ...come.map((id) => ({ ...base, name: nameOf(id), was: null }))];
      return gone.length || come.length ? [{ ...base, name: nameOf(come[0]), was: nameOf(gone[0]) }] : [];
    });
    // Giving it to a thread says who has it.
    const toThread = changes.some((change) => change.kind === "tag" && change.of === "thread" && change.name !== null);
    return toThread ? changes.filter((change) => change.kind !== "tag" || change.of !== "assignee") : changes;
  }

  private tag(id: string, tagIds: string[]) {
    this.db.query("DELETE FROM cards_tagged WHERE card_id = ?").run(id);
    for (const tagId of tagIds) this.db.query("INSERT INTO cards_tagged (card_id, tag_id) VALUES (?, ?)").run(id, tagId);
  }

  private note(id: string, author: string, change: CardChange) {
    const at = new Date().toISOString();
    if (change.kind === "title" || change.kind === "text") {
      const last = this.db.query("SELECT id, author, change, at FROM card_events WHERE card_id = ? ORDER BY id DESC LIMIT 1").get(id) as { id: string; author: string; change: string; at: string } | null;
      if (last && last.author === author && last.change === JSON.stringify(change) && Date.parse(at) - Date.parse(last.at) < SAME_EDIT_MS) {
        this.db.query("UPDATE card_events SET at = ? WHERE id = ?").run(at, last.id);
        return;
      }
    }
    this.db.query("INSERT INTO card_events (id, card_id, author, change, at) VALUES (?, ?, ?, ?, ?)").run(Bun.randomUUIDv7(), id, author, JSON.stringify(change), at);
  }

  private place(board: Board, id: string, before: string | null) {
    const others = board.cards.filter((card) => card.id !== id).map((card) => card.id);
    const at = before === null ? -1 : others.indexOf(before);
    others.splice(at === -1 ? others.length : at, 0, id);
    const move = this.db.query("UPDATE cards SET position = ? WHERE id = ?");
    others.forEach((one, position) => move.run(position, one));
  }

  // ── Tags ──

  createTag(projectId: string, fields: { typeId: string; name: string; color?: TagColor }, author = this.deps.store.person): CardTag {
    const board = this.get(projectId);
    const type = board.types.find((one) => one.id === fields.typeId);
    if (!type) throw new Error("That type of tag no longer exists");
    if (isOwn(type)) throw new Error(`FlowADE keeps the ${type.name.toLowerCase()} tags itself`);
    const name = this.freeName(board, type, fields.name);
    const id = this.addTag(type.id, { name, color: fields.color ?? "granite" });
    this.told(projectId, author);
    return this.get(projectId).tags.find((tag) => tag.id === id)!;
  }

  /** The name as it is kept, when no other tag of the type has it. */
  private freeName(board: Board, type: TagType, wanted: string, except?: string): string {
    const name = oneLine(wanted);
    if (!name) throw new Error("A tag needs a name");
    if (board.tags.some((tag) => tag.typeId === type.id && tag.id !== except && tag.name.toLowerCase() === name.toLowerCase())) throw new Error(`There is a ${type.name.toLowerCase()} called ${name} already`);
    return name;
  }

  private tagOf(id: string): { board: Board; tag: CardTag; type: TagType } {
    const row = this.db.query("SELECT y.project_id FROM card_tags t JOIN card_tag_types y ON y.id = t.type_id WHERE t.id = ?").get(id) as { project_id: string } | null;
    if (!row) throw new Error("That tag no longer exists");
    const board = this.get(row.project_id);
    return { board, tag: board.tags.find((tag) => tag.id === id)!, type: typeOfTag(board, id)! };
  }

  updateTag(id: string, patch: { name?: string; color?: TagColor }): CardTag {
    const { board, tag, type } = this.tagOf(id);
    if (patch.name !== undefined && patch.name !== tag.name && isOwn(type)) throw new Error("FlowADE finds this tag by its name, so only its color can change");
    const name = patch.name === undefined || isOwn(type) ? tag.name : this.freeName(board, type, patch.name, id);
    this.db.query("UPDATE card_tags SET name = ?, color = ? WHERE id = ?").run(name, patch.color ?? tag.color, id);
    this.told(board.projectId);
    return this.tagOf(id).tag;
  }

  deleteTag(id: string) {
    const { board, type } = this.tagOf(id);
    if (isOwn(type)) throw new Error(`FlowADE keeps the ${type.name.toLowerCase()} tags itself`);
    this.db.transaction(() => {
      this.db.query("DELETE FROM cards_tagged WHERE tag_id = ?").run(id);
      this.db.query("DELETE FROM card_tags WHERE id = ?").run(id);
    })();
    this.told(board.projectId);
  }

  createType(projectId: string, fields: { name: string; many?: boolean }): TagType {
    const board = this.get(projectId);
    const name = oneLine(fields.name);
    if (!name) throw new Error("A type needs a name");
    if (name.includes(":")) throw new Error("A type's name can't have a colon in it");
    if (name.toLowerCase() === NONE || board.types.some((type) => type.name.toLowerCase() === name.toLowerCase())) throw new Error(`There is a type called ${name} already`);
    const id = this.addType(projectId, { kind: fields.many ? "many" : "one", name });
    this.told(projectId);
    return this.get(projectId).types.find((type) => type.id === id)!;
  }

  /** Deletes a type the person made, with its tags. */
  deleteType(id: string) {
    const row = this.db.query("SELECT project_id, name FROM card_tag_types WHERE id = ?").get(id) as { project_id: string; name: string } | null;
    if (!row) return;
    if (isBuiltIn(row)) throw new Error("Every board has this type");
    this.db.transaction(() => {
      this.db.query("DELETE FROM cards_tagged WHERE tag_id IN (SELECT id FROM card_tags WHERE type_id = ?)").run(id);
      this.db.query("DELETE FROM card_tags WHERE type_id = ?").run(id);
      this.db.query("DELETE FROM card_tag_types WHERE id = ?").run(id);
    })();
    this.told(row.project_id);
  }

  // ── Threads ──

  /** Has a thread work on a card. */
  hand(id: string, threadId: string, author = this.deps.store.person): Card {
    const { board } = this.find(id);
    const progress = board.tags.find((tag) => tag.value === "progress");
    return this.update(id, { give: [threadTagId(threadId), ...(progress ? [progress.id] : [])] }, author);
  }

  /** Has the thread of a card work on it. `send` gives it the message, and when that fails the card stays as it was. */
  async start(id: string, send: (threadId: string, card: Card) => Promise<unknown>): Promise<Card> {
    const { board, card } = this.find(id);
    const threadId = threadOf(card);
    if (!threadId) throw new Error(`${card.key} has no thread yet`);
    if (!startable(board, card)) throw new Error(`${card.key} is ${statusOf(board, card) === "done" ? "done" : "being worked on"} already`);
    // First, as the agent can be done with it before the sending is.
    const started = this.hand(id, threadId);
    try {
      await send(threadId, card);
    } catch (error) {
      const isStatus = (tagId: string) => typeOfTag(board, tagId)?.kind === "status";
      this.update(id, { give: card.tagIds.filter(isStatus), take: started.tagIds.filter(isStatus) });
      throw error;
    }
    return started;
  }

  /** Says that a thread's tag went with it. Call it with the project the thread was in. */
  threadGone(projectId: string) {
    if (this.db.query("SELECT 1 FROM boards WHERE project_id = ?").get(projectId)) this.told(projectId);
  }
}

const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

function toCard(row: CardRow, tagIds: string[]): Card {
  return {
    id: row.id,
    projectId: row.project_id,
    key: row.key,
    title: row.title,
    body: row.body,
    tagIds,
    createdBy: row.created_by,
    updatedBy: row.updated_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

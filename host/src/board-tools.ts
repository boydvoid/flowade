// The board as tools for agents: it is their task list. They say a card by its key and a tag by its name.
import { agentValue, isOwn, matches, NONE, noneOf, tagsOf, TagColor, threadOf, threadTagId, threadTags, waitsFor, type Board, type Card, type CardChange, type CardTag, type Rule, type TagType } from "../../shared/board";
import { THREAD_AGENTS } from "../../shared/protocol";
import type { Boards } from "./board";
import type { ToolDef } from "./external";
import type { Store } from "./store";

const project = { type: "string", description: "Another project's id, from list_projects. Left out, it is this thread's project." };
const cardId = { type: "string", description: "The card's id, such as FLO-21." };
const names = { type: "array", items: { type: "string" } };
const status = { type: "string", enum: ["Backlog", "To do", "In progress", "Done"] };
const assignee = {
  type: "string",
  enum: ["me", "person", ...THREAD_AGENTS, "no one"],
  description: "Who has it. “me” is this thread, which the person can then open from the card. “person” is for what only they can do.",
};

export const BOARD_TOOLS: ToolDef[] = [
  {
    name: "list_cards",
    description:
      "List the cards on a project's board in FlowADE, which is the task list of its agents and the person. Without a filter it has all that isn't done. Filter by tags, by name: tags of one type are either-or, and different types all have to hold.",
    inputSchema: {
      type: "object",
      properties: {
        tags: { ...names, description: "Such as [\"High\", \"Urgent\", \"Status: To do\"]. The type before the name is only needed when two types have the name. For cards without one, use “Backlog”, “No one”, “No thread”, “No priority” and so on." },
        without_tags: { ...names, description: "Leaves out the cards with any of these." },
        mine: { type: "boolean", description: "Only this thread's cards, done or not." },
        query: { type: "string", description: "Words in the name or text." },
        project_id: project,
      },
    },
    right: "read",
  },
  {
    name: "read_card",
    description: "Read a card on the board in FlowADE in full: its text, its tags, what it waits for and what happened to it.",
    inputSchema: { type: "object", properties: { id: cardId }, required: ["id"] },
    right: "read",
  },
  {
    name: "list_card_tags",
    description: "List the types of tags on a project's board in FlowADE, and the tags of each.",
    inputSchema: { type: "object", properties: { project_id: project } },
    right: "read",
  },
  {
    name: "create_card",
    description:
      "Put a card on the project's board in FlowADE, for one thing that is to be done. The person sees it on the board and in this thread. Made from a thread it is “To do” and yours, unless you say otherwise. Several made one after the other keep that order.",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string", description: "What will be done, in a few words, such as “Sign the Windows build”." },
        body: { type: "string", description: "Markdown: what someone needs to know to do it, and how it can be seen that it is done. When it has to wait for other cards, add a line “Blocked by: FLO-18, FLO-19”." },
        status: { ...status, description: "“Backlog” is for later, and nobody has it unless you say so." },
        assignee,
        tags: { ...names, description: "Names of tags it gets, such as [\"High\", \"Bug\"]. See list_card_tags." },
        project_id: project,
      },
      required: ["title"],
    },
    right: "write",
  },
  {
    name: "edit_card",
    description:
      "Change a card on the board in FlowADE: move it along with `status`, put tags on it or take them off, give it to someone, or change its name or text. Moving a card nobody has to “In progress” makes it yours.",
    inputSchema: {
      type: "object",
      properties: {
        id: cardId,
        status,
        assignee,
        add_tags: { ...names, description: "Names of tags to put on it. A priority or type takes the place of the last one." },
        remove_tags: { ...names, description: "Names of tags to take off." },
        title: { type: "string" },
        body: { type: "string", description: "The whole new text, in Markdown. Read the card first, and keep what the person wrote." },
      },
      required: ["id"],
    },
    right: "write",
  },
  {
    name: "create_card_tag",
    description: "Make a new tag for the cards of a project in FlowADE. Look with list_card_tags first, and only make one that will be on several cards.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string" },
        type: { type: "string", description: "Which type of tag it is. Left out, it is a Label." },
        color: { type: "string", enum: TagColor.options },
        project_id: project,
      },
      required: ["name"],
    },
    right: "write",
  },
];

/** The agent that asks, and its thread when it is in one. */
export type BoardCaller = { author: string; client: string; threadId: string | null };

const str = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const list = (value: unknown) => (Array.isArray(value) ? value : value === undefined ? [] : [value]).map(str).filter(Boolean);
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** More cards than this are too much to read at once. */
const MANY = 80;

/** A board with the tags of its threads, and the ways an agent says things. */
class Named {
  tags: CardTag[];
  constructor(readonly board: Board, store: Store) {
    this.tags = [...board.tags, ...threadTags(board, store.threads())];
  }

  type(tag: CardTag): TagType {
    return this.board.types.find((type) => type.id === tag.typeId)!;
  }

  /** The tag called `text`: "High", or "Priority: High". For a filter it can be the cards that have none. */
  find(text: string, none = false): { typeId: string; tagId: string } {
    const [, before = "", after = ""] = /^([^:]+):\s*(.+)$/.exec(text) ?? [];
    const type = this.board.types.find((one) => same(one.name, before.trim()));
    const name = type ? after.trim() : text;
    const found = this.tags.filter((tag) => (!type || tag.typeId === type.id) && (same(tag.name, name) || (tag.value !== null && tag.value === name)));
    // A thread can be called anything, so its type has to be said when something else has that name.
    const rest = found.filter((tag) => this.type(tag).kind !== "thread");
    const tags = type || !rest.length ? found : rest;
    if (tags.length > 1) throw new Error(`There are ${tags.length} tags called ${name}. ${type ? "Use the thread's id, as in “Thread: <id>”." : `Say which: ${tags.map((tag) => `“${this.type(tag).name}: ${tag.name}”`).join(" or ")}.`}`);
    if (tags[0]) return { typeId: tags[0].typeId, tagId: tags[0].id };
    const without = this.board.types.find((one) => (!type || one.id === type.id) && same(noneOf(one), name));
    if (without && none) return { typeId: without.id, tagId: NONE };
    throw new Error(`There is no tag called ${text}. list_card_tags has the ones there are, and create_card_tag makes one.`);
  }

  rules(texts: string[], not: boolean): Rule[] {
    const rules: Rule[] = [];
    for (const text of texts) {
      const { typeId, tagId } = this.find(text, true);
      const rule = rules.find((one) => one.typeId === typeId);
      if (rule) rule.tagIds.push(tagId);
      else rules.push({ typeId, not, tagIds: [tagId] });
    }
    return rules;
  }

  /** The name of what a card has of one of FlowADE's types. */
  own(card: Card, kind: TagType["kind"]) {
    const type = this.board.types.find((one) => one.kind === kind)!;
    const [id] = tagsOf(this.board, card, type.id);
    return this.tags.find((tag) => tag.id === id)?.name ?? noneOf(type);
  }

  summary(card: Card) {
    const waits = waitsFor(this.board, card);
    return {
      id: card.key,
      title: card.title,
      status: this.own(card, "status"),
      assignee: this.own(card, "assignee"),
      thread: threadOf(card) ? this.own(card, "thread") : null,
      tags: card.tagIds.flatMap((id) => {
        const tag = this.tags.find((one) => one.id === id);
        return tag && !isOwn(this.type(tag)) ? [`${this.type(tag).name}: ${tag.name}`] : [];
      }),
      ...(waits.length ? { waits_for: waits.map((one) => one.key) } : {}),
      updated_at: card.updatedAt,
    };
  }
}

const told = (change: CardChange) =>
  change.kind === "made" ? "made the card" : change.kind === "title" ? "changed the name" : change.kind === "text" ? "changed the text" : change.name === null ? `took off ${change.type}: ${change.was}` : `set ${change.type}: ${change.name}`;

const who = (author: string) => (author.startsWith("agent:") ? author.split(":")[1] : "the person");

/** What the agent is told with a card that the person started: in a new thread, or in the one the card has. */
export const startedFrom = ({ key }: Card, isNew = true) =>
  `<flowade-context>The person started ${isNew ? "this thread from " : ""}the card ${key} on the project's board in FlowADE, and the message is what the card says. The card is this thread's now and “In progress”. Move it to “Done” with edit_card once it is done and checked.</flowade-context>`;

/** Does one of the tools. What it returns is for the agent, and `made` is a card it added. */
export function runBoardTool(name: string, args: Record<string, unknown>, caller: BoardCaller, { boards, store }: { boards: Boards; store: Store }): { reply: unknown; made?: Card } {
  const thread = caller.threadId ? store.thread(caller.threadId) : null;
  const projectOf = () => {
    const id = str(args.project_id) || thread?.projectId;
    if (!id) throw new Error("Pass project_id to say which project's board. list_projects has them.");
    if (!store.project(id)) throw new Error(`There is no project with id ${id}.`);
    return id;
  };
  const open = (projectId: string) => new Named(boards.get(projectId), store);
  const cardOf = () => {
    const key = str(args.id).replace(/^#/, "");
    const card = boards.byKey(key);
    if (!card) throw new Error(`There is no card ${key || "with that id"}. Use list_cards to find it.`);
    return card;
  };
  /** The tags for a status and for who has it. `take` is what has to come off. */
  const standing = (named: Named, card: Card | null) => {
    const [give, take]: [string[], string[]] = [[], []];
    const off = (kind: TagType["kind"]) => take.push(...(card?.tagIds ?? []).filter((id) => named.tags.some((tag) => tag.id === id && named.type(tag).kind === kind)));
    const byValue = (value: string | null) => named.board.tags.find((tag) => value !== null && tag.value === value)?.id;
    const wants = str(args.status) || (card ? "" : "To do");
    if (wants && !status.enum.some((one) => same(one, wants))) throw new Error(`\`status\` is one of ${status.enum.join(", ")}.`);
    if (same(wants, "Backlog")) off("status");
    else if (wants) give.push(named.find(`Status: ${wants}`).tagId);
    const nobody = !card || !card.tagIds.some((id) => named.tags.some((tag) => tag.id === id && ["assignee", "thread"].includes(named.type(tag).kind)));
    const takes = nobody && Boolean(thread) && (card ? same(wants, "In progress") : !same(wants, "Backlog"));
    const holder = str(args.assignee).toLowerCase() || (takes ? "me" : "");
    if (holder && !assignee.enum.includes(holder)) throw new Error(`\`assignee\` is one of ${assignee.enum.join(", ")}.`);
    if (holder === "no one") {
      off("assignee");
      off("thread");
    } else if (holder === "me") {
      const id = thread?.projectId === named.board.projectId ? threadTagId(thread.id) : byValue(agentValue(thread?.providerId ?? caller.client.toLowerCase()));
      if (!id) throw new Error("Only a thread in FlowADE can have a card as “me”.");
      give.push(id);
    } else if (holder) give.push(byValue(holder === "person" ? "you" : holder)!);
    return { give, take };
  };

  switch (name) {
    case "list_cards": {
      const named = open(projectOf());
      const { board } = named;
      const wanted = list(args.tags);
      const rules = [...named.rules(wanted, false), ...named.rules(list(args.without_tags), true)];
      const words = str(args.query).toLowerCase();
      if (args.mine === true && !thread) throw new Error("Only a thread in FlowADE has cards of its own.");
      const found = board.cards.filter(
        (card) => matches(board, card, rules) && (args.mine !== true || threadOf(card) === thread!.id) && (!words || `${card.key} ${card.title}\n${card.body}`.toLowerCase().includes(words)),
      );
      // What is done only grows, so it is left out unless it was asked for.
      const statusType = board.types.find((type) => type.kind === "status")!;
      const all = args.mine === true || words !== "" || rules.some((rule) => rule.typeId === statusType.id);
      const done = board.tags.find((tag) => tag.value === "done")?.id;
      const shown = all ? found : found.filter((card) => !done || !card.tagIds.includes(done));
      const notes = [
        shown.length < found.length && `${found.length - shown.length} done, which aren't listed. Use tags: ["Done"] for those.`,
        shown.length > MANY && `Only the first ${MANY} of ${shown.length} are listed. Filter by tags for the others.`,
      ].filter(Boolean);
      return { reply: { project: store.project(board.projectId)!.name, cards: shown.slice(0, MANY).map((card) => named.summary(card)), ...(notes.length ? { note: notes.join(" ") } : {}) } };
    }
    case "read_card": {
      const card = cardOf();
      const named = open(card.projectId);
      return {
        reply: {
          ...named.summary(card),
          project_id: card.projectId,
          body: card.body,
          made_by: who(card.createdBy),
          history: boards.history(card.id).slice(0, 20).map(({ author, at, change }) => `${at}: ${who(author)} ${told(change)}`),
        },
      };
    }
    case "list_card_tags": {
      const named = open(projectOf());
      return {
        reply: named.board.types.map((type) => ({
          type: type.name,
          on_a_card: type.kind === "many" ? "any number" : "one at most",
          without_one: noneOf(type),
          tags: named.tags.filter((tag) => tag.typeId === type.id).map((tag) => (type.kind === "thread" ? { name: tag.name, id: tag.value } : tag.name)),
        })),
      };
    }
    case "create_card": {
      const named = open(projectOf());
      if (!str(args.title)) throw new Error("A card needs a title.");
      const tagIds = [...list(args.tags).map((text) => named.find(text).tagId), ...standing(named, null).give];
      const made = boards.create(named.board.projectId, { title: str(args.title), body: str(args.body), tagIds, end: true }, caller.author);
      return { reply: open(made.projectId).summary(made), made };
    }
    case "edit_card": {
      const card = cardOf();
      const named = open(card.projectId);
      const { give, take } = standing(named, card);
      const edited = boards.update(
        card.id,
        {
          ...(str(args.title) ? { title: str(args.title) } : {}),
          ...(typeof args.body === "string" ? { body: args.body } : {}),
          give: [...list(args.add_tags).map((text) => named.find(text).tagId), ...give],
          take: [...list(args.remove_tags).map((text) => named.find(text).tagId), ...take],
        },
        caller.author,
      );
      return { reply: open(card.projectId).summary(edited) };
    }
    case "create_card_tag": {
      const named = open(projectOf());
      const wanted = str(args.type) || "Label";
      const type = named.board.types.find((one) => same(one.name, wanted));
      if (!type) throw new Error(`There is no type of tag called ${wanted}. The types are ${named.board.types.filter((one) => !isOwn(one)).map((one) => one.name).join(", ")}.`);
      const color = TagColor.safeParse(args.color);
      const tag = boards.createTag(named.board.projectId, { typeId: type.id, name: str(args.name), color: color.success ? color.data : undefined }, caller.author);
      return { reply: { type: type.name, name: tag.name, color: tag.color } };
    }
    default:
      throw new Error(`FlowADE has no tool named ${name}.`);
  }
}

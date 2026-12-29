// Folds a transcript: everything the agent did between two messages, thinking included,
// becomes one block with a one-line summary (design/screens/thread-steps.elyx).
import type { Item, ItemOf, ToolKind } from "@shared/protocol";

export type Step = ItemOf<"tool"> | ItemOf<"thinking">;
export type Block =
  | { kind: "steps"; id: string; steps: Step[] }
  | { kind: "item"; item: Exclude<Item, Step> };

/** Thinking with no words is only worth a line while it goes on, or for how long it took. */
const lasted = ({ startedAt, endedAt }: ItemOf<"thinking">) =>
  Boolean(startedAt && (!endedAt || Date.parse(endedAt) - Date.parse(startedAt) >= 1000));

/** Items that draw nothing, so they don't break a run of steps in two. */
function isBlank(item: Item) {
  if (item.type === "text") return !item.text.trim();
  if (item.type === "thinking") return !item.text.trim() && !lasted(item);
  // An approval that was allowed: its tool shows what happened.
  return item.type === "approval" && item.decision !== null && item.decision !== "deny";
}

export function foldSteps(items: Item[]): Block[] {
  const blocks: Block[] = [];
  for (const item of items) {
    if (isBlank(item)) continue;
    if (item.type !== "tool" && item.type !== "thinking") {
      blocks.push({ kind: "item", item });
      continue;
    }
    const last = blocks.at(-1);
    if (last?.kind === "steps") last.steps.push(item);
    else blocks.push({ kind: "steps", id: item.id, steps: [item] });
  }
  return blocks;
}

export const isLive = (step: Step) =>
  step.type === "tool" ? step.status === "running" : Boolean(step.startedAt && !step.endedAt);

const count = (n: number, one: string, many: string) => (n === 1 ? one : `${n} ${many}`);

/** In the order they matter to someone skimming. */
const PHRASES: { kinds: ToolKind[]; say: (tools: ItemOf<"tool">[]) => string }[] = [
  { kinds: ["edit", "write"], say: (t) => `edited ${count(targets(t), "a file", "files")}` },
  { kinds: ["run"], say: (t) => `ran ${count(t.length, "a command", "commands")}` },
  { kinds: ["read"], say: (t) => `read ${count(targets(t), "a file", "files")}` },
  { kinds: ["search"], say: (t) => `searched ${count(t.length, "once", "times")}` },
  { kinds: ["fetch"], say: (t) => `looked up ${count(t.length, "a page", "pages")}` },
  { kinds: ["task"], say: (t) => `started ${count(t.length, "an agent", "agents")}` },
  { kinds: ["other"], say: (t) => `used ${count(t.length, "a tool", "tools")}` },
];

/** How many different things the tools acted on: a file read twice is one file. */
function targets(tools: ItemOf<"tool">[]) {
  return new Set(tools.map((t) => t.target ?? t.id)).size;
}

/** "Edited 3 files, ran 12 commands, read 4 files". Null when the steps are only thinking. */
export function summarize(steps: Step[]): string | null {
  const tools = steps.filter((s) => s.type === "tool");
  const parts = PHRASES.flatMap(({ kinds, say }) => {
    const mine = tools.filter((t) => kinds.includes(t.kind));
    return mine.length ? [say(mine)] : [];
  });
  if (!parts.length) return null;
  const line = parts.join(", ");
  return line[0]!.toUpperCase() + line.slice(1);
}

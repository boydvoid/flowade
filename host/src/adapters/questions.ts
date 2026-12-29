// What both adapters share about multiple-choice questions.
import type { Item, ItemOf } from "../../../shared/protocol";
import type { QuestionReply } from "./types";

export type QuestionItem = ItemOf<"question">;

export const isWaiting = (item: Item): item is QuestionItem => item.type === "question" && item.state === "waiting";

/** The item once the person has dealt with it. A secret answer isn't kept. */
export function settled(item: QuestionItem, reply: QuestionReply): QuestionItem {
  if (reply === "skip") return { ...item, state: "skipped" };
  if ("text" in reply) return { ...item, state: "replied" };
  const secret = new Set(item.questions.filter((q) => q.secret).map((q) => q.id));
  const answers = Object.fromEntries(
    Object.entries(reply.answers).map(([id, given]) => [id, secret.has(id) ? ["Hidden"] : given]),
  );
  return { ...item, state: "answered", answers };
}

export const SKIPPED = "The person skipped this question. Go on with your best judgment, and say what you chose.";

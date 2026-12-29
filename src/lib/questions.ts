// What the person has picked so far in a question card (design/screens/thread-question.elyx).
import { Question, type Answers, type ItemOf } from "@shared/protocol";
import { z } from "zod";

export type Pick = {
  labels: string[];
  /** What they typed under "Something else". Null while that row is closed. */
  other: string | null;
};

export const NO_PICK: Pick = { labels: [], other: null };

/** Picks an option, or drops it if it was picked. One answer only: it replaces the last. */
export function toggle(question: Question, pick: Pick, label: string): Pick {
  if (!question.multiple) return { labels: [label], other: null };
  const labels = pick.labels.includes(label)
    ? pick.labels.filter((l) => l !== label)
    : // Kept in the order they were offered.
      question.options.map((o) => o.label).filter((l) => l === label || pick.labels.includes(l));
  return { ...pick, labels };
}

/** The answers to one question as the agent gets them. */
export function given(pick: Pick | undefined): string[] {
  const other = pick?.other?.trim();
  return [...(pick?.labels ?? []), ...(other ? [other] : [])];
}

export function toAnswers(questions: Question[], picks: Record<string, Pick>): Answers {
  return Object.fromEntries(questions.map((q) => [q.id, given(picks[q.id])]));
}

/** Agents mark their favorite in its label. It reads better as a tag. */
export function splitLabel(label: string): { name: string; recommended: boolean } {
  const name = label.replace(/\s*\(recommended\)\s*$/i, "");
  return name && name !== label ? { name, recommended: true } : { name: label, recommended: false };
}

/** An answered card as one line: what it was about, and what was said. */
export function answerLine(item: ItemOf<"question">): { about: string; given: string } {
  const [first] = item.questions;
  const about = first?.header || first?.question || "Question";
  if (item.state === "skipped") return { about, given: "Skipped" };
  if (item.state !== "answered") return { about, given: "Answered in your message" };
  const parts = item.questions.map((q) => {
    const said = (item.answers?.[q.id] ?? []).map((l) => splitLabel(l).name).join(", ");
    return item.questions.length > 1 && q !== first && q.header ? `${q.header}: ${said}` : said;
  });
  return { about, given: parts.join(" · ") };
}

/** The questions an Inbox row carries, or null when it has none to show. */
export function rowQuestions(data: Record<string, string>): { itemId: string; questions: Question[] } | null {
  if (!data.itemId || !data.questions) return null;
  try {
    const parsed = z.array(Question).min(1).safeParse(JSON.parse(data.questions));
    return parsed.success ? { itemId: data.itemId, questions: parsed.data } : null;
  } catch {
    return null;
  }
}

// The agents on the panels (design/components/Perch.html): which panel each one is on, how it stands
// and what it says there. A thread that is over stays until the person has seen it.
import { useEffect, useMemo } from "react";
import type { Thread } from "@shared/protocol";
import { pieceOf, useAtWork, type Work } from "./at-work";
import { strip, useBench, useStrip, type Piece, type Talk } from "./bench";
import { useThreads } from "./threads";

export type Stands = "sleep" | "work" | "ask" | "done" | "failed";
export type Agent = { id: string; title: string; is: Stands; says: string; at: Piece; hue: number | null };

/** Thread colors, the one closest to "needs you" last. */
export const HUES = [4, 2, 5, 3, 6, 1];
const WORDS: Partial<Record<Stands, string>> = { ask: "Needs you", done: "Done", failed: "Stopped" };

/** What it does, in a few words, with the file it does that to. */
export function wordsOf({ is, says, target }: Work): string {
  if (!target || !/^(draw|layout|read)$/.test(is) || !/^[^\n]*[./][^\n]*$/.test(target)) return says;
  return `${says} ${target.split("/").pop()!.replace(/\.html$/, "")}`;
}

/** How a thread stands, or null when nothing goes on. */
export function standsOf(thread: Thread, work: Work | undefined): Stands | null {
  const { attention, status, seenAt, updatedAt } = thread;
  if (attention?.kind === "approval" || attention?.kind === "choice") return "ask";
  if (work) return /^(ask|done|failed)$/.test(work.is) ? (work.is as Stands) : "work";
  if (status === "running") return "work";
  if (seenAt && seenAt >= updatedAt) return null;
  if (attention?.kind === "problem") return "failed";
  return status === "done" ? "done" : null;
}

type Room = { works: Record<string, Work>; homes: Record<string, Piece>; pieces: Piece[]; talk: Talk | null };

/** Everyone who is somewhere, the one that began first first. */
export function agentsOn(threads: Thread[], { works, homes, pieces, talk }: Room): Agent[] {
  const all = threads.flatMap((thread) => {
    const { id, title, finishedAt } = thread;
    // One from before the window opened, that is over, has no place.
    const at = talk?.threadId === id ? talk.over : (pieceOf(works[id], pieces) ?? homes[id]);
    const is = finishedAt ? null : standsOf(thread, works[id]);
    if (!is || !at) return [];
    return [{ id, title, is, says: WORDS[is] ?? (works[id] ? wordsOf(works[id]) : "Working"), at, turn: works[id]?.turn ?? 0 }];
  });
  all.sort((a, b) => a.turn - b.turn);
  return all.map(({ turn: _turn, ...one }) => {
    const here = all.filter((other) => other.at === one.at);
    return { ...one, hue: here.length > 1 ? HUES[here.findIndex((other) => other.id === one.id) % HUES.length]! : null };
  });
}

export function useAgents(): Agent[] {
  const works = useAtWork((s) => s.byThread);
  const homes = useBench((s) => s.homes);
  const talk = useBench((s) => s.talk);
  const pieces = useStrip();
  const threads = useThreads().data;
  return useMemo(() => agentsOn(threads ?? [], { works, homes, pieces, talk }), [threads, works, homes, pieces, talk]);
}

/** Remembers where each agent is. One that only thinks yet is where it was asked. */
export function useHomes() {
  useEffect(() => {
    const look = () => {
      const { homes, last, at, talk, ...bench } = useBench.getState();
      const pieces = strip(bench);
      const moved: Record<string, Piece> = {};
      for (const [id, work] of Object.entries(useAtWork.getState().byThread)) {
        const asked = talk?.threadId === id ? talk.over : (Object.keys(last) as Piece[]).find((piece) => last[piece] === id);
        const now = pieceOf(work, pieces) ?? homes[id] ?? asked ?? at ?? pieces[0];
        if (now && homes[id] !== now) moved[id] = now;
      }
      if (Object.keys(moved).length) useBench.setState({ homes: { ...homes, ...moved } });
    };
    look();
    return useAtWork.subscribe(look);
  }, []);
}

/**
 * Seats for the agents on a panel, so each keeps its body while others come and go, and one that wakes up is
 * the one that slept. `before` has who sat where, and `same` is one that is now another, such as a new thread
 * that has started.
 */
export function seated(before: (string | null)[], now: string[], same?: [string, string]): (string | null)[] {
  const renamed = before.map((id) => (same && id === same[0] ? same[1] : id));
  const seats = renamed.map((id, i) => (id && now.includes(id) && renamed.indexOf(id) === i ? id : null));
  for (const id of now) {
    if (seats.includes(id)) continue;
    const free = seats.indexOf(null);
    if (free < 0) seats.push(id);
    else seats[free] = id;
  }
  return seats;
}

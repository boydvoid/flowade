// Which design, page or component each agent is on right now, for the screens that list designs
// (design/components/DesignCard.html, AgentChip.html). On a canvas itself it is src/components/design/agents-here.tsx.
import { useMemo } from "react";
import type { Canvas, CanvasFrame, Thread, ThreadStatus } from "@shared/protocol";
import { useAtWork, type Work } from "./at-work";
import { designPlace, useCanvases } from "./designs";
import { useThreads } from "./threads";

/** Thread colors, the one closest to "needs you" last. */
export const HUES = [4, 2, 5, 3, 6, 1];

export type OnDesign = {
  /** Its thread. */
  id: string;
  title: string;
  /** Its provider's id. */
  agent: string | null;
  is: Work["is"];
  status: ThreadStatus | "failed";
  hue: number | null;
  root: string;
  /** The design it is on and the page or component of it, or neither for the styles. A page that isn't there yet is only in `says`. */
  canvas: Canvas | null;
  frame: CanvasFrame | null;
  /** Such as "Editing Map", and which design that is in. */
  says: string;
  where: string;
  /** From the project's folder. */
  path: string;
};

const STATUS: Partial<Record<Work["is"], OnDesign["status"]>> = { ask: "needsYou", done: "done", failed: "failed" };
/** What is done to the file itself, so it can be said in one. */
const TO_IT = /^(draw|layout|read)$/;
/** What it does for it. Which page it is on says more than that it thinks or runs a command. */
const FOR_IT = /^(think|run|search|web|team)$/;

/** The agents on the designs of a project, the one that began first first. */
export function onDesigns(works: Record<string, Work>, threads: Pick<Thread, "id" | "title" | "cwd" | "providerId">[], canvases: Canvas[], projectId: string | null): OnDesign[] {
  const all = Object.entries(works)
    .toSorted(([, a], [, b]) => a.turn - b.turn)
    .flatMap(([id, work]): Omit<OnDesign, "hue">[] => {
      const thread = threads.find((one) => one.id === id);
      const target = work.target && (work.target.startsWith("/") ? work.target : `${thread?.cwd}/${work.target}`);
      const file = target?.endsWith("/design/styles.css") ? target : (work.file ?? work.page ?? work.styles);
      if (!file) return [];
      const cut = file.lastIndexOf("/design/");
      const [root, path] = [file.slice(0, cut), file.slice(cut + 1)];
      const mine = canvases.filter((one) => one.root === root && (!projectId || one.projectId === projectId));
      const one = { id, title: thread?.title ?? "", agent: thread?.providerId ?? null, is: work.is, status: STATUS[work.is] ?? ("running" as const), root, path };
      if (path === "design/styles.css") return mine.length ? [{ ...one, canvas: null, frame: null, says: work.says, where: "Styles" }] : [];
      for (const canvas of mine) {
        if (!path.startsWith(`design/${canvas.slug}/`)) continue;
        const frame = canvas.frames.find((f) => `design/${canvas.slug}/${f.file}` === path) ?? null;
        const name = frame?.name ?? path.slice(path.lastIndexOf("/") + 1).replace(/\.html$/, "");
        const place = canvas.kind === "components" ? "Components" : canvas.name;
        return [{ ...one, canvas, frame, ...(TO_IT.test(work.is) || FOR_IT.test(work.is) ? { says: `${TO_IT.test(work.is) ? work.says : "Working on"} ${name}`, where: place } : { says: work.says, where: `${name} in ${place}` }) }];
      }
      return [];
    });
  return all.map((one, i) => ({ ...one, hue: all.length > 1 ? HUES[i % HUES.length]! : null }));
}

export function useOnDesigns(projectId: string | null): OnDesign[] {
  const works = useAtWork((s) => s.byThread);
  const threads = useThreads().data;
  const canvases = useCanvases().data;
  return useMemo(() => onDesigns(works, threads ?? [], canvases ?? [], projectId), [works, threads, canvases, projectId]);
}

/** Where a click on it goes. */
export const placeOf = (one: OnDesign, canvases: Canvas[]) =>
  one.canvas && !one.frame ? { content: { kind: "canvas" as const, id: one.canvas.id } } : designPlace(canvases, one.root, one.path);

// The agents at work on what a canvas shows (design/components/AtWork.html): a light round the
// page each is on, and the agent on that page's edge, beside the part it changed last.
import { useEffect, useState } from "react";
import type { Canvas, CanvasFrame } from "@shared/protocol";
import { Blob, toneOf } from "@/components/blob";
import { openFromList } from "@/components/sidebar-list";
import { useAtWork, type Spot, type Work } from "@/lib/at-work";
import { usePanels } from "@/lib/panels";
import { useThreads } from "@/lib/threads";
import { toScreen, type Box, type Viewport } from "@/lib/viewport";

export type AgentHere = { id: string; title: string; work: Work; frame: CanvasFrame; hue: number | null; says: string };

/** Thread colors, the one closest to "needs you" last. */
const HUES = [4, 2, 5, 3, 6, 1];

/** The agents on the frames of a canvas, the one that began first first. */
export function useAgentsHere(canvas: Canvas, frames: CanvasFrame[]): AgentHere[] {
  const works = useAtWork((s) => s.byThread);
  const threads = useThreads().data;
  const at = (file: string | null) => file && frames.find((f) => `${canvas.root}/design/${canvas.slug}/${f.file}` === file);
  const here = Object.entries(works)
    .toSorted(([, a], [, b]) => a.turn - b.turn)
    .flatMap(([id, work]) => {
      const own = at(work.file);
      // A component it changes for a page it was on shows on that page.
      const frame = own || at(work.page);
      if (!frame) return [];
      const part = own ? "" : ` ${work.file?.split("/").pop()?.replace(".html", "") ?? ""}`;
      return [{ id, work, frame, title: threads?.find((t) => t.id === id)?.title ?? "", says: /^(draw|paint|read)$/.test(work.is) ? work.says + part : work.says }];
    });
  return here.map((one, i) => ({ ...one, hue: here.length > 1 ? HUES[i % HUES.length]! : null }));
}

type Find = (frameId: string, file: string, where: Spot) => Promise<Box | null>;

/** `loaded` counts how often a frame's page was loaded again, since that is when a change shows. */
/** On the workbench the agent itself is on the panel, and here is only its light. */
export function AgentsHere({ agents, view, room, loaded, find }: { agents: AgentHere[]; view: Viewport; room: { width: number; height: number }; loaded: Record<string, number>; find: Find }) {
  return agents.map((agent, i) => (
    <AgentOn
      key={agent.id}
      agent={agent}
      box={toScreen(view, agent.frame)}
      room={room}
      nth={agents.slice(0, i).filter((other) => other.frame.id === agent.frame.id).length}
      loaded={loaded[agent.frame.id] ?? 0}
      find={find}
    />
  ));
}

const percent = (part: number, whole: number) => `${(part / whole) * 100}%`;
const clamp = (value: number, low: number, high: number) => Math.min(Math.max(low, high), Math.max(low, value));

/** Where on a page it goes while it reads or searches, from 0 to 1, and how long it is at each. */
const ABOUT: Partial<Record<Work["is"], { ms: number; at: [number, number][] }>> = {
  read: { ms: 1550, at: [[0.5, 0.9], [0.5, 0.1]] },
  search: { ms: 1000, at: [[0.3, 0.26], [0.68, 0.44], [0.36, 0.7], [0.7, 0.8]] },
};
const calm = matchMedia("(prefers-reduced-motion: reduce)");

function useAbout(is: Work["is"]): [number, number] | null {
  const about = ABOUT[is];
  const [step, setStep] = useState(0);
  useEffect(() => {
    setStep(0);
    if (!about || calm.matches) return;
    const timer = setInterval(() => setStep((n) => n + 1), about.ms);
    return () => clearInterval(timer);
  }, [about]);
  return about ? about.at[step % about.at.length]! : null;
}

function AgentOn({ agent, box, room, nth, loaded, find }: { agent: AgentHere; box: Box; room: { width: number; height: number }; nth: number; loaded: number; find: Find }) {
  const bench = usePanels((s) => s.bench);
  const { work, frame, hue, title } = agent;
  const { spot, file } = work;
  const [part, setPart] = useState<Box | null>(null);
  const place = spot && JSON.stringify(spot);
  useEffect(() => {
    if (!place || !file) return setPart(null);
    let gone = false;
    // Once the page has settled.
    const timer = setTimeout(async () => {
      const found = await find(frame.id, file.slice(file.lastIndexOf("/design/") + 8), JSON.parse(place) as Spot);
      if (gone) return;
      // All of the page is no part of it.
      setPart(found && found.width * found.height < frame.width * frame.height * 0.8 ? found : null);
    }, 120);
    return () => {
      gone = true;
      clearTimeout(timer);
    };
  }, [place, file, frame.id, frame.width, frame.height, loaded, find]);

  const size = clamp(box.width * 0.24, 26, 64);
  const corner = 10 * Math.min(1, box.width / frame.width);
  /** How far down the page it sits, from 0 to 1. */
  const about = useAbout(work.is);
  const down = about ? about[1] : part ? clamp((part.y + part.height / 2) / frame.height, 0, 1) : Math.min(0.5, 26 / Math.max(1, box.height));
  // While its page is in sight it is too, even when that edge isn't.
  const inSight = box.x < room.width && box.x + box.width > 0 && box.y < room.height && box.y + box.height > 0;
  const x = box.x + box.width;
  const y = box.y + box.height * down + nth * size * 0.8;
  const pull = inSight ? { marginLeft: clamp(x, size / 2, room.width - size / 2) - x, marginTop: clamp(y, size / 2, room.height - size / 2) - y + nth * size * 0.8 } : {};
  const working = !/^(ask|done|failed)$/.test(work.is);
  return (
    <div className="agent-on" data-is={work.is} style={{ left: box.x, top: box.y, width: box.width, height: box.height, "--agent": toneOf(work.is, hue), "--round": `${corner}px`, "--glass": `${clamp(box.width * 0.36, 22, 92)}px` } as React.CSSProperties}>
      <div className="over">
        <i className="read-light" style={work.is === "read" && about ? { top: percent(about[1], 1) } : undefined} />
        <i className="glass" style={work.is === "search" && about ? { left: percent(about[0], 1), top: percent(about[1], 1) } : undefined} />
        <i className="block a" />
        <i className="block b" />
        <i className="block c" />
        <i className="done-light" />
      </div>
      <i className={`edge ${working ? "" : "still"}`} />
      <i
        className={`part ${part ? "on" : ""}`}
        style={part ? { left: percent(part.x, frame.width), top: percent(part.y, frame.height), width: percent(part.width, frame.width), height: percent(part.height, frame.height) } : undefined}
      >
        <span />
        <b />
        <b />
        <b />
        <b />
      </i>
      {!bench && <button
        type="button"
        title={title ? `${title}. Open the thread.` : "Open the thread"}
        className="agent"
        style={{ top: `${down * 100}%`, width: size, height: size, ...pull }}
        onPointerDown={(event) => event.stopPropagation()}
        onDoubleClick={(event) => event.stopPropagation()}
        onClick={() => openFromList({ kind: "thread", id: agent.id })}
      >
        <Blob is={work.is} size={size} hue={hue} />
      </button>}
    </div>
  );
}

// A page of a design in a frame, and the way to ask its page what is at a point.
import { useCallback, useEffect, useRef, useState } from "react";
import type { DesignAnchor } from "@shared/protocol";
import type { Hit, Look } from "@/lib/designs";
import type { Spot } from "@/lib/at-work";
import type { Written } from "@/lib/design-edit";
import type { Layer } from "@/lib/layers";
import type { Box } from "@/lib/viewport";

/** Where a page's animations are, together. Times are in milliseconds. */
export type Motion = { length: number; time: number; playing: boolean };
/** `loop` is how long a round is at least, or null to play once. */
export type MotionAsk = { time?: number; playing?: boolean; rate?: number; loop?: number | null };

type Ask =
  | { kind: "scroll"; x: number; y: number; dy: number }
  /** Lets go of one picked element, or all of them. */
  | { kind: "clear"; key?: string }
  /** The elements to say the place of from now on. */
  | { kind: "pins"; pins: { key: string; anchor: DesignAnchor }[] }
  /** Lists its elements, now and whenever they change, until told to stop. */
  | { kind: "layers"; on: boolean }
  /** Says how tall a component's examples are, from now on. What is sized to the window takes this height. */
  | { kind: "tall"; height: number }
  /** Shows styles on a picked element before the file has them. */
  | { kind: "try"; key: string; set: Record<string, string | null> }
  /** Lets the person type in a picked element, until a "wrote". */
  | { kind: "write"; key: string }
  /** Shows one of a picked drawing's paths another way, before the file has it. */
  | { kind: "draw"; key: string; path: number; text: string }
  /** Puts its text back. */
  | { kind: "say"; key: string; text: string }
  /** Holds it still, showing what it drew last, until told to go on. */
  | { kind: "rest"; on: boolean }
  /** Runs the page's animations. What isn't given stays as it is. */
  | ({ kind: "motion" } & MotionAsk);
type Question =
  | { kind: "hover"; x: number; y: number }
  /** By its place in the layers. */
  | { kind: "hover"; path: string }
  | { kind: "pick"; path: string; add?: boolean }
  /** By where it is written. */
  | { kind: "pick"; at: { file: string; n: number }; add?: boolean }
  /** By a point, or by what is known of the element. `add` keeps what was picked before. */
  | { kind: "pick"; x: number; y: number; add?: boolean }
  | { kind: "pick"; anchor: DesignAnchor; add?: boolean };
/** Where something new goes. `flows` is whether that lays out what is in it, and x and y are where a free position counts from. */
export type Room = { at: Written; flows: boolean; x: number; y: number };
export type FrameEvent =
  /** Where the picked and pinned elements are now, by their key. Null for one that is gone. */
  | { kind: "moved"; boxes: Record<string, Box | null> }
  | { kind: "route"; path: string }
  | { kind: "layers"; layers: Layer[] }
  /** How tall a component's examples are together. */
  | { kind: "tall"; height: number }
  /** Scrolling that a page with nothing to scroll didn't use. */
  | { kind: "unscrolled"; dy: number }
  /** What was typed in an element, or null when it is as it was. */
  | { kind: "wrote"; key: string; text: string | null }
  /** Only from a page with animations. */
  | { kind: "motion"; motion: Motion }
  | { kind: "escape" };

/** Talks to the inspector in each frame's page. */
export function useFrameLink(onEvent: (frameId: string, event: FrameEvent) => void) {
  const pages = useRef(new Map<string, HTMLIFrameElement>());
  const waiting = useRef(new Map<number, (hit: Hit | null) => void>());
  const next = useRef(0);
  const handler = useRef(onEvent);
  handler.current = onEvent;

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const message = (event.data as { flowade?: { kind: string; id?: number; hit?: Hit | null } } | null)?.flowade;
      if (!message) return;
      // Only from the pages on this canvas.
      const from = [...pages.current].find(([, el]) => el.contentWindow === event.source)?.[0];
      if (!from) return;
      if (message.id !== undefined) {
        waiting.current.get(message.id)?.(message.hit ?? null);
        waiting.current.delete(message.id);
      } else handler.current(from, message as FrameEvent);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const register = useCallback((id: string, el: HTMLIFrameElement | null) => {
    if (el) pages.current.set(id, el);
    else pages.current.delete(id);
  }, []);
  const tell = useCallback((frameId: string, ask: Ask | (Question & { id: number })) => {
    pages.current.get(frameId)?.contentWindow?.postMessage({ flowadeAsk: ask }, "*");
  }, []);
  /** What is at a point of the page, or an element it had before. Null when nothing is, or when the page doesn't answer. */
  const ask = useCallback(
    (frameId: string, question: Question) =>
      new Promise<Hit | null>((done) => {
        const id = ++next.current;
        waiting.current.set(id, done);
        setTimeout(() => waiting.current.delete(id) && done(null), 1500);
        tell(frameId, { id, ...question });
      }),
    [tell],
  );
  /** What is at a point that something can go in, in a file. */
  const room = useCallback((frameId: string, x: number, y: number, file: string) => ask(frameId, { kind: "room", x, y, text: file } as never) as Promise<unknown> as Promise<Room | null>, [ask]);
  /** Where on the page a change to a file shows. */
  const changed = useCallback((frameId: string, file: string, where: Spot) => ask(frameId, { kind: "changed", text: file, ...where } as never) as Promise<unknown> as Promise<Box | null>, [ask]);
  /** Gives a page the keyboard. */
  const focus = useCallback((frameId: string) => pages.current.get(frameId)?.focus(), []);
  return { register, tell, ask, room, changed, focus };
}

/** How a page is told its look before it loads (host/src/design/inspector.ts). */
export const lookName = (look: Look) => JSON.stringify({ flowadeLook: look });

/** A design's page. When `src` changes, the page on show stays until the new one has loaded, so an edit doesn't flash. */
export function AppFrame({
  id,
  src,
  title,
  look,
  register,
  onReloaded,
}: {
  id: string;
  src: string;
  title: string;
  look: Look;
  register: (id: string, el: HTMLIFrameElement | null) => void;
  onReloaded?: () => void;
}) {
  const [shown, setShown] = useState(src);
  const ref = useCallback((el: HTMLIFrameElement | null) => register(id, el), [id, register]);
  const reloaded = useRef(onReloaded);
  reloaded.current = onReloaded;
  const first = useRef(shown);
  useEffect(() => {
    if (shown !== first.current) reloaded.current?.();
    first.current = shown;
  }, [shown]);
  // One that has loaded changes where it is, so what was typed or opened in it stays.
  const frames = useRef<HTMLDivElement>(null);
  useEffect(() => {
    for (const el of frames.current?.querySelectorAll("iframe") ?? []) el.contentWindow?.postMessage({ flowadeAsk: { kind: "look", look } }, "*");
  }, [look]);
  return (
    <div ref={frames} className="relative size-full bg-white">
      {[...new Set([shown, src])].map((url) => (
        <iframe
          key={url}
          ref={url === shown ? ref : undefined}
          title={title}
          name={lookName(look)}
          src={url}
          onLoad={() => url === src && setShown(url)}
          // No origin of its own, so a page can't reach FlowADE, and it can't take the window anywhere.
          sandbox="allow-scripts allow-forms allow-modals"
          className={`absolute inset-0 block size-full border-0 ${url === shown ? "" : "invisible"}`}
        />
      ))}
    </div>
  );
}

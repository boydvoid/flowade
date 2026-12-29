// The body of the message box, and of ⌘K: the agent itself, behind the text (design/components/Alive.html, Jump.html).
import { useEffect, useRef, type RefObject } from "react";
import type { Feel } from "@/lib/box/feel";

/** Fills `box`, which is positioned, and sticks out of it on every side. `onPlain` is called when it can't be drawn. With `down` it grows down from its head. `tone` colors its head when it has something to say. */
export function BoxBody({ box, feel, over = false, down = false, tone, onPlain }: { box: RefObject<HTMLElement | null>; feel: Feel; over?: boolean; down?: boolean; tone?: string; onPlain: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const plain = useRef(onPlain);
  plain.current = onPlain;
  useEffect(() => {
    let gone = false;
    let stop = () => {};
    import("@/lib/box/draw").then(
      ({ show }) => {
        if (!gone && ref.current && box.current) stop = show({ box: box.current, canvas: ref.current, feel, down });
      },
      () => !gone && plain.current(),
    );
    return () => {
      gone = true;
      stop();
    };
  }, [box, feel, down]);
  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute -top-[130px] -left-[28px] h-[calc(100%+158px)] w-[calc(100%+56px)] max-w-none [caret-color:var(--accent)] outline-0 [outline-color:var(--line-strong)] group-focus-within/box:[outline-color:var(--accent)]"
      style={{ color: over ? "color-mix(in srgb, var(--accent) 12%, var(--lifted))" : "var(--lifted)", ...(over && { outlineColor: "var(--accent)" }), ...(tone && { columnRule: `0 solid ${tone}` }) }}
    />
  );
}

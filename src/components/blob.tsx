// The agent, as a soft character that turns into a shape for what it is doing
// (design/components/Blob.html).
import { useEffect, useRef, useState } from "react";
import type { Drawn } from "@/lib/blob/draw";
import type { Shape } from "@/lib/blob/shapes";

/** What says how it stands, whatever its own color is. */
const TONES: Partial<Record<Shape, string>> = { ask: "var(--warn)", done: "var(--ok)", failed: "var(--bad)" };
/** Its color. `hue` tells agents apart when there are several. */
export const toneOf = (is: Shape, hue?: number | null) => TONES[is] ?? (hue ? `var(--hue-${hue})` : "var(--accent)");

export function Blob({ is, size, hue, className = "" }: { is: Shape; size: number; hue?: number | null; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawn = useRef<Drawn | null>(null);
  const shape = useRef(is);
  shape.current = is;
  /** Without WebGL it is a plain dot. */
  const [plain, setPlain] = useState(false);
  useEffect(() => {
    let gone = false;
    let stop = () => {};
    import("@/lib/blob/draw").then(
      ({ show }) => {
        if (gone || !ref.current) return;
        drawn.current = { canvas: ref.current, wants: shape.current };
        stop = show(drawn.current);
      },
      () => !gone && setPlain(true),
    );
    return () => {
      gone = true;
      stop();
    };
  }, []);
  useEffect(() => {
    if (drawn.current) drawn.current.wants = is;
  }, [is]);
  const color = toneOf(is, hue);
  if (plain)
    return (
      <span aria-hidden className={`flex shrink-0 items-center justify-center ${className}`} style={{ width: size, height: size }}>
        <span className="size-2 animate-pulse rounded-full" style={{ background: color }} />
      </span>
    );
  return (
    <canvas
      ref={ref}
      aria-hidden
      className={`pointer-events-none block shrink-0 transition-colors duration-500 ${className}`}
      style={{ width: size, height: size, color, caretColor: hue || TONES[is] ? "var(--surface)" : "var(--on-accent)" }}
    />
  );
}

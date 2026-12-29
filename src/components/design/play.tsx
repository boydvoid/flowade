// Play (design/screens/design-play.elyx): one frame at its size, working as it
// would for someone using it. Links lead to the design's other pages.
import { useCallback, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import type { Canvas, CanvasFrame } from "@shared/protocol";
import type { Look } from "@/lib/designs";
import { AppFrame, useFrameLink } from "./frames";
import { MotionBar, MotionTools, useMotion } from "./motion";

export function Play({
  canvas,
  srcOf,
  look,
  frameId,
  onFrame,
  onClose,
}: {
  canvas: Canvas;
  srcOf: (frame: CanvasFrame) => string;
  look: Look;
  frameId: string;
  onFrame: (id: string) => void;
  onClose: () => void;
}) {
  const frame = canvas.frames.find((f) => f.id === frameId) ?? canvas.frames[0];
  const [route, setRoute] = useState<string | null>(null);
  const [run, setRun] = useState(0);
  const { register, tell } = useFrameLink((id, event) => {
    motion.onEvent(id, event);
    if (event.kind === "route") setRoute(event.path);
    // Esc pressed while the app has the keyboard.
    else if (event.kind === "escape") onClose();
  });
  const motion = useMotion(tell);
  const [room, setRoom] = useState<{ width: number; height: number } | null>(null);
  const observer = useRef<ResizeObserver | null>(null);
  const measure = useCallback((el: HTMLDivElement | null) => {
    observer.current?.disconnect();
    if (!el) return;
    observer.current = new ResizeObserver(() => setRoom({ width: el.clientWidth, height: el.clientHeight }));
    observer.current.observe(el);
  }, []);
  if (!frame) return null;
  // A link may have led to another page of the canvas.
  const now = canvas.frames.find((f) => route?.endsWith(`/${canvas.slug}/${f.file}`)) ?? frame;
  const scale = room ? Math.min(1, room.width / frame.width, room.height / frame.height) : 0;

  return (
    <div className="absolute inset-0 flex flex-col items-center gap-3 px-6 pt-3 pb-16">
      <div className="flex max-w-full shrink-0 items-center gap-1 overflow-x-auto rounded-card border border-line bg-lifted p-0.5">
        {canvas.frames.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => {
              onFrame(f.id);
              setRun(run + 1);
            }}
            className={`h-7 shrink-0 rounded-[8px] px-2.5 text-[12.5px] font-medium ${f.id === now.id ? "bg-accent-soft text-accent" : "text-ink-2 hover:bg-fill"}`}
          >
            {f.name}
          </button>
        ))}
        <button
          type="button"
          title="Start over"
          onClick={() => setRun(run + 1)}
          className="flex size-7 shrink-0 items-center justify-center rounded-[8px] text-ink-3 hover:bg-fill hover:text-ink-2"
        >
          <RotateCcw size={13} strokeWidth={1.75} />
        </button>
      </div>
      {motion.any && (
        <div className="flex shrink-0 items-center gap-1">
          <MotionBar control={motion} frameId={frame.id} name={now.name} className="w-[320px]" />
          <MotionTools control={motion} inPlay />
        </div>
      )}
      <div ref={measure} className="relative min-h-0 w-full flex-1">
        {room && (
          <div
            className="absolute top-1/2 left-1/2 overflow-hidden rounded-card border border-line bg-lifted shadow-sheet"
            style={{ width: frame.width, height: frame.height, transform: `translate(-50%, -50%) scale(${scale})` }}
          >
            <AppFrame key={`${frame.id}:${run}`} id={frame.id} title={frame.name} src={srcOf(frame)} look={look} register={register} onReloaded={() => motion.onReloaded(frame.id)} />
          </div>
        )}
      </div>
    </div>
  );
}

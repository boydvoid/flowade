// Playing the animations of a design's pages. Each page runs its own (host/src/design/inspector.ts)
// and says where it is; here are the controls: a bar for one frame, and the speed, repeating and
// starting of all of them at once, so versions of an animation can be compared side by side.
import { useEffect, useRef, useState } from "react";
import { Pause, Play, Repeat, RotateCcw } from "lucide-react";
import { create, type StoreApi, type UseBoundStore } from "zustand";
import { Menu, Picker } from "@/components/menu";
import type { FrameEvent, Motion, MotionAsk } from "./frames";

type Motions = UseBoundStore<StoreApi<Record<string, Motion>>>;
type Tell = (frameId: string, ask: { kind: "motion" } & MotionAsk) => void;

const SPEEDS = [1, 0.5, 0.25, 0.1];

export type MotionControl = ReturnType<typeof useMotion>;

/** Follows the animations of the pages behind a frame link. Pass it their events. */
export function useMotion(tell: Tell) {
  // They say where they are on every screen refresh, so only the bars listen, not the whole canvas.
  const [motions] = useState<Motions>(() => create<Record<string, Motion>>(() => ({})));
  const [rate, setRate] = useState(1);
  const [looping, setLooping] = useState(false);
  const longest = motions((all) => Math.max(0, ...Object.values(all).map((m) => m.length)));
  const loop = looping ? longest : null;
  const latest = useRef({ rate, loop });
  latest.current = { rate, loop };

  const all = (ask: MotionAsk) => {
    for (const id of Object.keys(motions.getState())) tell(id, { kind: "motion", ...ask });
  };
  // Repeating together means starting together.
  useEffect(() => {
    if (loop) all({ loop, time: 0, playing: true });
    else all({ loop });
  }, [loop]); // eslint-disable-line react-hooks/exhaustive-deps

  const forget = (frameId: string) => motions.setState((all) => Object.fromEntries(Object.entries(all).filter(([id]) => id !== frameId)), true);
  return {
    motions,
    rate,
    looping,
    any: longest > 0,
    onEvent(frameId: string, event: FrameEvent) {
      // Another page is there now, which may have no animations.
      if (event.kind === "route") forget(frameId);
      if (event.kind !== "motion") return;
      const known = frameId in motions.getState();
      motions.setState({ [frameId]: event.motion });
      if (!known) tell(frameId, { kind: "motion", ...latest.current });
    },
    /** The page in a frame was loaded again after a change, so it is shown from the start. */
    onReloaded(frameId: string) {
      forget(frameId);
      tell(frameId, { kind: "motion", ...latest.current, time: 0, playing: true });
    },
    /** Lets go of frames that were taken off the canvas. */
    keepOnly(frameIds: string[]) {
      for (const id of Object.keys(motions.getState())) if (!frameIds.includes(id)) forget(id);
    },
    tell: (frameId: string, ask: MotionAsk) => tell(frameId, { kind: "motion", ...ask }),
    setRate(next: number) {
      setRate(next);
      all({ rate: next });
    },
    toggleLoop: () => setLooping(!looping),
    replay: () => all({ time: 0, playing: true }),
    /** Pauses them when any is playing, and otherwise goes on. */
    toggle() {
      const now = Object.values(motions.getState());
      const playing = now.some((m) => m.playing);
      // Going on only makes sense for ones that aren't over, unless all are.
      if (playing) all({ playing: false });
      else if (now.every((m) => m.time >= m.length)) all({ time: 0, playing: true });
      else for (const [id, m] of Object.entries(motions.getState())) if (m.time < m.length) tell(id, { kind: "motion", playing: true });
    },
  };
}

const BUTTON = "flex size-7 shrink-0 items-center justify-center rounded-[8px] text-ink-2 hover:text-ink";

/** One frame's animation: play, pause, and any moment of it. Nothing for a page without one. */
export function MotionBar({ control, frameId, name, className = "", style }: { control: MotionControl; frameId: string; name: string; className?: string; style?: React.CSSProperties }) {
  const motion = control.motions((all) => all[frameId]);
  if (!motion) return null;
  const { length, time, playing } = motion;
  return (
    <div
      // The canvas would take it for a drag of its own.
      onPointerDown={(event) => event.stopPropagation()}
      className={`flex h-7 items-center gap-2 text-ink-2 ${className}`}
      style={style}
    >
      <button
        type="button"
        title={playing ? "Pause" : "Play"}
        aria-label={`${playing ? "Pause" : "Play"} ${name}`}
        onClick={() => control.tell(frameId, { playing: !playing })}
        className="flex size-6 shrink-0 items-center justify-center rounded-xs hover:bg-fill hover:text-ink"
      >
        {playing ? <Pause size={12} strokeWidth={2} /> : <Play size={12} strokeWidth={2} />}
      </button>
      <input
        type="range"
        aria-label={`Moment of ${name}`}
        aria-valuetext={`${Math.round(time)} ms`}
        min={0}
        max={length}
        step="any"
        value={time}
        onChange={(event) => control.tell(frameId, { playing: false, time: Number(event.target.value) })}
        onKeyDown={(event) => {
          // About a frame of a 60 Hz screen, which "any" has no step for.
          const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key];
          if (!by) return;
          event.preventDefault();
          control.tell(frameId, { playing: false, time: Math.min(length, Math.max(0, time + (by * 1000) / 60)) });
        }}
        className="h-1 min-w-0 flex-1 cursor-default accent-accent"
      />
      <span className="shrink-0 text-right text-[11px] whitespace-nowrap text-ink-3 tabular-nums">
        {Math.round(time)} / {Math.round(length)} ms
      </span>
    </div>
  );
}

/** For all the animations on show. */
export function MotionTools({ control, inPlay }: { control: MotionControl; inPlay?: boolean }) {
  if (!control.any) return null;
  return (
    <>
      {!inPlay && (
        <>
          <span className="mx-1 my-1.5 w-px bg-line-strong" />
          <button type="button" title="Play animations from the start (Space plays and pauses)" aria-label="Play animations from the start" onClick={control.replay} className={BUTTON}>
            <RotateCcw size={13} strokeWidth={1.75} />
          </button>
        </>
      )}
      <button
        type="button"
        title="Repeat animations"
        aria-label="Repeat animations"
        aria-pressed={control.looping}
        onClick={control.toggleLoop}
        className={control.looping ? `${BUTTON} bg-lifted text-accent shadow-[0_1px_2px_var(--shadow)] hover:text-accent` : BUTTON}
      >
        <Repeat size={13} strokeWidth={1.75} />
      </button>
      <Menu
        align="right"
        placement={inPlay ? "below" : "above"}
        width={140}
        entries={[
          { kind: "header", label: "Animation speed" },
          ...SPEEDS.map((speed) => ({ key: String(speed), label: `${speed}×`, checked: control.rate === speed, onSelect: () => control.setRate(speed) })),
        ]}
        trigger={({ toggle }) => (
          <span className="flex h-7 items-center">
            <Picker title="Animation speed" onClick={toggle}>
              {control.rate}×
            </Picker>
          </span>
        )}
      />
    </>
  );
}

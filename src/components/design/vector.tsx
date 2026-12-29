// Drawing on the canvas: shapes by dragging, lines with the pen, and the points of a drawing that is
// already there. What is drawn is written as plain HTML and SVG.
import { useEffect, useMemo, useRef, useState } from "react";
import type { DesignPlace } from "@shared/protocol";
import { toScreen, toCanvas, type Viewport } from "@/lib/viewport";
import { mapPoints, nearestOn, parsePath, segments, splitAt, toggleSmooth, writePath, type Line, type Point, type XY } from "@/lib/path";

/** A path of a selected drawing. `matrix` leads from its own numbers to the page. */
export type DrawnPath = { d: string; matrix: [number, number, number, number, number, number]; at: (DesignPlace & { file: string }) | null };
export type Tool = "rectangle" | "ellipse" | "pen";

const local = (event: { clientX: number; clientY: number }, el: Element): XY => {
  const box = el.getBoundingClientRect();
  return { x: event.clientX - box.x, y: event.clientY - box.y };
};
/** Along the nearest of eight directions, for Shift. */
const straight = (from: XY, to: XY): XY => {
  const far = Math.hypot(to.x - from.x, to.y - from.y);
  const turn = (Math.round(Math.atan2(to.y - from.y, to.x - from.x) / (Math.PI / 4)) * Math.PI) / 4;
  return { x: from.x + far * Math.cos(turn), y: from.y + far * Math.sin(turn) };
};

const dot = "fill-surface stroke-accent";

function Anchor({ at, on, title, ...events }: { at: XY; on: boolean; title: string } & React.SVGProps<SVGRectElement>) {
  return (
    <rect x={at.x - 4} y={at.y - 4} width={8} height={8} rx={2} strokeWidth={1.5} className={on ? "fill-accent stroke-accent" : dot} {...events}>
      <title>{title}</title>
    </rect>
  );
}

/** Draws something new. `onDone` gets it in the canvas's own measure. */
export function Draw({ tool, view, onDone, onCancel }: { tool: Tool; view: Viewport; onDone: (made: { box: { x: number; y: number; width: number; height: number } } | { lines: Line[] }) => void; onCancel: () => void }) {
  const [box, setBox] = useState<{ from: XY; to: XY } | null>(null);
  const [points, setPoints] = useState<Point[]>([]);
  const [over, setOver] = useState<XY | null>(null);
  const held = useRef(false);
  const screen = (p: XY): XY => toScreen(view, { ...p, width: 0, height: 0 });
  const now = useRef({ points, onDone, onCancel });
  now.current = { points, onDone, onCancel };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const { points, onDone, onCancel } = now.current;
      if (event.key === "Backspace" && points.length) setPoints(points.slice(0, -1));
      else if (event.key === "Enter" || event.key === "Escape") {
        if (points.length > 1) onDone({ lines: [{ points, closed: false }] });
        else onCancel();
      } else return;
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    // Before the canvas's own keys.
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);

  const at = (event: React.PointerEvent): XY => {
    const p = toCanvas(view, local(event, event.currentTarget));
    return { x: Math.round(p.x), y: Math.round(p.y) };
  };
  const down = (event: React.PointerEvent<SVGSVGElement>) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    held.current = true;
    const p = at(event);
    if (tool !== "pen") return setBox({ from: p, to: p });
    const [first, last] = [points[0], points.at(-1)];
    const near = first && points.length > 1 && Math.hypot(screen(first).x - screen(p).x, screen(first).y - screen(p).y) < 8;
    if (near) {
      held.current = false;
      return onDone({ lines: [{ points, closed: true }] });
    }
    setPoints([...points, { ...(event.shiftKey && last ? straight(last, p) : p), in: null, out: null }]);
  };
  const move = (event: React.PointerEvent<SVGSVGElement>) => {
    const p = at(event);
    setOver(event.shiftKey && points.length && !held.current ? straight(points.at(-1)!, p) : p);
    if (!held.current) return;
    if (tool !== "pen") {
      if (!box) return;
      const [w, h] = [p.x - box.from.x, p.y - box.from.y];
      const side = Math.max(Math.abs(w), Math.abs(h));
      return setBox({ from: box.from, to: event.shiftKey ? { x: box.from.x + side * Math.sign(w || 1), y: box.from.y + side * Math.sign(h || 1) } : p });
    }
    // Pulling out of a point as it is placed makes it round.
    setPoints((all) => {
      const last = all.at(-1);
      if (!last || Math.hypot(p.x - last.x, p.y - last.y) * view.zoom < 3) return all;
      return [...all.slice(0, -1), { ...last, out: p, in: { x: 2 * last.x - p.x, y: 2 * last.y - p.y } }];
    });
  };
  const up = () => {
    held.current = false;
    if (!box) return;
    const made = { x: Math.min(box.from.x, box.to.x), y: Math.min(box.from.y, box.to.y), width: Math.abs(box.to.x - box.from.x), height: Math.abs(box.to.y - box.from.y) };
    setBox(null);
    // A click without a drag makes one of a usual size.
    onDone({ box: made.width < 3 && made.height < 3 ? { ...made, width: 100, height: 100 } : { ...made, width: Math.max(1, made.width), height: Math.max(1, made.height) } });
  };

  const drawn = mapPoints([{ points, closed: false }], screen)[0]!;
  const last = points.at(-1);
  const preview = last && over && !held.current ? writePath(mapPoints([{ points: [{ ...last, in: null }, { ...over, in: null, out: null }], closed: false }], screen)) : "";
  const shape = box && toScreen(view, { x: Math.min(box.from.x, box.to.x), y: Math.min(box.from.y, box.to.y), width: Math.abs(box.to.x - box.from.x), height: Math.abs(box.to.y - box.from.y) });
  return (
    <svg className="absolute inset-0 size-full cursor-crosshair touch-none" onPointerDown={down} onPointerMove={move} onPointerUp={up} onDoubleClick={(event) => event.stopPropagation()}>
      {shape && (tool === "ellipse" ? <ellipse cx={shape.x + shape.width / 2} cy={shape.y + shape.height / 2} rx={shape.width / 2} ry={shape.height / 2} className="fill-accent/20 stroke-accent" /> : <rect {...shape} className="fill-accent/20 stroke-accent" />)}
      {points.length > 1 && <path d={writePath([drawn])} className="fill-none stroke-accent" strokeWidth={1.5} />}
      {preview && <path d={preview} className="fill-none stroke-accent opacity-50" />}
      {drawn.points.map((p, i) => (
        <g key={i}>
          {i === points.length - 1 && [p.in, p.out].map((h, k) => h && <Handle key={k} from={p} to={h} />)}
          <Anchor at={p} on={i === points.length - 1} title={i === 0 && points.length > 1 ? "Click to close the shape" : "Point"} />
        </g>
      ))}
    </svg>
  );
}

function Handle({ from, to, ...events }: { from: XY; to: XY } & Omit<React.SVGProps<SVGCircleElement>, "from" | "to">) {
  return (
    <>
      <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} className="pointer-events-none stroke-accent" />
      <circle cx={to.x} cy={to.y} r={3.5} strokeWidth={1.5} className={dot} {...events} />
    </>
  );
}

type Grab = { kind: "point" | "in" | "out"; line: number; point: number };

/** The points of a drawing's paths. A change shows as it is made, and is kept when let go. */
export function EditPoints({ paths, frame, view, onTry, onSave, onClose }: { paths: DrawnPath[]; frame: XY; view: Viewport; onTry: (path: number, d: string) => void; onSave: (path: number, d: string) => void; onClose: () => void }) {
  const read = useMemo(() => paths.map((p) => parsePath(p.d)), [paths]);
  const [edited, setEdited] = useState<{ path: number; lines: Line[] } | null>(null);
  const [chosen, setChosen] = useState<{ path: number; line: number; point: number } | null>(null);
  const grab = useRef<(Grab & { path: number; lines: Line[]; from: XY }) | null>(null);
  // The page has it now.
  useEffect(() => {
    if (!grab.current) setEdited(null);
  }, [paths]);

  const linesOf = (path: number) => (edited?.path === path ? edited.lines : read[path]);
  const out = (path: number) => {
    const [a, b, c, d, e, f] = paths[path]!.matrix;
    return (p: XY): XY => toScreen(view, { x: frame.x + a * p.x + c * p.y + e, y: frame.y + b * p.x + d * p.y + f, width: 0, height: 0 });
  };
  const back = (path: number) => {
    const [a, b, c, d, e, f] = paths[path]!.matrix;
    const whole = a * d - b * c || 1;
    return (at: XY): XY => {
      const p = toCanvas(view, at);
      const [x, y] = [p.x - frame.x - e, p.y - frame.y - f];
      return { x: (d * x - c * y) / whole, y: (a * y - b * x) / whole };
    };
  };
  const save = (path: number, lines: Line[]) => {
    setEdited({ path, lines });
    onSave(path, writePath(lines));
  };
  const replaced = (lines: Line[], line: number, next: Line) => lines.map((l, i) => (i === line ? next : l));

  const now = useRef({ chosen, linesOf, save, onClose });
  now.current = { chosen, linesOf, save, onClose };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.target as Element | null)?.closest?.("input, textarea")) return;
      const { chosen, linesOf, save, onClose } = now.current;
      if (event.key === "Escape" || event.key === "Enter") onClose();
      else if (event.key === "Backspace" || event.key === "Delete") {
        const lines = chosen && linesOf(chosen.path);
        if (!lines) return event.stopImmediatePropagation();
        const line = lines[chosen.line]!;
        // One point is no line, and a drawing without lines is deleted as a whole instead.
        const next = line.points.length > 2 ? replaced(lines, chosen.line, { ...line, points: line.points.filter((_, i) => i !== chosen.point) }) : lines.filter((_, i) => i !== chosen.line);
        if (next.length) save(chosen.path, next);
        setChosen(null);
      } else return;
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);

  const svg = useRef<SVGSVGElement>(null);
  const hold = (event: React.PointerEvent, path: number, lines: Line[], what: Grab) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    svg.current!.setPointerCapture(event.pointerId);
    grab.current = { ...what, path, lines, from: back(path)(local(event, svg.current!)) };
    setChosen({ path, line: what.line, point: what.point });
  };
  const move = (event: React.PointerEvent) => {
    const g = grab.current;
    if (!g) return;
    const to = back(g.path)(local(event, svg.current!));
    const by = { x: to.x - g.from.x, y: to.y - g.from.y };
    const line = g.lines[g.line]!;
    const p = line.points[g.point]!;
    const shift = (at: XY | null) => at && { x: at.x + by.x, y: at.y + by.y };
    let next: Point;
    if (g.kind === "point") next = { ...shift(p)!, in: shift(p.in), out: shift(p.out) };
    else {
      const other = g.kind === "in" ? "out" : "in";
      const mine = shift(p[g.kind])!;
      // The other side stays in line with it, at its own length. Option lets them bend apart.
      const reach = p[other] && Math.hypot(p[other].x - p.x, p[other].y - p.y);
      const far = Math.hypot(mine.x - p.x, mine.y - p.y) || 1;
      next = { ...p, [g.kind]: mine, [other]: reach && !event.altKey ? { x: p.x - ((mine.x - p.x) / far) * reach, y: p.y - ((mine.y - p.y) / far) * reach } : p[other] };
    }
    const lines = replaced(g.lines, g.line, { ...line, points: line.points.map((q, i) => (i === g.point ? next : q)) });
    setEdited({ path: g.path, lines });
    onTry(g.path, writePath(lines));
  };
  const drop = () => {
    const g = grab.current;
    grab.current = null;
    if (g && edited && edited.lines !== g.lines) save(g.path, edited.lines);
  };

  return (
    <svg ref={svg} className="absolute inset-0 size-full touch-none" onPointerDown={(event) => (event.stopPropagation(), onClose())} onPointerMove={move} onPointerUp={drop} onPointerCancel={drop} onDoubleClick={(event) => event.stopPropagation()}>
      {paths.map((_, path) => {
        const lines = linesOf(path);
        if (!lines) return null;
        const seen = mapPoints(lines, out(path));
        return seen.map((line, l) => (
          <g key={`${path}/${l}`}>
            {segments(line).map(([i, j], piece) => {
              const d = writePath([{ closed: false, points: [{ ...line.points[i]!, in: null }, { ...line.points[j]!, out: null }] }]);
              return (
                <g key={piece}>
                  <path d={d} strokeWidth={1.5} className="pointer-events-none fill-none stroke-accent" />
                  <path
                    d={d}
                    strokeWidth={11}
                    className="cursor-copy fill-none stroke-transparent"
                    onPointerDown={(event) => {
                      event.stopPropagation();
                      const t = nearestOn(line, piece, local(event, svg.current!));
                      save(path, replaced(lines, l, splitAt(lines[l]!, piece, t)));
                      setChosen({ path, line: l, point: i + 1 });
                    }}
                  >
                    <title>Click to add a point</title>
                  </path>
                </g>
              );
            })}
            {line.points.map((p, i) => {
              const on = chosen?.path === path && chosen.line === l && chosen.point === i;
              return (
                <g key={i}>
                  {on && (["in", "out"] as const).map((side) => p[side] && <Handle key={side} from={p} to={p[side]} onPointerDown={(event) => hold(event, path, lines, { kind: side, line: l, point: i })} />)}
                  <Anchor
                    at={p}
                    on={on}
                    title="Drag to move. Double-click for a corner or a curve."
                    onPointerDown={(event) => hold(event, path, lines, { kind: "point", line: l, point: i })}
                    onDoubleClick={(event) => {
                      event.stopPropagation();
                      save(path, replaced(lines, l, toggleSmooth(lines[l]!, i)));
                    }}
                  />
                </g>
              );
            })}
          </g>
        ));
      })}
    </svg>
  );
}

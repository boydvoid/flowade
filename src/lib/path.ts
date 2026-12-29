// The points of an SVG path, to move them by hand. Whatever a path is written with, it becomes
// points with a handle on either side, as in any drawing tool.

export type XY = { x: number; y: number };
export type Point = XY & { in: XY | null; out: XY | null };
export type Line = { points: Point[]; closed: boolean };

type Mirror = { kind: "c" | "q"; x: number; y: number } | null;
const SIZE: Record<string, number> = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 };

/** Null when it can't be read, or is more than this knows. */
export function parsePath(d: string): Line[] | null {
  const lines: Line[] = [];
  let line: Line | null = null;
  let at: XY = { x: 0, y: 0 };
  /** The handle S and T mirror. */
  let mirror = null as Mirror;
  const parts = d.match(/[a-z][^a-z]*/gi) ?? [];
  // An exponent has a letter too, so those are put back.
  const joined: string[] = [];
  for (const part of parts) {
    if (/^e/i.test(part) && joined.length) joined[joined.length - 1] += part;
    else joined.push(part);
  }
  const point = (p: XY): Point => ({ ...p, in: null, out: null });
  const curve = (a: XY, b: XY, to: XY) => {
    line!.points.at(-1)!.out = same(a, at) ? null : a;
    line!.points.push({ ...to, in: same(b, to) ? null : b, out: null });
    at = to;
  };
  for (const part of joined) {
    const name = part[0]!.toLowerCase();
    const size = SIZE[name];
    if (size === undefined) return null;
    const near = part[0] === name;
    const numbers = name === "a" ? arcNumbers(part.slice(1)) : (part.slice(1).match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) ?? []).map(Number);
    if (!numbers || (size === 0 ? numbers.length : !numbers.length || numbers.length % size)) return null;
    if (name === "z") {
      if (!line) return null;
      line.closed = true;
      const [first, last] = [line.points[0]!, line.points.at(-1)!];
      // Ending where it began is the same point.
      if (line.points.length > 1 && same(first, last)) {
        first.in = last.in;
        line.points.pop();
      }
      at = { x: first.x, y: first.y };
      line = null;
      mirror = null;
      continue;
    }
    for (let i = 0; i < numbers.length; i += size) {
      const n = numbers.slice(i, i + size);
      const xy = (k: number): XY => ({ x: n[k]! + (near ? at.x : 0), y: n[k + 1]! + (near ? at.y : 0) });
      if (name === "m" && i === 0) {
        at = xy(0);
        line = { points: [point(at)], closed: false };
        lines.push(line);
        mirror = null;
        continue;
      }
      // After a Z, the next one goes on from where that ended.
      if (!line) {
        if (!lines.length) return null;
        line = { points: [point(at)], closed: false };
        lines.push(line);
      }
      const from = at;
      let handle = null as Mirror;
      if (name === "m" || name === "l" || name === "h" || name === "v") {
        at = name === "h" ? { x: n[0]! + (near ? at.x : 0), y: at.y } : name === "v" ? { x: at.x, y: n[0]! + (near ? at.y : 0) } : xy(0);
        line.points.push(point(at));
      } else if (name === "c" || name === "s") {
        const first = name === "c" ? xy(0) : mirror?.kind === "c" ? { x: 2 * at.x - mirror.x, y: 2 * at.y - mirror.y } : at;
        const second = xy(name === "c" ? 2 : 0);
        curve(first, second, xy(name === "c" ? 4 : 2));
        handle = { kind: "c", ...second };
      } else if (name === "q" || name === "t") {
        const middle: XY = name === "q" ? xy(0) : mirror?.kind === "q" ? { x: 2 * at.x - mirror.x, y: 2 * at.y - mirror.y } : at;
        const to = xy(name === "q" ? 2 : 0);
        const third = (end: XY): XY => ({ x: end.x + ((middle.x - end.x) * 2) / 3, y: end.y + ((middle.y - end.y) * 2) / 3 });
        curve(third(from), third(to), to);
        handle = { kind: "q", ...middle };
      } else for (const [a, b, to] of arc(from, n as [number, number, number, number, number, number, number], xy(5))) curve(a, b, to);
      mirror = handle;
    }
  }
  return lines.length ? lines : null;
}

const same = (a: XY, b: XY) => Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6;

/** The two flags of an arc may be written without anything after them: "a1 1 0 01.5 2". */
function arcNumbers(text: string): number[] | null {
  const out: number[] = [];
  let rest = text;
  while ((rest = rest.replace(/^[\s,]+/, ""))) {
    const flag = out.length % 7 === 3 || out.length % 7 === 4;
    const found = (flag ? /^[01]/ : /^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/i).exec(rest);
    if (!found) return null;
    out.push(Number(found[0]));
    rest = rest.slice(found[0].length);
  }
  return out;
}

/** An arc as curves of a quarter turn at most, the way the SVG specification works it out. */
function arc(from: XY, [rx0, ry0, turn, large, sweep]: [number, number, number, number, number, number, number], to: XY): [XY, XY, XY][] {
  let [rx, ry] = [Math.abs(rx0), Math.abs(ry0)];
  if (same(from, to)) return [];
  if (!rx || !ry) return [[from, to, to]];
  const phi = (turn * Math.PI) / 180;
  const [cos, sin] = [Math.cos(phi), Math.sin(phi)];
  const [dx, dy] = [(from.x - to.x) / 2, (from.y - to.y) / 2];
  const [x1, y1] = [cos * dx + sin * dy, -sin * dx + cos * dy];
  const grow = Math.sqrt((x1 / rx) ** 2 + (y1 / ry) ** 2);
  if (grow > 1) [rx, ry] = [rx * grow, ry * grow];
  const over = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1;
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, over) / (rx * rx * y1 * y1 + ry * ry * x1 * x1));
  const [cx1, cy1] = [(k * rx * y1) / ry, (-k * ry * x1) / rx];
  const center = { x: cos * cx1 - sin * cy1 + (from.x + to.x) / 2, y: sin * cx1 + cos * cy1 + (from.y + to.y) / 2 };
  const start = Math.atan2((y1 - cy1) / ry, (x1 - cx1) / rx);
  let sweepBy = Math.atan2((-y1 - cy1) / ry, (-x1 - cx1) / rx) - start;
  if (sweep && sweepBy < 0) sweepBy += 2 * Math.PI;
  if (!sweep && sweepBy > 0) sweepBy -= 2 * Math.PI;
  const steps = Math.max(1, Math.ceil(Math.abs(sweepBy) / (Math.PI / 2) - 1e-9));
  const step = sweepBy / steps;
  const reach = (4 / 3) * Math.tan(step / 4);
  const put = (x: number, y: number): XY => ({ x: center.x + cos * rx * x - sin * ry * y, y: center.y + sin * rx * x + cos * ry * y });
  return Array.from({ length: steps }, (_, i) => {
    const [a, b] = [start + i * step, start + (i + 1) * step];
    return [
      put(Math.cos(a) - reach * Math.sin(a), Math.sin(a) + reach * Math.cos(a)),
      put(Math.cos(b) + reach * Math.sin(b), Math.sin(b) - reach * Math.cos(b)),
      i === steps - 1 ? to : put(Math.cos(b), Math.sin(b)),
    ];
  });
}

const num = (n: number) => String(Math.round(n * 100) / 100 || 0);
const pair = (p: XY) => `${num(p.x)} ${num(p.y)}`;

export function writePath(lines: Line[]): string {
  return lines
    .map(({ points, closed }) => {
      const to = (a: Point, b: Point) => (a.out || b.in ? `C${pair(a.out ?? a)} ${pair(b.in ?? b)} ${pair(b)}` : `L${pair(b)}`);
      const [first, last] = [points[0]!, points.at(-1)!];
      const rest = points.slice(1).map((p, i) => to(points[i]!, p));
      // Z draws a straight line back by itself.
      if (closed && (last.out || first.in)) rest.push(to(last, first));
      return `M${pair(first)}${rest.join("")}${closed ? "Z" : ""}`;
    })
    .join("");
}

/** The pieces between points. The last one of a closed line leads back to its start. */
export const segments = ({ points, closed }: Line): [number, number][] =>
  points.flatMap((_, i): [number, number][] => (i < points.length - 1 ? [[i, i + 1]] : closed && points.length > 1 ? [[i, 0]] : []));

const mid = (a: XY, b: XY, t: number): XY => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

/** Adds a point to a piece without changing its shape. */
export function splitAt(line: Line, piece: number, t: number): Line {
  const [i, j] = segments(line)[piece]!;
  const [a, b] = [line.points[i]!, line.points[j]!];
  const points = line.points.map((p) => ({ ...p }));
  let made: Point;
  if (a.out || b.in) {
    const [p, q] = [a.out ?? a, b.in ?? b];
    const [ap, pq, qb] = [mid(a, p, t), mid(p, q, t), mid(q, b, t)];
    const [left, right] = [mid(ap, pq, t), mid(pq, qb, t)];
    points[i]!.out = ap;
    points[j]!.in = qb;
    made = { ...mid(left, right, t), in: left, out: right };
  } else made = { ...mid(a, b, t), in: null, out: null };
  points.splice(i + 1, 0, made);
  return { ...line, points };
}

/** Where on a piece a point is nearest to, from 0 to 1. */
export function nearestOn(line: Line, piece: number, to: XY): number {
  const [i, j] = segments(line)[piece]!;
  const [a, b] = [line.points[i]!, line.points[j]!];
  const [p, q] = [a.out ?? a, b.in ?? b];
  let best = 0.5;
  let least = Infinity;
  for (let k = 1; k < 60; k++) {
    const t = k / 60;
    const u = 1 - t;
    const x = u ** 3 * a.x + 3 * u * u * t * p.x + 3 * u * t * t * q.x + t ** 3 * b.x;
    const y = u ** 3 * a.y + 3 * u * u * t * p.y + 3 * u * t * t * q.y + t ** 3 * b.y;
    const far = (x - to.x) ** 2 + (y - to.y) ** 2;
    if (far < least) [least, best] = [far, t];
  }
  return best;
}

/** Turns a corner into a curve, or a curve into a corner. */
export function toggleSmooth(line: Line, i: number): Line {
  const points = line.points.map((p) => ({ ...p }));
  const p = points[i]!;
  if (p.in || p.out) p.in = p.out = null;
  else {
    const n = points.length;
    const before = points[i - 1] ?? (line.closed ? points[n - 1] : undefined) ?? p;
    const after = points[i + 1] ?? (line.closed ? points[0] : undefined) ?? p;
    const by = { x: (after.x - before.x) / 6, y: (after.y - before.y) / 6 };
    if (before !== p) p.in = { x: p.x - by.x, y: p.y - by.y };
    if (after !== p) p.out = { x: p.x + by.x, y: p.y + by.y };
  }
  return { ...line, points };
}

/** The box around a path, handles included, which is never too small. */
export function boundsOf(lines: Line[]): { x: number; y: number; width: number; height: number } {
  const all = lines.flatMap((l) => l.points.flatMap((p) => [p, ...(p.in ? [p.in] : []), ...(p.out ? [p.out] : [])]));
  const [xs, ys] = [all.map((p) => p.x), all.map((p) => p.y)];
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

export const mapPoints = (lines: Line[], map: (p: XY) => XY): Line[] =>
  lines.map((l) => ({ ...l, points: l.points.map((p) => ({ ...map(p), in: p.in && map(p.in), out: p.out && map(p.out) })) }));

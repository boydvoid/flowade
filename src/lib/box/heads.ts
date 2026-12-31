// The head of the message box as its agent's character (design/three/box.js). A character is a few paths
// (lib/characters.ts). Here they are measured once: how far each point around its head is from them, which is what the
// shader needs to make them flow into the box.
import { DataTexture, FloatType, RGBAFormat } from "three";
import type { Character } from "@shared/characters";
import { drawnOf, type Placed } from "@/lib/characters";
import { AREA, FINE, HIGH, LEFT } from "./shader";

const { max, min, sqrt } = Math;

/**
 * is: 0 for the round head and 1 for a character. tight: how much narrower its foot is. eyes: from those of the round head,
 * how much higher, further apart and larger. sink: how far it comes down with headphones on.
 */
export type Head = { is: 0 | 1; tight: number; eyes: [number, number, number]; sink: number; map: DataTexture };

const texture = (points: Float32Array, size: number) => {
  const map = new DataTexture(points, size, size, RGBAFormat, FloatType);
  map.needsUpdate = true;
  return map;
};
export const EMPTY = texture(new Float32Array(4), 1);
export const ROUND: Head = { is: 0, tight: 0, eyes: [0, 0, 0], sink: 0, map: EMPTY };

/** How large one of a character's 16 is here, and where the edge of the box is on it. */
const UNIT = 4.2;
const FOOT = 11.1;

/** The square of how far each point of a line is from the nearest that counts, with what each has already. */
function along(all: Float64Array, start: number, step: number) {
  const line = Float64Array.from({ length: FINE }, (_, i) => all[start + i * step]!);
  const at = new Int32Array(FINE);
  const from = new Float64Array(FINE + 1);
  let k = 0;
  from[0] = -Infinity;
  from[1] = Infinity;
  for (let i = 1; i < FINE; i++) {
    const crosses = () => (line[i]! + i * i - line[at[k]!]! - at[k]! ** 2) / (2 * (i - at[k]!));
    let cross = crosses();
    while (cross <= from[k]!) {
      k--;
      cross = crosses();
    }
    at[++k] = i;
    from[k] = cross;
    from[k + 1] = Infinity;
  }
  k = 0;
  for (let i = 0; i < FINE; i++) {
    while (from[k + 1]! < i) k++;
    all[start + i * step] = (i - at[k]!) ** 2 + line[at[k]!]!;
  }
}

/** How far every point is from a shape, under 0 inside it. `ink` is how much of each point the shape covers. */
export function distances(ink: Float32Array): Float32Array {
  const far = (cover: (i: number) => number) => {
    const all = Float64Array.from(ink, (_, i) => (cover(i) <= 0 ? 1e9 : max(0, 0.5 - cover(i)) ** 2));
    for (let i = 0; i < FINE; i++) along(all, i, FINE);
    for (let i = 0; i < FINE; i++) along(all, i * FINE, 1);
    return all;
  };
  const [out, inside] = [far((i) => ink[i]!), far((i) => 1 - ink[i]!)];
  let all = Float32Array.from(ink, (_, i) => (min(400, sqrt(out[i]!)) - min(400, sqrt(inside[i]!))) * (AREA / FINE));
  // A little softer than it was drawn, as everything on the box is.
  for (let turn = 0; turn < 3; turn++) {
    const was = all;
    const next = was.slice();
    for (let y = 1; y < FINE - 1; y++)
      for (let x = 1; x < FINE - 1; x++) {
        const i = y * FINE + x;
        const sides = was[i - 1]! + was[i + 1]! + was[i - FINE]! + was[i + FINE]!;
        const corners = was[i - FINE - 1]! + was[i - FINE + 1]! + was[i + FINE - 1]! + was[i + FINE + 1]!;
        next[i] = (4 * was[i]! + 2 * sides + corners) / 16;
      }
    all = next;
  }
  return all;
}

const heads = new Map<string, Head>();

export function headFor(who: Character | null | undefined): Head {
  if (!who) return ROUND;
  const key = `${who.body} ${who.top}`;
  const made = heads.get(key);
  if (made) return made;
  const { body, top, eyes } = drawnOf(who);
  // Eyes that are low on it would be over the text, so all of it comes up.
  const lift = max(0, (eyes.y - 9.6) * UNIT);
  const up = (FOOT - eyes.y) * UNIT - 9 + lift;
  const pen = Object.assign(document.createElement("canvas"), { width: FINE, height: FINE }).getContext("2d", { willReadFrequently: true })!;
  const by = FINE / AREA;
  const measure = ({ path, wide, high, over, down }: Placed) => {
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, FINE, FINE);
    pen.setTransform(by, 0, 0, by, -LEFT * by, -HIGH * by);
    pen.transform(UNIT, 0, 0, UNIT, -8 * UNIT, -FOOT * UNIT - lift);
    pen.transform(wide, 0, 0, high, over, down);
    pen.fill(new Path2D(path));
    const { data } = pen.getImageData(0, 0, FINE, FINE);
    return distances(Float32Array.from({ length: FINE * FINE }, (_, i) => data[i * 4 + 3]! / 255));
  };
  const [its, on] = [measure(body), measure(top)];
  const both = new Float32Array(FINE * FINE * 4);
  for (let i = 0; i < FINE * FINE; i++) both.set([its[i]!, on[i]!, 0, 1], i * 4);
  const less = eyes.size - 1;
  const head: Head = { is: 1, tight: 17, eyes: [up, 9.6 * less, 8.2 * less], sink: max(0, min(up + 1, 20)), map: texture(both, FINE) };
  heads.set(key, head);
  return head;
}

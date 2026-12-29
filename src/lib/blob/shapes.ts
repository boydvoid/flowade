// What the agent can turn into: how each shape moves, and where its eyes are. The shapes
// themselves are in ./shader. Designed in design/components/Blob.html.
export type Shape = "rest" | "think" | "read" | "search" | "draw" | "layout" | "paint" | "run" | "web" | "team" | "ask" | "done" | "failed";
export type Move = { x?: number; y?: number; turn?: number; tilt?: number; roll?: number; wide?: number; tall?: number; look: [number, number] };
export type Look = { eyes: [number, number, number, number]; face?: number; move: (t: number) => Move };

/**
 * What it can be. eyes: where they are, how far apart and how big. face: 0 open, 1 happy, 2 a prompt, 3 crosses.
 * move: how the whole of it moves, from the seconds it has been at it: x, y, turn, tilt, roll, and where it looks.
 */
const { sin, cos, abs, max } = Math;
export const SHAPES: Record<Shape, Look> = {
  rest: { eyes: [0, 0.12, 0.26, 0.17], move: (t) => ({ y: 0.02 * sin(t * 1.6), wide: 0.015 * sin(t * 1.6), look: [0.5 * sin(t * 0.7), 0.2 * sin(t * 0.43)] }) },
  think: { eyes: [0, 0.06, 0.2, 0.14], move: (t) => ({ y: 0.03 * sin(t * 1.3), look: [0.8 * sin(t * 0.8), 0.8] }) },
  read: { eyes: [0, 0.14, 0.44, 0.15], move: (t) => ({ y: 0.03 * sin(t * 2), tilt: -0.3, look: [((t * 0.7) % 1) * 2 - 1, -0.5] }) },
  search: { eyes: [-0.16, 0.18, 0.2, 0.18], move: (t) => ({ x: 0.16 * cos(t * 2.1), y: 0.13 * sin(t * 2.1), roll: 0.08 * sin(t * 2.1), look: [cos(t * 2.1), sin(t * 2.1)] }) },
  draw: { eyes: [0.24, 0.3, 0.13, 0.12], move: (t) => ({ x: 0.09 * sin(t * 8), y: 0.05 * sin(t * 16) + 0.03 * sin(t * 1.7), roll: 0.05 * sin(t * 8 + 0.6), look: [-0.7, -0.9] }) },
  layout: { eyes: [-0.44, 0.2, 0.16, 0.13], move: (t) => ({ turn: 0.12 * sin(t * 1.1), look: [0.9, 0.7 * sin(t * 2.2)] }) },
  paint: { eyes: [0, -0.16, 0.22, 0.15], move: (t) => ({ roll: 0.1 * sin(t * 2.4), y: 0.04 * sin(t * 4.8), look: [0.3 * sin(t * 2.4), -0.8] }) },
  run: { eyes: [-0.14, 0.02, 0.3, 0.21], face: 2, move: (t) => ({ turn: 0.16 * sin(t * 1.2), tilt: 0.05, y: 0.02 * abs(sin(t * 9)), look: [0, 0] }) },
  web: { eyes: [0, 0.08, 0.19, 0.13], move: (t) => ({ y: 0.03 * sin(t * 1.5), roll: 0.06 * sin(t * 0.9), look: [cos(t * 1.9), 0.3 * sin(t * 1.9)] }) },
  team: { eyes: [0, 0.06, 0.13, 0.1], move: () => ({ look: [0, 0.2] }) },
  ask: { eyes: [0, 0.6, 0.13, 0.11], move: (t) => ({ y: 0.16 * max(0, sin(t * 5)) * (t % 2.5 < 1.26 ? 1 : 0), tall: 0.06 * sin(t * 5) * (t % 2.5 < 1.26 ? 1 : 0), look: [0, 0] }) },
  done: { eyes: [0.245, 0.07, 0.095, 0.082], face: 1, move: (t) => ({ y: 0.12 * abs(sin(t * 6)) * max(0, 1 - t), look: [0, 0] }) },
  failed: { eyes: [0, -0.4, 0.26, 0.13], face: 3, move: (t) => ({ wide: 0.03 * sin(t * 1.1), look: [0, 0] }) },
};
export const NAMES = Object.keys(SHAPES) as Shape[];

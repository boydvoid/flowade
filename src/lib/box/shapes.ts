// What the head of the message box turns into while the agent works (design/three/box.js, design/agent/pages/InTheBox.html).
// How each looks is in ./shader.ts, by its id.
import type { Doing } from "./feel";

const { sin, cos, abs } = Math;
type Move = { x?: number; y?: number; lean?: number; look: [number, number] };
type Form = { id: number; tight?: number; face?: number; eyes: [number, number, number, number]; move: (t: number) => Move };

/**
 * What its head turns into for what it does, as the agent on the canvas does (../blob/shapes.ts). The box itself rises into it: each has its foot under
 * the edge and flows out into it, and none is an object of its own over the box.
 * id: its number in the shader. tight: how much narrower its foot is than the head's, for one with straight sides. eyes: where they are over the edge, how far apart and how big. face: 0 open, 1 happy, 4 a prompt.
 * move: from the seconds it has been at it: how far it goes to the right and up, how it leans, and where it looks.
 */
export const SHAPES: Record<Doing | "ask" | "done", Form> = {
  think: { id: 1, eyes: [0, 5, 9.6, 8.2], move: (t) => ({ look: [0.8 * sin(t * 0.8), 0.8] }) },
  read: { id: 2, tight: 12, eyes: [0, 19, 16, 7], move: (t) => ({ y: sin(t * 2), look: [((t * 0.7) % 1) * 2 - 1, -0.5] }) },
  search: { id: 3, eyes: [0, 31, 7.4, 7], move: (t) => ({ x: 24 * sin(t * 1.3), y: 3 * sin(t * 2.6), lean: 0.12 * cos(t * 1.3), look: [cos(t * 1.3), -0.5 + 0.4 * sin(t * 2.6)] }) },
  draw: { id: 4, tight: 14, eyes: [7, 22, 5.2, 5.2], move: (t) => ({ x: 5 * sin(t * 0.9), y: 1.2 * abs(sin(t * 9)), lean: 0.1 * sin(t * 0.9) + 0.07 * sin(t * 9), look: [0.6, 0.9] }) },
  layout: { id: 5, tight: 13, eyes: [-17, 26, 5.8, 5.6], move: (t) => ({ look: [0.9, 0.8 * sin(t * 2.2)] }) },
  paint: { id: 6, eyes: [0, 13, 7.6, 6.8], move: (t) => ({ lean: 0.1 * sin(t * 2.4), look: [0.3 * sin(t * 2.4), -0.9] }) },
  run: { id: 7, tight: 10, face: 4, eyes: [-2, 20, 10, 7.4], move: (t) => ({ y: 1.2 * abs(sin(t * 9)), look: [0, 0] }) },
  web: { id: 8, eyes: [0, 17, 8, 7], move: (t) => ({ y: 1.5 * sin(t * 1.5), lean: 0.05 * sin(t * 0.9), look: [cos(t * 1.9), 0.3 * sin(t * 1.9)] }) },
  team: { id: 9, eyes: [0, 5, 6.6, 5.8], move: () => ({ x: 6, look: [0, 0.3] }) },
  ask: { id: 10, eyes: [0, 41, 5.6, 5.2], move: () => ({ look: [0, 0] }) },
  done: { id: 11, face: 1, tight: 12, eyes: [9, 26, 5, 4.4], move: () => ({ look: [0, 0] }) },
};
/** How long it takes from one shape to the next, by way of a ball. */
export const FLOW = 0.55;
/** How long a step stays at least, so a quick one can be seen. */
export const LEAST = 0.95;

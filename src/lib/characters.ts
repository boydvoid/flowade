// How the characters of agents look, 16 by 16 (design/components/Face.html). The faces in lists and the head of the
// message box are both made from this, so a shape is only drawn here.
import { characterOf, type Character } from "@shared/characters";
import { useSettings } from "./settings";

/**
 * look: how much lower its eyes are. alone: how much larger it is with nothing on top. down and near: how much lower what is on
 * top sits, and how much narrower it is. eyes: how large its eyes are.
 */
type Body = { name: string; path: string; look: number; alone: number; down: number; near: number; eyes: number };
export const BODY_SHAPES: Record<Character["body"], Body> = {
  dome: { name: "Dome", path: "M8 4.2c3.7 0 6.3 2.5 6.3 5.9v1.8c0 1.7-1 2.6-2.6 2.6H4.3c-1.6 0-2.6-.9-2.6-2.6v-1.8c0-3.4 2.6-5.9 6.3-5.9z", look: 1.8, alone: 1.14, down: 0, near: 1, eyes: 1 },
  block: { name: "Block", path: "M4 4h8a2.4 2.4 0 0 1 2.4 2.4V12a2.4 2.4 0 0 1-2.4 2.4H4A2.4 2.4 0 0 1 1.6 12V6.4A2.4 2.4 0 0 1 4 4z", look: 1.7, alone: 1.12, down: 0, near: 1, eyes: 1 },
  ball: { name: "Ball", path: "M3.3 8.1a4.7 4.7 0 0 1 9.4 0a4.7 4.7 0 0 1 -9.4 0z", look: 0.6, alone: 1.25, down: -0.3, near: 0.94, eyes: 0.84 },
  sun: { name: "Sun", path: "M7.01 4.05A1.04 1.04 0 0 1 8.99 4.05A1.2 1.2 0 0 0 10.81 4.8A1.04 1.04 0 0 1 12.2 6.19A1.2 1.2 0 0 0 12.95 8.01A1.04 1.04 0 0 1 12.95 9.99A1.2 1.2 0 0 0 12.2 11.81A1.04 1.04 0 0 1 10.81 13.2A1.2 1.2 0 0 0 8.99 13.95A1.04 1.04 0 0 1 7.01 13.95A1.2 1.2 0 0 0 5.19 13.2A1.04 1.04 0 0 1 3.8 11.81A1.2 1.2 0 0 0 3.05 9.99A1.04 1.04 0 0 1 3.05 8.01A1.2 1.2 0 0 0 3.8 6.19A1.04 1.04 0 0 1 5.19 4.8A1.2 1.2 0 0 0 7.01 4.05z", look: 1.8, alone: 1.25, down: 0.2, near: 0.9, eyes: 0.82 },
  pear: { name: "Pear", path: "M8 4c2.4 0 3.9 1.5 4.4 3.3.4 1.4 2.2 2.3 2.2 4.2 0 2-1.5 3-3.5 3H4.900c-2 0-3.5-1-3.5-3 0-1.9 1.8-2.8 2.2-4.200C4.1 5.5 5.6 4 8 4z", look: 2.5, alone: 1.12, down: 0, near: 0.8, eyes: 0.92 },
  gem: { name: "Gem", path: "M6.77 4.02Q8 3 9.23 4.02L13.7 7.7Q15.4 9.1 13.7 10.5L9.23 14.18Q8 15.2 6.77 14.18L2.3 10.5Q.6 9.1 2.3 7.7z", look: 1.7, alone: 1.06, down: 0.4, near: 0.6, eyes: 0.88 },
  hex: { name: "Hex", path: "M3.7 5.15Q4.5 4 5.9 4L10.1 4Q11.5 4 12.3 5.15L14.3 8.05Q15.1 9.2 14.3 10.35L12.3 13.25Q11.5 14.4 10.1 14.4L5.9 14.4Q4.5 14.4 3.7 13.25L1.7 10.35Q.9 9.2 1.7 8.05z", look: 1.7, alone: 1.08, down: 0, near: 0.86, eyes: 1 },
  ghost: { name: "Ghost", path: "M8 4c3.6 0 6.2 2.4 6.2 5.8v3.2a1.55 1.55 0 0 1-3.1 0 1.55 1.55 0 0 1-3.1 0 1.55 1.55 0 0 1-3.1 0 1.55 1.55 0 0 1-3.1 0V9.8C1.8 6.4 4.4 4 8 4z", look: 1.3, alone: 1.14, down: 0, near: 1, eyes: 1 },
  clover: { name: "Clover", path: "M1.9 7.1a3.2 3.2 0 0 1 6.4 0a3.2 3.2 0 0 1 -6.4 0zM7.7 7.1a3.2 3.2 0 0 1 6.4 0a3.2 3.2 0 0 1 -6.4 0zM1.9 11.4a3.2 3.2 0 0 1 6.4 0a3.2 3.2 0 0 1 -6.4 0zM7.7 11.4a3.2 3.2 0 0 1 6.4 0a3.2 3.2 0 0 1 -6.4 0zM5 6h6v6.5H5z", look: 1.8, alone: 1.12, down: 0.5, near: 1, eyes: 0.95 },
  cup: { name: "Cup", path: "M3 4.2h10a1.4 1.4 0 0 1 1.4 1.4v2.5a6.4 6.4 0 0 1-12.8 0V5.6A1.4 1.4 0 0 1 3 4.2z", look: 0.7, alone: 1.12, down: 0.2, near: 1, eyes: 1 },
  saucer: { name: "Saucer", path: "M.8 10.3a7.2 4.1 0 0 1 14.4 0a7.2 4.1 0 0 1 -14.4 0z", look: 2.9, alone: 1.08, down: 2.2, near: 0.9, eyes: 0.95 },
  hill: { name: "Hill", path: "M6.56 4.76Q8 2.6 9.44 4.76L14.67 12.6Q16 14.6 13.6 14.6L2.4 14.6Q0 14.6 1.33 12.6z", look: 3.9, alone: 1.04, down: 0.4, near: 0.62, eyes: 0.84 },
};
export const TOP_SHAPES: Record<Character["top"], { name: string; path: string }> = {
  none: { name: "Nothing", path: "" },
  antenna: { name: "Antenna", path: "M7.3 6V2.7a1.35 1.35 0 1 1 1.4 0V6z" },
  feelers: { name: "Feelers", path: "M3.24 2.29Q3.2 2.2 3.29 2.16L4.31 1.64Q4.4 1.6 4.45 1.69L6.95 6.31Q7 6.4 6.91 6.44L5.69 6.96Q5.6 7 5.56 6.91zM2.35 1.7a1.25 1.25 0 0 1 2.5 0a1.25 1.25 0 0 1 -2.5 0zM10.44 6.91Q10.4 7 10.31 6.96L9.09 6.44Q9 6.4 9.05 6.31L11.55 1.69Q11.6 1.6 11.69 1.64L12.71 2.16Q12.8 2.2 12.76 2.29zM11.15 1.7a1.25 1.25 0 0 1 2.5 0a1.25 1.25 0 0 1 -2.5 0z" },
  cat: { name: "Cat ears", path: "M2.14 1.3Q2.1 .5 2.69 1.04L6.98 5Q7.2 5.2 6.95 5.37L2.75 8.23Q2.5 8.4 2.48 8.1zM13.52 8.1Q13.5 8.4 13.25 8.23L9.05 5.37Q8.8 5.2 9.02 5L13.31 1.04Q13.9 .5 13.86 1.3z" },
  bear: { name: "Bear ears", path: "M1.5 3.9a2.2 2.2 0 0 1 4.4 0a2.2 2.2 0 0 1 -4.4 0zM10.1 3.9a2.2 2.2 0 0 1 4.4 0a2.2 2.2 0 0 1 -4.4 0z" },
  bunny: { name: "Bunny ears", path: "M4.03 1.3Q4 .2 5.1 .2L5.3 .2Q6.4 .2 6.43 1.3L6.59 6.7Q6.6 7 6.31 7.06L4.49 7.44Q4.2 7.5 4.19 7.2zM11.81 7.2Q11.8 7.5 11.51 7.44L9.69 7.06Q9.4 7 9.41 6.7L9.57 1.3Q9.6 .2 10.7 .2L10.9 .2Q12 .2 11.97 1.3z" },
  horns: { name: "Horns", path: "M6.4 5.6C4.7 5 3.5 3.3 3.9.6 1.5 2.1 1.2 5.6 3.4 7.8zM9.6 5.6l3 2.2c2.2-2.2 1.9-5.7-.5-7.2.4 2.7-.8 4.4-2.5 5z" },
  sprout: { name: "Sprout", path: "M7.4 6V3.1C5.2 3.5 3.7 2.5 3.4.5c2.2-.3 4 .4 4.6 1.7C8.6.9 10.4.2 12.6.5c-.3 2-1.8 3-4 2.6V6z" },
  crown: { name: "Crown", path: "M3.7 6.4Q3.5 6.4 3.48 6.2L2.96 1.4Q2.9 .8 3.39 1.15L5.56 2.72Q5.8 2.9 5.99 2.66L7.63 .57Q8 .1 8.37 .57L10.01 2.66Q10.2 2.9 10.44 2.72L12.61 1.15Q13.1 .8 13.04 1.4L12.52 6.2Q12.5 6.4 12.3 6.4z" },
  flame: { name: "Flame", path: "M5.2 6C4.3 3.4 7.3 2.7 6.7 0c3 .9 5 3.2 4.1 6z" },
  halo: { name: "Halo", path: "M3.7 1.7a4.3 1.6 0 0 1 8.6 0a4.3 1.6 0 0 1 -8.6 0zM5.2 1.7a2.8 .55 0 0 0 5.6 0a2.8 .55 0 0 0 -5.6 0z" },
  hat: { name: "Hat", path: "M5 .6Q5 -.1 5.7 -.1L10.3 -.1Q11 -.1 11 .6L11 3.1Q11 3.3 11.2 3.3L12.7 3.3Q13.4 3.3 13.4 4L13.4 4.2Q13.4 4.9 12.7 4.9L3.3 4.9Q2.6 4.9 2.6 4.2L2.6 4Q2.6 3.3 3.3 3.3L4.8 3.3Q5 3.3 5 3.1z" },
};
/** The shadow of the one that floats. */
export const SHADE = "M5.6 14.1h4.8a.7.7 0 0 1 0 1.4H5.6a.7.7 0 0 1 0-1.4z";
/** Where the middle of the eyes is as they are drawn. */
const EYES = { x: 8, y: 7.4 };
/** Where every body stands. */
const GROUND = 14.5;

/** A part, larger or smaller and moved, as a transform has it: x * wide + over, y * high + down. */
export type Placed = { path: string; wide: number; high: number; over: number; down: number };
/** A character put together. `eyes` is where the middle of its eyes is, and how large they are. */
export type Drawn = { body: Placed; top: Placed; eyes: { x: number; y: number; size: number }; floats: boolean };

export function drawnOf({ body, top }: Character): Drawn {
  const { path, look, alone, down, near, eyes } = BODY_SHAPES[body];
  const large = top === "none" ? alone : 1;
  return {
    body: { path, wide: large, high: large, over: EYES.x * (1 - large), down: GROUND * (1 - large) },
    top: { path: TOP_SHAPES[top].path, wide: near, high: 1, over: EYES.x * (1 - near), down },
    eyes: { x: EYES.x, y: GROUND - (GROUND - EYES.y - look) * large, size: Math.min(1, eyes * large) },
    floats: body === "ball",
  };
}

export const transformOf = ({ wide, high, over, down }: Placed) => `matrix(${wide} 0 0 ${high} ${over} ${down})`;
export const eyesTransform = ({ x, y, size }: Drawn["eyes"]) => `translate(${x} ${y}) scale(${size}) translate(${-EYES.x} ${-EYES.y})`;

/** The character an agent has now, by its provider's id. None without an agent. */
export function useCharacter(agent: string | null | undefined): Character | null {
  const picked = useSettings((s) => s.settings.characters);
  return agent ? characterOf(agent, picked) : null;
}

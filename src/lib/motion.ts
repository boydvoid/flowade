// Shared motion settings. Everything that moves uses one of these, so the app moves
// as one thing: a spring for anything that changes size or place, a quick ease for
// anything that only appears or fades.
import type { Transition } from "motion/react";

/** Panels opening, closing, resizing and moving; the chat column; sliding highlights. */
export const spring: Transition = { type: "spring", stiffness: 460, damping: 40, mass: 0.9 };

/** A softer spring for small things that follow, like the overview marks. */
export const gentle: Transition = { type: "spring", stiffness: 300, damping: 34 };

/** Fades and small lifts: menus, sheets, content swapping in a panel. */
export const ease: Transition = { duration: 0.18, ease: [0.2, 0, 0, 1] };

/** A menu or popover appearing from its trigger. */
export const pop = {
  initial: { opacity: 0, scale: 0.97, y: -4 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.98, y: -2 },
  transition: ease,
};

/** `spring` for animations that aren't Motion's: how far it is, over `springTime` milliseconds. */
export const springTime = 360;
export const springEasing = (() => {
  const { stiffness, damping, mass } = spring as { stiffness: number; damping: number; mass: number };
  const speed = Math.sqrt(stiffness / mass);
  const ratio = damping / (2 * Math.sqrt(stiffness * mass));
  const swing = speed * Math.sqrt(1 - ratio * ratio);
  const at = (t: number) => 1 - Math.exp(-ratio * speed * t) * (Math.cos(swing * t) + ((ratio * speed) / swing) * Math.sin(swing * t));
  const steps = 18;
  const points = Array.from({ length: steps + 1 }, (_, i) => (i === steps ? 1 : at(((springTime / 1000) * i) / steps)));
  return `linear(${points.map((p) => p.toFixed(3)).join(", ")})`;
})();

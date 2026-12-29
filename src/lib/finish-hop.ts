// Finishing a thread (design/finishing/pages/Hop.html): its mark hops from the row in the
// sidebar to the Finished section, onto the count when that is closed and to its new row when
// it is open. The row is measured when the person finishes it, and the mark leaves once the
// thread is in the section, so nothing moves when finishing fails.
import { create } from "zustand";
import { springEasing, springTime } from "./motion";

/** Times are from the design, in milliseconds. */
const FLIGHT = 440;
const GAP = 100;
const FADE = 140;
const EASE = "cubic-bezier(0.2, 0, 0, 1)";

type Hop = {
  /** Copies of the row and its mark as they looked, put where they were. */
  row: HTMLElement;
  mark: HTMLElement;
  from: DOMRect;
};

/** The threads being finished, by id, from the click until the mark has landed. */
export const useHops = create<Record<string, Hop>>(() => ({}));

const rowOf = (within: ParentNode, id: string) => within.querySelector<HTMLElement>(`[data-row="thread:${id}"]`);
const markOf = (row: ParentNode) => row.querySelector<HTMLElement>("[data-mark]");

const endHop = (id: string, hop: Hop) => {
  hop.row.remove();
  hop.mark.remove();
  if (useHops.getState()[id] === hop) useHops.setState((all) => Object.fromEntries(Object.entries(all).filter(([key]) => key !== id)), true);
};

/** A copy that stays as it looks now, since it won't be hovered. */
function copyOf(el: HTMLElement): HTMLElement {
  const copy = el.cloneNode(true) as HTMLElement;
  const parts = [el, ...el.querySelectorAll<HTMLElement>("*")];
  [copy, ...copy.querySelectorAll<HTMLElement>("*")].forEach((part, i) => {
    const { display, backgroundColor } = getComputedStyle(parts[i]!);
    part.style.display = display;
    part.style.backgroundColor = backgroundColor;
    part.removeAttribute("data-row");
  });
  copy.setAttribute("aria-hidden", "true");
  copy.inert = true;
  const box = el.getBoundingClientRect();
  Object.assign(copy.style, {
    position: "fixed",
    left: `${box.x}px`,
    top: `${box.y}px`,
    margin: "0",
    zIndex: "40",
    pointerEvents: "none",
  });
  return copy;
}

/** Remembers where a thread is in the sidebar's list, right before it is finished. Nothing when it isn't in view there. */
export function startHop(id: string) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const row = rowOf(document, id);
  const mark = row && markOf(row);
  const list = row?.closest("[data-list]")?.getBoundingClientRect();
  if (!mark || !list) return;
  const box = row.getBoundingClientRect();
  if (box.bottom <= list.top || box.top >= list.bottom) return;
  const from = mark.getBoundingClientRect();
  // The mark is drawn smaller than it is, which would shorten its way too, so what moves is around it.
  const around = document.createElement("div");
  around.setAttribute("aria-hidden", "true");
  Object.assign(around.style, { position: "fixed", zIndex: "40", pointerEvents: "none" });
  around.style.left = `${from.x + from.width / 2 - mark.offsetWidth / 2}px`;
  around.style.top = `${from.y + from.height / 2 - mark.offsetHeight / 2}px`;
  around.append(document.createElement("div"));
  around.firstElementChild!.append(mark.cloneNode(true));
  const hop: Hop = { row: copyOf(row), mark: around, from };
  hop.row.style.width = `${box.width}px`;
  markOf(hop.row)!.style.visibility = "hidden";
  useHops.setState({ [id]: hop });
  // It may never get there, such as when finishing it fails.
  setTimeout(() => endHop(id, hop), 3000);
}

/** Making room for a thread, by its name, so the next one can look past it. */
const ROOM = "finish-room";
/** Where something is once the section has made room for the threads before. */
function settled(section: HTMLElement, el: HTMLElement): DOMRect {
  const growing = section.getAnimations({ subtree: true }).filter((a) => a.id === ROOM);
  const times = growing.map((a) => a.currentTime);
  for (const a of growing) a.currentTime = GAP + springTime;
  const box = el.getBoundingClientRect();
  growing.forEach((a, i) => (a.currentTime = times[i]!));
  return box;
}

/**
 * Flies the mark to the section, which already has the thread. Called before the section is
 * painted, so everything is measured where it ends up. Returns what stops it.
 */
export function fly(id: string, section: HTMLElement, first: boolean): () => void {
  const hop = useHops.getState()[id];
  if (!hop) return () => {};
  const row = rowOf(section, id);
  // The newest is on top, which may be scrolled away.
  if (row) row.parentElement!.scrollTop = 0;
  const mark = row && markOf(row);
  const count = section.querySelector<HTMLElement>("[data-count]")!;
  const to = settled(section, mark ?? count);
  const x = to.x + to.width / 2 - hop.from.x - hop.from.width / 2;
  const y = to.y + to.height / 2 - hop.from.y - hop.from.height / 2;

  // The section makes room, for itself when it wasn't there yet.
  const room = { id: ROOM, delay: GAP, duration: springTime, easing: springEasing, fill: "backwards" as const };
  if (first) section.animate([{ height: 0, paddingBlock: 0, overflow: "hidden" }, { height: `${section.offsetHeight}px`, overflow: "hidden" }], room);
  else if (row) row.animate([{ height: 0, overflow: "hidden" }, { height: `${row.offsetHeight}px`, overflow: "hidden" }], room);
  if (row && mark) {
    mark.animate([{ opacity: 0 }, { opacity: 0 }], { duration: FLIGHT });
    for (const part of row.children)
      if (part !== mark)
        part.animate([{ opacity: 0, translate: "-6px 0" }, {}], { delay: FLIGHT - 40, duration: 180, easing: EASE, fill: "backwards" });
  }

  document.body.append(hop.row, hop.mark);
  hop.row.animate([{}, { opacity: 0 }], { duration: FADE, easing: EASE, fill: "forwards" });
  // Sideways and down have their own pace, which together make the curve.
  const bulge = mark ? [{ translate: `${x / 2 + 22}px 0`, easing: "ease-in-out" }] : [];
  hop.mark.animate([{ translate: "0 0", easing: "ease-in-out" }, ...bulge, { translate: `${x}px 0` }], { duration: FLIGHT, fill: "forwards" });
  const down = hop.mark.firstElementChild!.animate([{ transform: "translateY(0)" }, { transform: `translateY(${y}px)` }], {
    duration: FLIGHT,
    easing: "cubic-bezier(0.45, -0.35, 0.75, 0.85)",
    fill: "forwards",
  });
  down.onfinish = () => {
    endHop(id, hop);
    // The count takes the mark's place, and gives a little.
    if (!mark) count.animate([{}, { color: "var(--color-ok)", scale: 1.35, offset: 0.3 }, {}], { duration: 300, easing: EASE });
  };
  return () => {
    down.onfinish = null;
    endHop(id, hop);
  };
}

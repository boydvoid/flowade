// The space a browser tab's page fills. The page is a Chromium view the desktop app lays
// over the window, so this follows where the space is and tells it. A view covers
// anything drawn there, so while a menu, sheet or toast overlaps the space, a picture of
// the page takes its place.
import { useEffect, useRef, useState } from "react";
import { invoke } from "@/lib/native";

/** How far apart the points are that are checked for something on top. */
const STEP = 36;
/** How long it goes on watching after something changes, as a menu can still be moving. In milliseconds. */
const SETTLED = 300;
/** How often it checks for something on top meanwhile. It is many points, and a chat changes with every word that comes in. */
const CHECK = 100;

function covered(space: HTMLElement, box: DOMRect): boolean {
  for (let y = box.top + 3; y < box.bottom; y += STEP)
    for (let x = box.left + 3; x < box.right; x += STEP) {
      const top = document.elementFromPoint(x, y);
      if (!top || !space.contains(top)) return true;
    }
  return false;
}

/** `hidden` keeps the page out of the way, as when an error is shown instead. */
export function PageFrame({ id, url, hidden, children }: { id: string; url: string; hidden: boolean; children?: React.ReactNode }) {
  const space = useRef<HTMLDivElement>(null);
  const [still, setStill] = useState<string | null>(null);
  // The address only matters the first time the page is shown; after that it goes by itself.
  const latest = useRef({ url, hidden });
  latest.current = { url, hidden };
  const wake = useRef(() => {});

  useEffect(() => {
    const el = space.current!;
    let gone = false;
    let changedAt = 0;
    let checkedAt = -CHECK;
    let under = false;
    let was = "";
    let frame = 0;
    /** What the desktop app was last told: a place, or null for hidden. */
    let told: string | null = null;
    let busy = false;
    let pictured = false;
    let want: { place: DOMRect | null; picture: boolean } = { place: null, picture: false };

    // One change at a time, always ending on the latest wish.
    const settle = async () => {
      if (busy) return;
      busy = true;
      try {
        for (;;) {
          const { place, picture } = want;
          const key = place && [place.x, place.y, place.width, place.height].map(Math.round).join();
          if (gone || key === told) return;
          if (place) {
            const { x, y, width, height } = place;
            await invoke("browser_show", { id, url: latest.current.url, rect: { x, y, width, height } });
            told = key;
            // The page is over the picture now.
            if (!gone) setStill(null);
          } else {
            if (picture) {
              // Something is over it from the start, and a page that was never shown has no picture.
              if (!told && !pictured) {
                const { x, y, width, height } = el.getBoundingClientRect();
                await invoke("browser_show", { id, url: latest.current.url, rect: { x, y, width, height } });
              }
              const image = await invoke<string | null>("browser_still", { id }).catch(() => null);
              if (image && !gone) {
                pictured = true;
                setStill(image);
                await new Promise((drawn) => requestAnimationFrame(() => requestAnimationFrame(drawn)));
              }
            }
            await invoke("browser_hide", { id });
            told = null;
          }
        }
      } finally {
        busy = false;
        if (gone) void invoke("browser_hide", { id });
      }
    };

    const look = () => {
      const now = performance.now();
      const box = el.getBoundingClientRect();
      const hide = latest.current.hidden || box.width < 2 || box.height < 2;
      const is = `${hide} ${box.x} ${box.y} ${box.width} ${box.height}`;
      if (is !== was) changedAt = now;
      if (is !== was || now - checkedAt >= CHECK) {
        under = !hide && covered(el, box);
        checkedAt = now;
      }
      was = is;
      want = { place: hide || under ? null : box, picture: under };
      void settle();
      frame = now - changedAt < SETTLED ? requestAnimationFrame(look) : 0;
    };
    wake.current = () => {
      changedAt = performance.now();
      frame ||= requestAnimationFrame(look);
    };
    // A click can open a menu over it, which shouldn't wait for the next check.
    const onPress = () => {
      checkedAt = -CHECK;
      wake.current();
    };

    // Anything that could move the space or cover it.
    const resize = new ResizeObserver(() => wake.current());
    resize.observe(el);
    const mutation = new MutationObserver(() => wake.current());
    mutation.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "style", "data-state"] });
    const onResize = () => wake.current();
    window.addEventListener("resize", onResize);
    for (const type of ["pointerdown", "click", "contextmenu"]) window.addEventListener(type, onPress, true);
    wake.current();
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      mutation.disconnect();
      window.removeEventListener("resize", onResize);
      for (const type of ["pointerdown", "click", "contextmenu"]) window.removeEventListener(type, onPress, true);
      if (!busy) void invoke("browser_hide", { id });
    };
  }, [id]);

  useEffect(() => wake.current(), [hidden]);

  return (
    <div ref={space} className="relative mx-1.5 mb-1.5 min-h-0 flex-1 overflow-hidden rounded-[6px] bg-sunken">
      {still && !hidden && <img src={still} alt="" draggable={false} className="pointer-events-none absolute inset-0 size-full" />}
      {children}
    </div>
  );
}

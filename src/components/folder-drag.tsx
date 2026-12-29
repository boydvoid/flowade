// Dragging a note, design or folder in the sidebar into a folder. It follows the pointer rather
// than using HTML drag and drop, which the window's own file drop can take over.
import { createPortal } from "react-dom";
import { File, FileText, Folder, Frame, type LucideIcon } from "lucide-react";
import { create } from "zustand";

type Dragged = { kind: "note" | "design" | "folder" | "file"; id: string; label: string; icon?: LucideIcon; /** How many are dragged at once. */ count?: number };

/** Marks a place to drop: a folder's id, or "" for the top of the project. */
export const DROP_ATTR = "data-folder-drop";

export const useFolderDrag = create<{ item: Dragged | null; x: number; y: number; over: string | null }>(() => ({
  item: null,
  x: 0,
  y: 0,
  over: null,
}));

/** How near the edge of its list something is held for the list to go on by itself. */
const EDGE = 24;

/** Pixels the pointer moves before a press becomes a drag. */
const START = 5;

/** Starts following a press on a row. `accepts` says whether a folder can take the item. */
export function pressToDrag(
  event: React.PointerEvent,
  item: Dragged,
  accepts: (folderId: string | null) => boolean,
  drop: (folderId: string | null) => void,
) {
  if (event.button !== 0 || (event.target as HTMLElement).closest("button, input")) return;
  const from = { x: event.clientX, y: event.clientY };
  const list = (event.target as HTMLElement).closest("[data-list]");
  let pull = 0;
  const look = (x: number, y: number) => {
    const target = document.elementFromPoint(x, y)?.closest(`[${DROP_ATTR}]`)?.getAttribute(DROP_ATTR) ?? null;
    useFolderDrag.setState({ item, x, y, over: target !== null && accepts(target || null) ? target : null });
  };
  const move = (e: PointerEvent) => {
    if (!useFolderDrag.getState().item && Math.hypot(e.clientX - from.x, e.clientY - from.y) < START) return;
    e.preventDefault();
    const { clientX: x, clientY: y } = e;
    look(x, y);
    clearInterval(pull);
    const box = list?.getBoundingClientRect();
    const by = !box ? 0 : y > box.bottom - EDGE ? 7 : y < box.top + EDGE ? -7 : 0;
    if (by) pull = window.setInterval(() => (list!.scrollBy(0, by), look(x, y)), 16);
  };
  const end = () => {
    clearInterval(pull);
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", end);
    window.removeEventListener("keydown", key, true);
    useFolderDrag.setState({ item: null, over: null });
  };
  const up = () => {
    const { item: dragged, over } = useFolderDrag.getState();
    end();
    if (!dragged) return;
    // The click that follows a drag isn't a click on the row.
    const swallow = (e: MouseEvent) => (e.stopPropagation(), e.preventDefault());
    window.addEventListener("click", swallow, { capture: true, once: true });
    setTimeout(() => window.removeEventListener("click", swallow, true));
    if (over !== null) drop(over || null);
  };
  const key = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || !useFolderDrag.getState().item) return;
    e.stopPropagation();
    end();
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", end);
  window.addEventListener("keydown", key, true);
}

/** What's being dragged, beside the pointer. */
export function DragLabel() {
  const { item, x, y } = useFolderDrag();
  if (!item) return null;
  const Icon = item.icon ?? { note: FileText, design: Frame, folder: Folder, file: File }[item.kind];
  return createPortal(
    <div
      style={{ transform: `translate(${x + 10}px, ${y + 8}px)` }}
      className="pointer-events-none fixed top-0 left-0 z-50 flex h-7 max-w-[220px] items-center gap-2 rounded-control border border-line bg-lifted px-2 text-[12.5px] text-ink shadow-sheet"
    >
      <Icon size={14} strokeWidth={1.75} className="shrink-0 text-ink-3" />
      <span className="truncate">{item.label}</span>
      {item.count !== undefined && item.count > 1 && (
        <span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-accent px-1 text-[11px] font-semibold text-on-accent tabular-nums">{item.count}</span>
      )}
    </div>,
    document.body,
  );
}

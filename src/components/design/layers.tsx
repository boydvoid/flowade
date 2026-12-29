// The elements of a page as a tree. Choosing one here is the same as clicking it on the canvas.
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, Component } from "lucide-react";
import { HOLDS } from "@/lib/design-edit";
import { layerRows, pathsAbove, type Folds, type Layer, type LayerRow } from "@/lib/layers";

/** How high a row is. */
const ROW = 26;

export function Layers({
  layers,
  own,
  chosen,
  current,
  onPick,
  onHover,
  file,
  onMove,
}: {
  layers: Layer[];
  /** The component whose page this is. */
  own: string | null;
  /** The paths of everything selected. */
  chosen: string[];
  /** The one selected last. */
  current: string | null;
  onPick: (path: string, add: boolean) => void;
  onHover: (path: string | null) => void;
  /** The page's own file. Only what is written there can be moved. */
  file: string;
  onMove: (from: Layer, to: Layer, where: "before" | "after" | "inside") => void;
}) {
  const id = useId();
  const [folds, setFolds] = useState<Folds>({});
  const rows = useMemo(() => layerRows(layers, folds, own), [layers, folds, own]);
  const list = useRef<HTMLDivElement>(null);
  // Only the rows in sight are drawn, as a page can have thousands.
  const [seen, setSeen] = useState({ top: 0, height: 600 });
  useLayoutEffect(() => {
    const el = list.current!;
    const look = () => setSeen({ top: el.scrollTop, height: el.clientHeight });
    look();
    const watcher = new ResizeObserver(look);
    watcher.observe(el);
    return () => watcher.disconnect();
  }, []);
  const first = Math.max(0, Math.floor(seen.top / ROW) - 6);
  const last = Math.ceil((seen.top + seen.height) / ROW) + 6;

  // One picked on the canvas is brought into view, out of whatever is closed around it.
  useEffect(() => {
    if (current) setFolds((now) => ({ ...now, ...Object.fromEntries(pathsAbove(current).map((path) => [path, true])) }));
  }, [current]);
  const at = useMemo(() => rows.findIndex((r) => r.path === current), [rows, current]);
  useLayoutEffect(() => {
    const el = list.current!;
    if (at < 0) return;
    if (at * ROW < el.scrollTop) el.scrollTop = at * ROW;
    else if ((at + 1) * ROW > el.scrollTop + el.clientHeight) el.scrollTop = (at + 1) * ROW - el.clientHeight + 8;
  }, [current, at < 0]); // eslint-disable-line react-hooks/exhaustive-deps

  const fold = (row: LayerRow, open: boolean) => setFolds((now) => ({ ...now, [row.path]: open }));
  // ── Moving ──
  const [dragged, setDragged] = useState<Layer | null>(null);
  const [drop, setDrop] = useState<{ path: string; where: "before" | "after" | "inside" } | null>(null);
  const dropAt = (event: React.DragEvent, row: LayerRow) => {
    if (!dragged || row.at?.file !== file || row.path === dragged.path || row.path.startsWith(`${dragged.path}/`)) return null;
    const box = event.currentTarget.getBoundingClientRect();
    const part = (event.clientY - box.y) / box.height;
    const holds = !row.component && HOLDS.test(row.tag);
    // Under an open one is where its first element is, so that is inside or nowhere.
    if (holds && (row.open ? part > 0.3 : part > 0.3 && part < 0.7)) return "inside" as const;
    return part < 0.5 ? ("before" as const) : ("after" as const);
  };

  /** The arrow keys go from the one selected last. */
  const onKey = (event: React.KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const row = rows[at];
    const go = (to: LayerRow | undefined) => to && onPick(to.path, false);
    if (event.key === "ArrowDown") go(rows[at + 1]);
    else if (event.key === "ArrowUp") go(rows[Math.max(0, at - 1)]);
    else if (event.key === "ArrowRight") {
      if (row?.parent && !row.open) fold(row, true);
      else if (row?.parent) go(rows[at + 1]);
    } else if (event.key === "ArrowLeft") {
      if (row?.open) fold(row, false);
      else if (row) go(rows.slice(0, at).findLast((r) => r.depth < row.depth));
    } else return;
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <section className="flex h-[55%] shrink-0 flex-col border-t border-line">
      <h2 className="m-0 shrink-0 px-4 pt-3 pb-1.5 text-[12.5px] font-semibold text-ink">Layers</h2>
      <div
        ref={list}
        role="tree"
        aria-label="Layers"
        aria-multiselectable
        tabIndex={0}
        aria-activedescendant={at < 0 ? undefined : `${id}-${at}`}
        onKeyDown={onKey}
        onScroll={(event) => setSeen({ top: event.currentTarget.scrollTop, height: event.currentTarget.clientHeight })}
        onPointerLeave={() => onHover(null)}
        className="group min-h-0 flex-1 overflow-y-auto px-2 outline-none"
      >
        <div className="relative mb-2" style={{ height: rows.length * ROW }}>
        {rows.slice(first, last).map((row, n) => {
          const i = first + n;
          const selected = chosen.includes(row.path);
          return (
            <div
              key={row.path}
              role="treeitem"
              id={`${id}-${i}`}
              aria-posinset={i + 1}
              aria-setsize={rows.length}
              aria-level={row.depth + 1}
              aria-selected={selected}
              aria-expanded={row.parent ? row.open : undefined}
              title={row.hidden ? "Not shown right now" : undefined}
              onClick={(event) => onPick(row.path, event.shiftKey)}
              onPointerEnter={() => onHover(row.path)}
              draggable={row.at?.file === file}
              onDragStart={(event) => {
                event.dataTransfer.effectAllowed = "move";
                event.dataTransfer.setData("text/plain", row.component ?? row.tag);
                setDragged(row);
              }}
              onDragOver={(event) => {
                const where = dropAt(event, row);
                if (where) event.preventDefault();
                if (where !== drop?.where || row.path !== drop?.path) setDrop(where && { path: row.path, where });
              }}
              onDrop={(event) => {
                const where = dropAt(event, row);
                event.preventDefault();
                if (where) onMove(dragged!, row, where);
                setDragged(null);
                setDrop(null);
              }}
              onDragEnd={() => {
                setDragged(null);
                setDrop(null);
              }}
              className={`absolute inset-x-0 flex h-[26px] items-center gap-1 rounded-control pr-2 text-[12px] ${row.path === current ? "group-focus-visible:ring-1 group-focus-visible:ring-accent" : ""} ${selected ? "bg-fill-strong text-ink" : "text-ink-2 hover:bg-fill"} ${row.hidden ? "opacity-50" : ""} ${drop?.path !== row.path ? "" : drop.where === "inside" ? "ring-1 ring-accent" : drop.where === "before" ? "shadow-[0_-2px_0_var(--accent)]" : "shadow-[0_2px_0_var(--accent)]"}`}
              // Deep ones stop moving to the right, so their names stay readable.
              style={{ top: i * ROW, paddingLeft: 2 + Math.min(row.depth, 9) * 12 }}
            >
              <span
                aria-hidden
                onClick={(event) => {
                  if (!row.parent) return;
                  event.stopPropagation();
                  fold(row, !row.open);
                }}
                className="flex size-4 shrink-0 items-center justify-center rounded-xs text-ink-3 hover:text-ink"
              >
                {row.parent && <ChevronRight size={12} strokeWidth={1.75} className={row.open ? "rotate-90" : ""} />}
              </span>
              {row.component ? (
                <span className="flex min-w-0 items-center gap-1.5 font-medium text-accent">
                  <Component size={12} strokeWidth={1.75} className="shrink-0" />
                  <span className="truncate">{row.component}</span>
                </span>
              ) : (
                <span className="max-w-full min-w-0 truncate font-mono text-[11.5px]">{[row.tag, ...row.classes].join(".")}</span>
              )}
              {row.text && <span className="min-w-[24px] flex-1 truncate pl-1 text-ink-3">{row.text}</span>}
            </div>
          );
        })}
        </div>
      </div>
    </section>
  );
}

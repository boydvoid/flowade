// The designs, their pages and the components of a project, beside the one that is open, with a
// search over them. A small model looks for what is meant too (design/components/DesignFinder.html).
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ChevronRight, Component, Folder, FolderOpen, Frame, LayoutGrid, Palette, Plus, Search } from "lucide-react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { ItemMenu, MoreButton, type MenuEntry } from "@/components/item-menu";
import { stylesMenu, useCanvasMenu, useFrameMenu } from "@/components/menus";
import { newDesign } from "@/components/overlays";
import { Marked } from "@/components/panels/search-parts";
import { Spinner } from "@/components/ui";
import { designRows, frameKey, linesOver, type DesignRow } from "@/lib/design-rows";
import { designIcon, framePlace, useCanvases, useDesignFolders, useSelections } from "@/lib/designs";
import { usePanels, type PanelContent } from "@/lib/panels";
import { afterMeaning, BEFORE_MEANING, designHitKey, useMeaning, useSearch, type DesignHit } from "@/lib/search";

/** The lines the person opened or closed. The others are as they normally are. */
const useLines = create<{ open: Record<string, boolean>; set: (keys: string[], open: boolean) => void }>()(
  persist((set) => ({ open: {}, set: (keys, open) => set((s) => ({ open: { ...s.open, ...Object.fromEntries(keys.map((key) => [key, open])) } })) }), {
    name: "flowade.designLines",
  }),
);

const ICON = { size: 14, strokeWidth: 1.75, className: "shrink-0 text-ink-3" } as const;

function openPlace(canvasId: string, component: boolean, frameId: string | null) {
  const place = frameId ? framePlace(canvasId, component, frameId) : null;
  place?.select();
  usePanels.getState().open(place?.content ?? { kind: "canvas", id: canvasId });
}

export function DesignFinder({ projectId, content }: { projectId: string; content: PanelContent }) {
  const canvases = useCanvases(true).data;
  const folders = useDesignFolders(true).data;
  const [query, setQuery] = useState("");
  const nav = useRef<HTMLElement>(null);
  const field = useRef<HTMLInputElement>(null);

  // What is open: a component by itself, or the page that is selected on its canvas.
  const canvasId = content.kind === "canvas" ? content.id : null;
  const picked = useSelections((s) => (canvasId ? s.byCanvas[canvasId]?.frameId : null));
  const frameId = (content.kind === "canvas" && content.component) || picked || null;
  const loaded = Boolean(canvases && folders);
  useEffect(() => {
    if (canvasId && loaded) useLines.getState().set(linesOver(canvases!, folders!, canvasId, frameId), true);
    // Only when something else is opened, so a line that is closed after that stays closed.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [canvasId, frameId, loaded]);
  useEffect(() => {
    // The lines over it have to be drawn first.
    const wait = requestAnimationFrame(() => nav.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "nearest" }));
    return () => cancelAnimationFrame(wait);
  }, [canvasId, frameId, loaded, query]);

  if (!canvases?.some((c) => c.projectId === projectId)) return null;

  /** The arrow keys go from the search through the lines, and back. */
  const onKey = (event: KeyboardEvent) => {
    const lines = [...nav.current!.querySelectorAll<HTMLElement>("[data-line]")];
    const at = lines.indexOf(document.activeElement as HTMLElement);
    const inField = document.activeElement === field.current;
    if (event.key === "ArrowDown" && (inField || at >= 0)) lines[at + 1]?.focus();
    else if (event.key === "ArrowUp" && at >= 0) (lines[at - 1] ?? field.current)?.focus();
    else if (event.key === "Enter" && inField && query.trim()) lines[0]?.click();
    else if (event.key === "Escape" && (inField || at >= 0) && query) {
      setQuery("");
      field.current?.blur();
    } else if ((event.key === "ArrowRight" || event.key === "ArrowLeft") && at >= 0 && lines[at]!.ariaExpanded === String(event.key === "ArrowLeft")) lines[at]!.querySelector<HTMLElement>("[data-twist]")?.click();
    else return;
    event.preventDefault();
  };
  return (
    <nav ref={nav} className="tree designs" aria-label="Designs" onKeyDown={onKey}>
      <div className="flex h-11 shrink-0 items-center gap-0.5 pr-1 pl-2.5">
        <label className="flex h-7 min-w-0 flex-1 items-center gap-2 rounded-control bg-fill px-2 text-ink-3 focus-within:ring-2 focus-within:ring-accent/40">
          <Search size={13} strokeWidth={1.75} className="shrink-0" />
          <input
            ref={field}
            value={query}
            placeholder="Find a design"
            aria-label="Find a design, page or component"
            onChange={(event) => setQuery(event.target.value)}
            className="h-full min-w-0 flex-1 bg-transparent text-[12.5px] text-ink outline-none placeholder:text-ink-3"
          />
        </label>
        <button type="button" title="New design" aria-label="New design" onClick={() => newDesign(projectId)} className="flex size-7 shrink-0 items-center justify-center rounded-control text-ink-3 outline-none hover:bg-fill hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/40">
          <Plus size={14} strokeWidth={1.75} />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-2 [scrollbar-width:none]">
        <div className="pb-[max(8px,var(--over-box,0px))]">
          {query.trim() ? <Found query={query} projectId={projectId} at={canvasId && `design:${canvasId}:${frameId ?? ""}`} /> : <Lines projectId={projectId} content={content} at={canvasId && (frameId ? frameKey(canvasId, frameId) : null)} />}
        </div>
      </div>
    </nav>
  );
}

/** Everything there is, in its folders. `at` is the page or component that is open. */
function Lines({ projectId, content, at }: { projectId: string; content: PanelContent; at: string | null }) {
  const canvases = useCanvases().data;
  const folders = useDesignFolders().data;
  const { open, set } = useLines();
  const canvasMenu = useCanvasMenu();
  const frameMenu = useFrameMenu();
  const go = usePanels((s) => s.open);
  const rows = useMemo(() => designRows(canvases ?? [], folders ?? [], projectId, (key, normally) => open[key] ?? normally), [canvases, folders, projectId, open]);

  const line = (row: DesignRow) => {
    const { key, name, depth } = row;
    const turn = "open" in row ? () => set([key], !row.open) : undefined;
    const props = { name, depth, turn, open: "open" in row ? row.open : undefined };
    switch (row.kind) {
      case "part":
        return (
          <button key={key} type="button" data-line aria-expanded={row.open} onClick={turn} className="group/part mt-2 flex h-7 w-full items-center gap-1.5 rounded-control px-2 text-left text-[11.5px] font-semibold text-ink-2 outline-none first:mt-0 focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-inset">
            <span className="truncate">{name}</span>
            <span className="font-normal text-ink-3 tabular-nums">{row.count}</span>
            <span data-twist className={`text-ink-3 transition-transform duration-150 ${row.open ? "rotate-90 opacity-0 group-hover/part:opacity-100" : ""}`}>
              <ChevronRight size={11} strokeWidth={2} />
            </span>
          </button>
        );
      case "folder":
        return <Line key={key} {...props} icon={row.open ? <FolderOpen {...ICON} /> : <Folder {...ICON} />} note={String(row.count)} onPick={turn!} />;
      case "all": {
        const on = row.canvas ? content.kind === "canvas" && content.id === row.canvas.id && !content.component : content.kind === "design";
        const to: PanelContent = row.canvas ? { kind: "canvas", id: row.canvas.id } : { kind: "design" };
        return <Line key={key} {...props} icon={<LayoutGrid {...ICON} />} current={on} entries={row.canvas ? () => canvasMenu(row.canvas!) : undefined} onPick={() => go(to)} />;
      }
      case "styles":
        return <Line key={key} {...props} icon={<Palette {...ICON} />} current={content.kind === "styles" && content.root === row.canvas.root} entries={() => stylesMenu(row.canvas.root)} onPick={() => go({ kind: "styles", root: row.canvas.root })} />;
      case "design": {
        const Icon = designIcon(row.canvas);
        return (
          <Line
            key={key}
            {...props}
            icon={<Icon {...ICON} />}
            current={content.kind === "canvas" && content.id === row.canvas.id && (!at || !row.open)}
            entries={() => canvasMenu(row.canvas)}
            onPick={() => {
              set([key], true);
              go({ kind: "canvas", id: row.canvas.id });
            }}
          />
        );
      }
      case "frame": {
        const component = row.canvas.kind === "components";
        const Icon = component ? Component : Frame;
        return <Line key={key} {...props} icon={<Icon {...ICON} />} current={at === key} entries={() => frameMenu(row.canvas, row.frame)} onPick={() => openPlace(row.canvas.id, component, row.frame.id)} />;
      }
    }
  };
  return <>{rows.map(line)}</>;
}

function Line({ name, depth, icon, note, open, current = false, entries, turn, onPick }: {
  name: string;
  depth: number;
  icon: ReactNode;
  note?: string;
  /** For what folds. */
  open?: boolean;
  current?: boolean;
  entries?: () => MenuEntry[];
  turn?: () => void;
  onPick: () => void;
}) {
  const row = (
    <div
      role="button"
      tabIndex={0}
      data-line
      aria-expanded={open}
      aria-current={current || undefined}
      title={name}
      onClick={onPick}
      onKeyDown={(event) => event.target === event.currentTarget && (event.key === "Enter" || event.key === " ") && (event.preventDefault(), onPick())}
      style={{ paddingLeft: 4 + depth * 14 }}
      className={`group/row flex h-[27px] w-full scroll-my-10 cursor-default items-center gap-1.5 rounded-control pr-2 text-[12.5px] outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-inset ${
        current ? "bg-fill-strong text-ink" : "text-ink-2 hover:bg-fill data-[state=open]:bg-fill"
      }`}
    >
      <span data-twist={turn ? "" : undefined} onClick={turn && ((event) => (event.stopPropagation(), turn()))} className="flex h-full w-3 shrink-0 items-center justify-center text-ink-3">
        {turn && <ChevronRight size={12} strokeWidth={2} className={`transition-transform duration-150 ${open ? "rotate-90" : ""}`} />}
      </span>
      {icon}
      <span className="min-w-0 flex-1 truncate">{name}</span>
      {note && <span className="shrink-0 text-[11px] text-ink-3 tabular-nums">{note}</span>}
      {entries && <MoreButton entries={entries} className="hidden group-hover/row:flex data-[state=open]:flex" />}
    </div>
  );
  return entries ? <ItemMenu entries={entries}>{row}</ItemMenu> : row;
}

/** What has the words, and then what a model finds they mean. */
function Found({ query, projectId, at }: { query: string; projectId: string; at: string | null }) {
  const search = useSearch(query, projectId, "design", {});
  const plain = useMemo(() => (search.data?.hits ?? []).filter((hit): hit is DesignHit => hit.kind === "design"), [search.data]);
  const meaning = useMeaning(query, projectId, search.data && !search.isPlaceholderData ? plain : undefined, "list");
  const hit = (one: DesignHit) => <Hit key={designHitKey(one)} hit={one} current={designHitKey(one) === at} />;
  /** The search that all of it is shown for. */
  const [all, setAll] = useState("");
  const rest = afterMeaning(plain, meaning.hits);
  const none = search.data && !search.isFetching && !plain.length && !meaning.hits.length;
  return (
    <>
      {plain.slice(0, BEFORE_MEANING).map(hit)}
      {all === query && rest.map(hit)}
      {all !== query && rest.length > 0 && (
        <button type="button" data-line onClick={() => setAll(query)} className="flex h-7 w-full items-center rounded-control pl-[30px] text-left text-[12px] text-ink-2 outline-none hover:bg-fill focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-inset">
          {rest.length} more
        </button>
      )}
      {none && (
        <p role="status" className="m-0 px-2 py-1.5 text-[12.5px] text-ink-3">
          Nothing has those words.
        </p>
      )}
      {(meaning.looking || meaning.hits.length > 0) && (
        <p role="status" className="m-0 mt-1.5 flex h-7 items-center gap-2 px-2 text-[11.5px] font-semibold text-ink-3">
          {meaning.looking && <Spinner />}
          {meaning.looking ? "Looking by meaning" : "By meaning"}
        </p>
      )}
      {meaning.hits.map(hit)}
    </>
  );
}

function Hit({ hit, current }: { hit: DesignHit; current: boolean }) {
  const Icon = hit.of === "component" ? Component : hit.of === "page" ? Frame : designIcon({ kind: "pages", animated: false });
  return (
    <button
      type="button"
      data-line
      aria-current={current || undefined}
      onClick={() => openPlace(hit.canvasId, hit.of === "component", hit.frameId)}
      className={`flex w-full items-start gap-2 rounded-control px-2 py-[5px] text-left text-[12.5px] outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-inset ${current ? "bg-fill-strong" : "hover:bg-fill"}`}
    >
      <Icon {...ICON} className="mt-0.5 shrink-0 text-ink-3" />
      <span className="grid min-w-0 flex-1">
        <span className="truncate text-ink">
          <Marked text={hit.name} />
        </span>
        <span className="truncate text-[11.5px] text-ink-3">{hit.snippet ? <Marked text={hit.snippet} /> : hit.of === "page" ? hit.design : hit.of === "component" ? "Component" : "Design"}</span>
      </span>
    </button>
  );
}

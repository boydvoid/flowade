// The design list (design/components/DesignTree.html): the styles, the designs with their pages, and the
// components. Things go in folders by dragging, or picked with ⌘ or ⇧ and grouped with ⌘G. Folders only
// change this list. No file moves.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ChevronRight, Component, Folder as FolderIcon, FolderInput, FolderOpen, FolderPlus, Frame, History, LayoutGrid, ListFilter, Palette, Rows3, X, type LucideIcon } from "lucide-react";
import { AgentIcon } from "@/components/agent-icon";
import type { Canvas, DesignFolder } from "@shared/protocol";
import { DROP_ATTR, pressToDrag, useFolderDrag } from "@/components/folder-drag";
import { ItemMenu, MoreButton, type MenuEntry } from "@/components/item-menu";
import { destinations, stylesMenu, useCanvasFolderMenu, useCanvasMenu, useDesignFolderMenu, useFrameMenu, useNewDesignFolder, useRenaming } from "@/components/menus";
import { toast } from "@/components/overlays";
import { openFromList, RenameField } from "@/components/sidebar-list";
import { Button, Spinner } from "@/components/ui";
import { byAge, byUse, DESIGNS, designThing, fits, frameThings, inFolders, pick, useGrouping, type By, type Folder, type Grouped, type Scope, type Thing } from "@/lib/design-tree";
import { StatusMark } from "@/components/agents/parts";
import { toneOf } from "@/components/blob";
import { useOnDesigns, type OnDesign } from "@/lib/design-work";
import { designIcon, framePlace, useArrange, useCanvases, useDesignFolderActions, useDesignFolders, useSelections, useSortCanvas } from "@/lib/designs";
import { useClosedFolders } from "@/lib/folders";
import { useInSight, usePanels, useProjectId, type PanelContent } from "@/lib/panels";
import { ago, useProjects } from "@/lib/threads";

const INDENT = 14;
/** From how many loose components the list offers to have them sorted. */
const MANY = 20;
/** How long something is held over a closed folder before it opens. */
const SPRING = 700;

/** Folders of designs start open. Everything else starts closed, so what is kept there is that it was opened. */
const openedKey = (id: string) => `opened:${id}`;
const inCanvas = (canvasId: string, folderId: string) => openedKey(`${canvasId}/${folderId}`);


type RowInfo = {
  key: string;
  depth: number;
  name: string;
  icon: LucideIcon | null;
  /** Only for what opens. */
  open?: boolean;
  toggle?: () => void;
  note?: string;
  /** The note says where it was found, so it stays while the pointer is over it. */
  where?: boolean;
  thing?: Thing;
  content?: PanelContent;
  /** Where something dropped on it goes. */
  drop?: string;
  /** Opens by itself while something is held over it. */
  springs?: boolean;
  renameKey?: string;
  menu?: () => MenuEntry[];
  press?: (event: React.PointerEvent) => void;
};

const WAYS: { by: By; label: string; icon: LucideIcon }[] = [
  { by: "folders", label: "Folders", icon: FolderIcon },
  { by: "used", label: "Where they are used", icon: Frame },
  { by: "changed", label: "Last changed", icon: History },
  { by: "none", label: "Nothing, A to Z", icon: Rows3 },
];

const failed = (failure: unknown) => toast(failure instanceof Error ? failure.message : String(failure));

export function DesignTree({ query, panel, onList }: { query: string; panel: boolean; onList: (items: PanelContent[], count?: number) => void }) {
  const canvases = useCanvases();
  const designFolders = useDesignFolders();
  const projectId = useProjectId();
  const project = useProjects().data?.find((p) => p.id === projectId);
  const closed = useClosedFolders((s) => s.closed);
  const setClosed = useClosedFolders((s) => s.setOpen);
  const grouping = useGrouping();
  const selections = useSelections((s) => s.byCanvas);
  const bench = usePanels((s) => s.bench);
  const actions = useTreeActions();
  const canvasMenu = useCanvasMenu();
  const frameMenu = useFrameMenu();
  const designFolderMenu = useDesignFolderMenu();
  const canvasFolderMenu = useCanvasFolderMenu();
  const newDesignFolder = useNewDesignFolder();
  const sort = useSortCanvas();
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const from = useRef<string | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const agents = useOnDesigns(projectId);
  useTick();

  const mine = useMemo(() => (canvases.data ?? []).filter((c) => c.projectId === projectId), [canvases.data, projectId]);
  const designs = useMemo(() => mine.filter((c) => c.kind === "pages"), [mine]);
  // One per project folder with designs. The folder's name only matters when there are several.
  const shared = useMemo(() => mine.filter((c) => c.kind === "components"), [mine]);
  const folders = useMemo(() => (designFolders.data ?? []).filter((f) => f.projectId === projectId), [designFolders.data, projectId]);
  const named = (label: string, canvas: Canvas) => (shared.length > 1 ? `${label} · ${canvas.root.split("/").pop()}` : label);
  const foldersOf = (scope: Scope): Folder[] => (scope === DESIGNS ? folders : (mine.find((c) => c.id === scope)?.folders ?? []));
  const isOpened = (key: string) => closed.includes(key);
  const openUp = (key: string, open: boolean) => setClosed(key, !open);
  /** Other projects are in the same list, and nothing goes from one to another. */
  const dropKey = (scope: Scope, folderId: string | null) => `${projectId}|${scope}|${folderId ?? ""}`;
  const partKey = (id: string) => (id === DESIGNS ? `part:${DESIGNS}:${projectId}` : `part:${id}`);

  useEffect(() => {
    setPicked(new Set());
    from.current = null;
  }, [projectId]);

  // What is open is brought out of the folders that are closed around it.
  const current = usePanels((s) => {
    const front = s.bench ? s.panes.find((p) => p.id === "design")?.active : s.focused;
    const content = s.panels.find((p) => p.key === front)?.content;
    return content?.kind === "canvas" ? `${content.id}|${content.component ?? ""}` : null;
  });
  const loaded = canvases.isSuccess && designFolders.isSuccess;
  useEffect(() => {
    if (!current || !loaded) return;
    const [id, component] = current.split("|") as [string, string];
    const canvas = mine.find((c) => c.id === id);
    if (!canvas) return;
    const above = (list: Folder[], at: string | null | undefined) => {
      const out: string[] = [];
      for (let f = list.find((f) => f.id === at); f && !out.includes(f.id); f = list.find((other) => other.id === f!.parentId)) out.push(f.id);
      return out;
    };
    const { closed, setOpen } = useClosedFolders.getState();
    if (canvas.kind === "pages") {
      for (const folder of above(folders, canvas.folderId)) if (closed.includes(folder)) setOpen(folder, true);
    } else if (component) {
      if (closed.includes(partKey(id))) setOpen(partKey(id), true);
      for (const folder of above(canvas.folders, canvas.frames.find((f) => f.id === component)?.folderId)) if (!closed.includes(inCanvas(id, folder))) setOpen(inCanvas(id, folder), false);
    }
  }, [current, loaded]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── The rows ──

  const contentOf = (thing: Thing): PanelContent =>
    thing.canvas.kind === "components" ? { kind: "canvas", id: thing.canvas.id, component: thing.id } : { kind: "canvas", id: thing.canvas.id };
  const iconOf = (thing: Thing) => (thing.scope === DESIGNS ? designIcon(thing.canvas) : thing.canvas.kind === "components" ? Component : Frame);

  /** Every thing in the list, for what was picked and what is being dragged. */
  const all = useMemo(() => new Map([...designs.map(designThing), ...mine.flatMap(frameThings)].map((t) => [t.key, t])), [designs, mine]);
  const chosen = [...picked].flatMap((key) => all.get(key) ?? []);

  const drag = (event: React.PointerEvent, moving: { things: Thing[]; folder?: Folder & { scope: Scope; root?: string } }, label: string, icon: LucideIcon) => {
    const { scope } = moving.folder ?? moving.things[0]!;
    const inside = foldersOf(scope);
    const place = (key: string | null) => {
      const own = `${projectId}|`;
      const at = key?.startsWith(own) ? key.lastIndexOf("|") : -1;
      return at < own.length ? null : { scope: key!.slice(own.length, at), to: key!.slice(at + 1) || null };
    };
    pressToDrag(
      event,
      { kind: moving.folder ? "folder" : "design", id: moving.folder ? `folder:${scope}/${moving.folder.id}` : moving.things[0]!.key, label, icon, count: moving.things.length },
      (key) => {
        const to = place(key);
        return to !== null && fits(moving, to.scope, to.to, inside);
      },
      (key) => {
        const to = place(key)!.to;
        if (moving.folder) actions.moveFolder(moving.folder, to, inside);
        else actions.move(moving.things, to, inside);
        setPicked(new Set());
      },
    );
  };

  const group = (things: Thing[]) => {
    if (!things.length) return;
    const { scope } = things[0]!;
    // The new folder shows where folders do.
    if (scope === DESIGNS) grouping.set({ designs: "folders" });
    else if (things[0]!.canvas.kind === "components") grouping.set({ components: "folders" });
    else openUp(openedKey(scope), true);
    const inside = foldersOf(scope);
    const at = things.every((t) => t.folderId === things[0]!.folderId) && inside.some((f) => f.id === things[0]!.folderId) ? things[0]!.folderId : null;
    setPicked(new Set());
    void actions.group(things, at).then((id) => id && scope !== DESIGNS && openUp(inCanvas(scope, id), true));
  };

  const pickedMenu = (things: Thing[]): MenuEntry[] => {
    const { scope, canvas } = things[0]!;
    const inside = foldersOf(scope);
    const near = scope === DESIGNS ? inside.filter((f) => things.every((t) => t.canvas.root === (f as DesignFolder).root)) : inside;
    const same = things.every((t) => t.folderId === things[0]!.folderId);
    return [
      { label: "Group into a folder", icon: FolderPlus, shortcut: "⌘G", onSelect: () => group(things) },
      {
        label: "Move to folder",
        icon: FolderInput,
        items: destinations(near.map((f) => ({ ...f, projectId: canvas.projectId })), canvas.projectId, same ? things[0]!.folderId : undefined, (to) => {
          actions.move(things, to, inside);
          setPicked(new Set());
        }, undefined, iconOf(things[0]!)),
      },
    ];
  };

  const rowOf = (thing: Thing, depth: number, foldered: boolean): RowInfo => {
    const design = thing.scope === DESIGNS;
    const open = design && thing.canvas.frames.length > 0 ? isOpened(openedKey(thing.id)) : undefined;
    const known = foldersOf(thing.scope).some((f) => f.id === thing.folderId);
    return {
      key: thing.key,
      depth,
      name: thing.name,
      icon: iconOf(thing),
      open,
      toggle: open === undefined ? undefined : () => openUp(openedKey(thing.id), !open),
      note: design ? ago(thing.changed) : undefined,
      thing,
      content: contentOf(thing),
      drop: foldered ? dropKey(thing.scope, known ? thing.folderId : null) : undefined,
      renameKey: design ? `canvas:${thing.id}` : undefined,
      menu: () => {
        if (picked.has(thing.key) && chosen.length > 1) return pickedMenu(chosen);
        return design ? canvasMenu(thing.canvas) : frameMenu(thing.canvas, thing.frame!);
      },
      press: foldered
        ? (event) => {
            const things = picked.has(thing.key) ? chosen : [thing];
            drag(event, { things }, thing.name, iconOf(thing));
          }
        : undefined,
    };
  };

  /** Who is on a page or a component, or somewhere in a design that is closed. */
  const agentOn = ({ thing, open }: RowInfo) => thing && agents.find((one) => one.canvas?.id === thing.canvas.id && (thing.frame ? one.frame?.id === thing.frame.id : !open));

  const withPages = (thing: Thing, depth: number, foldered: boolean): RowInfo[] => {
    const row = rowOf(thing, depth, foldered);
    return row.open ? [row, ...inScope(thing.canvas, frameThings(thing.canvas), depth + 1)] : [row];
  };

  /** What is in folders, for the designs, or for the pages or components of one canvas. */
  const inScope = (canvas: Canvas | null, things: Thing[], depth = 0): RowInfo[] => {
    const scope = canvas?.id ?? DESIGNS;
    const inside = foldersOf(scope);
    const isOpen = (id: string) => (canvas ? isOpened(inCanvas(scope, id)) : !closed.includes(id));
    return inFolders(inside, things, isOpen, depth).flatMap((branch): RowInfo[] => {
      if ("thing" in branch) return withPages(branch.thing, branch.depth, true);
      const { folder, open } = branch;
      return [
        {
          key: `folder:${scope}/${folder.id}`,
          depth: branch.depth,
          name: folder.name,
          icon: open ? FolderOpen : FolderIcon,
          open,
          toggle: () => (canvas ? openUp(inCanvas(scope, folder.id), !open) : setClosed(folder.id, !open)),
          note: String(branch.count),
          drop: dropKey(scope, folder.id),
          springs: true,
          renameKey: canvas ? `canvasFolder:${scope}/${folder.id}` : `designFolder:${folder.id}`,
          menu: () => (canvas ? canvasFolderMenu(canvas, folder) : designFolderMenu(folder as DesignFolder)),
          press: (event) => drag(event, { things: [], folder: { ...folder, scope } }, folder.name, FolderIcon),
        },
      ];
    });
  };

  /** Grouped by something that is known about them, so there is nothing to put anywhere. */
  const inGroups = (scope: Scope, groups: Grouped[]): RowInfo[] =>
    groups.flatMap(({ id, name, things }, i) => {
      // The first one starts open.
      const key = `${i ? "opened" : "group"}:${scope}/by/${id}`;
      const open = i ? isOpened(key) : !closed.includes(key);
      const row: RowInfo = { key: `group:${scope}/${id}`, depth: 0, name, icon: null, open, toggle: () => setClosed(key, i ? open : !open), note: String(things.length) };
      return open ? [row, ...things.flatMap((thing) => withPages(thing, 1, false))] : [row];
    });

  const part = (by: By, canvas: Canvas | null, things: Thing[]): RowInfo[] => {
    if (by === "folders") return inScope(canvas, things);
    if (by === "changed") return inGroups(canvas?.id ?? DESIGNS, byAge(things));
    if (by === "used" && canvas) return inGroups(canvas.id, byUse(canvas, things, designs));
    return things.flatMap((thing) => withPages(thing, 0, false));
  };

  const text = query.trim().toLowerCase();
  const stylesRow = (canvas: Canvas): RowInfo => ({ key: `styles:${canvas.root}`, depth: 0, name: named("Styles", canvas), icon: Palette, content: { kind: "styles", root: canvas.root }, menu: () => stylesMenu(canvas.root) });
  const found: RowInfo[] = !text
    ? []
    : [
        ...shared.map(stylesRow),
        ...[...all.values()].map((thing): RowInfo => {
          const label = thing.scope !== DESIGNS && thing.canvas.kind === "pages" ? thing.canvas.name : foldersOf(thing.scope).find((f) => f.id === thing.folderId)?.name;
          return { ...rowOf(thing, 0, false), open: undefined, toggle: undefined, note: label ?? "", where: true };
        }),
      ]
        .filter((row) => row.name.toLowerCase().includes(text))
        .sort((a, b) => Number(b.name.toLowerCase().startsWith(text)) - Number(a.name.toLowerCase().startsWith(text)) || a.name.localeCompare(b.name, undefined, { numeric: true }));

  const designsBy = grouping.designs === "used" ? "folders" : grouping.designs;
  const parts = text
    ? []
    : [
        { id: DESIGNS, canvas: null, title: "Designs", count: designs.length, by: designsBy, things: designs.map(designThing) },
        ...shared.map((canvas) => ({ id: canvas.id, canvas, title: named("Components", canvas), count: canvas.frames.length, by: grouping.components, things: frameThings(canvas) })),
      ].map((p) => {
        const open = !closed.includes(partKey(p.id));
        return { ...p, open, rows: open ? part(p.by, p.canvas, p.things) : [] };
      });
  const rows = text ? found : [...shared.map(stylesRow), ...parts.flatMap((p) => p.rows)];

  const drawnRows = rows.length;
  const order = JSON.stringify(rows.flatMap((r) => (r.content && !(r.thing && r.thing.scope !== DESIGNS && r.thing.canvas.kind === "pages") ? [r.content] : [])));
  useEffect(() => onList(JSON.parse(order) as PanelContent[], drawnRows), [order, drawnRows, onList]);

  // ── What a click and the keys do ──

  const go = (row: RowInfo, split = false) => {
    if (!row.content) return row.toggle?.();
    from.current = row.key;
    setPicked(new Set());
    openFromList(row.content, split);
    const { thing } = row;
    if (!thing) return;
    if (thing.scope === DESIGNS) openUp(openedKey(thing.id), true);
    else if (thing.canvas.kind === "pages") framePlace(thing.canvas.id, false, thing.id).select();
  };
  const click = (event: React.MouseEvent, row: RowInfo) => {
    // Away from the bench, ⌘ click opens a split, as in every list.
    if (row.thing && (event.shiftKey || (event.metaKey && bench))) {
      const shown = rows.flatMap((r) => r.thing ?? []);
      setPicked(pick(picked, from.current, row.key, event.shiftKey ? "range" : "one", shown));
      if (!event.shiftKey || !from.current) from.current = row.key;
      return;
    }
    go(row, event.metaKey);
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    const at = (event.target as HTMLElement).closest<HTMLElement>("[data-tree-row]");
    if (!at || event.target !== at) return;
    const row = rows.find((r) => r.key === at.dataset.treeRow);
    const each = [...list.current!.querySelectorAll<HTMLElement>("[data-tree-row]")];
    if ((event.key === "ArrowDown" || event.key === "ArrowUp") && !event.altKey && !event.metaKey) each[each.indexOf(at) + (event.key === "ArrowDown" ? 1 : -1)]?.focus();
    else if (event.key === "Enter" && row) go(row, event.metaKey);
    else if (event.key === "ArrowRight" && row?.open === false) row.toggle?.();
    else if (event.key === "ArrowLeft" && row?.open) row.toggle?.();
    else return;
    event.preventDefault();
  };
  const keys = useRef({ group: () => {}, clear: () => {} });
  keys.current = { group: () => group(chosen), clear: () => setPicked(new Set()) };
  const any = picked.size > 0;
  useEffect(() => {
    if (!any) return;
    const onKey = (event: KeyboardEvent) => {
      if ((event.target as Element | null)?.closest?.("input, textarea, [contenteditable=true], .xterm") || document.querySelector("[role=menu], [role=dialog]")) return;
      if (event.key === "Escape") keys.current.clear();
      else if (event.key.toLowerCase() === "g" && (event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey) keys.current.group();
      else return;
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [any]);

  if (!loaded) return null;
  if (text && !found.length) return null;

  const pageLit = (canvasId: string) => {
    const frameId = selections[canvasId]?.frameId;
    return frameId ? `frame:${canvasId}/${frameId}` : null;
  };
  const drawn = new Set(rows.map((r) => r.key));
  const draw = (row: RowInfo) => {
    const { thing } = row;
    const page = thing && thing.canvas.kind === "pages" ? pageLit(thing.canvas.id) : null;
    // One is lit: the selected page when it is in the list, or else its design.
    const lit = !thing || thing.canvas.kind === "components" ? true : thing.scope === DESIGNS ? !page || !drawn.has(page) : page === row.key;
    return <TreeRow key={row.key} row={row} agent={agentOn(row)} lit={lit} picked={picked.has(row.key)} onClick={(event) => click(event, row)} />;
  };
  const root = designs[0]?.root ?? shared[0]?.root ?? project?.folders[0];

  if (!text && !designs.length && !shared.length && !folders.length) return <Quiet>No designs yet</Quiet>;
  return (
    <div ref={list} role="tree" aria-label="Design" onKeyDown={onKeyDown} className="flex shrink-0 grow flex-col">
      {text ? found.map(draw) : shared.map((canvas) => draw(stylesRow(canvas)))}
      {parts.map(({ id, canvas, title, count, by, open, rows }) => (
        <section key={id} className="flex flex-col">
          <Head
            title={title}
            count={count}
            open={open}
            toggle={() => setClosed(partKey(id), !open)}
            drop={by === "folders" ? dropKey(id, null) : undefined}
            panel={panel}
            menu={
              canvas
                ? () => [
                    { label: "Show all", icon: LayoutGrid, onSelect: () => openFromList({ kind: "canvas", id: canvas.id }) },
                    canvas.frames.some((f) => !canvas.folders.some((folder) => folder.id === f.folderId)) && { label: "Sort into folders", icon: AgentIcon, disabled: sort.isPending, onSelect: () => actions.sort(canvas, sort) },
                    "-",
                    ...canvasMenu(canvas),
                  ]
                : undefined
            }
          >
            {count > 0 && (
              <GroupBy
                title={by === "folders" ? "Group by" : `Grouped by: ${WAYS.find((w) => w.by === by)!.label.toLowerCase()}`}
                on={by !== "folders"}
                entries={() =>
                  WAYS.filter((w) => canvas || w.by !== "used").map((w) => ({
                    label: w.label,
                    icon: w.icon,
                    checked: w.by === by,
                    onSelect: () => {
                      setPicked(new Set());
                      grouping.set(canvas ? { components: w.by } : { designs: w.by });
                      setClosed(partKey(id), true);
                    },
                  }))
                }
              />
            )}
            {by === "folders" && (canvas || (projectId && root)) && (
              <HeadButton
                title="New folder"
                icon={FolderPlus}
                onClick={() => {
                  setClosed(partKey(id), true);
                  if (canvas) void actions.newFolder(canvas, null);
                  else void newDesignFolder(projectId!, root!).catch(() => {});
                }}
              />
            )}
          </Head>
          {open && canvas && by === "folders" && canvas.folders.length === 0 && count >= MANY && !closed.includes(`offer:${canvas.id}`) && (
            <div className="mb-1.5 grid gap-2 rounded-card border border-line bg-surface p-2.5 text-[12.5px] leading-[1.45] text-ink-2">
              {count} components in one long list. An agent can sort them into folders by what they are for.
              <div className="flex gap-1">
                <Button variant="primary" disabled={sort.isPending} onClick={() => actions.sort(canvas, sort)}>
                  {sort.isPending && <Spinner />}
                  {sort.isPending ? "Sorting…" : "Sort them"}
                </Button>
                <Button variant="ghost" onClick={() => setClosed(`offer:${canvas.id}`, false)}>
                  Not now
                </Button>
              </div>
            </div>
          )}
          {rows.map(draw)}
          {open && count === 0 && <Quiet>{canvas ? "No components yet." : "No designs yet."}</Quiet>}
        </section>
      ))}
      {chosen.length > 1 && (
        <div className={`sticky -bottom-2 z-20 mt-auto -mb-2 py-2 ${panel ? "bg-surface" : "bg-chrome"}`}>
          <div className="flex h-10 items-center gap-1.5 rounded-card border border-line bg-lifted pr-1.5 pl-3 text-[12.5px] shadow-sheet">
            <span className="flex-1 font-medium text-ink">{chosen.length} picked</span>
            <Button variant="primary" title="Group into a folder (⌘G)" onClick={() => group(chosen)}>
              Group
            </Button>
            <span className="text-[11px] text-ink-3">⌘G</span>
            <HeadButton title="Pick none (Esc)" icon={X} always onClick={() => setPicked(new Set())} />
          </div>
        </div>
      )}
    </div>
  );
}

function TreeRow({ row, agent, lit, picked, onClick }: { row: RowInfo; agent?: OnDesign; lit: boolean; picked: boolean; onClick: (event: React.MouseEvent) => void }) {
  const { name, icon: Icon, open, toggle, note, where, drop, springs, menu, renameKey } = row;
  const current = useInSight(row.content ?? NOTHING) && Boolean(row.content) && lit;
  const renaming = useRenaming((s) => s.key !== null && s.key === renameKey);
  const over = useFolderDrag((s) => springs === true && s.over !== null && s.over === drop);
  const lifted = useFolderDrag((s) => s.item !== null && (s.item.id === row.key || (picked && s.item.count !== undefined && s.item.count > 1)));
  const toggles = useRef(toggle);
  toggles.current = toggle;
  useEffect(() => {
    if (!over || open) return;
    const timer = setTimeout(() => toggles.current?.(), SPRING);
    return () => clearTimeout(timer);
  }, [over, open]);
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (current || renaming) el.current?.scrollIntoView({ block: "nearest" });
  }, [current, renaming]);

  const fill = over ? "bg-accent/15 shadow-[inset_0_0_0_1.5px_var(--accent)]" : picked ? "picked bg-accent/15 [.picked+&]:rounded-t-none has-[+.picked]:rounded-b-none" : current ? "bg-fill-strong font-medium" : "hover:bg-fill data-[state=open]:bg-fill";
  return (
    <ItemMenu entries={menu ?? NO_MENU}>
      <div
        ref={el}
        role="treeitem"
        tabIndex={0}
        title={name}
        data-tree-row={row.key}
        aria-expanded={open}
        aria-selected={picked || current}
        {...(drop === undefined ? {} : { [DROP_ATTR]: drop })}
        style={{ paddingLeft: `calc(var(--start, 21px) - 17px + ${row.depth * INDENT}px)` }}
        onPointerDown={renaming ? undefined : row.press}
        onClick={(event) => !renaming && onClick(event)}
        className={`group/row flex h-[27px] shrink-0 scroll-mt-[68px] cursor-default items-center gap-1.5 rounded-control pr-2 text-[12.5px] text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${fill} ${lifted ? "opacity-40" : ""}`}
      >
        <span
          className="-mr-[3px] grid h-5 w-3.5 shrink-0 place-items-center text-ink-3"
          onClick={(event) => {
            if (!toggle || renaming) return;
            event.stopPropagation();
            toggle();
          }}
        >
          {open !== undefined && <ChevronRight size={12} strokeWidth={2} className={`transition-transform duration-150 ${open ? "rotate-90" : ""}`} />}
        </span>
        {Icon && <Icon size={14} strokeWidth={1.75} className="shrink-0 text-ink-3" />}
        {renaming && renameKey ? (
          <RenameField renameKey={renameKey} title={name} />
        ) : (
          <>
            <span className="min-w-0 flex-1 truncate">{name}</span>
            {agent && (
              <span title={`${agent.says} · ${agent.where}`} data-agent-tone className="flex shrink-0" style={{ "--agent": toneOf(agent.is, agent.hue) } as React.CSSProperties}>
                <StatusMark status={agent.status} />
              </span>
            )}
            {note && (
              <span className={`shrink-0 truncate text-[11px] font-normal text-ink-3 tabular-nums ${where ? "max-w-[50%]" : menu ? "group-hover/row:hidden group-has-[[data-state=open]]/row:hidden" : ""}`}>{note}</span>
            )}
            {menu && !where && <MoreButton entries={menu} className="-mr-1 hidden group-hover/row:flex data-[state=open]:flex" />}
          </>
        )}
      </div>
    </ItemMenu>
  );
}

const NOTHING: PanelContent = { kind: "start" };
const NO_MENU = (): MenuEntry[] => [];

/** Starts a part of the list and folds it. It stays at the top while what is under it scrolls. */
function Head({ title, count, open, toggle, drop, panel, menu, children }: { title: string; count: number; open: boolean; toggle: () => void; drop?: string; panel: boolean; menu?: () => MenuEntry[]; children: ReactNode }) {
  const over = useFolderDrag((s) => s.over !== null && s.over === drop);
  return (
    <ItemMenu entries={menu ?? NO_MENU}>
      <header
        {...(drop === undefined ? {} : { [DROP_ATTR]: drop })}
        className={`group/head sticky top-8 z-10 flex h-8 shrink-0 items-center gap-0.5 pt-0.5 pl-(--start) ${panel ? "bg-surface" : "bg-chrome"} ${over ? "rounded-control shadow-[inset_0_0_0_1.5px_var(--accent)]" : ""}`}
      >
        <button
          type="button"
          aria-expanded={open}
          onClick={toggle}
          className="group/fold flex h-6 min-w-0 flex-1 items-center gap-1.5 rounded-xs text-left text-[11.5px] font-semibold text-ink-2 outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/40"
        >
          <span className="truncate">{title}</span>
          <span className="font-normal text-ink-3 tabular-nums">{count}</span>
          <ChevronRight size={11} strokeWidth={2} className={`shrink-0 text-ink-3 transition-transform duration-150 ${open ? "rotate-90 opacity-0 group-hover/head:opacity-100 group-focus-visible/fold:opacity-100" : ""}`} />
        </button>
        {children}
      </header>
    </ItemMenu>
  );
}

const HIDDEN = "opacity-0 group-hover/head:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100";
const HEAD_BUTTON = "flex size-6 shrink-0 items-center justify-center rounded-xs outline-none hover:bg-fill focus-visible:ring-2 focus-visible:ring-accent/40";

function HeadButton({ title, icon: Icon, onClick, always = false }: { title: string; icon: LucideIcon; onClick: () => void; always?: boolean }) {
  return (
    <button type="button" title={title} aria-label={title} onClick={onClick} className={`${HEAD_BUTTON} text-ink-3 hover:text-ink-2 ${always ? "" : HIDDEN}`}>
      <Icon size={14} strokeWidth={1.75} />
    </button>
  );
}

function GroupBy({ title, on, entries }: { title: string; on: boolean; entries: () => MenuEntry[] }) {
  return (
    <MoreButton
      entries={entries}
      trigger={
        <button type="button" title={title} aria-label={title} className={`${HEAD_BUTTON} ${on ? "text-accent" : `text-ink-3 hover:text-ink-2 ${HIDDEN}`}`}>
          <ListFilter size={14} strokeWidth={1.75} />
        </button>
      }
    />
  );
}

const Quiet = ({ children }: { children: ReactNode }) => <p className="m-0 py-1.5 pr-2 pl-(--start) text-[12.5px] leading-[1.5] text-ink-3">{children}</p>;

/** Keeps relative times fresh. */
function useTick() {
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(timer);
  }, []);
}

/** Moving things in the list, each with a way back. */
function useTreeActions() {
  const arrange = useArrange();
  const { create, set, move: list } = useDesignFolderActions();
  /** Lists these in the folders given, by the key of each. */
  const put = async (things: Thing[], to: (thing: Thing) => string | null) => {
    if (things[0]?.scope !== DESIGNS) return void (await arrange.mutateAsync({ id: things[0]!.scope, put: Object.fromEntries(things.map((t) => [t.id, to(t)])) }));
    for (const thing of things) await list.mutateAsync({ id: thing.id, folderId: to(thing) });
  };
  const placeName = (to: string | null, folders: Folder[]) => (to ? `to ${folders.find((f) => f.id === to)?.name ?? "the folder"}` : "out of its folder");
  /** The folder it was in, unless that is gone by now. */
  const back = (folders: Folder[]) => (thing: Thing) => (folders.some((f) => f.id === thing.folderId) ? thing.folderId : null);
  return {
    move: (things: Thing[], to: string | null, folders: Folder[]) => {
      const moved = things.filter((t) => t.folderId !== to);
      if (!moved.length) return;
      void put(moved, () => to)
        .then(() => toast(`${moved.length === 1 ? moved[0]!.name : moved.length} moved ${placeName(to, folders)}`, { label: "Undo", run: () => void put(moved, back(folders)).catch(() => {}) }))
        .catch(() => {});
    },
    moveFolder: (folder: Folder & { scope: Scope }, to: string | null, folders: Folder[]) => {
      const run = async (parentId: string | null): Promise<unknown> =>
        folder.scope === DESIGNS ? set.mutateAsync({ id: folder.id, parentId }) : arrange.mutateAsync({ id: folder.scope, set: [{ id: folder.id, parentId }] });
      void run(to)
        .then(() => toast(`${folder.name} moved ${placeName(to, folders)}`, { label: "Undo", run: () => void run(folder.parentId).catch(() => {}) }))
        .catch(() => {});
    },
    /** Makes a folder of these, to be named. Null when it didn't work, which was said. */
    group: async (things: Thing[], parentId: string | null): Promise<string | null> => {
      const { scope, canvas } = things[0]!;
      try {
        if (scope === DESIGNS) {
          // A folder holds designs from one project folder.
          const near = things.filter((t) => t.canvas.root === canvas.root);
          const folder = await create.mutateAsync({ projectId: canvas.projectId, root: canvas.root, name: "New folder", parentId });
          await put(near, () => folder.id);
          useRenaming.getState().set(`designFolder:${folder.id}`);
          return folder.id;
        }
        const id = crypto.randomUUID().slice(0, 8);
        await arrange.mutateAsync({ id: scope, add: [{ id, name: "New folder", parentId }], put: Object.fromEntries(things.map((t) => [t.id, id])) });
        useRenaming.getState().set(`canvasFolder:${scope}/${id}`);
        return id;
      } catch {
        return null;
      }
    },
    newFolder: async (canvas: Canvas, parentId: string | null) => {
      const id = crypto.randomUUID().slice(0, 8);
      await arrange.mutateAsync({ id: canvas.id, add: [{ id, name: "New folder", parentId }] }).then(
        () => useRenaming.getState().set(`canvasFolder:${canvas.id}/${id}`),
        () => {},
      );
    },
    sort: (canvas: Canvas, sort: ReturnType<typeof useSortCanvas>) => {
      void sort
        .mutateAsync(canvas.id)
        .then((after) => {
          const made = after.folders.filter((f) => !canvas.folders.some((other) => other.id === f.id)).map((f) => f.id);
          const moved = after.frames.filter((f) => f.folderId && f.folderId !== canvas.frames.find((other) => other.id === f.id)?.folderId);
          toast(`Sorted ${moved.length} into folders`, {
            label: "Undo",
            run: () => arrange.mutate({ id: canvas.id, put: Object.fromEntries(moved.map((f) => [f.id, null])), remove: made }),
          });
        })
        .catch(failed);
    },
  };
}

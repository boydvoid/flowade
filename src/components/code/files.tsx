// A project's files in the sidebar, under its name. A click looks at a file, a double-click keeps it open,
// and rows can be dragged into folders.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, Columns2, Copy, ExternalLink, File, FileImage, FilePlus, Folder, FolderOpen, FolderPlus, Pencil, SquareTerminal, Trash2 } from "lucide-react";
import { create } from "zustand";
import type { FileMark } from "@shared/protocol";
import { DROP_ATTR, pressToDrag, useFolderDrag } from "@/components/folder-drag";
import { ItemMenu, MoreButton, useFocusAfterMenu, type MenuEntry } from "@/components/item-menu";
import { toast } from "@/components/overlays";
import { createFile, deleteFile, moveFile, openFile, useFound, useListing, useMarks, useOpenFolders, useProjectFolders, useUnsaved } from "@/lib/files";
import { hostCall } from "@/lib/host";
import { usePanels, type PanelContent } from "@/lib/panels";
import { fileKey, foldersAbove, fromKey, marksByPath, nameOf, parentOf, treeRows, within, type TreeRow } from "@/lib/tree";

/** How high a row is. */
const ROW = 26;
const INDENT = 12;
/** How high the name of a project is, over its files. */
const NAME = 32;

/** What Git says of a file, in words, and the letter and color its row has. */
export const MARKS: Record<FileMark["status"], { letter: string; label: string; color: string }> = {
  modified: { letter: "M", label: "Changed", color: "text-warn" },
  added: { letter: "A", label: "Added", color: "text-ok" },
  untracked: { letter: "U", label: "New", color: "text-ok" },
  renamed: { letter: "R", label: "Renamed", color: "text-ok" },
  deleted: { letter: "D", label: "Deleted", color: "text-bad" },
};

type Naming = { root: string; folder: string; kind: "file" | "folder" };
/** A name being typed: for something new in a folder, or for the row with `renaming`'s key. */
const useNaming = create<{ making: Naming | null; renaming: string | null }>(() => ({ making: null, renaming: null }));

/** The row the arrow keys are on, by fileKey. */
const useCursor = create<{ key: string | null }>(() => ({ key: null }));

const openFolder = (root: string, path: string, open = true) => useOpenFolders.getState().set([fileKey(root, path)], open);

/** Starts something new, in the folder the cursor is in. */
export function startNew(roots: string[], kind: "file" | "folder", at?: { root: string; folder: string }) {
  const { key } = useCursor.getState();
  const cursor = key === null ? null : fromKey(key);
  const inside = cursor && roots.includes(cursor.root) ? { root: cursor.root, folder: useOpenFolders.getState().open.includes(key!) ? cursor.path : parentOf(cursor.path) } : null;
  const place = at ?? inside ?? (roots[0] ? { root: roots[0], folder: "" } : null);
  if (!place) return;
  useOpenFolders.getState().set([...foldersAbove(`${place.folder}/x`), ""].filter((f, i, all) => all.indexOf(f) === i).map((f) => fileKey(place.root, f)), true);
  useNaming.setState({ making: { ...place, kind }, renaming: null });
}

const failed = (failure: unknown) => toast(failure instanceof Error ? failure.message : String(failure));

type Shown = TreeRow | { making: Naming; depth: number };

export function Files({ query, onList }: { query: string; onList: (items: PanelContent[]) => void }) {
  const roots = useProjectFolders();
  const open = useOpenFolders((s) => s.open);
  const { entries, loading, error } = useListing(roots, open);
  const marks = useMarks(roots);
  const found = useFound(roots, query);
  const making = useNaming((s) => s.making);
  const filtering = Boolean(query.trim());

  const rows = useMemo<Shown[]>(() => {
    if (filtering)
      return (found.data ?? []).map(({ root, path }) => ({ key: fileKey(root, path), root, path, name: nameOf(path), depth: 0, folder: false, open: false, ignored: false }));
    const tree: Shown[] = treeRows(roots, open, (key) => entries.get(key));
    if (!making || !roots.includes(making.root)) return tree;
    // The new one's field is the first thing in its folder.
    const at = tree.findIndex((r) => "key" in r && r.key === fileKey(making.root, making.folder));
    const depth = at < 0 ? 0 : (tree[at] as TreeRow).depth + 1;
    return tree.toSpliced(at + 1, 0, { making, depth });
  }, [filtering, found.data, roots, open, entries, making]);

  useEffect(() => {
    onList(rows.flatMap((r) => ("key" in r && !r.folder ? [{ kind: "file", root: r.root, path: r.path } as const] : [])));
  }, [rows, onList]);

  const git = useMemo(() => {
    const each = marks.map(({ root, marks }) => marksByPath(root, marks));
    return { fileMark: (key: string) => each.map((m) => m.files.get(key)).find(Boolean), changedIn: (key: string) => each.some((m) => m.folders.has(key)) };
  }, [marks]);

  // Only the rows in sight are drawn, as a folder can hold thousands. The list scrolls with the other projects in it.
  const list = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState({ top: 0, height: 600 });
  const total = rows.length * ROW;
  /** The list, and how far down in it these files start. */
  const around = () => {
    const el = list.current!.closest<HTMLElement>("[data-list]")!;
    return { el, from: list.current!.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop };
  };
  useLayoutEffect(() => {
    const { el } = around();
    const look = () => {
      const top = Math.floor(Math.max(0, Math.min(total, el.scrollTop - around().from)) / ROW) * ROW;
      setSeen((now) => (now.top === top && now.height === el.clientHeight ? now : { top, height: el.clientHeight }));
    };
    look();
    // Something over it can open or close.
    const watcher = new ResizeObserver(look);
    watcher.observe(el);
    watcher.observe(list.current!.closest("[data-groups]")!);
    el.addEventListener("scroll", look, { passive: true });
    return () => {
      watcher.disconnect();
      el.removeEventListener("scroll", look);
    };
  }, [total]);
  const first = Math.max(0, Math.floor(seen.top / ROW) - 8);
  const last = Math.ceil((seen.top + seen.height) / ROW) + 8;
  const show = (index: number) => {
    if (index < 0) return;
    const { el, from } = around();
    const top = from + index * ROW;
    // The project's name stays over them.
    if (top - NAME < el.scrollTop) el.scrollTop = top - NAME;
    else if (top + ROW > el.scrollTop + el.clientHeight) el.scrollTop = top + ROW - el.clientHeight + 4;
  };

  // The file in the focused tab is brought into view, out of whatever is closed around it.
  const current = usePanels((s) => {
    const front = s.bench ? s.panes.find((p) => p.id === "code")?.active : s.focused;
    const content = s.panels.find((p) => p.key === front)?.content;
    return content?.kind === "file" ? fileKey(content.root, content.path) : null;
  });
  const cursor = useCursor((s) => s.key);
  useEffect(() => {
    if (!current) return;
    const { root, path } = fromKey(current);
    useCursor.setState({ key: current });
    const above = ["", ...foldersAbove(path)].map((f) => fileKey(root, f)).filter((key) => !useOpenFolders.getState().open.includes(key));
    if (above.length) useOpenFolders.getState().set(above, true);
  }, [current]);
  const indexOf = (key: string | null) => rows.findIndex((r) => "key" in r && r.key === key);
  const currentAt = indexOf(current);
  useLayoutEffect(() => show(currentAt), [current, currentAt < 0]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (row: TreeRow, how: { keep?: boolean; split?: boolean } = {}) => {
    useCursor.setState({ key: row.key });
    if (row.folder) openFolder(row.root, row.path, !row.open);
    else openFile(row, { keep: how.keep ?? false, mode: how.split ? "split" : "tab" });
  };

  const onKey = (event: React.KeyboardEvent) => {
    if ((event.target as HTMLElement).closest("input") || event.ctrlKey || event.altKey) return;
    const at = indexOf(cursor);
    const row = rows[at] as TreeRow | undefined;
    const go = (index: number) => {
      const next = rows[index];
      if (!next || !("key" in next)) return;
      useCursor.setState({ key: next.key });
      show(index);
    };
    if (event.metaKey) {
      if (event.key === "Backspace" && row?.path) deleteFile(row.root, row.path, row.folder);
      else if (event.key === "Enter" && row && !row.folder) pick(row, { split: true });
      else return;
    } else if (event.key === "ArrowDown") go(at + 1);
    else if (event.key === "ArrowUp") go(Math.max(0, at - 1));
    else if (event.key === "ArrowRight" && row?.folder) {
      if (row.open) go(at + 1);
      else openFolder(row.root, row.path);
    } else if (event.key === "ArrowLeft" && row) {
      if (row.open) openFolder(row.root, row.path, false);
      else go(rows.slice(0, at).findLastIndex((r) => r.depth < row.depth));
    } else if (event.key === "Enter" && row) pick(row, { keep: true });
    else if (event.key === " " && row) pick(row);
    else if (event.key === "F2" && row?.path) useNaming.setState({ renaming: row.key, making: null });
    else return;
    event.preventDefault();
    event.stopPropagation();
  };

  const top = roots.length === 1 ? fileKey(roots[0]!, "") : undefined;
  const overTop = useFolderDrag((s) => s.over !== null && s.over === top);
  return (
    <>
      <div
        ref={list}
        role="tree"
        aria-label="Files"
        tabIndex={0}
        aria-activedescendant={cursor ? `file:${cursor}` : undefined}
        onKeyDown={onKey}
        {...{ [DROP_ATTR]: top }}
        className={`group/tree rounded-control outline-none ${overTop ? "bg-accent/5" : ""}`}
      >
        <div className="relative" style={{ height: total }}>
          {rows.slice(first, last).map((row, n) => {
            const style = { top: (first + n) * ROW, height: ROW, paddingLeft: `calc(var(--start, 24px) - 18px + ${row.depth * INDENT}px)` };
            if ("making" in row)
              return (
                <div key="making" style={style} className="absolute inset-x-0 flex items-center gap-1.5 pr-2">
                  <span className="w-3" />
                  {row.making.kind === "folder" ? <Folder {...ICON} /> : <File {...ICON} />}
                  <NameField
                    name=""
                    onDone={(name) => {
                      useNaming.setState({ making: null });
                      const { root, folder, kind } = row.making;
                      if (name) void createFile(root, within(folder, name), kind === "folder").catch(failed);
                    }}
                  />
                </div>
              );
            return (
              <FileRow
                key={row.key}
                row={row}
                style={style}
                current={row.key === current}
                cursor={row.key === cursor}
                mark={git.fileMark(row.key)}
                changed={row.folder && git.changedIn(row.key)}
                where={filtering ? parentOf(row.path) : null}
                onPick={pick}
              />
            );
          })}
        </div>
        {error && <Empty>{error.message}</Empty>}
        {!error && !filtering && !loading && !rows.length && <Empty>{roots.length ? "This folder is empty." : "Add a folder to the project to see its files."}</Empty>}
      </div>
    </>
  );
}

const Empty = ({ children }: { children: React.ReactNode }) => <p className="m-0 py-1.5 pr-2 pl-(--start) text-[12.5px] leading-[1.5] text-ink-3">{children}</p>;

const ICON = { size: 13, strokeWidth: 1.75, className: "relative shrink-0 text-ink-3" };

function FileRow({
  row,
  style,
  current,
  cursor,
  mark,
  changed,
  where,
  onPick,
}: {
  row: TreeRow;
  style: React.CSSProperties;
  /** It is the file in the focused tab. */
  current: boolean;
  cursor: boolean;
  mark?: FileMark["status"];
  /** A folder with a change somewhere in it. */
  changed: boolean;
  /** The folder it is in, when the rows aren't a tree. */
  where: string | null;
  onPick: (row: TreeRow, how?: { keep?: boolean; split?: boolean }) => void;
}) {
  const { key, root, path, name, folder, open, ignored } = row;
  const renaming = useNaming((s) => s.renaming === key);
  const unsaved = useUnsaved((s) => Boolean(s.keys[key]));
  const over = useFolderDrag((s) => folder && s.over === key);
  const entries = () => rowMenu(row, () => onPick(row, { split: true }));
  const Icon = folder ? (open ? FolderOpen : Folder) : /\.(png|jpe?g|gif|webp|avif|ico|svg|bmp)$/i.test(name) ? FileImage : File;
  const shown = mark && MARKS[mark];

  const drag = (event: React.PointerEvent) => {
    if (!path || renaming) return;
    const target = (id: string | null) => (id === null ? null : fromKey(id));
    pressToDrag(
      event,
      { kind: "file", id: key, label: name, icon: Icon },
      (id) => {
        const to = target(id);
        return to !== null && to.root === root && to.path !== parentOf(path) && to.path !== path && !to.path.startsWith(`${path}/`);
      },
      (id) => {
        const to = target(id);
        if (to) void moveFile(root, path, within(to.path, name)).catch(failed);
      },
    );
  };
  return (
    <ItemMenu entries={entries}>
      <div
        id={`file:${key}`}
        role="treeitem"
        aria-level={row.depth + 1}
        aria-expanded={folder ? open : undefined}
        aria-selected={current}
        title={where === null ? undefined : path}
        // Dropping on a file is dropping in its folder.
        {...{ [DROP_ATTR]: folder ? key : fileKey(root, parentOf(path)) }}
        style={style}
        onPointerDown={drag}
        onClick={(event) => !renaming && onPick(row, { split: event.metaKey })}
        onDoubleClick={() => !renaming && !folder && onPick(row, { keep: true })}
        className={`group/row absolute inset-x-0 flex cursor-default items-center gap-1.5 rounded-control pr-2 text-[12.5px] ${
          over ? "bg-accent/15 text-ink" : current ? "bg-fill-strong text-ink" : "text-ink-2 hover:bg-fill data-[state=open]:bg-fill"
        } ${cursor ? "group-focus-visible/tree:ring-1 group-focus-visible/tree:ring-accent/60 group-focus-visible/tree:ring-inset" : ""} ${ignored ? "opacity-50" : ""}`}
      >
        {where === null && (
          <ChevronRight size={12} strokeWidth={2} className={`shrink-0 text-ink-3 transition-transform duration-150 ${folder ? "" : "invisible"} ${open ? "rotate-90" : ""}`} />
        )}
        <Icon {...ICON} />
        {renaming ? (
          <NameField
            name={name}
            onDone={(next) => {
              useNaming.setState({ renaming: null });
              if (next && next !== name) void moveFile(root, path, within(parentOf(path), next)).catch(failed);
            }}
          />
        ) : (
          <>
            <span className={`truncate ${where === null ? "min-w-0 flex-1" : "max-w-[70%] shrink-0"} ${shown ? shown.color : ""}`}>{name}</span>
            {where !== null && <span className="min-w-0 flex-1 truncate text-[11px] text-ink-3">{where}</span>}
            <span className="flex min-w-4 shrink-0 items-center justify-end gap-1 group-hover/row:hidden group-has-[[data-state=open]]/row:hidden">
              {unsaved && <span title="Not saved" className="size-1.5 rounded-full bg-ink-2" />}
              {changed && !open && <span title="Has changes" className="size-1.5 rounded-full bg-warn/70" />}
              {shown && (
                <span title={shown.label} className={`text-[11px] ${shown.color}`}>
                  {shown.letter}
                </span>
              )}
            </span>
            <MoreButton entries={entries} className="hidden group-hover/row:flex data-[state=open]:flex" />
          </>
        )}
      </div>
    </ItemMenu>
  );
}

function rowMenu({ root, path, folder, key }: TreeRow, split: () => void): MenuEntry[] {
  const inside = { root, folder: folder ? path : parentOf(path) };
  const full = path ? `${root}/${path}` : root;
  const copy = (text: string) => void navigator.clipboard.writeText(text).then(() => toast("Copied"));
  const outside = (where: "finder" | "terminal" | "app") => void hostCall("system.open", { path: full, in: where }).catch(failed);
  return [
    !folder && { label: "Open in a new split", icon: Columns2, shortcut: "⌘↵", onSelect: split },
    !folder && { label: "Open in its app", icon: ExternalLink, onSelect: () => outside("app") },
    "-",
    { label: "New file", icon: FilePlus, onSelect: () => startNew([root], "file", inside) },
    { label: "New folder", icon: FolderPlus, onSelect: () => startNew([root], "folder", inside) },
    "-",
    { label: "Copy path", icon: Copy, onSelect: () => copy(full) },
    path && { label: "Copy path in the project", icon: Copy, onSelect: () => copy(path) },
    { label: "Show in Finder", icon: FolderOpen, onSelect: () => outside("finder") },
    { label: "Open in Terminal", icon: SquareTerminal, onSelect: () => outside("terminal") },
    "-",
    path && { label: "Rename", icon: Pencil, shortcut: "F2", onSelect: () => useNaming.setState({ renaming: key, making: null }) },
    path && { label: "Move to Trash", icon: Trash2, shortcut: "⌘⌫", danger: true, onSelect: () => deleteFile(root, path, folder) },
  ];
}

/** A name being typed. Return or leaving the field takes it; Esc doesn't. */
function NameField({ name, onDone }: { name: string; onDone: (name: string | null) => void }) {
  const [value, setValue] = useState(name);
  const field = useRef<HTMLInputElement>(null);
  const done = useRef(false);
  useFocusAfterMenu(field);
  const finish = (save: boolean) => {
    if (done.current) return;
    done.current = true;
    onDone(save ? value.trim().replaceAll(/^\/+|\/+$/g, "") || null : null);
  };
  return (
    <input
      ref={field}
      autoFocus
      value={value}
      aria-label="Name"
      spellCheck={false}
      // What comes before the ending is what usually changes.
      onFocus={(event) => event.currentTarget.setSelectionRange(0, name.lastIndexOf(".") > 0 ? name.lastIndexOf(".") : name.length)}
      onChange={(event) => setValue(event.target.value)}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Enter") finish(true);
        else if (event.key === "Escape") finish(false);
      }}
      onBlur={() => finish(true)}
      className="relative h-[22px] min-w-0 flex-1 rounded-xs border border-accent/60 bg-surface px-1.5 text-[12.5px] text-ink outline-none"
    />
  );
}

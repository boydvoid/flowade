// The designs, their pages and the components of a project as the lines of the list beside an open one.
import type { Canvas, CanvasFrame, DesignFolder } from "@shared/protocol";

export type DesignRow = { key: string; depth: number; name: string } & (
  | { kind: "part"; open: boolean; count: number }
  | { kind: "folder"; open: boolean; count: number }
  | { kind: "design"; open: boolean; canvas: Canvas }
  | { kind: "frame"; canvas: Canvas; frame: CanvasFrame }
  | { kind: "all"; canvas: Canvas | null }
  | { kind: "styles"; canvas: Canvas }
);

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, undefined, { numeric: true });

/** `isOpen` says whether a line that folds is open, given what it is when nobody has touched it. */
export function designRows(canvases: Canvas[], folders: DesignFolder[], projectId: string, isOpen: (key: string, normally: boolean) => boolean): DesignRow[] {
  const mine = canvases.filter((c) => c.projectId === projectId);
  const designs = mine.filter((c) => c.kind === "pages");
  const shared = mine.filter((c) => c.kind === "components");
  const out: DesignRow[] = [];

  /** Things in their folders, and then those in none. A folder with nothing in it isn't listed. */
  function filed<T>(all: { id: string; parentId: string | null; name: string }[], things: T[], folderOf: (thing: T) => string | null | undefined, keys: string, depth: number, normally: boolean, add: (thing: T, depth: number) => void) {
    const known = new Set(all.map((f) => f.id));
    const over = (id: string | null | undefined) => (id && known.has(id) ? id : null);
    const count = (id: string): number => things.filter((t) => folderOf(t) === id).length + all.filter((f) => f.parentId === id).reduce((sum, f) => sum + count(f.id), 0);
    const walk = (parent: string | null, at: number) => {
      for (const folder of all.filter((f) => over(f.parentId) === parent).toSorted(byName)) {
        const holds = count(folder.id);
        if (!holds) continue;
        const key = `${keys}${folder.id}`;
        const open = isOpen(key, normally);
        out.push({ kind: "folder", key, name: folder.name, depth: at, open, count: holds });
        if (open) walk(folder.id, at + 1);
      }
      for (const thing of things) if (over(folderOf(thing)) === parent) add(thing, at);
    };
    walk(null, depth);
  }

  const partOpen = isOpen("part:designs", true);
  out.push({ kind: "part", key: "part:designs", name: "Designs", depth: 0, open: partOpen, count: designs.length });
  if (partOpen) {
    out.push({ kind: "all", key: "all", name: "All designs", depth: 0, canvas: null });
    filed(folders.filter((f) => f.projectId === projectId), designs.toSorted(byName), (c) => c.folderId, "folder:", 0, true, (canvas, depth) => {
      const open = isOpen(canvas.id, false);
      out.push({ kind: "design", key: canvas.id, name: canvas.name, depth, open, canvas });
      // Pages stay in the order they are in on the canvas.
      if (open)
        filed(canvas.folders, canvas.frames, (f) => f.folderId, `${canvas.id}/`, depth + 1, true, (frame, at) =>
          out.push({ kind: "frame", key: frameKey(canvas.id, frame.id), name: frame.name, depth: at, canvas, frame }),
        );
    });
  }
  for (const canvas of shared) {
    const key = `part:${canvas.id}`;
    const open = isOpen(key, true);
    // Each folder of a project has its own.
    const name = shared.length > 1 ? `Components in ${canvas.root.split("/").pop()}` : "Components";
    out.push({ kind: "part", key, name, depth: 0, open, count: canvas.frames.length });
    if (!open) continue;
    out.push({ kind: "styles", key: `styles:${canvas.root}`, name: "Styles", depth: 0, canvas });
    out.push({ kind: "all", key: `all:${canvas.id}`, name: "All components", depth: 0, canvas });
    filed(canvas.folders, canvas.frames.toSorted(byName), (f) => f.folderId, `${canvas.id}/`, 0, false, (frame, depth) =>
      out.push({ kind: "frame", key: frameKey(canvas.id, frame.id), name: frame.name, depth, canvas, frame }),
    );
  }
  return out;
}

export const frameKey = (canvasId: string, frameId: string) => `${canvasId}#${frameId}`;

/** The lines that have to be open for a page or component, or a design, to be in the list. */
export function linesOver(canvases: Canvas[], folders: DesignFolder[], canvasId: string, frameId: string | null): string[] {
  const canvas = canvases.find((c) => c.id === canvasId);
  if (!canvas) return [];
  const over = (all: { id: string; parentId: string | null }[], id: string | null | undefined, keys: string): string[] => {
    const folder = all.find((f) => f.id === id);
    return folder ? [`${keys}${folder.id}`, ...over(all.filter((f) => f !== folder), folder.parentId, keys)] : [];
  };
  const inside = over(canvas.folders, canvas.frames.find((f) => f.id === frameId)?.folderId, `${canvas.id}/`);
  if (canvas.kind === "components") return [`part:${canvas.id}`, ...inside];
  return ["part:designs", ...over(folders, canvas.folderId, "folder:"), canvas.id, ...inside];
}

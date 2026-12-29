// What the design list shows (design/components/DesignTree.html): designs with their pages, and the
// components, each in folders or grouped some other way. src/components/design/tree.tsx draws it.
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Canvas, CanvasFrame, DesignFolder } from "@shared/protocol";

/** A folder in any part of the list. */
export type Folder = { id: string; name: string; parentId: string | null };

/** The designs, or the id of the canvas whose pages or components it is about. */
export type Scope = string;
export const DESIGNS: Scope = "designs";

/** A design, a page or a component. */
export type Thing = { key: string; scope: Scope; id: string; name: string; folderId: string | null; canvas: Canvas; frame: CanvasFrame | null; changed: string };

export type By = "folders" | "used" | "changed" | "none";

/** How each part of the list is grouped. */
export const useGrouping = create<{ designs: By; components: By; set: (patch: { designs?: By; components?: By }) => void }>()(
  persist((set) => ({ designs: "folders", components: "folders", set: (patch) => set(patch) }), { name: "flowade.design-groups" }),
);

const compare = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, undefined, { numeric: true });

export const designThing = (canvas: Canvas): Thing => ({ key: `design:${canvas.id}`, scope: DESIGNS, id: canvas.id, name: canvas.name, folderId: canvas.folderId, canvas, frame: null, changed: canvas.updatedAt });
/** A canvas's pages in the order they sit on it, or the components by name. */
export function frameThings(canvas: Canvas): Thing[] {
  const things = canvas.frames.map((frame): Thing => ({ key: `frame:${canvas.id}/${frame.id}`, scope: canvas.id, id: frame.id, name: frame.name, folderId: frame.folderId ?? null, canvas, frame, changed: canvas.changed[frame.id] ?? canvas.updatedAt }));
  return canvas.kind === "components" ? things.sort(compare) : things.sort((a, b) => a.frame!.y - b.frame!.y || a.frame!.x - b.frame!.x);
}

export type Branch = { folder: Folder; depth: number; open: boolean; count: number } | { thing: Thing; depth: number };

/** Everything in or under a folder. */
const countIn = (folders: Folder[], things: Thing[], id: string): number =>
  things.filter((t) => t.folderId === id).length + folders.filter((f) => f.parentId === id).reduce((sum, f) => sum + countIn(folders, things, f.id), 0);

/** The folders, each with what is in it when it is open, and then what is in none. */
export function inFolders(folders: Folder[], things: Thing[], open: (id: string) => boolean, depth = 0): Branch[] {
  const known = new Set(folders.map((f) => f.id));
  const out: Branch[] = [];
  const walk = (parentId: string | null, depth: number) => {
    for (const folder of folders.filter((f) => f.parentId === parentId).sort(compare)) {
      const shows = open(folder.id);
      out.push({ folder, depth, open: shows, count: countIn(folders, things, folder.id) });
      if (shows) walk(folder.id, depth + 1);
    }
    for (const thing of things) if ((thing.folderId && known.has(thing.folderId) ? thing.folderId : null) === parentId) out.push({ thing, depth });
  };
  walk(null, depth);
  return out;
}

export type Grouped = { id: string; name: string; things: Thing[] };

const DAY = 86_400_000;
/** By when each last changed. */
export function byAge(things: Thing[], now = Date.now()): Grouped[] {
  const midnight = new Date(now).setHours(0, 0, 0, 0);
  const groups: Grouped[] = [
    { id: "today", name: "Today", things: [] },
    { id: "week", name: "This week", things: [] },
    { id: "month", name: "This month", things: [] },
    { id: "earlier", name: "Earlier", things: [] },
  ];
  for (const thing of [...things].sort((a, b) => b.changed.localeCompare(a.changed))) {
    const at = Date.parse(thing.changed);
    groups[at >= midnight ? 0 : at >= midnight - 6 * DAY ? 1 : at >= midnight - 29 * DAY ? 2 : 3]!.things.push(thing);
  }
  return groups.filter((g) => g.things.length > 0);
}

const nameOf = (file: string) => file.split("/").pop()!.replace(".html", "");

/** The designs that show each component, by its name: on a page, or through another component. */
export function shownIn(components: Canvas): (name: string) => Set<string> {
  return (name) => {
    const slugs = new Set<string>();
    const seen = new Set([name]);
    // Sets visit what's added while looping, so this reaches every component around it.
    for (const at of seen)
      for (const file of components.usedIn[at] ?? []) {
        if (file.startsWith("components/")) seen.add(nameOf(file));
        else slugs.add(file.split("/")[0]!);
      }
    return slugs;
  };
}

/** By the design they are used in, when that is a single one. */
export function byUse(components: Canvas, things: Thing[], designs: Canvas[]): Grouped[] {
  const used = shownIn(components);
  const several: Grouped = { id: "several", name: "In several designs", things: [] };
  const none: Grouped = { id: "unused", name: "Not used on a page", things: [] };
  const each = designs.filter((d) => d.root === components.root).sort(compare).map((d): Grouped & { slug: string } => ({ id: d.id, slug: d.slug, name: d.name, things: [] }));
  for (const thing of things) {
    const slugs = [...used(nameOf(thing.frame!.file))].filter((slug) => each.some((d) => d.slug === slug));
    (slugs.length > 1 ? several : slugs.length ? each.find((d) => d.slug === slugs[0])! : none).things.push(thing);
  }
  return [several, ...each, none].filter((g) => g.things.length > 0);
}

/** Whether these can go in a folder of `scope`, or in none of them. */
export function fits(moving: { things: Thing[]; folder?: Folder & { scope: Scope; root?: string } }, scope: Scope, to: string | null, folders: Folder[]): boolean {
  if (moving.folder) {
    if (moving.folder.scope !== scope || moving.folder.parentId === to) return false;
    const seen = new Set<string>();
    for (let at = to; at && !seen.has(at); at = folders.find((f) => f.id === at)?.parentId ?? null) {
      if (at === moving.folder.id) return false;
      seen.add(at);
    }
  }
  if (!moving.things.every((t) => t.scope === scope)) return false;
  // A folder for designs only takes what is in its own project folder.
  const root = scope === DESIGNS && to ? (folders.find((f) => f.id === to) as DesignFolder | undefined)?.root : undefined;
  if (root && (moving.folder ? moving.folder.root !== root : moving.things.some((t) => t.canvas.root !== root))) return false;
  return Boolean(moving.folder) || moving.things.some((t) => t.folderId !== to);
}

/** What was picked with ⌘ or ⇧, all of one scope. `from` is where ⇧ starts. */
export function pick(picked: Set<string>, from: string | null, key: string, how: "one" | "range", order: Thing[]): Set<string> {
  const thing = order.find((t) => t.key === key);
  if (!thing) return picked;
  const same = (k: string) => order.some((t) => t.key === k && t.scope === thing.scope);
  if (how === "range" && from && same(from)) {
    const [a, b] = [from, key].map((k) => order.findIndex((t) => t.key === k)).sort((x, y) => x - y) as [number, number];
    return new Set(order.slice(a, b + 1).filter((t) => t.scope === thing.scope).map((t) => t.key));
  }
  const next = new Set([...picked].filter(same));
  // The one that is open counts as the first.
  if (!next.size && from && from !== key && same(from)) next.add(from);
  if (!next.delete(key)) next.add(key);
  return next;
}

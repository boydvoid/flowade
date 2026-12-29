// A project's files as the rows the sidebar shows, and the names files go by there.
import type { FileEntry, FileMark } from "@shared/protocol";

/** One file or folder, as a single string. "" is the project folder itself. */
export const fileKey = (root: string, path: string) => `${root}\n${path}`;
export function fromKey(key: string): { root: string; path: string } {
  const at = key.indexOf("\n");
  return { root: key.slice(0, at), path: key.slice(at + 1) };
}

export const nameOf = (path: string) => path.slice(path.lastIndexOf("/") + 1);
export const parentOf = (path: string) => (path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "");
export const within = (folder: string, name: string) => (folder ? `${folder}/${name}` : name);

/** Every folder around a path, outermost first, without the project folder itself. */
export function foldersAbove(path: string): string[] {
  const parts = path.split("/").slice(0, -1);
  return parts.map((_, i) => parts.slice(0, i + 1).join("/"));
}

/** Where a path is once `from` has become `to`. Null when it isn't that or inside it. */
export function movedPath(path: string, from: string, to: string): string | null {
  if (path === from) return to;
  return path.startsWith(`${from}/`) ? to + path.slice(from.length) : null;
}

export type TreeRow = {
  key: string;
  root: string;
  path: string;
  name: string;
  depth: number;
  folder: boolean;
  open: boolean;
  ignored: boolean;
};

/** The folders whose contents show: open ones that only have open folders around them. */
export function shownFolders(roots: string[], open: string[]): { root: string; path: string }[] {
  const has = new Set(open);
  const several = roots.length > 1;
  return roots.flatMap((root) => {
    if (several && !has.has(fileKey(root, ""))) return [];
    const inside = open
      .map(fromKey)
      .filter((f) => f.root === root && f.path && foldersAbove(f.path).every((above) => has.has(fileKey(root, above))));
    return [{ root, path: "" }, ...inside];
  });
}

/** The rows, top to bottom. A project with one folder starts at what is in it. */
export function treeRows(roots: string[], open: string[], entriesOf: (key: string) => FileEntry[] | undefined): TreeRow[] {
  const has = new Set(open);
  const rows: TreeRow[] = [];
  const walk = (root: string, folder: string, depth: number, dimmed: boolean) => {
    for (const entry of entriesOf(fileKey(root, folder)) ?? []) {
      const path = within(folder, entry.name);
      const key = fileKey(root, path);
      const isOpen = entry.folder && has.has(key);
      const ignored = dimmed || entry.ignored;
      rows.push({ key, root, path, name: entry.name, depth, folder: entry.folder, open: isOpen, ignored });
      if (isOpen) walk(root, path, depth + 1, ignored);
    }
  };
  for (const root of roots) {
    if (roots.length === 1) {
      walk(root, "", 0, false);
      continue;
    }
    const key = fileKey(root, "");
    rows.push({ key, root, path: "", name: nameOf(root), depth: 0, folder: true, open: has.has(key), ignored: false });
    if (has.has(key)) walk(root, "", 1, false);
  }
  return rows;
}

/** What Git says of each file, and the folders with a change somewhere in them. */
export function marksByPath(root: string, marks: FileMark[]): { files: Map<string, FileMark["status"]>; folders: Set<string> } {
  const files = new Map<string, FileMark["status"]>();
  const folders = new Set<string>();
  for (const { path, status } of marks) {
    files.set(fileKey(root, path), status);
    for (const folder of ["", ...foldersAbove(path)]) folders.add(fileKey(root, folder));
  }
  return { files, folders };
}

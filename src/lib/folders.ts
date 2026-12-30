// Folders for notes: the queries, and which are open in the lists. Also the tree that folders
// form, which designs (lib/designs.ts) use too.
import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { create } from "zustand";
import { FoldersChangedMessage, type NoteFolder, type Params } from "@shared/protocol";
import { hostCall } from "./host";

export const foldersKey = ["folders"] as const;

export function useFolders() {
  return useQuery({ queryKey: foldersKey, queryFn: async () => (await hostCall("folders.list", {})).folders });
}

/** What a folder needs for a place in the tree. */
export type AnyFolder = Pick<NoteFolder, "id" | "projectId" | "parentId" | "name">;

const byName = (a: AnyFolder, b: AnyFolder) => a.name.localeCompare(b.name, undefined, { numeric: true });

function upsertFolder(client: QueryClient, folder: NoteFolder) {
  client.setQueryData<NoteFolder[]>(foldersKey, (list) => list && [...list.filter((f) => f.id !== folder.id), folder]);
}

export function useCreateFolder() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (p: Params<"folders.create">) => hostCall("folders.create", p),
    onSuccess: (folder) => upsertFolder(client, folder),
  });
}

/** Applies a host event about folders. True when it was one. */
export function handleFolderEvent(client: QueryClient, method: string | undefined, params: unknown): boolean {
  if (method !== "folders.changed") return false;
  const parsed = FoldersChangedMessage.safeParse(params);
  if (parsed.success) client.setQueryData<NoteFolder[]>(foldersKey, parsed.data.folders);
  return true;
}

export type FolderRow<F extends AnyFolder = NoteFolder> = { folder: F; depth: number };

/** A project's folders as a list, each followed by the ones inside it. `open` leaves out what a closed folder holds. */
export function folderRows<F extends AnyFolder>(folders: F[], projectId: string | null, open?: (id: string) => boolean): FolderRow<F>[] {
  const mine = folders.filter((f) => f.projectId === projectId).sort(byName);
  const out: FolderRow<F>[] = [];
  const walk = (parentId: string | null, depth: number) => {
    for (const folder of mine.filter((f) => f.parentId === parentId)) {
      out.push({ folder, depth });
      if (!open || open(folder.id)) walk(folder.id, depth + 1);
    }
  };
  walk(null, 0);
  return out;
}

/** "Specs / Old", or null for a note in no folder. */
export function folderLabel(folders: AnyFolder[], id: string | null): string | null {
  const names: string[] = [];
  for (let at = folders.find((f) => f.id === id); at; at = folders.find((f) => f.id === at!.parentId)) names.unshift(at.name);
  return names.length ? names.join(" / ") : null;
}

const STORED = "flowade.closedFolders";

function stored(): string[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(STORED) ?? "[]");
    return Array.isArray(list) ? list.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

/** Folders the person has closed. A new one starts open. */
export const useClosedFolders = create<{ closed: string[]; setOpen: (id: string, open: boolean) => void }>((set, get) => ({
  closed: typeof localStorage === "undefined" ? [] : stored(),
  setOpen: (id, open) => {
    const closed = open ? get().closed.filter((c) => c !== id) : [...new Set([...get().closed, id])];
    set({ closed });
    localStorage.setItem(STORED, JSON.stringify(closed));
  },
}));

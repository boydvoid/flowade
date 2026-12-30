// Notes in the UI: TanStack Query over the host, kept live by the host's note events.
// Note bodies don't go through the query cache: the open editor binds a Yjs document
// (see components/notes/editor.tsx) that `note.update` events feed directly.
import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import {
  ArtifactChangedMessage,
  NoteChangedMessage,
  NoteUpdateMessage,
  type Artifact,
  type Note,
  type Params,
} from "@shared/protocol";
import { hostCall } from "./host";

export const notesKey = ["notes"] as const;
export const historyKey = (id: string) => ["noteHistory", id] as const;
export const noteLinksKey = (id: string) => ["noteLinks", id] as const;
export const artifactsKey = (noteId: string) => ["artifacts", noteId] as const;

export function useNotes() {
  return useQuery({ queryKey: notesKey, queryFn: async () => (await hostCall("notes.list", {})).notes });
}

export function useNoteHistory(id: string | null) {
  return useQuery({
    queryKey: historyKey(id ?? ""),
    queryFn: async () => (await hostCall("notes.history", { id: id! })).versions,
    enabled: Boolean(id),
  });
}

export function useNoteLinks(id: string | null) {
  return useQuery({
    queryKey: noteLinksKey(id ?? ""),
    queryFn: async () => (await hostCall("links.forNote", { noteId: id! })).links,
    enabled: Boolean(id),
  });
}

export function useArtifacts(noteId: string | null) {
  return useQuery({
    queryKey: artifactsKey(noteId ?? ""),
    queryFn: async () => (await hostCall("artifacts.list", { noteId: noteId! })).artifacts,
    enabled: Boolean(noteId),
    staleTime: Infinity,
  });
}

function upsertNote(client: QueryClient, note: Note) {
  client.setQueryData<Note[]>(notesKey, (list) => {
    if (!list) return list;
    return [note, ...list.filter((n) => n.id !== note.id)].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  });
}

export function useCreateNote() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (p: Params<"notes.create">) => hostCall("notes.create", p),
    onSuccess: (note) => upsertNote(client, note),
  });
}

export function useSetNote() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (p: Params<"notes.set">) => hostCall("notes.set", p),
    onSuccess: (note) => upsertNote(client, note),
  });
}

export function useDeleteNote() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => hostCall("notes.delete", { id }),
    onSuccess: (_, id) => client.setQueryData<Note[]>(notesKey, (list) => list?.filter((n) => n.id !== id)),
  });
}

export function useRestoreNote() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (p: Params<"notes.restore">) => hostCall("notes.restore", p),
    onSuccess: (note) => {
      upsertNote(client, note);
      void client.invalidateQueries({ queryKey: historyKey(note.id) });
    },
  });
}

export const artifactKey = (id: string) => ["artifact", id] as const;

/** One artifact, for a thread that shows it. */
export function useArtifact(id: string) {
  return useQuery({ queryKey: artifactKey(id), queryFn: async () => (await hostCall("artifacts.get", { id })).artifact, staleTime: Infinity });
}

export function useAskArtifact() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (p: Params<"artifacts.ask">) => hostCall("artifacts.ask", p),
    onSuccess: ({ artifact }) => upsertArtifact(client, artifact),
  });
}

function upsertArtifact(client: QueryClient, artifact: Artifact) {
  client.setQueryData<Artifact | null>(artifactKey(artifact.id), artifact);
  if (!artifact.noteId) return;
  client.setQueryData<Artifact[]>(artifactsKey(artifact.noteId), (list) =>
    list ? [...list.filter((a) => a.id !== artifact.id), artifact] : [artifact],
  );
}

// ── Live updates ──

type UpdateListener = (update: string, origin: string) => void;
const listeners = new Map<string, Set<UpdateListener>>();

/** Hears Yjs updates for a note, from agents and other editors. Returns the unsubscribe. */
export function onNoteUpdate(id: string, listener: UpdateListener) {
  const set = listeners.get(id) ?? new Set();
  set.add(listener);
  listeners.set(id, set);
  return () => {
    set.delete(listener);
    if (!set.size) listeners.delete(id);
  };
}

/** Applies a host event about notes. True when it was one. */
export function handleNoteEvent(client: QueryClient, method: string | undefined, params: unknown): boolean {
  if (method === "note.changed") {
    const parsed = NoteChangedMessage.safeParse(params);
    if (!parsed.success) return true;
    const { note, deleted } = parsed.data;
    if (deleted) client.setQueryData<Note[]>(notesKey, (list) => list?.filter((n) => n.id !== note.id));
    else upsertNote(client, note);
    void client.invalidateQueries({ queryKey: historyKey(note.id) });
    void client.invalidateQueries({ queryKey: noteLinksKey(note.id) });
    return true;
  }
  if (method === "note.update") {
    const parsed = NoteUpdateMessage.safeParse(params);
    if (parsed.success) {
      for (const listener of listeners.get(parsed.data.id) ?? []) listener(parsed.data.update, parsed.data.origin);
    }
    return true;
  }
  if (method === "artifact.changed") {
    const parsed = ArtifactChangedMessage.safeParse(params);
    if (!parsed.success) return true;
    const { artifact, deleted } = parsed.data;
    if (deleted) client.setQueryData<Artifact | null>(artifactKey(artifact.id), null);
    else upsertArtifact(client, artifact);
    if (!artifact.noteId) return true;
    if (deleted) {
      client.setQueryData<Artifact[]>(artifactsKey(artifact.noteId), (list) => list?.filter((a) => a.id !== artifact.id));
    }
    void client.invalidateQueries({ queryKey: noteLinksKey(artifact.noteId) });
    return true;
  }
  return false;
}

// ── Display helpers ──

/** The first line of a note's text that isn't its title, for the list. */
export function preview(note: Note): string {
  for (const raw of note.body.split("\n")) {
    const line = raw
      .replace(/:::artifact[^\n]*?:::/g, "")
      .replace(/\[ref [^\]]*label="([^"]*)"[^\]]*\]/g, "@$1")
      .replace(/^\s*(#+|[-*+]|\d+\.|>|- \[[ x]\])\s*/, "")
      .replace(/[*_`~]/g, "")
      .trim();
    if (line && line !== note.title && !line.startsWith("```")) return line;
  }
  return "";
}

/** "You", "Claude Code", "Codex", from an author id. */
export function authorName(author: string): string {
  if (author.startsWith("device:")) return "You";
  if (author.startsWith("agent:")) return author.split(":")[1] || "An agent";
  return author;
}

/** The thread an agent author worked in, when it was a FlowADE thread. */
export function authorThread(author: string): string | null {
  if (!author.startsWith("agent:")) return null;
  const id = author.split(":").slice(2).join(":");
  return id && id !== "outside" ? id : null;
}

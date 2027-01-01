// Documents in the UI: what agents wrote for the person to read, which the person knows as Artifacts. They are a mode of the project, and one can be
// beside another mode, such as the thread it was written in (design/components/Documents.html).
import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { FileText, Globe, type LucideIcon } from "lucide-react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DocumentChangedMessage, type Document } from "@shared/protocol";
import { hostCall } from "./host";
import { usePanels } from "./panels";
import { inSight, usePlaces } from "./places";

export const documentIcon = (format: Document["format"]): LucideIcon => (format === "html" ? Globe : FileText);

export const documentsKey = ["documents"] as const;

export function useDocuments() {
  return useQuery({ queryKey: documentsKey, queryFn: async () => (await hostCall("documents.list", {})).documents });
}

/** One version of a document, with the versions there were by then. A version never changes. While the next one loads, `keep` leaves the last on the screen. */
export function useDocumentText(id: string, version: number, keep = false) {
  return useQuery({
    queryKey: ["document", id, version],
    queryFn: () => hostCall("documents.get", { id, version }),
    staleTime: Infinity,
    placeholderData: keep ? keepPreviousData : undefined,
  });
}

function upsert(client: QueryClient, document: Document) {
  client.setQueryData<Document[]>(documentsKey, (list) => list && [document, ...list.filter((one) => one.id !== document.id)].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
}

export function useRestoreDocument() {
  const client = useQueryClient();
  return useMutation({ mutationFn: (p: { id: string; version: number }) => hostCall("documents.restore", p), onSuccess: (document) => upsert(client, document) });
}

/** A document on the screen, in an earlier version when that is given. */
export type Shown = { id: string; version: number | null };

type State = {
  /** The one beside the screen, by project. */
  open: Record<string, Shown | undefined>;
  /** How wide the person made it, in pixels. */
  width: number;
  show: (project: string, shown: Shown) => void;
  close: (project: string) => void;
  setWidth: (width: number) => void;
};

export const WIDTH = 520;
export const NARROWEST = 300;

export const useDocumentsPanel = create<State>()(
  persist(
    (set, get) => ({
      open: {},
      width: WIDTH,
      show: (project, shown) => set({ open: { ...get().open, [project]: shown } }),
      close: (project) => {
        const { [project]: _, ...open } = get().open;
        set({ open });
      },
      setWidth: (width) => set({ width: Math.max(NARROWEST, Math.round(width)) }),
    }),
    { name: "flowade.documents", partialize: ({ open, width }) => ({ open, width }) },
  ),
);

/** The one beside the screen. Documents, and a page such as Settings, have the screen to themselves. */
export function useDocumentBeside(): Shown | undefined {
  const project = usePanels((s) => s.project);
  const alone = usePlaces((s) => s.page || s.at === "documents");
  const shown = useDocumentsPanel((s) => (project === null ? undefined : s.open[project]));
  const { data } = useDocuments();
  // One that was deleted is gone, and comes back with Undo.
  const gone = data && !data.some((one) => one.id === shown?.id);
  return alone || !shown?.id || gone ? undefined : shown;
}

/** The one in the mode Documents, while that is on the screen. */
function inMode({ panels, panes }: Pick<ReturnType<typeof usePanels.getState>, "panels" | "panes">) {
  const key = panes.find((p) => p.id === "documents")?.active;
  const content = panels.find((p) => p.key === key)?.content;
  return content?.kind === "document" ? content : undefined;
}

/** The one the person can see, in its mode or beside another. */
export function useShownDocument(): Shown | undefined {
  const at = usePlaces((s) => inSight(s) === "documents");
  const open = usePanels(inMode);
  const beside = useDocumentBeside();
  return at ? open && { id: open.id, version: open.version ?? null } : beside;
}
export function documentInSight(): { id: string } | undefined {
  const places = usePlaces.getState();
  const { project } = usePanels.getState();
  if (places.page || project === null) return undefined;
  return places.at === "documents" ? inMode(usePanels.getState()) : useDocumentsPanel.getState().open[project];
}

/** Shows one beside what is on the screen, or in Documents when the person is there. */
export function showDocument({ id, projectId }: Document, version: number | null = null) {
  if (inSight(usePlaces.getState()) === "documents") usePanels.getState().open({ kind: "document", id, ...(version !== null && { version }) });
  else useDocumentsPanel.getState().show(projectId, { id, version });
}

const listeners = new Set<(document: Document) => void>();
/** Hears of what agents write and change. Returns the unsubscribe. */
export function onDocumentChange(listener: (document: Document) => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Applies a host event about documents. True when it was one. */
export function handleDocumentEvent(client: QueryClient, method: string | undefined, params: unknown): boolean {
  if (method !== "document.changed") return false;
  const parsed = DocumentChangedMessage.safeParse(params);
  if (!parsed.success) return true;
  const { document, deleted, fresh, byAgent } = parsed.data;
  if (deleted) client.setQueryData<Document[]>(documentsKey, (list) => list?.filter((one) => one.id !== document.id));
  else upsert(client, document);
  // A new one opens by itself only where its thread is.
  const { project, chat } = usePanels.getState();
  if (fresh && project === document.projectId && chat.threadId === document.threadId && !usePlaces.getState().page) showDocument(document);
  if (byAgent) for (const listener of listeners) listener(document);
  return true;
}

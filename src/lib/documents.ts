// Documents in the UI: what agents wrote for the person to read, and the panel beside the modes that shows them
// (design/components/Documents.html). Each project has its own open in it.
import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DocumentChangedMessage, type Document } from "@shared/protocol";
import { hostCall } from "./host";
import { usePanels } from "./panels";
import { usePlaces } from "./places";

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

/** What the panel shows: one document, in an earlier version when that is given, or the list. */
export type Shown = { id: string | null; version: number | null };
const LIST: Shown = { id: null, version: null };

type State = {
  /** By project. One without isn't open. */
  open: Record<string, Shown | undefined>;
  /** How wide the person made it, in pixels. */
  width: number;
  show: (project: string, shown?: Shown) => void;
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
      show: (project, shown = LIST) => set({ open: { ...get().open, [project]: shown } }),
      close: (project) => {
        const { [project]: _, ...open } = get().open;
        set({ open });
      },
      setWidth: (width) => set({ width: Math.max(NARROWEST, Math.round(width)) }),
    }),
    { name: "flowade.documents", partialize: ({ open, width }) => ({ open, width }) },
  ),
);

/** What the panel shows in the project the person is in. Undefined while it is closed. */
export const useShownDocument = () => {
  const project = usePanels((s) => s.project);
  return useDocumentsPanel((s) => (project === null ? undefined : s.open[project]));
};

/** Applies a host event about documents. True when it was one. */
export function handleDocumentEvent(client: QueryClient, method: string | undefined, params: unknown): boolean {
  if (method !== "document.changed") return false;
  const parsed = DocumentChangedMessage.safeParse(params);
  if (!parsed.success) return true;
  const { document, deleted, fresh } = parsed.data;
  if (deleted) client.setQueryData<Document[]>(documentsKey, (list) => list?.filter((one) => one.id !== document.id));
  else upsert(client, document);
  // A new one opens by itself only beside the thread it was written in.
  const { project, chat } = usePanels.getState();
  if (fresh && project === document.projectId && chat.threadId === document.threadId && !usePlaces.getState().page) {
    useDocumentsPanel.getState().show(document.projectId, { id: document.id, version: null });
  }
  return true;
}

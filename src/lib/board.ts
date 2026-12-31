// The board of a project in the UI: its cards and tags from the host, and what the person does with them. The
// rules for cards and tags are in shared/board.ts. ./board-events keeps it live, and ./board-view has how it is laid out.
import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { threadTagId, threadTags, type Board, type Card } from "@shared/board";
import type { Params, Thread } from "@shared/protocol";
import { toast } from "@/components/overlays";
import { changed } from "./board-edits";
import { boardKey, historyKey } from "./board-events";
import { useBoardViews } from "./board-view";
import { hostCall } from "./host";
import { usePanels } from "./panels";
import { useThreads } from "./threads";

/** A project's board, with the tags of its threads. */
export function useBoard(projectId: string | null): { board: Board | undefined; threads: Map<string, Thread>; error: Error | null; refetch: () => void } {
  const { data, error, refetch } = useQuery({ queryKey: boardKey(projectId ?? ""), queryFn: () => hostCall("board.get", { projectId: projectId! }), enabled: Boolean(projectId) });
  const all = useThreads().data;
  const threads = useMemo(() => new Map((all ?? []).map((thread) => [thread.id, thread])), [all]);
  const board = useMemo(() => data && { ...data, tags: [...data.tags, ...threadTags(data, all ?? [])] }, [data, all]);
  return { board, threads, error, refetch: () => void refetch() };
}

export function useCardHistory(cardId: string) {
  return useQuery({ queryKey: historyKey(cardId), queryFn: async () => (await hostCall("cards.history", { id: cardId })).events });
}

const said = (failure: Error) => toast(failure.message);

/** What the person does with a board. `board.changed` brings the rest. */
export function useBoardActions(projectId: string) {
  const client = useQueryClient();
  const again = () => void client.invalidateQueries({ queryKey: boardKey(projectId) });
  const add = useMutation({ mutationFn: (p: Omit<Params<"cards.create">, "projectId">) => hostCall("cards.create", { projectId, ...p }), onError: said, onSuccess: again });
  const update = useMutation({
    mutationFn: (p: Params<"cards.update">) => hostCall("cards.update", p),
    onMutate: (p) => client.setQueryData<Board>(boardKey(projectId), (board) => board && changed(board, p)),
    onError: (failure) => (said(failure), again()),
  });
  const putBack = useMutation({ mutationFn: (id: string) => hostCall("cards.undelete", { id }), onError: said, onSuccess: again });
  const remove = useMutation({
    mutationFn: (card: Card) => hostCall("cards.delete", { id: card.id }),
    onSuccess: (_, card) => (again(), toast(`Deleted ${card.key}`, { label: "Undo", run: () => putBack.mutate(card.id) })),
    onError: said,
  });
  const addTag = useMutation({ mutationFn: (p: Omit<Params<"tags.create">, "projectId">) => hostCall("tags.create", { projectId, ...p }), onError: said, onSuccess: again });
  const updateTag = useMutation({ mutationFn: (p: Params<"tags.update">) => hostCall("tags.update", p), onError: said, onSuccess: again });
  const removeTag = useMutation({ mutationFn: (id: string) => hostCall("tags.delete", { id }), onError: said, onSuccess: again });
  const addType = useMutation({ mutationFn: (p: Omit<Params<"tagTypes.create">, "projectId">) => hostCall("tagTypes.create", { projectId, ...p }), onError: said, onSuccess: again });
  const removeType = useMutation({ mutationFn: (id: string) => hostCall("tagTypes.delete", { id }), onError: said, onSuccess: again });
  return { add, update, remove, addTag, updateTag, removeTag, addType, removeType };
}

/** Goes to a project's board: to a card, or to the cards of a thread. */
export function openBoard(board: Board, at: { card?: Card; threadId?: string }) {
  const { projectId, types } = board;
  const type = types.find((one) => one.kind === "thread");
  usePanels.getState().setProject(projectId);
  useBoardViews.getState().set(projectId, {
    tags: false,
    open: at.card?.key ?? null,
    rules: at.threadId && type ? [{ typeId: type.id, not: false, tagIds: [threadTagId(at.threadId)] }] : [],
  });
  usePanels.getState().open({ kind: "board" });
}

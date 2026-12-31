// Keeps the boards that were loaded up to date with the host's `board.changed`.
import type { QueryClient } from "@tanstack/react-query";
import { BoardChangedMessage } from "@shared/board";

export const boardKey = (projectId: string) => ["board", projectId] as const;
export const historyKey = (cardId: string) => ["cardHistory", cardId] as const;

const listeners = new Set<(projectId: string, by: string) => void>();
/** Hears of changes to any board. Returns the unsubscribe. */
export function onBoardChange(listener: (projectId: string, by: string) => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Applies a host event about a board. True when it was one. */
export function handleBoardEvent(client: QueryClient, method: string | undefined, params: unknown): boolean {
  if (method !== "board.changed") return false;
  const parsed = BoardChangedMessage.safeParse(params);
  if (!parsed.success) return true;
  const { projectId, by } = parsed.data;
  void client.invalidateQueries({ queryKey: boardKey(projectId) });
  void client.invalidateQueries({ queryKey: ["cardHistory"] });
  for (const listener of listeners) listener(projectId, by);
  return true;
}

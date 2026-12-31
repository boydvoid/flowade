// How the person has each project's board laid out, what it is filtered by, and the card that is open.
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Rule } from "@shared/board";

export type BoardView = {
  layout: "cards" | "list";
  /** The name of the type the columns are. */
  by: string;
  rules: Rule[];
  /** The key of the card beside the board. */
  open: string | null;
  /** The tags of the project are on the screen, in place of the cards. */
  tags: boolean;
};
const FRESH: BoardView = { layout: "cards", by: "Status", rules: [], open: null, tags: false };

type Views = { byProject: Record<string, BoardView>; set: (projectId: string, patch: Partial<BoardView>) => void };
export const useBoardViews = create<Views>()(
  persist(
    (set) => ({
      byProject: {},
      set: (projectId, patch) => set(({ byProject }) => ({ byProject: { ...byProject, [projectId]: { ...(byProject[projectId] ?? FRESH), ...patch } } })),
    }),
    {
      name: "flowade.board",
      // Filters, and the card that is open, are for now.
      partialize: ({ byProject }) => ({ byProject: Object.fromEntries(Object.entries(byProject).map(([id, { layout, by }]) => [id, { ...FRESH, layout, by }])) }),
    },
  ),
);
export const useBoardView = (projectId: string | null) => useBoardViews((s) => (projectId && s.byProject[projectId]) || FRESH);

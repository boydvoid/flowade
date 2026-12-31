import { create } from "zustand";
import type { Thread } from "@shared/protocol";
import { usePanels, type SettingsTab } from "./panels";
import type { SectionId } from "./sections";

export type { SettingsTab };

type AppState = {
  /** The details column beside an open note. */
  noteDetails: boolean;
  openSection: (id: SectionId) => void;
  openProjects: () => void;
  openImport: () => void;
  closeImport: () => void;
  openSettings: (tab?: SettingsTab) => void;
  openThread: (id: string) => void;
  /** A new thread, for the project the person is in or for this one. */
  newThread: (projectId?: string) => void;
  /** The thread that the new one is going to be a sub thread of. */
  subOf: string | null;
  newSubThread: (parent: Pick<Thread, "id" | "projectId">) => void;
  openNote: (id: string | null) => void;
  toggleNoteDetails: () => void;
};

// Navigation goes through panels.
const panels = () => usePanels.getState();

export const useApp = create<AppState>((set) => ({
  noteDetails: false,
  subOf: null,
  openSection: (id) => panels().focusArea(id),
  openProjects: () => panels().open({ kind: "projects" }),
  openImport: () => panels().open({ kind: "import" }),
  closeImport: () => {
    const found = panels().panels.find((p) => p.content.kind === "import");
    if (found) panels().close(found.key);
  },
  openSettings: (tab = "providers") => panels().open({ kind: "settings", tab }),
  openThread: (id) => panels().open({ kind: "thread", id }),
  newThread: (projectId) => {
    if (projectId) panels().setProject(projectId);
    panels().open({ kind: "thread", id: null });
    set({ subOf: null });
  },
  newSubThread: ({ id, projectId }) => {
    panels().setProject(projectId);
    panels().open({ kind: "thread", id: null });
    set({ subOf: id });
  },
  openNote: (id) => {
    if (id) panels().open({ kind: "note", id });
  },
  toggleNoteDetails: () => set((state) => ({ noteDetails: !state.noteDetails })),
}));

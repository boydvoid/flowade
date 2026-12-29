import { create } from "zustand";
import { askFor, usePanels, type OpenMode, type SettingsTab } from "./panels";
import type { SectionId } from "./sections";

export type { SettingsTab };

/** How to open something: beside the focused tab by default. */
type How = { mode?: OpenMode };

type AppState = {
  /** The details column beside an open note. */
  noteDetails: boolean;
  openSection: (id: SectionId) => void;
  openProjects: () => void;
  openImport: () => void;
  closeImport: () => void;
  openSettings: (tab?: SettingsTab) => void;
  openThread: (id: string, how?: How) => void;
  /** A new thread, for the project that was last used or for this one. */
  newThread: (projectId?: string) => void;
  openNote: (id: string | null, how?: How) => void;
  toggleNoteDetails: () => void;
};

// Navigation goes through panels. A click inside a tab focuses it first, so what it
// opens lands beside it.
const panels = () => usePanels.getState();

export const useApp = create<AppState>((set) => ({
  noteDetails: false,
  // The sidebar lists what the Area holds, and a tab of that Area comes to the front.
  openSection: (id) => {
    panels().setArea(id);
    panels().focusArea(id);
  },
  openProjects: () => panels().open({ kind: "projects" }, { mode: "tab" }),
  openImport: () => panels().open({ kind: "import" }, { mode: "tab" }),
  closeImport: () => {
    const found = panels().panels.find((p) => p.content.kind === "import");
    if (found) panels().close(found.key);
  },
  openSettings: (tab = "providers") => panels().open({ kind: "settings", tab }, { mode: "tab" }),
  openThread: (id, how) => panels().open({ kind: "thread", id }, how),
  newThread: (projectId) => {
    if (projectId) panels().setProject(projectId);
    panels().open({ kind: "thread", id: null });
    // Not one over a panel, when it went to the chat at the side.
    if (projectId && !panels().chat.open) askFor(projectId);
  },
  openNote: (id, how) => {
    if (id) panels().open({ kind: "note", id }, how);
  },
  toggleNoteDetails: () => set((state) => ({ noteDetails: !state.noteDetails })),
}));

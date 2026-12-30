// Whether the sidebar shows, and the message box.
import { create } from "zustand";
import { persist } from "zustand/middleware";

type State = {
  /** The sidebar. Shows until it is hidden with ⌘B. */
  list: boolean;
  setList: (list: boolean) => void;
  /** The message box over a mode. Put away, only the agent's head is there, and pressing it brings the box back. */
  box: boolean;
  setBox: (box: boolean) => void;
};

export const useWindow = create<State>()(
  persist((set) => ({ list: true, setList: (list) => set({ list }), box: true, setBox: (box) => set({ box }) }), {
    name: "flowade.window",
    partialize: ({ list, box }) => ({ list, box }),
    // It was hidden at first, so before this version "hidden" may not be something the person chose.
    version: 1,
    migrate: () => ({ list: true }),
  }),
);

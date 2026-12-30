// Whether the sidebar shows.
import { create } from "zustand";
import { persist } from "zustand/middleware";

type State = {
  /** The sidebar. Shows until it is hidden with ⌘B. */
  list: boolean;
  setList: (list: boolean) => void;
};

export const useWindow = create<State>()(
  persist((set) => ({ list: true, setList: (list) => set({ list }) }), {
    name: "flowade.window",
    partialize: ({ list }) => ({ list }),
    // It was hidden at first, so before this version "hidden" may not be something the person chose.
    version: 1,
    migrate: () => ({ list: true }),
  }),
);

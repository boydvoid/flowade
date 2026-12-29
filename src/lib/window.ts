// What shows in the window with a top bar: the Area's list at the left, and the threads over it.
import { create } from "zustand";
import { persist } from "zustand/middleware";

type State = {
  /** The Area's list, at the left. Shows until it is hidden with ⌘B. */
  list: boolean;
  /** The threads, over the window. */
  threads: boolean;
  setList: (list: boolean) => void;
  setThreads: (threads: boolean) => void;
};

export const useWindow = create<State>()(
  persist((set) => ({ list: true, threads: false, setList: (list) => set({ list }), setThreads: (threads) => set({ threads }) }), {
    name: "flowade.window",
    partialize: ({ list }) => ({ list }),
    // It was hidden at first, so before this version "hidden" may not be something the person chose.
    version: 1,
    migrate: () => ({ list: true }),
  }),
);

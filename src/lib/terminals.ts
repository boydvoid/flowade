// The terminal dock (design/screens/terminal.elyx): its terminals, each of which holds one shell or
// several in splits. The shells themselves live in ./terminal-sessions; they end with the app, so only
// the dock's height is remembered.
import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  removeShell,
  setRatio,
  shellBeside,
  shellIds,
  splitShell,
  type SplitDirection,
  type Step,
  type TerminalNode,
} from "./terminal-layout";

export type TerminalTab = {
  id: string;
  root: TerminalNode;
  /** The shell with the keyboard, or the last one that had it. */
  active: string;
};

export const MIN_DOCK_HEIGHT = 120;

type TerminalsState = {
  open: boolean;
  /** Whether it is a mode of the project. Then it stays when its last terminal closes, and after a restart. */
  isMode: boolean;
  height: number;
  tabs: TerminalTab[];
  /** The terminal in front. */
  active: string | null;
  setOpen: (open: boolean) => void;
  setHeight: (height: number) => void;
  /** Adds a terminal after the front one and returns its shell. */
  add: () => string;
  /** Splits the front terminal's active shell, or another one, and returns the new shell. */
  split: (direction: SplitDirection, shell?: string) => string | null;
  /** Takes shells out. Terminals left empty go too, and the dock closes with the last one on screen. */
  remove: (shells: string[]) => void;
  show: (tab: string) => void;
  step: (by: -1 | 1) => void;
  activate: (shell: string) => void;
  /** Moves to the shell on one side of the active one. */
  move: (step: Step) => void;
  resize: (split: string, ratio: number) => void;
};

const newId = () => crypto.randomUUID();

export function frontTab(state: Pick<TerminalsState, "tabs" | "active">): TerminalTab | null {
  return state.tabs.find((tab) => tab.id === state.active) ?? null;
}

export const useTerminals = create<TerminalsState>()(
  persist(
    (set, get) => {
      const mapTabs = (change: (tab: TerminalTab) => TerminalTab) => set({ tabs: get().tabs.map(change) });

      return {
        open: false,
        isMode: false,
        height: 280,
        tabs: [],
        active: null,
        setOpen: (open) => set({ open }),
        setHeight: (height) => set({ height }),

        add: () => {
          const { tabs, active } = get();
          const shell = newId();
          const tab: TerminalTab = { id: newId(), root: { kind: "shell", id: shell }, active: shell };
          const at = tabs.findIndex((t) => t.id === active) + 1 || tabs.length;
          set({ tabs: tabs.toSpliced(at, 0, tab), active: tab.id });
          return shell;
        },

        split: (direction, shell) => {
          const tab = shell ? get().tabs.find((t) => shellIds(t.root).includes(shell)) : frontTab(get());
          if (!tab) return null;
          const added = newId();
          const root = splitShell(tab.root, shell ?? tab.active, direction, { shell: added, split: newId() });
          mapTabs((t) => (t.id === tab.id ? { ...t, root, active: added } : t));
          return added;
        },

        remove: (shells) => {
          const { tabs: before, active: front, open, isMode } = get();
          const tabs = before.flatMap((tab) => {
            let root: TerminalNode | null = tab.root;
            let active = tab.active;
            for (const shell of shells) {
              if (!root || !shellIds(root).includes(shell)) continue;
              const ids = shellIds(root);
              const at = ids.indexOf(shell);
              root = removeShell(root, shell);
              if (active === shell) active = ids[at - 1] ?? ids[at + 1] ?? "";
            }
            return root ? [{ ...tab, root, active }] : [];
          });
          const at = before.findIndex((t) => t.id === front);
          const stays = tabs.some((t) => t.id === front);
          set({
            tabs,
            active: stays ? front : ((tabs[Math.min(at, tabs.length - 1)] ?? tabs[0])?.id ?? null),
            open: open && (isMode || !(before.length > 0 && !tabs.length)),
          });
        },

        show: (tab) => set({ active: tab }),

        step: (by) => {
          const { tabs, active } = get();
          const next = tabs[(tabs.findIndex((t) => t.id === active) + by + tabs.length) % tabs.length];
          if (next) set({ active: next.id });
        },

        activate: (shell) =>
          mapTabs((tab) =>
            tab.active !== shell && shellIds(tab.root).includes(shell) ? { ...tab, active: shell } : tab,
          ),

        move: (step) => {
          const tab = frontTab(get());
          const next = tab && shellBeside(tab.root, tab.active, step);
          if (next) get().activate(next);
        },

        resize: (split, ratio) => mapTabs((tab) => ({ ...tab, root: setRatio(tab.root, split, ratio) })),
      };
    },
    { name: "flowade.terminals", version: 1, partialize: ({ height, open, isMode }) => (isMode ? { height, open, isMode } : { height }) },
  ),
);

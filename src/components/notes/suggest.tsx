// The editor's two pop-up menus, from design/screens/notes-slash.elyx: `/` for blocks,
// an artifact and links, and `@` to link a thread or note. Both are Tiptap suggestion
// plugins that hand their state to one small store, which <SuggestMenu> draws.
import { useEffect, useRef } from "react";
import { Extension, type Editor, type Range } from "@tiptap/core";
import { PluginKey } from "@tiptap/pm/state";
import Suggestion, { type SuggestionProps } from "@tiptap/suggestion";
import type { LucideIcon } from "lucide-react";
import { create } from "zustand";

export type SuggestItem = {
  key: string;
  group: string;
  label: string;
  hint?: string;
  icon: LucideIcon;
  /** Drawn in place of the icon, such as a thread's status. */
  mark?: React.ReactNode;
  apply: (editor: Editor, range: Range) => void;
};

type MenuState = {
  open: boolean;
  items: SuggestItem[];
  index: number;
  rect: DOMRect | null;
  empty: string;
  choose: ((item: SuggestItem) => void) | null;
};

const useMenu = create<MenuState>(() => ({ open: false, items: [], index: 0, rect: null, empty: "", choose: null }));

function renderer(empty: string) {
  return () => {
    const show = (props: SuggestionProps<SuggestItem>) =>
      useMenu.setState((state) => ({
        open: true,
        items: props.items,
        index: Math.min(state.open ? state.index : 0, Math.max(0, props.items.length - 1)),
        rect: props.clientRect?.() ?? null,
        empty,
        choose: (item) => props.command(item),
      }));
    return {
      onStart: show,
      onUpdate: show,
      onKeyDown: ({ event }: { event: KeyboardEvent }) => {
        const { open, items, index, choose } = useMenu.getState();
        if (!open) return false;
        if (event.key === "Escape") {
          useMenu.setState({ open: false });
          return true;
        }
        if (!items.length) return false;
        if (event.key === "ArrowDown") {
          useMenu.setState({ index: (index + 1) % items.length });
          return true;
        }
        if (event.key === "ArrowUp") {
          useMenu.setState({ index: (index - 1 + items.length) % items.length });
          return true;
        }
        if (event.key === "Enter" || event.key === "Tab") {
          choose?.(items[index]!);
          return true;
        }
        return false;
      },
      onExit: () => useMenu.setState({ open: false, choose: null }),
    };
  };
}

/** A suggestion menu opened by `char`, listing what `items` returns for the typed query. */
export function suggestExtension(name: string, char: string, items: (query: string) => SuggestItem[], empty: string) {
  return Extension.create({
    name,
    addProseMirrorPlugins() {
      return [
        Suggestion<SuggestItem>({
          editor: this.editor,
          char,
          pluginKey: new PluginKey(name),
          allowSpaces: char === "@",
          items: ({ query }) => items(query),
          command: ({ editor, range, props }) => props.apply(editor, range),
          render: renderer(empty),
        }),
      ];
    },
  });
}

/** The open menu, drawn under the caret. */
export function SuggestMenu() {
  const { open, items, index, rect, empty, choose } = useMenu();
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    list.current?.querySelector(`[data-index="${index}"]`)?.scrollIntoView({ block: "nearest" });
  }, [index]);
  if (!open || !rect) return null;

  const below = rect.bottom + 320 < window.innerHeight;
  const style = below
    ? { left: rect.left, top: rect.bottom + 6 }
    : { left: rect.left, bottom: window.innerHeight - rect.top + 6 };
  let group = "";
  return (
    <div
      ref={list}
      style={style}
      onMouseDown={(event) => event.preventDefault()}
      className="fixed z-40 flex max-h-[360px] w-[300px] flex-col overflow-y-auto rounded-card border border-line bg-lifted p-1 shadow-sheet"
    >
      {items.length === 0 && <div className="px-2 py-2 text-[12.5px] text-ink-3">{empty}</div>}
      {items.map((item, i) => {
        const header = item.group !== group;
        group = item.group;
        const Icon = item.icon;
        return (
          <div key={item.key} className="flex flex-col">
            {header && (
              <>
                {i > 0 && <div className="my-1 h-px bg-line" />}
                <div className="flex h-6 items-center px-2 pt-1 text-[11px] font-medium text-ink-3">{item.group}</div>
              </>
            )}
            <button
              type="button"
              data-index={i}
              onMouseEnter={() => useMenu.setState({ index: i })}
              onClick={() => choose?.(item)}
              className={`flex h-[29px] items-center gap-2 rounded-xs px-2 text-left ${i === index ? "bg-fill" : ""}`}
            >
              {item.mark ?? <Icon size={14} strokeWidth={1.75} className="shrink-0 text-ink-3" />}
              <span className="min-w-0 flex-1 truncate text-ink">{item.label}</span>
              {item.hint && (
                <span className={`shrink-0 text-[11px] text-ink-3 ${item.hint.length <= 3 ? "font-mono" : ""}`}>{item.hint}</span>
              )}
            </button>
          </div>
        );
      })}
    </div>
  );
}

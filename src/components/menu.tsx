// The popover menu from design/screens/composer-menus.elyx: grouped rows, a check on
// the chosen one, and a quiet hint on the right. A searchable menu has a box on top
// that filters its rows as you type, and ↑↓ and Return work from the box.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Check, ChevronDown, ChevronRight, Search, type LucideIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { pop } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type MenuItem = {
  kind?: "item";
  key: string;
  label: ReactNode;
  hint?: string;
  icon?: LucideIcon;
  checked?: boolean;
  disabled?: boolean;
  mono?: boolean;
  /** Accent: an action the menu offers, such as an update. */
  tone?: "accent";
  /** A row that expands more rows below it: its chevron points down when open. */
  expander?: "open" | "closed";
  /** Choosing it leaves the menu open, as for an expander or an action that reports progress. */
  keepOpen?: boolean;
  onSelect: () => void;
};

export type MenuEntry = { kind: "header"; label: string } | { kind: "divider" } | MenuItem;

const isItem = (entry: MenuEntry): entry is MenuItem => entry.kind === undefined || entry.kind === "item";

/** How far something that opens from `ref` moves over when what holds it, such as a narrow chat, would cut it off. */
export function usePopShift(ref: RefObject<HTMLElement | null>, open: boolean, align: "left" | "right", width: number): number {
  const [shift, setShift] = useState(0);
  useLayoutEffect(() => {
    const at = ref.current;
    if (!open || !at) return;
    let left = 0;
    let right = window.innerWidth;
    for (let el = at.parentElement; el; el = el.parentElement) {
      if (getComputedStyle(el).overflowX === "visible") continue;
      const box = el.getBoundingClientRect();
      left = Math.max(left, box.left);
      right = Math.min(right, box.right);
    }
    const box = at.getBoundingClientRect();
    const start = align === "left" ? box.left : box.right - width;
    setShift(Math.max(left + 8, Math.min(right - 8 - width, start)) - start);
  }, [ref, open, align, width]);
  return shift;
}

/** How soon after it opened another click on a menu's button is the end of a double click, in milliseconds. */
const AGAIN = 400;

/** What a menu's button does. A double click opens the menu, and so does a second click by someone who didn't see it open yet. */
export function useToggle(open: boolean, setOpen: (open: boolean) => void): () => void {
  const opened = useRef(-AGAIN);
  useLayoutEffect(() => {
    if (open) opened.current = performance.now();
  }, [open]);
  return () => {
    if (!open || performance.now() - opened.current > AGAIN) setOpen(!open);
  };
}

/** Makes a small button on the box you write in easier to hit: the room over and under it is part of it. */
export const REACH = "relative in-data-[composer]:before:absolute in-data-[composer]:before:inset-x-0 in-data-[composer]:before:-inset-y-[7px]";

export function Menu({
  trigger,
  entries,
  placement = "below",
  align = "left",
  width = 280,
  open: controlled,
  onOpenChange,
  search,
}: {
  trigger: (props: { open: boolean; toggle: () => void }) => ReactNode;
  /** The rows, or for a searchable menu, the rows for what's typed. */
  entries: MenuEntry[] | ((query: string) => MenuEntry[]);
  placement?: "below" | "above";
  align?: "left" | "right";
  width?: number;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** A search box on top, with this placeholder. */
  search?: string;
}) {
  const [own, setOwn] = useState(false);
  const open = controlled ?? own;
  const setOpen = (value: boolean) => (onOpenChange ? onOpenChange(value) : setOwn(value));
  const toggle = useToggle(open, setOpen);
  const ref = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(-1);

  const rows = typeof entries === "function" ? entries(query.trim().toLowerCase()) : entries;
  const items = rows.filter(isItem).filter((entry) => !entry.disabled);

  // A fresh search each time it opens, starting on the chosen row.
  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActive(-1);
  }, [open]);
  useEffect(() => {
    if (!search) return;
    // Typing narrows to the best match; an empty box goes back to no row picked.
    setActive(query ? 0 : -1);
  }, [query, search]);
  useEffect(() => {
    list.current?.querySelector(`[data-row="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // Esc clears the search first, then closes.
      if (search && query) setQuery("");
      else setOpen(false);
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  });

  const shift = usePopShift(ref, open, align, width);

  const choose = (entry: MenuItem) => {
    if (!entry.keepOpen) setOpen(false);
    entry.onSelect();
  };

  return (
    <div
      ref={ref}
      className="relative"
      // On the button of an open menu, the keyboard stays in the search.
      onMouseDown={(event) => open && !(event.target as Element).closest("[data-menu]") && event.preventDefault()}
    >
      {trigger({ open, toggle })}
      <AnimatePresence>
        {open && (
          <motion.div
            // There at once, and only its size and place move.
            initial={{ ...pop.initial, opacity: 1, y: placement === "below" ? -4 : 4 }}
            animate={pop.animate}
            exit={{ ...pop.exit, y: placement === "below" ? -2 : 2 }}
            transition={pop.transition}
            data-menu
            style={{ width, [align === "left" ? "marginLeft" : "marginRight"]: align === "left" ? shift : -shift, transformOrigin: `${placement === "below" ? "top" : "bottom"} ${align}` }}
            className={cn(
              "absolute z-30 flex max-h-[440px] flex-col overflow-hidden rounded-card border border-line bg-lifted shadow-sheet",
              placement === "below" ? "top-full mt-1.5" : "bottom-full mb-1.5",
              align === "left" ? "left-0" : "right-0",
            )}
          >
            {search && (
              <div className="flex h-[34px] shrink-0 items-center gap-2 border-b border-line px-3">
                <Search size={14} strokeWidth={1.75} className="shrink-0 text-ink-3" />
                <input
                  autoFocus
                  value={query}
                  placeholder={search}
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                      event.preventDefault();
                      const step = event.key === "ArrowDown" ? 1 : -1;
                      setActive((i) => Math.max(0, Math.min(items.length - 1, i + step)));
                    } else if (event.key === "Enter") {
                      event.preventDefault();
                      const entry = items[active] ?? (items.length === 1 ? items[0] : undefined);
                      if (entry) choose(entry);
                    }
                  }}
                  className="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none select-text placeholder:text-ink-3"
                />
              </div>
            )}
            <div ref={list} className="flex min-h-0 flex-col overflow-y-auto p-1">
              {search && query && items.length === 0 && (
                <p className="m-0 px-2 py-3 text-center text-[12.5px] text-ink-3">Nothing matches “{query.trim()}”.</p>
              )}
              {rows.map((entry, index) => {
                if (entry.kind === "header") {
                  return (
                    <div key={`h${index}`} className="flex h-6 shrink-0 items-center px-2 pt-1 text-[11px] font-medium text-ink-3">
                      {entry.label}
                    </div>
                  );
                }
                if (entry.kind === "divider") return <div key={`d${index}`} className="my-1 h-px shrink-0 bg-line" />;
                const Icon = entry.icon;
                const row = items.indexOf(entry);
                const lit = row >= 0 && row === active;
                return (
                  <motion.button
                    layout="position"
                    transition={pop.transition}
                    key={entry.key}
                    type="button"
                    data-row={row}
                    disabled={entry.disabled}
                    onMouseMove={() => row >= 0 && search && setActive(row)}
                    onClick={() => choose(entry)}
                    className={cn(
                      "flex h-[29px] shrink-0 items-center gap-2 rounded-xs px-2 text-left disabled:text-ink-3",
                      !search && "enabled:hover:bg-fill",
                      (lit || (entry.checked && !search)) && "bg-fill",
                      entry.checked && search && !lit && "bg-fill/60",
                      entry.tone === "accent" && "bg-accent-soft text-accent enabled:hover:bg-accent-soft",
                    )}
                  >
                    {Icon && (
                      <Icon size={14} strokeWidth={1.75} className={cn("shrink-0", entry.tone === "accent" ? "text-accent" : "text-ink-3")} />
                    )}
                    <span
                      className={cn(
                        "min-w-0 flex-1 truncate",
                        entry.mono && "font-mono text-[12px]",
                        entry.expander && "text-ink-2",
                      )}
                    >
                      {entry.label}
                    </span>
                    {entry.hint && <span className="max-w-[55%] shrink truncate text-[11px] text-ink-3">{entry.hint}</span>}
                    {entry.checked && <Check size={14} strokeWidth={2} className="shrink-0 text-ink" />}
                    {entry.expander &&
                      (entry.expander === "open" ? (
                        <ChevronDown size={14} strokeWidth={1.75} className="shrink-0 text-ink-3" />
                      ) : (
                        <ChevronRight size={14} strokeWidth={1.75} className="shrink-0 text-ink-3" />
                      ))}
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** The quiet picker button the composer uses: a label, a chevron, no border. */
export function Picker({
  children,
  onClick,
  disabled,
  title,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  title?: string;
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={cn("flex h-6 shrink-0 items-center gap-1 rounded-xs px-1.5 text-[12px] whitespace-nowrap enabled:hover:bg-fill disabled:opacity-60", REACH)}
    >
      {children}
      {!disabled && (
        <svg width="8" height="8" viewBox="0 0 8 8" className="ml-0.5 text-ink-3 in-data-[tight~=arrows]:hidden" aria-hidden>
          <path d="M1.5 3 4 5.5 6.5 3" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      )}
    </button>
  );
}

// The menu every list item, tab and project has (design/screens/context-menus.elyx):
// right-click opens it, and so does the … a row shows on hover. Both draw the same
// entries, built by the hooks in ./menus.
import {
  useState,
  type ComponentType,
  type ReactElement,
  type ReactNode,
  useEffect,
  type RefObject,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronRight, MoreHorizontal, type LucideIcon } from "lucide-react";
import { ContextMenu as CM, DropdownMenu as DM } from "radix-ui";
import { pop } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type MenuAction = {
  label: string;
  icon: LucideIcon;
  /** Shown on the right, such as "⌘W". */
  shortcut?: string;
  /** Drawn in red: it deletes or removes something. */
  danger?: boolean;
  disabled?: boolean;
  /** The current choice, among a submenu's. */
  checked?: boolean;
  /** Tells rows with the same label apart. */
  key?: string;
  /** How deep the row sits, for a tree of choices. */
  indent?: number;
  /** Rows of a menu that opens beside this one. */
  items?: MenuEntry[];
  onSelect?: () => void;
};

/** An action, a divider ("-"), or nothing, so builders can write `cond && {...}`. */
export type MenuEntry = MenuAction | "-" | "" | false | null | undefined;

/** Drops the empty entries and any divider that would sit at an edge or beside another. */
export function tidy(entries: MenuEntry[]): (MenuAction | "-")[] {
  const out: (MenuAction | "-")[] = [];
  for (const entry of entries) {
    if (!entry) continue;
    if (entry === "-" && (out.length === 0 || out.at(-1) === "-")) continue;
    out.push(entry);
  }
  while (out.at(-1) === "-") out.pop();
  return out;
}

/** Marks menu content, so popovers that close on an outside click can tell a menu click apart. */
export const MENU_ATTR = "data-item-menu";

/** Focuses a field that a menu opened. The menu holds on to the focus until it has faded out. */
export function useFocusAfterMenu(field: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.querySelector(`[${MENU_ATTR}]`)) return;
      clearInterval(timer);
      if (document.activeElement !== field.current) field.current?.focus();
    }, 30);
    return () => clearInterval(timer);
  }, [field]);
}

const CONTENT =
  "z-50 flex min-w-[232px] flex-col gap-px rounded-card border border-line bg-lifted p-1 text-ink shadow-sheet outline-none";
const ITEM =
  "relative flex h-8 cursor-default items-center gap-2.5 rounded-xs px-2.5 text-[13px] outline-none select-none transition-colors duration-100 data-[disabled]:opacity-40 data-[highlighted]:bg-fill";

/** The parts of a Radix menu that Entries draws with. Context and dropdown menus share them. */
type Parts = {
  Item: ComponentType<ItemProps>;
  Separator: ComponentType<{ className?: string }>;
  Sub: ComponentType<{ children?: ReactNode }>;
  SubTrigger: ComponentType<Omit<ItemProps, "onSelect">>;
  SubContent: ComponentType<{ className?: string; collisionPadding?: number; sideOffset?: number; children?: ReactNode }>;
  Portal: ComponentType<{ children?: ReactNode }>;
};

type ItemProps = {
  className?: string;
  disabled?: boolean;
  onSelect?: (event: Event) => void;
  children?: ReactNode;
};

function Entries({ entries, parts }: { entries: (MenuAction | "-")[]; parts: Parts }) {
  const { Item, Separator, Sub, SubTrigger, SubContent, Portal } = parts;
  return (
    <>
      {entries.map((entry, index) => {
        if (entry === "-")
          return (
            <Separator
              key={`rule-${index}`}
              className="mx-1 my-1 h-px bg-line"
            />
          );
        const Icon = entry.icon;
        if (entry.items)
          return (
            <Sub key={entry.label}>
              <SubTrigger disabled={entry.disabled} className={cn(ITEM, "data-[state=open]:bg-fill")}>
                <Icon size={14} strokeWidth={1.75} className="shrink-0 text-ink-2" />
                <span className="min-w-0 flex-1 truncate">{entry.label}</span>
                <ChevronRight size={13} strokeWidth={1.75} className="shrink-0 text-ink-3" />
              </SubTrigger>
              <Portal>
                <SubContent
                  collisionPadding={8}
                  sideOffset={4}
                  className={cn(CONTENT, "max-h-[320px] max-w-[280px] min-w-[200px] overflow-y-auto")}
                  {...{ [MENU_ATTR]: "" }}
                >
                  <Entries entries={tidy(entry.items)} parts={parts} />
                </SubContent>
              </Portal>
            </Sub>
          );
        return (
          <Item
            key={entry.key ?? entry.label}
            disabled={entry.disabled}
            onSelect={() => entry.onSelect?.()}
            className={ITEM}
          >
            {entry.indent ? <span style={{ width: entry.indent * 14 - 10 }} className="shrink-0" /> : null}
            <Icon
              size={14}
              strokeWidth={1.75}
              className={cn(
                "shrink-0",
                entry.danger ? "text-bad" : "text-ink-2",
              )}
            />
            <span
              className={cn(
                "min-w-0 flex-1 truncate",
                entry.danger && "text-bad",
              )}
            >
              {entry.label}
            </span>
            {entry.checked && <Check size={13} strokeWidth={2} className="shrink-0 text-ink-2" />}
            {entry.shortcut && (
              <span className="shrink-0 text-[11px] text-ink-3">
                {entry.shortcut}
              </span>
            )}
          </Item>
        );
      })}
    </>
  );
}

/**
 * Right-click on `children` opens the menu. The trigger gets `data-state="open"` while it
 * is, so a row can keep its hover fill. `entries` is called only when the menu opens.
 */
export function ItemMenu({
  entries,
  children,
}: {
  entries: () => MenuEntry[];
  children: ReactElement;
}) {
  const [open, setOpen] = useState(false);
  const list = open ? tidy(entries()) : [];
  return (
    <CM.Root onOpenChange={setOpen}>
      <CM.Trigger asChild>{children}</CM.Trigger>
      <AnimatePresence>
        {open && list.length > 0 && (
          <CM.Portal forceMount>
            <CM.Content
              forceMount
              asChild
              collisionPadding={8}
              // Renaming puts focus in the row's field; the trigger mustn't take it back.
              onCloseAutoFocus={(event) => event.preventDefault()}
              {...{ [MENU_ATTR]: "" }}
            >
              <motion.div
                initial={pop.initial}
                animate={pop.animate}
                exit={pop.exit}
                transition={pop.transition}
                style={{
                  transformOrigin:
                    "var(--radix-context-menu-content-transform-origin)",
                }}
                className={CONTENT}
              >
                <Entries entries={list} parts={CM} />
              </motion.div>
            </CM.Content>
          </CM.Portal>
        )}
      </AnimatePresence>
    </CM.Root>
  );
}

/** The … that opens the same menu from a click. Hidden until its row is hovered, unless open. */
export function MoreButton({
  entries,
  className,
  title = "More",
  trigger,
}: {
  entries: () => MenuEntry[];
  className?: string;
  title?: string;
  /** A button of its own, in place of the …. */
  trigger?: ReactElement;
}) {
  const [open, setOpen] = useState(false);
  const list = open ? tidy(entries()) : [];
  return (
    <DM.Root open={open} onOpenChange={setOpen}>
      <DM.Trigger asChild>
        {trigger ?? <button
          type="button"
          title={title}
          // The row under it opens on click; this one only opens its menu.
          onClick={(event) => event.stopPropagation()}
          onPointerDown={(event) => event.stopPropagation()}
          className={cn(
            "flex size-5 shrink-0 items-center justify-center rounded-xs text-ink-3 transition-colors hover:bg-fill-strong hover:text-ink-2 data-[state=open]:bg-fill-strong data-[state=open]:text-ink-2",
            className,
          )}
        >
          <MoreHorizontal size={14} strokeWidth={1.75} />
        </button>}
      </DM.Trigger>
      <AnimatePresence>
        {open && list.length > 0 && (
          <DM.Portal forceMount>
            <DM.Content
              forceMount
              asChild
              align="start"
              sideOffset={4}
              collisionPadding={8}
              onCloseAutoFocus={(event) => event.preventDefault()}
              {...{ [MENU_ATTR]: "" }}
            >
              <motion.div
                initial={pop.initial}
                animate={pop.animate}
                exit={pop.exit}
                transition={pop.transition}
                style={{
                  transformOrigin:
                    "var(--radix-dropdown-menu-content-transform-origin)",
                }}
                className={CONTENT}
              >
                <Entries entries={list} parts={DM} />
              </motion.div>
            </DM.Content>
          </DM.Portal>
        )}
      </AnimatePresence>
    </DM.Root>
  );
}

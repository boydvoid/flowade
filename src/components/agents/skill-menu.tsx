// The menu of the message box: "/" at its start lists the agent's skills (design/components/SkillMenu.html).
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Project } from "@shared/protocol";
import { bySource, SOURCE_NAMES, useSkills, type Where } from "@/lib/extensions";
import { pop } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Whose skills the box offers. */
export type SkillsOf = Where & {
  /** For its own switches. */
  project: Project | null;
  /** How the agent is called, such as "Claude". */
  agentName: string;
};

type Row = { name: string; description: string; hint: string | null; group: string };

const COMPACT: Row = { name: "compact", description: "Swaps the conversation for a summary, to free up room", hint: "[what to keep]", group: "Command" };

/** What is typed of a name when the box begins with a slash and the caret is still in that word. */
export function typedName(text: string, caret: number): string | null {
  const word = /^\/([\w:.-]*)/.exec(text);
  return word && caret > 0 && caret <= word[0].length && !/^\S/.test(text.slice(word[0].length)) ? word[1]! : null;
}

/** The rows a name matches, and the one it matches best: from its start, then from the start of a part of it. */
export function matching<T extends { name: string }>(rows: T[], typed: string): { rows: T[]; best: number } {
  const want = typed.toLowerCase();
  const rank = ({ name }: T) => {
    const at = name.toLowerCase().indexOf(want);
    return at <= 0 ? at : /[:_-]/.test(name[at - 1]!) ? 1 : 2;
  };
  if (!want) return { rows, best: 0 };
  const found = rows.filter((row) => rank(row) !== -1);
  return { rows: found, best: Math.max(0, found.indexOf([...found].sort((a, b) => rank(a) - rank(b) || a.name.length - b.name.length)[0]!)) };
}

/** `onKey` is for the box's keys first, and says whether the menu took one. */
export function useSkillMenu({
  of,
  text,
  setText,
  box,
}: {
  of: SkillsOf | undefined;
  text: string;
  setText: (text: string) => void;
  box: RefObject<HTMLTextAreaElement | null>;
}): { menu: ReactNode; look: () => void; onKey: (event: KeyboardEvent) => boolean; aria: Record<string, unknown> } {
  const id = useId();
  const [caret, setCaret] = useState(0);
  const [away, setAway] = useState(false);
  const [row, setRow] = useState<number | null>(null);
  const typed = of ? typedName(text, caret) : null;
  const { skills, looking, failed } = useSkills(of ?? null, of?.project ?? null, typed !== null);
  useEffect(() => setRow(null), [typed]);
  // Put away with Escape, it comes back with the next slash.
  useEffect(() => {
    if (!text.startsWith("/")) setAway(false);
  }, [text]);

  const look = () => setCaret(box.current?.selectionEnd ?? 0);
  const all: Row[] = [
    ...(of?.threadId ? [COMPACT] : []),
    ...skills
      .filter((skill) => skill.name !== COMPACT.name)
      .sort(bySource)
      .map(({ name, description, hint, source }) => ({ name, description, hint, group: SOURCE_NAMES[source.kind] })),
  ];
  const { rows, best } = matching(all, typed ?? "");
  const at = Math.min(row ?? best, rows.length - 1);
  const says = looking ? `Looking for ${of?.agentName}'s skills…` : failed ? `${of?.agentName}'s skills couldn't be listed` : all.length === 0 ? `${of?.agentName} has no skills here` : null;
  const open = typed !== null && !away && (rows.length > 0 || says !== null);

  const pick = ({ name }: Row) => {
    const rest = text.slice(1 + typed!.length).trimStart();
    setText(`/${name} ${rest}`);
    requestAnimationFrame(() => {
      box.current?.focus();
      box.current?.setSelectionRange(name.length + 2, name.length + 2);
      look();
    });
  };
  const onKey = (event: KeyboardEvent) => {
    if (!open || event.nativeEvent.isComposing) return false;
    if (event.key === "Escape") setAway(true);
    else if (!rows.length) return false;
    else if (event.key === "ArrowDown" || event.key === "ArrowUp") setRow((at + (event.key === "ArrowDown" ? 1 : -1) + rows.length) % rows.length);
    // A name typed whole is sent.
    else if (event.key === "Tab" ? !event.shiftKey : event.key === "Enter" && !event.shiftKey && rows[at]!.name !== typed) pick(rows[at]!);
    else return false;
    event.preventDefault();
    event.stopPropagation();
    return true;
  };

  return {
    look,
    onKey,
    aria: open && rows.length ? { "aria-controls": id, "aria-activedescendant": `${id}-${at}` } : {},
    menu: <AnimatePresence>{open && <List id={id} rows={rows} at={at} says={says} onPick={pick} onPoint={setRow} />}</AnimatePresence>,
  };
}

/** The most room it takes, and how far it stays from the box: its agent's head is over the edge. */
const TALLEST = 372;
const HEAD = 40;

function List({ id, rows, at, says, onPick, onPoint }: { id: string; rows: Row[]; at: number; says: string | null; onPick: (row: Row) => void; onPoint: (at: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState({ above: true, height: TALLEST });
  // On the side of the box where there is more room, within what holds it.
  useLayoutEffect(() => {
    const box = ref.current!.offsetParent!;
    let [top, bottom] = [0, window.innerHeight];
    for (let el = box.parentElement; el; el = el.parentElement) {
      if (getComputedStyle(el).overflowY === "visible") continue;
      const edge = el.getBoundingClientRect();
      [top, bottom] = [Math.max(top, edge.top), Math.min(bottom, edge.bottom)];
    }
    const edge = box.getBoundingClientRect();
    const [over, under] = [edge.top - top - HEAD - 8, bottom - edge.bottom - 14];
    const above = over >= 180 || over >= under;
    setRoom({ above, height: Math.max(96, Math.min(TALLEST, above ? over : under)) });
  }, []);
  // The first row goes with its heading.
  useEffect(() => {
    const list = ref.current;
    if (at === 0) list?.scrollTo({ top: 0 });
    else list?.querySelector(`[id="${id}-${at}"]`)?.scrollIntoView({ block: "nearest" });
  }, [id, at]);
  return (
    <motion.div
      ref={ref}
      initial={{ ...pop.initial, opacity: 1, y: room.above ? 4 : -4 }}
      animate={pop.animate}
      exit={pop.exit}
      transition={pop.transition}
      data-menu
      id={id}
      role="listbox"
      aria-label="Skills"
      style={{ maxHeight: room.height, transformOrigin: room.above ? "bottom" : "top", [room.above ? "bottom" : "top"]: `calc(100% + ${room.above ? HEAD : 6}px)` }}
      // The keyboard stays in the box.
      onMouseDown={(event) => event.preventDefault()}
      className="@container absolute inset-x-0 z-30 overflow-y-auto rounded-card border border-line-strong bg-lifted p-1.5 shadow-sheet [scrollbar-width:thin]"
    >
      {rows.map((row, i) => (
        <div key={row.name} role="presentation">
          {row.group !== rows[i - 1]?.group && <div className={cn("px-2 pb-1 text-[11.5px] font-medium text-ink-2", i === 0 ? "pt-1" : "pt-2.5")}>{row.group}</div>}
          <button
            type="button"
            id={`${id}-${i}`}
            role="option"
            aria-selected={i === at}
            tabIndex={-1}
            onMouseMove={() => i !== at && onPoint(i)}
            onClick={() => onPick(row)}
            className={cn("flex h-[29px] w-full items-center gap-4 rounded-control px-2 text-left", i === at && "bg-accent-soft")}
          >
            <b className="max-w-full shrink-0 truncate font-semibold text-ink @min-[480px]:max-w-[60%] @min-[480px]:min-w-[172px]">/{row.name}</b>
            <span className="min-w-0 flex-1 truncate text-[12.5px] text-ink-2 @max-[480px]:hidden">{row.description}</span>
            {i === at && row.hint && <span title={row.hint} className="max-w-[60%] min-w-0 shrink-0 truncate text-[12px] text-accent @max-[480px]:shrink">{row.hint}</span>}
          </button>
        </div>
      ))}
      {says && <p className="m-0 px-2 py-1.5 text-[12.5px] text-ink-2">{says}</p>}
    </motion.div>
  );
}

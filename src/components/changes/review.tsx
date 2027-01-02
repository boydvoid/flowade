// The diff editor (design/components/Review.html): changed files in one scroll, in one column or side by side.
// While a commit is made up from it, each change has a tick and an arrow that puts it back, and the new side can
// be typed in. Press a line's number to pick it, and shift-press another to pick up to there.
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { diffWordsWithSpace } from "diff";
import { ArrowDown, ArrowUp, ChevronRight, Columns2, MessageSquare, RotateCcw, Rows2, SquareSplitHorizontal, UnfoldVertical, type LucideIcon } from "lucide-react";
import { AgentIcon } from "@/components/agent-icon";
import { MoreButton, type MenuEntry } from "@/components/item-menu";
import { blocksOf, type Block, type Row } from "@shared/diff";
import type { ChangedFile, ReviewComment } from "@shared/protocol";
import { changeId, type Taken } from "@/lib/changes";
import { changeSettings, useSettings } from "@/lib/settings";
import { nameOf, parentOf } from "@/lib/tree";
import { IconButton, Segments, Tick } from "./parts";

export type Side = "was" | "now";
/** Lines the person picked, by their numbers on one side. */
export type Lines = { path: string; side: Side; from: number; to: number };
export const inWords = ({ from, to }: Pick<Lines, "from" | "to">) => (from === to ? `Line ${from}` : `Lines ${from} to ${to}`);

/** What a commit is made up with. Without it, there is nothing to tick, type or put back. */
export type Editing = {
  taken: Map<string, Taken>;
  onFile: (path: string, on: boolean) => void;
  onChange: (file: ChangedFile, taken: Taken, rows: Row[], on: boolean) => void;
  onPutBack: (file: ChangedFile, change: number) => void;
  /** Resolves to whether it was saved. */
  onType: (path: string, line: number, was: string, text: string) => Promise<boolean>;
};

export type PictureView = "sides" | "over" | "lines";
export type ReviewProps = {
  files: ChangedFile[];
  more?: number;
  says: string;
  editing?: Editing;
  /** Groups in the list. Without them the files are in one. */
  groups?: { name: string; files: ChangedFile[]; note?: string }[];
  /** For someone else's: which files were looked at. */
  seen?: { paths: string[]; onSeen: (path: string, seen: boolean) => void };
  /** What is under a line, such as what reviewers said. */
  under?: (path: string, side: Side, line: number) => ReactNode;
  /** What is over the lines of a file, such as what was said about lines that are gone. */
  over?: (path: string) => ReactNode;
  comments?: (path: string) => number;
  /** What opens under the lines that are picked. */
  ask?: (lines: Lines, text: string, close: () => void) => ReactNode;
  onAskFile?: (path: string) => void;
  menu?: (file: ChangedFile) => MenuEntry[];
  /** The lines a diff leaves out, when they can be read. */
  linesOf?: (path: string, from: number, to: number) => Promise<{ lines: string[]; last: boolean }>;
  /** A file to begin at. */
  start?: string | null;
  /** What chooses between lists, over this one. */
  switcher?: ReactNode;
  /** Shows files as pictures, unless `view` is lines. `of` is null for one that only has lines. */
  pictures?: { view: PictureView; onView: (view: PictureView) => void; of: (file: ChangedFile) => ReactNode };
  /** What to call a file that has a better name than its path. */
  naming?: (file: ChangedFile) => { name: string; of: string; icon: LucideIcon; /** How much it is used, in the list. */ uses?: string };
};

export function Review({ files, more = 0, says, editing, groups, seen, under, over, comments, ask, onAskFile, menu, linesOf, start, switcher, naming, pictures }: ReviewProps) {
  const scroll = useRef<HTMLDivElement>(null);
  const chosen = useSettings((s) => s.settings.changes.view);
  const [room, setRoom] = useState(0);
  const [picked, setPicked] = useState<Lines | null>(null);
  const [current, setCurrent] = useState<string | null>((groups?.find((group) => group.files.length)?.files ?? files)[0]?.path ?? null);
  // Two columns when both can show most lines, unless the person chose. They never go where nothing fits in them.
  const fits = room >= 480;
  const sides = fits && (chosen === "auto" ? room >= 780 : chosen === "sides");

  useLayoutEffect(() => {
    const el = scroll.current!;
    const measure = () => setRoom(el.clientWidth);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const fileAt = useCallback((path: string) => [...(scroll.current?.querySelectorAll<HTMLElement>("[data-diff-file]") ?? [])].find((el) => el.dataset.diffFile === path), []);
  const goTo = useCallback(
    (path: string) => {
      const [el, file] = [scroll.current, fileAt(path)];
      if (!el || !file) return;
      const move = () => void (el.scrollTop += file.getBoundingClientRect().top - el.getBoundingClientRect().top);
      move();
      setCurrent(path);
      // The files it went past are drawn now, and are not always as high as was thought.
      requestAnimationFrame(() => requestAnimationFrame(move));
    },
    [fileAt],
  );
  const began = useRef<string | null>(null);
  useEffect(() => {
    if (!start || began.current === start || !files.some((file) => file.path === start)) return;
    began.current = start;
    goTo(start);
  }, [start, files, goTo]);

  const step = useCallback((by: 1 | -1) => {
    const el = scroll.current!;
    const top = el.getBoundingClientRect().top + 48;
    const all = [...el.querySelectorAll<HTMLElement>(".diff-change, [data-diff-later], [data-picture]")].map((change) => ({ change, at: change.getBoundingClientRect().top - top }));
    const next = by > 0 ? all.find(({ at }) => at > 4) : all.findLast(({ at }) => at < -4);
    if (next) el.scrollTop += next.at;
  }, []);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && picked && root.current?.contains(document.activeElement ?? null)) {
        event.preventDefault();
        setPicked(null);
      }
      if (event.key !== "F7" || !root.current?.closest("[data-panel]")?.matches(":hover, :focus-within")) return;
      event.preventDefault();
      step(event.shiftKey ? -1 : 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [picked, step]);

  const onPick = useCallback((path: string, side: Side, line: number, add: boolean) => {
    setPicked((was) => (add && was?.path === path && was.side === side ? { path, side, from: Math.min(was.from, line), to: Math.max(was.to, line) } : { path, side, from: line, to: line }));
  }, []);

  const lists = groups ?? [{ name: "Changed files", files }];
  return (
    <div ref={root} className="review flex min-h-0 min-w-0 flex-1">
      <nav aria-label="Changed files" className="w-[206px] shrink-0 overflow-y-auto border-r border-line px-2 pb-2 @max-[660px]/review:hidden">
        {switcher && <div className="pt-2">{switcher}</div>}
        {lists.map(({ name, files }) =>
          files.length ? (
            <section key={name}>
              <h3 className="m-0 px-2 pt-3 pb-1 text-[0.92em] font-medium text-ink-2">{name}</h3>
              {files.map((file) => {
                const talks = comments?.(file.path) ?? 0;
                const called = naming?.(file);
                return (
                  <div key={file.path} className={`flex h-7 items-center gap-2 rounded-control px-2 whitespace-nowrap ${current === file.path ? "bg-fill-strong" : "hover:bg-fill"}`}>
                    {editing && <Tick size={14} on={editing.taken.get(file.path)?.on ?? false} label={`Commit ${file.path}`} onChange={(on) => editing.onFile(file.path, on)} />}
                    <button type="button" title={file.path} onClick={() => goTo(file.path)} className="min-w-0 flex-1 truncate text-left text-ink">
                      {called && <called.icon size={13} strokeWidth={1.75} className="mr-2 inline align-[-2px] text-ink-3" />}
                      {called?.name ?? nameOf(file.path)}
                    </button>
                    {talks > 0 && (
                      <small className="flex items-center gap-1 font-semibold text-warn">
                        <MessageSquare size={11} strokeWidth={2} />
                        {talks}
                      </small>
                    )}
                    {called?.uses && (file.status === "modified" || file.status === "renamed") && <small className="shrink-0 text-[0.88em] text-ink-2">{called.uses}</small>}
                    {called ? file.status !== "modified" && file.status !== "renamed" && <small className={`text-[0.88em] font-semibold ${file.status === "deleted" ? "text-bad" : "text-ok"}`}>{file.status === "deleted" ? "Gone" : "New"}</small> : <Plus file={file} />}
                  </div>
                );
              })}
            </section>
          ) : null,
        )}
        {more > 0 && <p className="m-0 px-2 py-2 text-[0.92em] text-ink-3">And {more} more that aren't shown.</p>}
      </nav>
      <div className="flex min-w-0 flex-1 flex-col">
        {switcher && <div className="hidden shrink-0 border-b border-line px-2.5 py-2 @max-[660px]/review:block">{switcher}</div>}
        <div className="flex h-[38px] shrink-0 items-center gap-1 border-b border-line pr-2 pl-3.5 text-ink-2">
          <span className="min-w-0 flex-1 truncate">{says}</span>
          <IconButton icon={ArrowUp} title="Change before (⇧F7)" onClick={() => step(-1)} />
          <IconButton icon={ArrowDown} title="Next change (F7)" onClick={() => step(1)} />
          {pictures ? <Segments
            label="Show as"
            value={pictures.view}
            onChange={pictures.onView}
            options={[
              ["sides", <span key="1" title="Before and now, side by side" className="flex items-center gap-1.5"><Columns2 size={13} strokeWidth={1.75} /><span className="@max-[560px]/review:hidden">Side by side</span></span>],
              ["over", <span key="2" title="Now over before, with a line to drag" className="flex items-center gap-1.5"><SquareSplitHorizontal size={13} strokeWidth={1.75} /><span className="@max-[560px]/review:hidden">Over</span></span>],
              ["lines", <span key="3" title="The lines of its files" className="flex items-center gap-1.5"><Rows2 size={13} strokeWidth={1.75} /><span className="@max-[560px]/review:hidden">Lines</span></span>],
            ]}
          /> : fits && <Segments
            label="Show as"
            value={sides ? "sides" : "one"}
            onChange={(view) => void changeSettings({ changes: { view } })}
            options={[
              ["one", <span key="1" title="One column" className="flex items-center gap-1.5"><Rows2 size={13} strokeWidth={1.75} /><span className="@max-[560px]/review:hidden">One column</span></span>],
              ["sides", <span key="2" title="Side by side" className="flex items-center gap-1.5"><Columns2 size={13} strokeWidth={1.75} /><span className="@max-[560px]/review:hidden">Side by side</span></span>],
            ]}
          />}
        </div>
        <div ref={scroll} className="min-h-0 flex-1 overflow-y-auto [overflow-anchor:auto]">
          {lists.flatMap((list) => list.files).map((file) => (
            <DiffFile
              key={file.path}
              file={file}
              sides={sides}
              note={groups?.find((group) => group.files.includes(file))?.note}
              editing={editing}
              taken={editing?.taken.get(file.path)}
              seen={seen && { on: seen.paths.includes(file.path), onSeen: seen.onSeen }}
              picked={picked?.path === file.path ? picked : null}
              onPick={ask && onPick}
              ask={ask}
              onClose={() => setPicked(null)}
              under={under}
              over={over}
              onAskFile={onAskFile}
              menu={menu}
              linesOf={linesOf}
              naming={naming}
              picture={pictures && pictures.view !== "lines" ? pictures.of(file) : null}
              talks={comments?.(file.path) ?? 0}
              onLines={() => pictures?.onView("lines")}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function Plus({ file }: { file: ChangedFile }) {
  return (
    <small className="flex shrink-0 gap-1 text-[0.88em] tabular-nums">
      {file.added > 0 && <span className="text-ok">+{file.added}</span>}
      {file.removed > 0 && <span className="text-bad">−{file.removed}</span>}
    </small>
  );
}

const NOTES: Partial<Record<ChangedFile["status"], string>> = { added: "New", untracked: "New", deleted: "Deleted" };
/** A file with more than this is folded until it is opened, so one that was generated doesn't push the others away. */
const MANY = 800;

type FileProps = Pick<ReviewProps, "editing" | "ask" | "under" | "over" | "onAskFile" | "menu" | "linesOf" | "naming"> & {
  file: ChangedFile;
  sides: boolean;
  note?: string;
  picture: ReactNode;
  /** How much was said about its lines, which a picture doesn't show, and the way there. */
  talks: number;
  onLines: () => void;
  taken?: Taken;
  seen?: { on: boolean; onSeen: (path: string, seen: boolean) => void };
  picked: Lines | null;
  onPick?: (path: string, side: Side, line: number, add: boolean) => void;
  onClose: () => void;
};

function DiffFile({ file, sides, note, editing, taken, seen, picked, onPick, ask, onClose, under, over, onAskFile, menu, linesOf, naming, picture, talks, onLines }: FileProps) {
  const lines = file.added + file.removed;
  const [folded, setFolded] = useState<boolean | null>(null);
  const closed = folded ?? (seen?.on || (!picture && lines > MANY));
  const [ref, near] = useNear();
  const folder = parentOf(file.path);
  const entries = menu?.(file) ?? [];
  const called = naming?.(file);
  return (
    <section ref={ref} data-diff-file={file.path} className="border-b border-line bg-lifted">
      <h3 className="sticky top-0 z-2 m-0 flex h-9 items-center gap-2 border-b border-line bg-surface pr-2 pl-2.5 text-[1em] font-normal whitespace-nowrap">
        <button type="button" title={closed ? "Open" : "Fold"} aria-expanded={!closed} onClick={() => setFolded(!closed)} className="reach relative flex size-[22px] shrink-0 items-center justify-center rounded-control text-ink-3 hover:bg-fill hover:text-ink">
          <ChevronRight size={14} strokeWidth={1.75} className={`transition-transform duration-150 motion-reduce:transition-none ${closed ? "" : "rotate-90"}`} />
        </button>
        {editing && <Tick on={taken?.on ?? false} label={`Commit ${file.path}`} onChange={(on) => editing.onFile(file.path, on)} />}
        {called ? (
          <span className="flex min-w-0 items-center gap-2 text-ink-2" title={file.path}>
            <called.icon size={14} strokeWidth={1.75} className="shrink-0" />
            <span className="truncate"><b className="font-semibold text-ink">{called.name}</b> {called.of}</span>
          </span>
        ) : (
          <span className="min-w-0 truncate font-mono text-[12px] text-ink-2" title={file.path}>
            {folder && `${folder}/`}
            <b className="font-semibold text-ink">{nameOf(file.path)}</b>
          </span>
        )}
        <small className="min-w-0 truncate text-[0.94em] text-ink-2">{file.from ? `was ${parentOf(file.from) === folder ? nameOf(file.from) : file.from}` : (NOTES[file.status] ?? note)}</small>
        <span className="ml-auto flex shrink-0 items-center gap-1.5">
          <Plus file={file} />
          {seen && (
            <label className="flex h-6 items-center gap-1.5 px-1.5 text-ink-2">
              <Tick
                on={seen.on}
                label={`Looked at ${file.path}`}
                onChange={(on) => {
                  seen.onSeen(file.path, on);
                  setFolded(null);
                }}
              />
              Looked at
            </label>
          )}
          {onAskFile && <IconButton icon={AgentIcon} title="Ask about this file" onClick={() => onAskFile(file.path)} />}
          {entries.length > 0 && <MoreButton entries={() => entries} className="size-[26px] rounded-control" />}
        </span>
      </h3>
      {!closed && picture && (
        <>
          {picture}
          {talks > 0 && <button type="button" onClick={onLines} className="flex h-9 w-full items-center gap-2 border-t border-line px-3.5 text-left font-medium text-warn hover:bg-fill"><MessageSquare size={13} strokeWidth={2} />{talks === 1 ? "1 comment on its lines" : `${talks} comments on its lines`}</button>}
        </>
      )}
      {!closed && !picture && (
        <div className="py-1.5">
          {over?.(file.path)}
          {!file.patch ? (
            <p className="m-0 px-4 py-2 text-ink-2">{file.binary ? "This isn't text, so there are no lines to show." : file.tooLong ? "This is too long to show here." : file.from ? "Only its name changed." : "It is empty."}</p>
          ) : near ? (
            <Lines {...{ file, sides, editing, taken, picked, onPick, ask, onClose, under, linesOf }} />
          ) : (
            <div data-diff-later style={{ height: lines * 21 + 80 }} />
          )}
        </div>
      )}
    </section>
  );
}

/** Whether it was close enough to be seen, to draw it. It stays drawn. */
function useNear() {
  const ref = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (near) return;
    const watch = new IntersectionObserver(([entry]) => entry?.isIntersecting && setNear(true), { rootMargin: "800px 0px" });
    watch.observe(ref.current!);
    return () => watch.disconnect();
  }, [near]);
  return [ref, near] as const;
}

function Lines({ file, sides, editing, taken, picked, onPick, ask, onClose, under, linesOf }: Omit<FileProps, "note" | "seen" | "over" | "onAskFile" | "menu" | "naming" | "picture" | "talks" | "onLines">) {
  const blocks = useMemo(() => blocksOf(file.patch), [file.patch]);
  const { path } = file;
  // A file that is gone has nothing to type in.
  const type = editing && file.status !== "deleted" ? (line: number, was: string, text: string) => editing.onType(path, line, was, text) : undefined;
  const isPicked = (side: Side, line: number | null) => Boolean(picked && line !== null && picked.side === side && line >= picked.from && line <= picked.to);

  const after = (side: Side, line: number | null) =>
    line === null ? null : (
      <>
        {under?.(path, side, line)}
        {picked && ask && picked.side === side && picked.to === line && ask(picked, textIn(blocks, picked), onClose)}
      </>
    );
  const was = (row: Row, words: Part[] | undefined, is: LineIs) => <Line key={`w${row.n}`} n={row.n} is={is} parts={words ?? row.was ?? ""} picked={isPicked("was", row.n)} onPick={onPick && row.n !== null ? (add) => onPick(path, "was", row.n!, add) : undefined} />;
  const now = (row: Row, words: Part[] | undefined, is: LineIs) => (
    <Line key={`n${row.m}`} n={row.m} is={is} parts={words ?? row.now ?? ""} picked={isPicked("now", row.m)} onPick={onPick && row.m !== null ? (add) => onPick(path, "now", row.m!, add) : undefined} onType={type && row.now !== null ? (text) => type(row.m!, row.now!, text) : undefined} />
  );

  return blocks.map((block, at) => {
    // A file that is new or gone is all there, so nothing comes after.
    if (block.kind === "gap") return (linesOf && !NOTES[file.status]) || block.lines !== null ? <Gap key={`g${block.m}:${file.patch.length}`} block={block} path={path} linesOf={linesOf} sides={sides} last={at === blocks.length - 1} /> : null;
    if (block.kind === "same")
      return block.rows.map((row) => (
        <div key={`s${row.m}`}>
          {sides ? (
            <div className="diff-pair">
              {was(row, undefined, "same")}
              <span />
              {now(row, undefined, "same")}
            </div>
          ) : (
            now(row, undefined, "same")
          )}
          {after("now", row.m)}
          {sides && after("was", row.n)}
        </div>
      ));
    const words = block.rows.map((row) => (row.is === "changed" ? wordsOf(row.was!, row.now!) : null));
    const on = !editing || (taken?.on !== false && !taken?.out.has(changeId(block.rows)));
    return (
      <div key={`c${changeId(block.rows)}:${block.index}`} className="diff-change" data-on={on}>
        {editing && taken && (
          <span className="diff-take" data-sides={sides || undefined}>
            {file.status !== "untracked" && (
              <button type="button" title="Put back what was here" aria-label="Put back what was here" onClick={() => editing.onPutBack(file, block.index)} className="reach diff-undo relative flex size-5 items-center justify-center rounded-xs bg-lifted text-ink-2 hover:text-ink">
                <RotateCcw size={12} strokeWidth={1.75} />
              </button>
            )}
            <Tick size={14} on={on} label="Commit this change" onChange={(to) => editing.onChange(file, taken, block.rows, to)} />
          </span>
        )}
        {sides
          ? block.rows.map((row, i) => (
              <div key={i}>
                <div className="diff-pair">
                  {row.was === null ? <span className="diff-line" data-is="none" /> : was(row, words[i]?.was, "was")}
                  <span />
                  {row.now === null ? <span className="diff-line" data-is="none" /> : now(row, words[i]?.now, "now")}
                </div>
                {after("was", row.n)}
                {after("now", row.m)}
              </div>
            ))
          : [
              ...block.rows.flatMap((row, i) => (row.was === null ? [] : [<div key={`w${row.n}`}>{was(row, words[i]?.was, "was")}{after("was", row.n)}</div>])),
              ...block.rows.flatMap((row, i) => (row.now === null ? [] : [<div key={`n${row.m}`}>{now(row, words[i]?.now, "now")}{after("now", row.m)}</div>])),
            ]}
      </div>
    );
  });
}

function textIn(blocks: Block[], { side, from, to }: Lines) {
  return blocks
    .flatMap((block) => (block.kind === "gap" ? [] : block.rows))
    .flatMap((row) => {
      const [line, text] = side === "was" ? [row.n, row.was] : [row.m, row.now];
      return line !== null && text !== null && line >= from && line <= to ? [text] : [];
    })
    .join("\n");
}

type Part = { text: string; marked: boolean };
/** The words that changed in a line. Null when little of it stayed, as marks would only be noise. */
function wordsOf(was: string, now: string): { was: Part[]; now: Part[] } | null {
  if (was.length > 600 || now.length > 600) return null;
  const parts = diffWordsWithSpace(was, now);
  const kept = parts.reduce((sum, part) => sum + (part.added || part.removed ? 0 : part.value.trim().length), 0);
  if (kept < Math.max(was.trim().length, now.trim().length) * 0.35) return null;
  return {
    was: parts.filter((part) => !part.added).map((part) => ({ text: part.value, marked: Boolean(part.removed) })),
    now: parts.filter((part) => !part.removed).map((part) => ({ text: part.value, marked: Boolean(part.added) })),
  };
}

type LineIs = "same" | "was" | "now";
type LineProps = { n: number | null; is: LineIs; parts: string | Part[]; picked: boolean; onPick?: (add: boolean) => void; onType?: (text: string) => Promise<boolean> };

const Line = memo(
  function Line({ n, is, parts, picked, onPick, onType }: LineProps) {
    const code = useRef<HTMLElement>(null);
    const began = useRef<{ text: string; onType: LineProps["onType"] } | null>(null);
    const text = typeof parts === "string" ? parts : parts.map((part) => part.text).join("");
    // The browser changes what is in here while someone types, so React leaves it alone.
    const draw = () => {
      const pieces = typeof parts === "string" ? [parts] : parts.map((part) => (part.marked ? Object.assign(document.createElement("mark"), { textContent: part.text }) : part.text));
      code.current!.replaceChildren(...pieces);
    };
    const shown = typeof parts === "string" ? parts : JSON.stringify(parts);
    useLayoutEffect(() => {
      if (document.activeElement !== code.current) draw();
    }, [shown]); // eslint-disable-line react-hooks/exhaustive-deps
    return (
      <span className="diff-line" data-is={is} data-picked={picked || undefined}>
        <button type="button" tabIndex={-1} title={onPick ? "Pick this line. Shift picks up to here" : undefined} disabled={!onPick} onClick={(event) => onPick?.(event.shiftKey)}>
          {n}
        </button>
        <code
          ref={code}
          contentEditable={onType ? "plaintext-only" : undefined}
          suppressContentEditableWarning
          spellCheck={false}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              draw();
              event.currentTarget.blur();
            } else if (event.key === "s" && event.metaKey) {
              event.preventDefault();
              event.stopPropagation();
              event.currentTarget.blur();
            }
          }}
          onFocus={() => void (began.current = { text, onType })}
          onBlur={async () => {
            // An agent may write to the file meanwhile. What the person saw when they began is what this replaces.
            const { text, onType } = began.current!;
            // The browser adds a line at the end to put the caret on, which isn't one the person typed.
            const typed = (code.current!.textContent ?? "").replace(/\n$/, "").replace(/\u00a0/g, text.includes("\u00a0") ? "\u00a0" : " ");
            if (!onType || typed === text) return draw();
            if (!(await onType(typed)) && code.current) draw();
          }}
        />
      </span>
    );
  },
  (a, b) => a.n === b.n && a.is === b.is && a.picked === b.picked && Boolean(a.onType) === Boolean(b.onType) && JSON.stringify(a.parts) === JSON.stringify(b.parts),
);

const STEP = 40;
/** Lines that are the same, left out until they are asked for. */
function Gap({ block, path, linesOf, sides, last }: { block: Extract<Block, { kind: "gap" }>; path: string; linesOf: ReviewProps["linesOf"]; sides: boolean; last: boolean }) {
  const [lines, setLines] = useState<string[]>([]);
  const [end, setEnd] = useState(false);
  const left = block.lines === null ? null : block.lines - lines.length;
  const show = async () => {
    const from = block.m + lines.length;
    const more = await linesOf!(path, from, from + Math.min(STEP, left ?? STEP) - 1).catch(() => ({ lines: [], last: true }));
    setLines([...lines, ...more.lines]);
    if (more.last) setEnd(true);
  };
  return (
    <>
      {lines.map((text, i) => {
        const now = <Line n={block.m + i} is="same" parts={text} picked={false} />;
        return sides ? (
          <div key={i} className="diff-pair">
            <Line n={block.n + i} is="same" parts={text} picked={false} />
            <span />
            {now}
          </div>
        ) : (
          <div key={i}>{now}</div>
        );
      })}
      {left !== 0 && !end && (
        <button type="button" disabled={!linesOf} onClick={() => void show()} className="flex h-6 w-full items-center gap-2 bg-fill pl-[25px] text-[0.92em] text-ink-2 enabled:hover:text-ink">
          <UnfoldVertical size={12} strokeWidth={1.75} className="mr-1" />
          {last ? "Show what comes after" : left === 1 ? "1 line that is the same" : `${linesOf ? "Show " : ""}${left} lines that are the same`}
        </button>
      )}
    </>
  );
}

/** How a comment that isn't sent says where it is. */
export const spotOf = (comment: ReviewComment): Lines => ({ path: comment.path, side: comment.side, from: comment.start ?? comment.line, to: comment.line });

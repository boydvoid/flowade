// The parts of ⌘K search: matched text, the filter menu and the preview of a result,
// as design/components/Search.html draws them.
import { useCallback, useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import type { Item, SearchHit } from "@shared/protocol";
import { firstPlace } from "@shared/words";
import { StatusMark, STATUS_LABELS } from "@/components/agents/parts";
import { AppFrame } from "@/components/design/frames";
import { Spinner } from "@/components/ui";
import { shownPath, useCanvases, useLook } from "@/lib/designs";
import { designUrl, hostCall } from "@/lib/host";
import { pop } from "@/lib/motion";
import { useNotes } from "@/lib/notes";
import { marked, markWords, type Chip } from "@/lib/search";
import { ago, useThread, useThreads } from "@/lib/threads";
import { cn } from "@/lib/utils";

/** Text with its matches in bold, or in accent where `accent` is set. */
export function Marked({ text, accent = false, className }: { text: string; accent?: boolean; className?: string }) {
  return (
    <span className={className}>
      {marked(text).map((part, i) =>
        part.hit ? (
          <span key={i} className={cn("font-semibold", accent ? "text-accent" : "text-ink")}>
            {part.text}
          </span>
        ) : (
          part.text
        ),
      )}
    </span>
  );
}

/** The words of a query, as the host splits them, to mark text the host didn't. */
export function queryWords(text: string): string[] {
  return [...text.matchAll(/"([^"]+)"|(\S+)/g)].map((m) => (m[1] ?? m[2] ?? "").toLowerCase()).filter(Boolean);
}

/** Cuts long text to a window around its first match. */
export function around(text: string, words: string[], width = 520): string {
  if (text.length <= width) return text;
  const start = Math.max(0, Math.min(firstPlace(text, words) - 120, text.length - width));
  return `${start > 0 ? "…" : ""}${text.slice(start, start + width).trim()}${start + width < text.length ? "…" : ""}`;
}

// ── Filters ──

export type FilterOption = { group: string; label: string; hint: string; chip: Chip };

/** The filter menu: picking a row adds its chip. `active` is the keyboard's row. */
export function FilterMenu({
  options,
  active,
  onHover,
  onPick,
}: {
  options: FilterOption[];
  active: number;
  onHover: (index: number) => void;
  onPick: (option: FilterOption) => void;
}) {
  return (
    <motion.div
      {...pop}
      style={{ transformOrigin: "top left" }}
      className="absolute top-[98px] left-[214px] z-10 flex max-h-[360px] w-[300px] flex-col overflow-y-auto rounded-card border border-line bg-lifted p-1 shadow-sheet"
      onMouseDown={(event) => event.preventDefault()}
    >
      {options.length === 0 && <p className="m-0 px-3 py-3 text-[12.5px] text-ink-3">No filter matches.</p>}
      {options.map((option, i) => (
        <div key={`${option.group}:${option.label}`} className="flex flex-col">
          {(i === 0 || options[i - 1]!.group !== option.group) && (
            <div className={cn("flex h-6 items-center px-2.5 text-[11px] font-medium text-ink-3", i > 0 && "mt-1 border-t border-line pt-1")}>
              {option.group}
            </div>
          )}
          <button
            type="button"
            onMouseMove={() => onHover(i)}
            onClick={() => onPick(option)}
            className="relative flex h-8 items-center gap-2 rounded-xs px-2.5 text-left"
          >
            {i === active && <motion.span layoutId="filter-highlight" transition={pop.transition} className="absolute inset-0 rounded-xs bg-fill" />}
            <span className="relative min-w-0 flex-1 truncate text-ink">{option.label}</span>
            <span className="relative shrink-0 font-mono text-[11px] text-ink-3">{option.hint}</span>
          </button>
        </div>
      ))}
    </motion.div>
  );
}

// ── Preview ──

export function Preview({ hit, words }: { hit: SearchHit | null; words: string[] }) {
  if (!hit) return <div className="flex h-full items-center justify-center text-[12.5px] text-ink-3">Nothing selected</div>;
  switch (hit.kind) {
    case "message":
      return <MessagePreview threadId={hit.threadId} itemId={hit.itemId} words={words} />;
    case "thread":
      return <ThreadPreview threadId={hit.threadId} words={words} />;
    case "note":
      return <NotePreview noteId={hit.noteId} words={words} />;
    case "design":
      return <DesignPreview hit={hit} />;
    case "file":
      return <FilePreview hit={hit} words={words} />;
  }
}

function ThreadHead({ threadId }: { threadId: string }) {
  const thread = useThreads().data?.find((t) => t.id === threadId);
  if (!thread) return null;
  return (
    <div className="flex flex-col gap-1">
      <div className="truncate font-semibold text-ink">{thread.title}</div>
      <div className="flex min-w-0 items-center gap-1.5 text-[12.5px] text-ink-2">
        <StatusMark status={thread.status} agent={thread.providerId} />
        <span className="truncate">
          {STATUS_LABELS[thread.status]} · {thread.model ?? thread.providerId} · {ago(thread.updatedAt)} ago
        </span>
        {thread.branch && <span className="shrink-0 font-mono text-[11px] text-ink-3">{thread.branch}</span>}
      </div>
    </div>
  );
}

const said = (item: Item | undefined) =>
  item && (item.type === "user" || item.type === "text") && item.text.trim() ? item : undefined;

function Who({ item }: { item: Item }) {
  return <span className="font-medium text-ink-2">{item.type === "user" ? "You" : "Agent"}: </span>;
}

function MessagePreview({ threadId, itemId, words }: { threadId: string; itemId: string; words: string[] }) {
  const thread = useThread(threadId);
  const items = thread.data?.items ?? [];
  const index = items.findIndex((item) => item.id === itemId);
  const hit = said(items[index]);
  // The nearest thing said before and after, skipping tools and thinking.
  const before = said(items.slice(0, Math.max(0, index)).findLast((item) => said(item)));
  const after = said(items.slice(index + 1).find((item) => said(item)));
  return (
    <div className="flex flex-col gap-4">
      <ThreadHead threadId={threadId} />
      {thread.isLoading && <Spinner />}
      {before && (
        <p className="m-0 line-clamp-3 text-[12.5px] leading-relaxed text-ink-3">
          <Who item={before} />
          {around(before.text, words, 240)}
        </p>
      )}
      {hit && (
        <div className="rounded-control border border-accent bg-lifted px-3.5 py-3 leading-relaxed text-ink">
          <Who item={hit} />
          <Marked text={markWords(around(hit.text, words), words)} accent />
        </div>
      )}
      {after && (
        <p className="m-0 line-clamp-3 text-[12.5px] leading-relaxed text-ink-3">
          <Who item={after} />
          {around(after.text, words, 240)}
        </p>
      )}
    </div>
  );
}

function ThreadPreview({ threadId, words }: { threadId: string; words: string[] }) {
  const thread = useThread(threadId);
  const said_ = (thread.data?.items ?? []).filter((item) => said(item));
  const recent = said_.slice(-3);
  return (
    <div className="flex flex-col gap-4">
      <ThreadHead threadId={threadId} />
      {thread.isLoading && <Spinner />}
      {recent.map((item) =>
        item.type === "user" || item.type === "text" ? (
          <p key={item.id} className="m-0 line-clamp-4 text-[12.5px] leading-relaxed text-ink-2">
            <Who item={item} />
            <Marked text={markWords(around(item.text, words, 300), words)} accent />
          </p>
        ) : null,
      )}
      {!thread.isLoading && recent.length === 0 && <p className="m-0 text-[12.5px] text-ink-3">No messages yet.</p>}
    </div>
  );
}

function NotePreview({ noteId, words }: { noteId: string; words: string[] }) {
  const note = useNotes().data?.find((n) => n.id === noteId);
  if (!note) return <Spinner />;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <div className="truncate font-semibold text-ink">
          <Marked text={markWords(note.title || "Untitled", words)} accent />
        </div>
        <div className="text-[12.5px] text-ink-3">Note · edited {ago(note.updatedAt)} ago</div>
      </div>
      <p className="m-0 text-[12.5px] leading-relaxed whitespace-pre-wrap text-ink-2">
        <Marked text={markWords(around(note.body, words, 700), words)} accent />
      </p>
    </div>
  );
}

/** How tall the picture of a page gets. */
const TALLEST = 320;

/** The page itself, drawn small. For a design, its first one. */
function DesignPreview({ hit }: { hit: Extract<SearchHit, { kind: "design" }> }) {
  const canvases = useCanvases();
  const canvas = canvases.data?.find((c) => c.id === hit.canvasId);
  const { look } = useLook(canvas?.projectId ?? null, canvas?.root ?? "");
  const [width, setWidth] = useState(0);
  const measure = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const watcher = new ResizeObserver(() => setWidth(el.clientWidth));
    watcher.observe(el);
    return () => watcher.disconnect();
  }, []);
  if (!canvas) return canvases.isLoading ? <Spinner /> : <p className="m-0 text-[12.5px] text-ink-3">This design's folder is gone.</p>;
  const frame = hit.frameId ? canvas.frames.find((f) => f.id === hit.frameId) : canvas.kind === "pages" ? canvas.frames[0] : undefined;
  const { length } = canvas.frames;
  const scale = frame ? Math.min(1, width / frame.width, TALLEST / frame.height) : 1;
  return (
    <div ref={measure} className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-col gap-1">
        <div className="truncate font-semibold text-ink">
          <Marked text={hit.name} accent />
        </div>
        <div className="truncate text-[12.5px] text-ink-3">
          {hit.of === "page"
            ? `Page in ${hit.design}`
            : hit.of === "component"
              ? "Component"
              : canvas.kind === "components"
                ? `${length} ${length === 1 ? "component" : "components"}`
                : length > 1
                  ? `Design with ${length} pages. This is ${frame?.name}.`
                  : length
                    ? "Design with one page"
                    : "Design with no pages yet"}
        </div>
      </div>
      {frame && width > 0 && (
        // Only a picture: it takes no clicks, and can't take the keyboard from the search field.
        <div inert className="overflow-hidden rounded-card border border-line" style={{ width: frame.width * scale, height: frame.height * scale }}>
          <div className="origin-top-left" style={{ width: frame.width, height: frame.height, transform: `scale(${scale})` }}>
            <AppFrame id={frame.id} title={frame.name} src={designUrl(`${canvas.address}${frame.file}?v=${canvas.versions[frame.id] ?? ""}`)} look={look} register={() => {}} />
          </div>
        </div>
      )}
    </div>
  );
}

function FilePreview({ hit, words }: { hit: Extract<SearchHit, { kind: "file" }>; words: string[] }) {
  const line = hit.line ?? 1;
  const lines = useQuery({
    queryKey: ["searchLines", hit.root, hit.path, line],
    queryFn: () => hostCall("search.lines", { root: hit.root, path: hit.path, line, around: hit.line ? 8 : 14 }),
    staleTime: 10_000,
  });
  const width = useMemo(() => String((lines.data?.lines.at(-1)?.n ?? 0) || 1).length, [lines.data]);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-col gap-1">
        <div className="truncate font-mono text-[12px] text-ink">
          {shownPath(hit.path)}
          {hit.line ? `:${hit.line}` : ""}
        </div>
        <div className="truncate text-[12.5px] text-ink-3">{hit.root}</div>
      </div>
      {lines.isLoading && <Spinner />}
      {lines.data && lines.data.lines.length === 0 && <p className="m-0 text-[12.5px] text-ink-3">Can't show this file.</p>}
      <div className="flex min-w-0 flex-col overflow-hidden rounded-control border border-line bg-surface py-1.5 font-mono text-[11.5px] leading-[1.6]">
        {lines.data?.lines.map((row) => (
          <div key={row.n} className={cn("flex min-w-0 gap-3 px-3", row.n === hit.line && "bg-accent-soft")}>
            <span className="shrink-0 text-right text-ink-3 select-none" style={{ width: `${width}ch` }}>
              {row.n}
            </span>
            <span className="min-w-0 truncate whitespace-pre text-ink-2">
              <Marked text={markWords(row.text, words)} accent />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** A row's icon, title, what matched and its age. */
export function ResultRow({
  active,
  icon,
  title,
  snippet,
  meta,
  mono = false,
  onHover,
  onChoose,
  index,
}: {
  active: boolean;
  icon: ReactNode;
  title: ReactNode;
  snippet?: ReactNode;
  meta?: string;
  mono?: boolean;
  index: number;
  onHover: () => void;
  onChoose: (asFile: boolean) => void;
}) {
  return (
    <button
      type="button"
      data-index={index}
      onMouseMove={onHover}
      onClick={(event) => onChoose(event.metaKey)}
      className="relative flex w-full items-start gap-2.5 rounded-xs px-2.5 py-[7px] text-left"
    >
      {active && <motion.span layoutId="search-highlight" transition={pop.transition} className="absolute inset-0 rounded-xs bg-fill-strong" />}
      <span className="relative mt-0.5 shrink-0 text-ink-3">{icon}</span>
      <span className="relative flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={cn("truncate text-ink", mono ? "font-mono text-[12px]" : "font-medium")}>{title}</span>
        {snippet && (
          <span className={cn("line-clamp-2 text-[12.5px] leading-snug text-ink-2", mono && "font-mono text-[11px]")}>{snippet}</span>
        )}
      </span>
      {meta && <span className="relative shrink-0 text-[11.5px] text-ink-3">{meta}</span>}
    </button>
  );
}

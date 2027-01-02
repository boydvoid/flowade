// ⌘K: with nothing typed, a quick jump to an Area or a recent thread or note. Typing
// searches everything in every project at once: threads and what was said in them, designs,
// the repo's files and notes, with a tab for each, filter chips and a preview of the selection.
// Return opens the pick, and ⌘Return a design as its file.
// The box is the agent's body, as where you write to it, or a plain one (design/components/Jump.html).
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Component, FileCode, FileText, Folder, Frame, Globe, Hash, MessageSquare, MessagesSquare, Palette, Plus, Settings, X, type LucideIcon } from "lucide-react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { create } from "zustand";
import type { SearchHit, SearchKind } from "@shared/protocol";
import { BoxBody } from "@/components/box";
import { shortAddress, webAddress } from "@/lib/address";
import { useAppearance } from "@/lib/appearance";
import { looks, newFeel, pressed } from "@/lib/box/feel";
import { newPage, openWeb } from "@/lib/browser";
import { designIcon, designPlace, framePlace, shownPath, useCanvases } from "@/lib/designs";
import { openFile } from "@/lib/files";
import { ease, spring, springEasing, springTime } from "@/lib/motion";
import { useNotes } from "@/lib/notes";
import { usePanels, useProjectId } from "@/lib/panels";
import { useProviders } from "@/lib/providers";
import { afterMeaning, BEFORE_MEANING, chipFor, designHitKey, takeChips, toFilters, useMeaning, useReveal, useSearch, withChip, type Chip, type DesignHit } from "@/lib/search";
import { sections } from "@/lib/sections";
import { useApp } from "@/lib/store";
import { ago, useBranches, useProjects, useThreads } from "@/lib/threads";
import { cn } from "@/lib/utils";
import { Spinner } from "@/components/ui";
import { projectName, TileOf } from "@/components/project-pick";
import { FilterMenu, Marked, Preview, queryWords, ResultRow, type FilterOption } from "./search-parts";

/**
 * `kind` is the tab it opens on, or null for all of them. `turn` counts the times it opened, so
 * opening it while the last one is still fading gives a fresh one, with the keyboard.
 */
export const useJump = create<{ open: boolean; kind: SearchKind | null; turn: number; set: (open: boolean, kind?: SearchKind) => void }>((set) => ({
  open: false,
  kind: null,
  turn: 0,
  set: (open, kind) => set((s) => ({ open, kind: kind ?? null, turn: open && !s.open ? s.turn + 1 : s.turn })),
}));

type Item = {
  key: string;
  group: string;
  icon: LucideIcon;
  label: string;
  hint: string;
  projectId?: string | null;
  run: () => void;
};

export function Jump() {
  const { open, turn } = useJump();
  return <AnimatePresence>{open && <JumpSheet key={turn} />}</AnimatePresence>;
}

const TABS: { kind: SearchKind | null; label: string }[] = [
  { kind: null, label: "All" },
  { kind: "thread", label: "Threads" },
  { kind: "design", label: "Designs" },
  { kind: "file", label: "Files" },
  { kind: "note", label: "Notes" },
];
const GROUP_LABELS: Record<SearchKind, string> = { thread: "Threads", design: "Designs", file: "Files", note: "Notes", message: "In threads" };
const PARTIAL_FILTER = /(?:^|\s)((?:is|by|in|branch|after):\S*)$/i;

const ruler = document.createElement("canvas").getContext("2d")!;

const Hint = ({ keys, children }: { keys: string; children: string }) => (
  <span className="flex items-center gap-1.5">
    <kbd className="flex h-[18px] min-w-[18px] items-center justify-center rounded-xs bg-fill px-1.5 font-sans text-[11px]">{keys}</kbd>
    {children}
  </span>
);

type Row = { key: string; group: string; hit: SearchHit | null; go?: Item };

function JumpSheet() {
  const close = () => useJump.getState().set(false);
  const [input, setInput] = useState("");
  const [chips, setChips] = useState<Chip[]>([]);
  const [kind, setKind] = useState<SearchKind | null>(useJump.getState().kind);
  const [everywhere, setEverywhere] = useState(true);
  const [index, setIndex] = useState(0);
  const [menu, setMenu] = useState<{ open: boolean; index: number }>({ open: false, index: 0 });
  const field = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);

  const sheet = useRef<HTMLDivElement>(null);
  const [feel] = useState(newFeel);
  /** Without WebGL it is a plain box. */
  const [undrawn, setUndrawn] = useState(false);
  const chosen = useAppearance((s) => s.box);
  const plain = undrawn || chosen === "plain";
  // Its head goes in as the box closes.
  feel.away = !useIsPresent();
  feel.focus = true;

  const projectId = useProjectId();
  const projects = useProjects();
  const providers = useProviders();
  const providerList = useMemo(
    () => (providers.data?.providers ?? []).filter((p) => p.state === "connected").map((p) => ({ id: p.id, name: p.name })),
    [providers.data],
  );
  const project = projects.data?.find((p) => p.id === projectId);
  const branches = useBranches(project?.folders[0] ?? null);
  const nameOf = (id: string | null) => {
    const found = projects.data?.find((p) => p.id === id);
    return found ? projectName(found) : "";
  };

  // A filter word still being typed opens the menu, narrowed to what it says so far.
  const partial = PARTIAL_FILTER.exec(input)?.[1] ?? null;
  const words = (partial ? input.slice(0, input.length - partial.length) : input).trim();
  const filters = useMemo(() => toFilters(chips), [chips]);
  const search = useSearch(words, everywhere ? null : projectId, kind, filters);

  // On the Designs tab a model also looks for what is meant. The filters are about words and dates, so not with those.
  // It is only told about the project that is open, also when the words are looked for everywhere.
  const plainDesigns = useMemo(
    () => (kind === "design" && projectId && !chips.length && !search.isPlaceholderData ? search.data?.hits.filter((hit): hit is DesignHit => hit.kind === "design") : undefined),
    [kind, projectId, chips, search.data, search.isPlaceholderData],
  );
  const meaning = useMeaning(words, projectId, plainDesigns, "jump");

  const filterOptions = useMemo<FilterOption[]>(() => {
    const option = (group: string, label: string, token: string): FilterOption | null => {
      const chip = chipFor(token, providerList);
      return chip ? { group, label, hint: token, chip } : null;
    };
    const all = [
      option("Thread status", "Needs you", "is:waiting"),
      option("Thread status", "Working", "is:working"),
      option("Thread status", "Not started", "is:idle"),
      option("Thread status", "Done", "is:done"),
      option("Written by", "You", "by:me"),
      option("Written by", "The agent", "by:agent"),
      ...providerList.map((p) => option("Provider", p.name, `in:${p.id}`)),
      ...(branches.data?.branches ?? []).slice(0, 8).map((b) => option("Branch", b, `branch:${b}`)),
      option("Date", "Today", "after:today"),
      option("Date", "Last 7 days", "after:week"),
      option("Date", "Last 30 days", "after:month"),
    ].filter((o): o is FilterOption => Boolean(o));
    const typed = partial?.toLowerCase();
    if (!typed) return all;
    const [prefix = "", rest = ""] = typed.split(":");
    return all.filter(
      (o) => o.hint.startsWith(`${prefix}:`) && (o.hint.slice(prefix.length + 1).startsWith(rest) || o.label.toLowerCase().startsWith(rest)),
    );
  }, [providerList, branches.data, partial]);
  const menuOpen = menu.open || partial !== null;
  // Typing a filter word or opening the menu turns search on, so the sheet makes room.
  const searching = words.length > 0 || kind !== null || chips.length > 0 || menuOpen;

  // ── The quick jump, before anything is typed ──
  const threads = useThreads();
  const notes = useNotes();
  // An Area selects its list in the sidebar, as clicking it there does.
  const focusArea = useApp((s) => s.openSection);
  const open = usePanels((s) => s.open);
  const { openSettings, openProjects } = useApp();
  const canvasList = useCanvases();
  const here = nameOf(projectId);
  const jumpItems = useMemo<Item[]>(() => {
    const areas: Item[] = sections
      .map((section): Item => ({
        key: `area:${section.id}`,
        group: "Areas",
        icon: section.icon,
        label: section.label,
        hint: "",
        run: () => focusArea(section.id),
      }))
      .concat(
        { key: "settings", group: "Areas", icon: Settings, label: "Settings", hint: "⌘,", run: () => openSettings() },
        { key: "themes", group: "Areas", icon: Palette, label: "Themes", hint: "Light and dark", run: () => openSettings("appearance") },
        { key: "projects", group: "Areas", icon: Folder, label: "Manage projects", hint: "", run: () => openProjects() },
      );
    const recent = [
      ...(threads.data ?? []).map((t) => ({
        key: `thread:${t.id}`,
        projectId: t.projectId,
        icon: MessageSquare,
        label: t.title,
        kind: "Thread",
        updated: t.updatedAt,
        run: () => open({ kind: "thread", id: t.id }),
      })),
      ...(notes.data ?? []).map((n) => ({
        key: `note:${n.id}`,
        projectId: n.projectId,
        icon: FileText,
        label: n.title || "Untitled",
        kind: "Note",
        updated: n.updatedAt,
        run: () => open({ kind: "note", id: n.id }),
      })),
      ...(canvasList.data ?? [])
        .filter((c) => c.kind === "pages")
        .map((c) => ({
          key: `design:${c.id}`,
          projectId: c.projectId,
          icon: designIcon(c),
          label: c.name,
          kind: "Design",
          updated: c.updatedAt,
          run: () => open({ kind: "canvas", id: c.id }),
        })),
    ]
      .sort((a, b) => b.updated.localeCompare(a.updated))
      .slice(0, 8)
      .map((f) => ({ ...f, group: "Recent", hint: `${f.kind}, ${ago(f.updated)}` }));
    return [...areas, ...recent];
  }, [threads.data, notes.data, canvasList.data, focusArea, open, openSettings, openProjects]);

  // ── Search results: places to go first, then hits grouped by kind ──
  const rows = useMemo<Row[]>(() => {
    if (!searching) return [];
    const out: Row[] = [];
    if (!kind && words) {
      const lower = words.toLowerCase();
      const address = webAddress(words);
      const places: Item[] = [
        ...(address
          ? [{ key: "web", group: "Go to", icon: Globe, label: `Open ${shortAddress(address)}`, hint: "Browser", run: () => void openWeb(address) }]
          : []),
        ...("browser".startsWith(lower)
          ? [{ key: "browser", group: "Go to", icon: Globe, label: "New browser tab", hint: "", run: () => usePanels.getState().open(newPage()) }]
          : []),
        ...sections
          .filter((section) => section.label.toLowerCase().startsWith(lower))
          .map((s) => ({ key: `area:${s.id}`, group: "Go to", icon: s.icon, label: s.label, hint: "", run: () => focusArea(s.id) })),
      ].slice(0, 3);
      for (const go of places) out.push({ key: go.key, group: "Go to", hit: null, go });
    }
    const add = (hits: SearchHit[], group?: string) => out.push(...hits.map((hit) => ({ key: hitKey(hit), group: group ?? GROUP_LABELS[hit.kind], hit })));
    if (plainDesigns && meaning.hits.length) {
      add(plainDesigns.slice(0, BEFORE_MEANING));
      add(meaning.hits, "By meaning");
      add(afterMeaning(plainDesigns, meaning.hits), "More designs");
    } else add(search.data?.hits ?? []);
    return out;
  }, [searching, kind, words, search.data, plainDesigns, meaning.hits, focusArea]);

  const count = searching ? rows.length : jumpItems.length;
  const counts = search.data?.counts;
  const current = rows[index];
  /** Nothing matches. Until the answer is there it isn't known. */
  const none = words.length > 0 && rows.length === 0 && !search.isFetching && !meaning.looking;
  feel.is = none ? "lost" : "rest";
  const selected = current?.hit ?? null;

  useEffect(() => setIndex(0), [words, kind, chips, everywhere]);
  // What a model found comes in among the rows, and the chosen one stays the same.
  const meant = meaning.hits.length;
  useEffect(() => {
    if (meant) setIndex((i) => (i >= BEFORE_MEANING ? i + meant : i));
  }, [meant]);
  useEffect(() => {
    list.current?.querySelector(`[data-index="${index}"]`)?.scrollIntoView({ block: "nearest" });
  }, [index]);
  // The box is as tall as what is in it. It gets there by itself, and not by scaling, so its body is never stretched.
  const measure = useCallback((inside: HTMLDivElement | null) => {
    if (!inside) return;
    const fit = () => sheet.current?.style.setProperty("height", `${inside.offsetHeight + sheet.current.offsetHeight - sheet.current.clientHeight}px`);
    fit();
    const watcher = new ResizeObserver(fit);
    watcher.observe(inside);
    return () => watcher.disconnect();
  }, []);
  // Its head goes along with the text.
  const see = useCallback(() => {
    const el = field.current;
    if (!el) return;
    const style = getComputedStyle(el);
    ruler.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const wide = ruler.measureText(el.value.slice(0, el.selectionEnd ?? el.value.length)).width - el.scrollLeft;
    feel.caret = [el.offsetLeft + Math.max(0, Math.min(wide, el.offsetWidth)), el.offsetTop + el.offsetHeight / 2];
  }, [feel]);
  useLayoutEffect(see, [see, input]);
  /** The row the arrow keys came to, which it looks down at. */
  const step = (to: number) => {
    setIndex(to);
    const row = list.current?.querySelector<HTMLElement>(`[data-index="${to}"]`);
    const box = sheet.current?.getBoundingClientRect();
    if (row && box) looks(feel, 140, row.getBoundingClientRect().top - box.top);
  };
  useEffect(() => setMenu((m) => ({ ...m, index: 0 })), [partial]);

  const addChip = (chip: Chip) => {
    setChips((now) => withChip(now, chip));
    // The words that made it go away with the menu.
    if (partial) setInput(input.slice(0, input.length - partial.length));
    setMenu({ open: false, index: 0 });
    field.current?.focus();
  };

  const type = (value: string) => {
    const taken = takeChips(value, providerList);
    setInput(taken.text);
    if (taken.chips.length) setChips((now) => taken.chips.reduce(withChip, now));
  };

  const canvases = canvasList.data ?? [];
  const openHit = (hit: SearchHit, asFile: boolean) => {
    close();
    if (hit.kind === "thread") open({ kind: "thread", id: hit.threadId });
    else if (hit.kind === "message") {
      useReveal.getState().set(hit.itemId);
      open({ kind: "thread", id: hit.threadId });
    } else if (hit.kind === "note") open({ kind: "note", id: hit.noteId });
    else if (hit.kind === "design") {
      const place = hit.frameId ? framePlace(hit.canvasId, hit.of === "component", hit.frameId) : null;
      place?.select();
      open(place?.content ?? { kind: "canvas", id: hit.canvasId });
    } else {
      // A design's files open in Design. A browser can't put a page's components in.
      const place = asFile ? null : designPlace(canvases, hit.root, hit.path);
      if (place) {
        place.select();
        open(place.content);
      } else {
        openFile({ root: hit.root, path: hit.path, line: hit.line ?? undefined });
      }
    }
  };

  const choose = (i: number, asFile: boolean) => {
    if (!searching) {
      const item = jumpItems[i];
      if (!item) return;
      close();
      item.run();
      return;
    }
    const row = rows[i];
    if (!row) return;
    if (row.go) {
      close();
      row.go.run();
    } else if (row.hit) openHit(row.hit, asFile);
  };

  const onKey = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (menuOpen) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const step = event.key === "ArrowDown" ? 1 : -1;
        setMenu((m) => ({ open: m.open, index: Math.max(0, Math.min(filterOptions.length - 1, m.index + step)) }));
        return;
      }
      if (event.key === "Enter" || (event.key === "Tab" && partial)) {
        event.preventDefault();
        const option = filterOptions[menu.index];
        if (option) addChip(option.chip);
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        if (partial) setInput(input.slice(0, input.length - partial.length));
        setMenu({ open: false, index: 0 });
        return;
      }
    }
    if (event.key === "Escape") close();
    else if (event.key === "Backspace" && !input && chips.length) setChips((c) => c.slice(0, -1));
    else if (event.key === "Tab" && searching) {
      event.preventDefault();
      const at = TABS.findIndex((t) => t.kind === kind);
      setKind(TABS[(at + (event.shiftKey ? TABS.length - 1 : 1)) % TABS.length]!.kind);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      step(Math.max(0, Math.min(count - 1, index + 1)));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      step(Math.max(0, index - 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      choose(index, event.metaKey);
    }
  };

  /** Where what a model finds comes. */
  const looking = meaning.looking && (
    <p role="status" className="m-0 flex h-8 shrink-0 items-center gap-2 px-2.5 text-[11px] font-medium text-ink-3">
      <Spinner />
      Looking by meaning
    </p>
  );
  const qWords = queryWords(words);
  const total = counts ? Object.values(counts).reduce((sum, n) => sum + n, 0) : 0;
  const openLabel = selected?.kind === "message" || (selected?.kind === "file" && selected.line) ? "Open at the match" : "Open";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={ease}
      className="fixed inset-0 z-50 flex items-start justify-center bg-scrim pt-[max(52px,11vh)]"
      onMouseDown={(event) => event.target === event.currentTarget && close()}
    >
      <motion.div
        ref={sheet}
        role="dialog"
        aria-label="Search"
        initial={{ opacity: 0, scale: 0.97, y: -8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98, y: -4, transition: { ...ease, delay: 0.05 } }}
        transition={spring}
        style={{
          width: `min(${searching ? 900 : 560}px, calc(100vw - 48px))`,
          transition: `width ${springTime}ms ${springEasing}, height ${springTime}ms ${springEasing}`,
        }}
        className={cn("relative shrink-0 motion-reduce:!transition-none", plain && "rounded-sheet border border-line bg-lifted shadow-sheet")}
      >
        {!plain && <BoxBody box={sheet} feel={feel} down onPlain={() => setUndrawn(true)} />}
        <div className={cn("absolute inset-0 overflow-hidden", plain ? "rounded-[inherit]" : "rounded-[22px]")}>
          <div ref={measure} className="relative flex max-h-[78vh] flex-col">
            {/* Query, kind tabs and filter chips */}
            <div className="flex shrink-0 flex-col">
              <div className="flex h-[58px] items-center gap-2 pt-2.5 pr-4 pl-[22px]">
                <input
                  ref={field}
                  autoFocus
                  value={input}
                  onChange={(event) => {
                    const { inputType, data } = event.nativeEvent as InputEvent;
                    see();
                    pressed(feel, inputType?.startsWith("delete") ? "less" : /[\s.,!?]/.test(data ?? " ") ? "word" : "letter", 0.6);
                    type(event.target.value);
                  }}
                  onSelect={see}
                  onKeyDown={onKey}
                  placeholder="Search threads, designs, files and notes"
                  className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none select-text placeholder:text-ink-3"
                />
                <button
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => setEverywhere((e) => !e)}
                  title={everywhere ? `Search only ${here || "the last project"}` : "Search every project"}
                  className="flex h-7 shrink-0 items-center rounded-control px-2 text-[12.5px] font-medium text-ink-2 hover:bg-fill"
                >
                  {everywhere ? "All projects" : here || "This project"}
                </button>
                <kbd className="flex h-[18px] shrink-0 items-center rounded-xs bg-fill px-1.5 font-sans text-[11px] text-ink-2">esc</kbd>
              </div>
              <AnimatePresence initial={false}>
                {searching && (
                  <motion.div
                    key="scopes"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={ease}
                    className="overflow-hidden"
                  >
                    <div className="flex items-center gap-1 px-3.5 pb-2.5">
                      {TABS.map((tab) => {
                        const n = !counts ? undefined : !tab.kind ? total : tab.kind === "thread" ? counts.thread + counts.message : counts[tab.kind];
                        const on = tab.kind === kind;
                        return (
                          <button
                            key={tab.label}
                            type="button"
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => setKind(tab.kind)}
                            className="relative flex h-[26px] items-center gap-1.5 rounded-control px-2.5"
                          >
                            {on && <motion.span layoutId="search-tab" transition={spring} className="absolute inset-0 rounded-control bg-fill" />}
                            <span className={cn("relative text-[12.5px] font-medium", on ? "text-ink" : "text-ink-2")}>{tab.label}</span>
                            {n !== undefined && <span className="relative text-[11px] text-ink-3 tabular-nums">{n}</span>}
                          </button>
                        );
                      })}
                      <span className="flex-1" />
                      <AnimatePresence initial={false}>
                        {chips.map((chip) => (
                          <motion.button
                            key={`${chip.key}:${chip.value}`}
                            layout
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            transition={spring}
                            type="button"
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => setChips((c) => c.filter((x) => x !== chip))}
                            title={`Remove ${chip.label}`}
                            className="flex h-6 items-center gap-1 rounded-full bg-accent-soft pr-2 pl-2.5 text-[12px] font-medium text-accent-ink"
                          >
                            {chip.label}
                            <X size={12} strokeWidth={2} />
                          </motion.button>
                        ))}
                      </AnimatePresence>
                      <button
                        type="button"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => setMenu((m) => ({ open: !m.open, index: 0 }))}
                        className="flex h-7 items-center gap-1 rounded-control px-2 text-[12.5px] font-medium text-ink-2 hover:bg-fill"
                      >
                        <Plus size={12} strokeWidth={2} />
                        Filter
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              <div className="mx-4 h-px bg-line" />
            </div>

            <AnimatePresence>
              {menuOpen && (
                <FilterMenu
                  key="filters"
                  options={filterOptions}
                  active={menu.index}
                  onHover={(i) => setMenu((m) => ({ ...m, index: i }))}
                  onPick={(option) => addChip(option.chip)}
                />
              )}
            </AnimatePresence>

            {searching ? (
              <motion.div key="search" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={ease} className={cn("flex min-h-0", !none && "h-[min(440px,56vh)]")}>
                <div ref={list} className={cn("flex min-w-[340px] flex-col overflow-y-auto [scrollbar-width:none] px-3 py-1.5", none ? "w-full" : "w-[48%]")}>
                  {!words && <p className="m-0 px-3 py-6 text-center text-ink-3">{chips.length ? "Type to search with these filters." : "Type a name, or words to look for."}</p>}
                  {none && (
                    <p role="status" className="m-0 truncate px-2.5 py-3.5 text-ink-2">
                      Nothing matches “{words}”.
                    </p>
                  )}
                  {rows.map((row, i) => (
                    <div key={row.key} className="flex flex-col">
                      {(i === 0 || rows[i - 1]!.group !== row.group) && (
                        <div className="flex h-6 shrink-0 items-center px-2.5 text-[11px] font-medium text-ink-3">{row.group}</div>
                      )}
                      {row.go ? (
                        <ResultRow
                          index={i}
                          active={i === index}
                          icon={<row.go.icon size={14} strokeWidth={1.75} />}
                          title={row.go.label}
                          meta={row.go.hint}
                          onHover={() => setIndex(i)}
                          onChoose={(asFile) => choose(i, asFile)}
                        />
                      ) : row.hit ? (
                        <HitRow
                          hit={row.hit}
                          index={i}
                          active={i === index}
                          projectName={everywhere ? nameOf(row.hit.projectId) : null}
                          onHover={() => setIndex(i)}
                          onChoose={(asFile) => choose(i, asFile)}
                        />
                      ) : null}
                      {i === Math.min(rows.length, BEFORE_MEANING) - 1 && looking}
                    </div>
                  ))}
                  {!rows.length && looking}
                </div>
                {/* A look at it, in a hollow of the body. */}
                <div className={cn("mt-2.5 mr-3 mb-1 min-w-0 flex-1 overflow-y-auto [scrollbar-width:none] rounded-[12px] bg-sunken p-4.5", none && "hidden")}>
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={current?.key ?? "none"}
                      initial={{ opacity: 0, y: 3 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.12 }}
                    >
                      {current?.go ? (
                        <p className="m-0 text-[12.5px] text-ink-3">{current.go.label}</p>
                      ) : (
                        <Preview hit={selected} words={qWords} />
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </motion.div>
            ) : (
              <div ref={list} className="flex min-h-0 flex-col overflow-y-auto [scrollbar-width:none] px-3 py-1.5">
                {jumpItems.map((item, i) => {
                  const Icon = item.icon;
                  const header = i === 0 || jumpItems[i - 1]!.group !== item.group;
                  return (
                    <div key={item.key} className="flex flex-col">
                      {header && <div className="flex h-7 items-center px-2.5 text-[11px] font-medium text-ink-3">{item.group}</div>}
                      <button
                        type="button"
                        data-index={i}
                        onMouseMove={() => setIndex(i)}
                        onClick={(event) => choose(i, event.metaKey)}
                        className="relative flex h-8 items-center gap-2.5 rounded-xs px-2.5 text-left"
                      >
                        {/* One highlight that slides to the chosen row. */}
                        {i === index && (
                          <motion.span layoutId="jump-highlight" transition={spring} className="absolute inset-0 -z-0 rounded-xs bg-fill-strong" />
                        )}
                        <Icon size={15} strokeWidth={1.75} className="relative shrink-0 text-ink-3" />
                        <span className="relative min-w-0 flex-1 truncate text-ink">{item.label}</span>
                        {item.projectId && (
                          <span className="relative flex">
                            <TileOf id={item.projectId} size={14} />
                          </span>
                        )}
                        <span className="relative shrink-0 text-[11.5px] text-ink-3">{item.hint}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex shrink-0 items-center gap-4 px-[22px] pt-2 pb-3.5 text-[11.5px] text-ink-2">
              {!none && (
                <>
                  <Hint keys="↑↓">Move</Hint>
                  <Hint keys="↵">{searching ? openLabel : "Open"}</Hint>
                </>
              )}
              {searching && <Hint keys="⇥">Next tab</Hint>}
              <span className="flex-1" />
              {searching && search.data && search.data.indexing > 0 && <span>Indexing older threads…</span>}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function hitKey(hit: SearchHit): string {
  switch (hit.kind) {
    case "thread":
      return `thread:${hit.threadId}`;
    case "message":
      return `message:${hit.threadId}:${hit.itemId}`;
    case "note":
      return `note:${hit.noteId}`;
    case "design":
      return designHitKey(hit);
    case "file":
      return `file:${hit.root}:${hit.path}:${hit.line ?? 0}`;
  }
}

function HitRow({
  hit,
  index,
  active,
  projectName,
  onHover,
  onChoose,
}: {
  hit: SearchHit;
  index: number;
  active: boolean;
  projectName: string | null;
  onHover: () => void;
  onChoose: (asFile: boolean) => void;
}) {
  const threads = useThreads();
  const where = (text: string) => (projectName ? `${text} · ${projectName}` : text);
  const props = { index, active, onHover, onChoose };
  switch (hit.kind) {
    case "thread":
      return (
        <ResultRow
          {...props}
          icon={<MessagesSquare size={14} strokeWidth={1.75} />}
          title={<Marked text={hit.title} />}
          snippet={projectName ?? undefined}
          meta={ago(hit.at)}
        />
      );
    case "message": {
      const title = threads.data?.find((t) => t.id === hit.threadId)?.title ?? "A thread";
      return (
        <ResultRow
          {...props}
          icon={<MessageSquare size={14} strokeWidth={1.75} />}
          title={where(`${title} · ${hit.role === "user" ? "You" : "Agent"}`)}
          snippet={<Marked text={hit.snippet} />}
          meta={ago(hit.at)}
        />
      );
    }
    case "note":
      return (
        <ResultRow
          {...props}
          icon={<FileText size={14} strokeWidth={1.75} />}
          title={where(hit.title || "Untitled")}
          snippet={<Marked text={hit.snippet} />}
          meta={ago(hit.at)}
        />
      );
    case "design":
      return (
        <ResultRow
          {...props}
          icon={hit.of === "component" ? <Component size={14} strokeWidth={1.75} /> : hit.of === "page" ? <Frame size={14} strokeWidth={1.75} /> : <Hash size={14} strokeWidth={1.75} />}
          title={<Marked text={hit.name} />}
          snippet={hit.snippet ? <Marked text={hit.snippet} /> : hit.of === "page" ? hit.design : (projectName ?? undefined)}
          meta={hit.of === "component" ? "Component" : hit.of === "page" ? "Page" : "Design"}
        />
      );
    case "file":
      return (
        <ResultRow
          {...props}
          mono
          icon={<FileCode size={14} strokeWidth={1.75} />}
          title={hit.line ? `${shownPath(hit.path)}:${hit.line}` : <Marked text={shownPath(hit.text)} />}
          snippet={hit.line ? <Marked text={hit.text} /> : (projectName ?? undefined)}
          meta={hit.line ? (projectName ?? undefined) : "Name"}
        />
      );
  }
}

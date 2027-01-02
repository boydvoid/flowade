// Changed designs as they were and as they are, drawn (design/components/BeforeAfter.html and DesignChange.html).
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { designName, stampOf, tokensIn, wordsIn } from "@/lib/design-changes";
import { useLook, type Look } from "@/lib/designs";
import { changesKey } from "@/lib/changes";
import { designUrl, hostCall } from "@/lib/host";
import type { Canvas, ChangedFile, ChangesAt, ShotsOf } from "@shared/protocol";
import { AppFrame, useFrameLink } from "@/components/design/frames";
import type { PictureView } from "./review";

const PAGE = /^[^/]+\/pages\/[^/]+\.html$/;
const COMPONENT = /^components\/[^/]+\.html$/;
const IMAGE = /\.(png|jpe?g|gif|webp|avif|svg)$/i;
type Size = { width: number; height: number };

/** `picture` draws a changed file of the design folder, or gives null for one that is only lines. `pagesOf` has the pages a component is on, once that is known. */
export function usePictures({ at, of, files, canvases, view, on }: { at: ChangesAt; of: ShotsOf; files: ChangedFile[]; canvases: Canvas[]; view: PictureView; on: boolean }) {
  const slugs = useMemo(() => [...new Set(files.flatMap(({ design }) => (design && (PAGE.test(design) || COMPONENT.test(design)) ? [design.split("/")[0]!] : [])))].filter((slug) => /^[\w-][\w. -]*$/.test(slug)).slice(0, 100), [files]);
  const components = useMemo(() => files.flatMap(({ design }) => (design && COMPONENT.test(design) ? [nameOf(design)] : [])), [files]);
  // What isn't committed can be committed or changed at any time, and the rest stays as it is.
  const stamp = of.kind === "commit" || of.kind === "pull" ? "" : stampOf(files);
  const shots = useQuery({
    queryKey: [...changesKey(at), "designs", of, stamp, slugs, components],
    queryFn: () => hostCall("git.designs", { at, of, slugs, components }),
    enabled: on,
    placeholderData: keepPreviousData,
    staleTime: of.kind === "commit" || of.kind === "pull" ? Infinity : 0,
    retry: false,
  });
  const { look } = useLook(canvases[0]?.projectId ?? null, canvases[0]?.root ?? "");

  const pagesOf = (file: ChangedFile) => (file.design && COMPONENT.test(file.design) ? (shots.data?.on[nameOf(file.design)] ?? null) : null);
  /** A page or the like from both sides. `file` is what changed in it, and without one only its parts did. */
  const drawn = (path: string, file: ChangedFile | undefined, kind: Kind) => {
    const before = !file || file.from === null ? path : fromIn(file, path);
    const source = (side: string | null | undefined, path: string | null, stamp = "") => (side && path ? designUrl(`${side}${path.split("/").map(encodeURIComponent).join("/")}${stamp && `?v=${stamp}`}`) : null);
    const was = file?.status === "added" || file?.status === "untracked" ? null : source(shots.data?.was, before);
    const now = file?.status === "deleted" ? null : source(shots.data?.now, path, of.kind === "work" ? stampOf(files, path) : "");
    const frame = canvases.find((canvas) => path.startsWith(`${canvas.slug}/`))?.frames.find((one) => path.endsWith(`/${one.file}`));
    const size = shots.data?.sizes[path] ?? frame ?? (kind === "component" ? { width: 640, height: 400 } : { width: 1280, height: 800 });
    return { was, now, shown: <BeforeAfter key={path} view={view} was={was} now={now} size={size} kind={kind} look={look} loading={!shots.data} /> };
  };

  const picture = (file: ChangedFile): ReactNode => {
    const path = file.design;
    if (path === null) return null;
    if (path === "styles.css") {
      const { tokens, all } = tokensIn(file.patch);
      return tokens.length ? <Tokens tokens={tokens} all={all} /> : null;
    }
    const kind = PAGE.test(path) ? "page" : COMPONENT.test(path) ? "component" : IMAGE.test(path) ? "image" : null;
    // Without them the lines still say what changed.
    if (!kind || shots.isError) return null;
    const { was, now, shown } = drawn(path, file, kind);
    const pages = pagesOf(file);
    const words = was && now && kind !== "image" ? wordsIn(file.patch) : null;
    return (
      <>
        {shown}
        {words && (words.was.length > 0 || words.now.length > 0) && <Words {...words} />}
        {pages && <Pages pages={pages} gone={file.status === "deleted"} nameOf={(page) => designName(page, canvases)} draw={(page) => drawn(page, files.find((one) => one.design === page), "page").shown} />}
      </>
    );
  };
  return { picture, pagesOf };
}

const nameOf = (path: string) => path.split("/").at(-1)!.replace(/\.html$/, "");
/** Where a renamed file was, in the design folder. Null when it wasn't in there. */
function fromIn(file: ChangedFile, path: string) {
  const home = file.path.slice(0, file.path.length - path.length);
  return file.from!.startsWith(home) ? file.from!.slice(home.length) : null;
}

const FEW = 8;
/** The pages a component changes with it. Pressing one shows what it does to it. */
function Pages({ pages, gone, nameOf, draw }: { pages: string[]; gone: boolean; nameOf: (page: string) => { name: string; group: string }; draw: (page: string) => ReactNode }) {
  const [open, setOpen] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const named = pages.map((page) => ({ page, ...nameOf(page) })).toSorted((a, b) => a.group.localeCompare(b.group) || a.name.localeCompare(b.name, undefined, { numeric: true }));
  const shown = all ? named : named.slice(0, FEW);
  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5 border-t border-line px-3.5 py-2.5 text-ink-2">
        <span className="mr-1">{pages.length ? `${gone ? "Was on" : "On"} ${pages.length === 1 ? "1 page" : `${pages.length} pages`}` : "Not on any page"}</span>
        {shown.map(({ page, name, group }) => (
          <button key={page} type="button" aria-pressed={page === open} title={`${name} in ${group}`} onClick={() => setOpen(page === open ? null : page)} className={`h-6 max-w-[220px] truncate rounded-control border px-2 text-[12px] ${page === open ? "border-accent bg-accent text-on-accent" : "border-line-control bg-lifted text-ink hover:bg-fill"}`}>
            {name}
          </button>
        ))}
        {pages.length > FEW && <button type="button" onClick={() => setAll(!all)} className="h-6 rounded-control px-2 text-[12px] font-medium hover:bg-fill hover:text-ink">{all ? "Fewer" : `${pages.length - FEW} more`}</button>}
      </div>
      {open && pages.includes(open) && <div className="border-t border-line">{draw(open)}</div>}
    </>
  );
}

const SOME = 6;
function Words({ was, now }: { was: string[]; now: string[] }) {
  const more = Math.max(0, was.length - SOME) + Math.max(0, now.length - SOME);
  return (
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 border-t border-line px-3.5 py-2.5 text-ink-2">
      <span>Words</span>
      {was.slice(0, SOME).map((text, i) => <del key={i} className="max-w-full truncate rounded-xs bg-bad-soft px-1.5 py-px text-ink" title={text}>{text}</del>)}
      {now.slice(0, SOME).map((text, i) => <ins key={i} className="max-w-full truncate rounded-xs bg-ok-soft px-1.5 py-px text-ink no-underline" title={text}>{text}</ins>)}
      {more > 0 && <span>and {more} more</span>}
    </div>
  );
}

function Tokens({ tokens, all }: ReturnType<typeof tokensIn>) {
  const value = (text: string | null) => (
    <span className="flex min-w-0 items-center gap-2">
      {text !== null && !text.includes("var(") && CSS.supports("color", text) && <i className="size-5 shrink-0 rounded-xs border border-line-strong" style={{ background: text }} />}
      <code className="truncate font-mono text-[0.94em]" title={text ?? undefined}>{text ?? "–"}</code>
    </span>
  );
  return (
    <div data-picture className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] gap-x-4 px-3.5 py-2">
      {["Token", "Before", "Now"].map((name) => <span key={name} className="h-7 content-center text-[0.94em] text-ink-2">{name}</span>)}
      {tokens.map((token, i) => (
        <div key={i} className="col-span-3 grid min-h-8 grid-cols-subgrid items-center border-t border-line">
          <code className="truncate font-mono text-[0.94em] text-ink">{token.name}</code>
          {value(token.was)}
          {value(token.now)}
        </div>
      ))}
      {!all && <p className="col-span-3 m-0 border-t border-line pt-2 pb-1 text-ink-2">Other lines changed too. They are under Lines.</p>}
    </div>
  );
}

/** Whether it is on screen, or close. What isn't lets go of its pages, so a long list stays light. */
function useClose() {
  const ref = useRef<HTMLDivElement>(null);
  const [close, setClose] = useState(false);
  const [room, setRoom] = useState(0);
  useEffect(() => {
    const el = ref.current!;
    const near = new IntersectionObserver(([entry]) => setClose(entry!.isIntersecting), { rootMargin: "600px 0px" });
    const wide = new ResizeObserver(() => setRoom(el.clientWidth));
    near.observe(el);
    wide.observe(el);
    return () => (near.disconnect(), wide.disconnect());
  }, []);
  return { ref, close, room };
}

type Kind = "page" | "component" | "image";
function BeforeAfter({ view, was, now, size, kind, look, loading }: { view: PictureView; was: string | null; now: string | null; size: Size; kind: Kind; look: Look; loading: boolean }) {
  const { ref, close, room } = useClose();
  const [at, setAt] = useState(50);
  // A component is as tall as its examples, which only its page knows.
  const [tall, setTall] = useState<Record<string, number>>({});
  const both = Boolean(was && now) || loading;
  const over = both && view === "over";
  const wide = Math.max(1, (both && !over ? (room - 1) / 2 : room) - 32);
  const scale = Math.min(1, wide / size.width);
  const height = Math.max(size.height, ...(kind === "component" ? Object.values(tall) : []));
  const side = (name: "Before" | "Now", src: string | null, style?: CSSProperties) =>
    (src || loading) && (
      <div key={name} className={`flex min-w-0 flex-col items-center gap-3 bg-sunken px-4 pt-3 pb-5 ${over ? "col-start-1 row-start-1" : ""}`} style={style}>
        <span className={`text-[0.94em] ${name === "Now" ? "font-semibold text-ink" : "text-ink-2"} ${over && name === "Now" ? "self-end" : "self-start"}`}>{both ? name : name === "Now" ? "New" : "Gone"}</span>
        <div className="relative overflow-hidden rounded-xs bg-white shadow-[0_0_0_1px_var(--line),0_4px_14px_var(--shadow-soft)]" style={{ width: size.width * scale, height: height * scale }}>
          {close && src && room > 0 && (kind === "image" ? <img src={src} alt="" className="size-full object-contain" /> : <Drawn src={src} name={name} size={{ width: size.width, height }} given={size.height} scale={scale} tall={kind === "component"} look={look} onTall={(height) => setTall((all) => (all[name] === height ? all : { ...all, [name]: height }))} />)}
        </div>
      </div>
    );
  return (
    <div ref={ref} data-picture className={`relative grid gap-px bg-line ${both && !over ? "grid-cols-2" : "grid-cols-1"}`}>
      {side("Before", was)}
      {side("Now", now, over ? { clipPath: `inset(0 0 0 ${at}%)` } : undefined)}
      {over && (
        <>
          <hr className="pointer-events-none absolute inset-y-0 -mx-px my-0 h-auto w-0.5 overflow-visible border-0 bg-accent after:absolute after:top-1/2 after:-left-[9px] after:size-5 after:rounded-full after:border-2 after:border-accent after:bg-lifted after:content-['']" style={{ left: `${at}%` }} />
          <input type="range" min={0} max={100} step={0.1} value={at} aria-label="How much of it is as it was" onChange={(event) => setAt(Number(event.target.value))} className="absolute inset-0 m-0 size-full cursor-ew-resize opacity-0" />
        </>
      )}
    </div>
  );
}

function Drawn({ src, name, size, given, scale, tall, look, onTall }: { src: string; name: string; size: Size; given: number; scale: number; tall: boolean; look: Look; onTall: (height: number) => void }) {
  const { register, tell } = useFrameLink((_, event) => {
    // It says where it is as soon as it can listen.
    if (event.kind === "route") {
      if (tall) tell(name, { kind: "tall", height: given });
      // Nobody can point at it, so it holds still once it is drawn.
      tell(name, { kind: "rest", on: true });
    }
    if (event.kind === "tall") onTall(Math.min(6000, event.height));
  });
  return (
    <div inert className="pointer-events-none absolute top-0 left-0 origin-top-left" style={{ ...size, scale }}>
      <AppFrame id={name} title={name} src={src} look={look} register={register} />
    </div>
  );
}

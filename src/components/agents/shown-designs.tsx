// The designs an agent drew or linked, at the end of its answer (design/components/ShownDesigns.html). Pressing one opens it in Design.
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, Palette } from "lucide-react";
import type { Canvas, CanvasFrame } from "@shared/protocol";
import { AppFrame, useFrameLink } from "@/components/design/frames";
import { designIcon, framePlace, useBringIn, useCanvases, useLook, type Look } from "@/lib/designs";
import { designUrl } from "@/lib/host";
import { usePanels } from "@/lib/panels";
import { shownDesigns, type Named, type Shown } from "@/lib/shown-designs";

/** How tall a picture is, and the least and most it is wide. */
const TALL = 124;
const [NARROW, WIDE] = [58, 200];
/** The rest are in the design. */
const MANY = 24;

export function ShownDesigns({ named, latest }: { named: Named; latest: boolean }) {
  const { data, refetch } = useCanvases();
  // What was just drawn may not be in the list yet.
  useEffect(() => {
    if (latest) void refetch();
  }, [latest, refetch]);
  const shown = useMemo(() => shownDesigns(named, data ?? []), [named, data]);
  if (!shown.length) return null;
  return (
    <section aria-label="Designs" className="overflow-hidden rounded-card border border-line bg-lifted">
      {shown.map((one, i) => <Design key={one.key} shown={one} first={i === 0} />)}
    </section>
  );
}

function goTo(canvas: Canvas, frame?: CanvasFrame) {
  const component = canvas.kind === "components";
  // Only brought into view: picking it would offer to send it to a chat.
  if (frame && !component) useBringIn.setState({ canvasId: canvas.id, frameId: frame.id });
  usePanels.getState().open(frame ? framePlace(canvas.id, component, frame.id).content : { kind: "canvas", id: canvas.id });
}

function Design({ shown: { root, canvas, frames }, first }: { shown: Shown; first: boolean }) {
  const [open, setOpen] = useState(first);
  const { look } = useLook(canvas?.projectId ?? null, root);
  const Icon = canvas ? designIcon(canvas) : Palette;
  const components = canvas?.kind === "components";
  const detail = components ? frames.map((frame) => frame.name).join(", ") : canvas ? `${frames.length} ${frames.length === 1 ? "page" : "pages"}` : "";
  const name = canvas ? (components ? "Components" : canvas.name) : "Styles";
  return (
    <article className="border-line not-first:border-t">
      <header className="flex h-[38px] items-center pr-[7px]">
        <button
          type="button"
          title={`Open ${name} in Design`}
          onClick={() => (canvas ? goTo(canvas, frames.length === 1 ? frames[0] : undefined) : usePanels.getState().open({ kind: "styles", root }))}
          className="group flex h-full min-w-0 flex-1 items-center gap-2 pl-[13px] text-left"
        >
          <Icon size={14} strokeWidth={1.75} className="shrink-0 text-accent" />
          <strong className="max-w-[70%] shrink-0 truncate font-semibold text-ink underline-offset-3 group-hover:underline">{name}</strong>
          <span className="min-w-0 truncate text-[12px] text-ink-3">{detail}</span>
        </button>
        {frames.length > 0 && (
          <button type="button" aria-expanded={open} title={open ? "Hide pictures" : "Show pictures"} aria-label={open ? "Hide pictures" : "Show pictures"} onClick={() => setOpen(!open)} className="flex size-6 items-center justify-center rounded-xs text-ink-3 hover:bg-fill hover:text-ink">
            <ChevronRight size={13} strokeWidth={1.75} className={`transition-transform ${open ? "rotate-90" : ""}`} />
          </button>
        )}
      </header>
      {open && canvas && frames.length > 0 && (
        <div className="flex gap-2.5 overflow-x-auto px-[13px] pt-0.5 pb-[11px]">
          {frames.slice(0, MANY).map((frame) => <Page key={frame.id} canvas={canvas} frame={frame} look={look} />)}
          {frames.length > MANY && (
            <button type="button" onClick={() => goTo(canvas)} style={{ height: TALL }} className="shrink-0 rounded-xs bg-fill px-4 text-[12px] text-ink-2 hover:text-ink">
              {frames.length - MANY} more
            </button>
          )}
        </div>
      )}
    </article>
  );
}

function Page({ canvas, frame, look }: { canvas: Canvas; frame: CanvasFrame; look: Look }) {
  const ref = useRef<HTMLButtonElement>(null);
  const [near, setNear] = useState(false);
  // One that isn't on screen lets go of its page, so a long thread stays light.
  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => setNear(entry!.isIntersecting), { rootMargin: "200px" });
    watcher.observe(ref.current!);
    return () => watcher.disconnect();
  }, []);
  // Nobody can point at what is in it, so it holds still once it is drawn.
  const { register, tell } = useFrameLink((id, event) => event.kind === "route" && tell(id, { kind: "rest", on: true }));
  const width = Math.min(WIDE, Math.max(NARROW, (frame.width * TALL) / frame.height));
  const scale = Math.max(TALL / frame.height, width / frame.width);
  return (
    <button ref={ref} type="button" title={`Open ${frame.name} in Design`} onClick={() => goTo(canvas, frame)} style={{ width }} className="group shrink-0 text-left">
      <span className="relative block overflow-hidden rounded-xs bg-sunken shadow-[0_0_0_1px_var(--line)] group-hover:shadow-[0_0_0_2px_var(--accent)]" style={{ height: TALL }}>
        {near && (
          <span inert className="pointer-events-none absolute top-0 left-0 block origin-top-left" style={{ width: frame.width, height: frame.height, scale }}>
            <AppFrame id={frame.id} title={frame.name} src={designUrl(`${canvas.address}${frame.file}?v=${canvas.versions[frame.id] ?? ""}`)} look={look} register={register} />
          </span>
        )}
      </span>
      <span className="mt-1.5 block truncate text-[12px] text-ink-2 group-hover:text-ink">{frame.name}</span>
    </button>
  );
}

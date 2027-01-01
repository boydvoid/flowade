// A canvas: a design's pages, or
// the components with their examples, side by side, each one its own HTML file. Pointing at one asks the
// page what is there, so what gets picked is an element with a component, a file and a line. Nothing is
// drawn or edited here; an agent changes the files and the frames follow.
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Circle, Frame as FrameIcon, MousePointer2, PenTool, Square, MoreHorizontal, PanelRight, Play as PlayIcon, Plus, Share } from "lucide-react";
import type { Canvas, CanvasFrame, DesignComment, DesignEdit } from "@shared/protocol";
import { Menu, Picker, type MenuEntry } from "@/components/menu";
import { MoreButton } from "@/components/item-menu";
import { useCanvasMenu, useFrameMenu } from "@/components/menus";
import { toast } from "@/components/overlays";
import { Button, EmptyState } from "@/components/ui";
import { anchorOf, componentToShow, hitName, pickedIn, selectionOf, useBringIn, useCanvases, useDesignFolders, useFrameActions, useLook, useSelections, viewKey, type Hit, type Picked, type Selection } from "@/lib/designs";
import { partsOf, sendTo, useOpenChat, useSent } from "@/lib/sent";
import { draftChat } from "@/lib/chat-draft";
import { designUrl } from "@/lib/host";
import { HOLDS, PARTS, styleEdits, useDesignEdit, type PartName } from "@/lib/design-edit";
import type { Layer } from "@/lib/layers";
import { boundsOf, mapPoints, writePath, type Line } from "@/lib/path";
import { usePanelKey, usePanels } from "@/lib/panels";
import { projectColor, useProjects } from "@/lib/threads";
import { boxAt, fit, toCanvas, toScreen, zoomAt, type Box, type Viewport } from "@/lib/viewport";
import { Bubble, PIN, Pin, pinSpots, StartMenu, usePins, type Start, type Talk } from "./comments";
import { AgentChips } from "./agent-chip";
import { AgentsHere, useAgentsHere } from "./agents-here";
import { ComponentsIndex } from "./components-index";
import { Details } from "./details";
import { Layers } from "./layers";
import { StylePanel } from "./style-panel";
import { AppFrame, useFrameLink } from "./frames";
import { ThemePicker } from "./themes";
import { MotionBar, MotionTools, useMotion } from "./motion";
import { Play } from "./play";
import { Draw, EditPoints, type Tool } from "./vector";

export function CanvasPanel({ id, component }: { id: string; component?: string }) {
  const canvases = useCanvases(true);
  useDesignFolders(true);
  const canvas = canvases.data?.find((c) => c.id === id);
  if (canvas?.kind === "components" && !component) return <ComponentsIndex canvas={canvas} />;
  if (canvas && (!component || canvas.frames.some((f) => f.id === component))) return <OpenCanvas canvas={canvas} component={component} />;
  return (
    <div className="flex min-w-0 flex-1 items-center justify-center px-6 text-center text-ink-3">
      {canvases.isLoading ? null : canvas ? "This component's file is gone." : "This design's folder is gone, or its canvas.json can't be read right now."}
    </div>
  );
}

/** What the canvas can show, above the bar at its bottom. */
const roomIn = (el: HTMLElement) => ({ width: el.clientWidth, height: el.clientHeight - 44 });
/** Below this zoom a screen can't be made out. */
const READABLE = 0.3;
/** Frames drawn narrower than this have no room for their name. */
const NAMED = 56;
/** And narrower than this, none for what an agent does there. */
const SAID = 170;
/** And narrower than this, none for the controls of their animation. */
const STEERED = 150;

/** How long the canvas is still before its pages go on. */
const SETTLED = 180;

/** Keys for the drawing tools. */
const DRAWN: Record<string, Tool> = { r: "rectangle", o: "ellipse", d: "pen" };

const savedAs = (view: string) => `flowade.canvas.${view}`;
type SavedView = Viewport & { width?: number; height?: number };
const savedView = (key: string): SavedView | null => {
  try {
    const view = JSON.parse(localStorage.getItem(savedAs(key)) ?? "null") as SavedView | null;
    return view && [view.x, view.y, view.zoom].every(Number.isFinite) ? view : null;
  } catch {
    return null;
  }
};

/** A design with all its pages, or one component by itself. */
function OpenCanvas({ canvas, component }: { canvas: Canvas; component?: string }) {
  const viewId = viewKey(canvas.id, component);
  /** What is on it, at the sizes in canvas.json. */
  const written = useMemo(() => (component ? canvas.frames.filter((f) => f.id === component) : canvas.frames), [canvas.frames, component]);
  /** How tall a component's examples are, once its page says so. */
  const [tall, setTall] = useState(0);
  /** A component by itself is at least as tall as its examples. */
  const placed = useMemo(() => (component ? written.map((f) => ({ ...f, height: Math.max(f.height, tall) })) : written), [written, component, tall]);
  const project = useProjects().data?.find((p) => p.id === canvas.projectId);
  const { save, remove } = useFrameActions(canvas.id);
  /** Saves a frame. A height that only comes from its examples isn't kept, so it can follow them back down. */
  const saveFrame = (frame: CanvasFrame, onSettled?: () => void) => {
    const own = component && frame.height === placed[0]?.height ? written[0]!.height : frame.height;
    save.mutate({ ...frame, height: own }, { onError: (failure) => toast(failure.message), onSettled });
  };
  const menu = useCanvasMenu();
  const componentMenu = useFrameMenu();
  const selection = useSelections((s) => s.byCanvas[viewId] ?? null);
  const select = useSelections((s) => s.set);
  const { look } = useLook(canvas.projectId, canvas.root);
  const panelKey = usePanelKey();
  const [playing, setPlaying] = useState<string | null>(null);
  const [root, width] = useWidth();
  /** Whether the details are open, once someone chose. Until then they are open where there is room for them. */
  const [chosen, setDetails] = useState<boolean | null>(null);
  const details = chosen ?? width >= 640;
  /** Too narrow for words on the buttons. */
  const compact = width - (details ? 270 : 0) < 560;
  /** Too narrow for the zoom menu as well. Pinching still zooms. */
  const tight = width - (details ? 270 : 0) < 340;
  /** A frame being dragged, before it is saved. */
  const [draft, setDraft] = useState<CanvasFrame | null>(null);
  const [hover, setHover] = useState<{ frameId: string; hit: Hit } | null>(null);
  const [panning, setPanning] = useState(false);

  const frames = useMemo(
    () => placed.map((f) => (draft?.id === f.id ? { ...draft, height: component ? Math.max(draft.height, tall) : draft.height } : f)),
    [placed, draft, component, tall],
  );
  /** Where a frame loads from. A new version loads it again. */
  const srcOf = (frame: CanvasFrame) => designUrl(`${canvas.address}${frame.file}?v=${canvas.versions[frame.id] ?? ""}`);

  // ── View ──
  const surface = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<Viewport | null>(() => (component ? null : savedView(viewId)));
  const showAll = () => {
    const el = surface.current;
    if (el) setView(fit(placed, roomIn(el)));
  };
  /** Everything, or the first screen when everything would be too small to make out. */
  const showFirst = () => {
    const el = surface.current;
    if (!el) return;
    const room = roomIn(el);
    const all = fit(placed, room);
    // A component too tall to make out whole starts at its top, as wide as fits.
    if (component && placed[0] && all.zoom < READABLE) {
      const wide = fit([{ ...placed[0], height: 1 }], room);
      return setView({ ...wide, y: 40 - placed[0].y * wide.zoom });
    }
    setView(all.zoom < READABLE && placed[0] ? fit([placed[0]], room) : all);
  };
  // A canvas that starts empty keeps everything in view as an agent adds to it, until the person moves it.
  const following = useRef(!view || !placed.length);
  const count = placed.length;
  useLayoutEffect(() => {
    if (!playing && following.current) showFirst();
  }, [count, playing, tall]); // eslint-disable-line react-hooks/exhaustive-deps
  /** How big the canvas was when it was last seen, here or before it was opened again. */
  const lastRoom = useRef<{ width: number; height: number } | null>(null);
  if (!lastRoom.current && view) {
    const { width, height } = view as SavedView;
    if (width && height) lastRoom.current = { width, height };
  }
  const refit = useRef(showFirst);
  refit.current = showFirst;
  useEffect(() => {
    const el = surface.current;
    if (!el) return;
    const watcher = new ResizeObserver(() => {
      const { clientWidth: width, clientHeight: height } = el;
      // Out of sight, behind what has the screen to itself.
      if (!width || !height) return;
      const last = lastRoom.current;
      lastRoom.current = { width, height };
      if (following.current) refit.current();
      // What the person was looking at stays in the middle.
      else if (last && (last.width !== width || last.height !== height))
        setView((v) => v && { ...v, x: v.x + (width - last.width) / 2, y: v.y + (height - last.height) / 2 });
    });
    watcher.observe(el);
    return () => watcher.disconnect();
  }, [playing]);
  // Moving comes in faster than the screen refreshes, so where it is now is kept here, and drawn once a refresh.
  const going = useRef<{ next: Viewport | null; frame: number; end: ReturnType<typeof setTimeout> | undefined }>({ next: null, frame: 0, end: undefined });
  /** While it moves, only the view changes: the pages rest, and what doesn't depend on it isn't drawn again. */
  const [moving, setMoving] = useState(false);
  const moveView = (next: Viewport) => {
    following.current = false;
    const go = going.current;
    go.next = next;
    go.frame ||= requestAnimationFrame(() => {
      go.frame = 0;
      setView(go.next);
      go.next = null;
    });
    setMoving(true);
    clearTimeout(go.end);
    go.end = setTimeout(() => setMoving(false), SETTLED);
  };
  useEffect(() => {
    const go = going.current;
    return () => {
      cancelAnimationFrame(go.frame);
      clearTimeout(go.end);
      Object.assign(go, { next: null, frame: 0 });
    };
  }, []);
  useEffect(() => {
    // A component by itself is simply shown whole each time.
    if (!view || component) return;
    const timer = setTimeout(() => {
      // One the person never moved is made to fit each time.
      if (!following.current) localStorage.setItem(savedAs(viewId), JSON.stringify({ x: view.x, y: view.y, zoom: view.zoom, ...lastRoom.current }));
    }, 300);
    return () => clearTimeout(timer);
  }, [view, viewId]);
  const at = view ?? { x: 0, y: 0, zoom: 1 };
  // A page that was opened by name, such as from a search, is shown whole unless it is already in sight.
  const wanted = useBringIn((s) => (!component && s.canvasId === canvas.id ? s.frameId : null));
  const wantedFrame = wanted ? placed.find((f) => f.id === wanted) : undefined;
  const bringIn = useRef<(frame: CanvasFrame) => boolean>(() => false);
  bringIn.current = (frame) => {
    const el = surface.current;
    if (!el?.clientWidth || !el.clientHeight) return false;
    const box = toScreen(at, frame);
    const seen = box.x >= 0 && box.y >= 0 && box.x + box.width <= el.clientWidth && box.y + box.height <= el.clientHeight;
    if (!seen || at.zoom < READABLE) moveView(fit([frame], roomIn(el)));
    useBringIn.setState({ canvasId: null, frameId: null });
    return true;
  };
  useEffect(() => {
    if (!wantedFrame) return;
    if (playing) return setPlaying(null);
    // A canvas that is just opening has its size, and its own view, a moment later.
    let tries = 0;
    const timer = setInterval(() => (bringIn.current(wantedFrame) || ++tries > 20) && clearInterval(timer), 50);
    return () => clearInterval(timer);
  }, [wantedFrame, playing]);
  const zoomTo = (zoom: number) => {
    const el = surface.current!;
    moveView(zoomAt(at, zoom, { x: el.clientWidth / 2, y: el.clientHeight / 2 }));
  };

  // ── Pages ──
  const { register, tell, ask, room: roomFor, changed, focus } = useFrameLink((frameId, event) => {
    motion.onEvent(frameId, event);
    // A page that just loaded doesn't know its pins yet.
    if (event.kind === "route") {
      tell(frameId, { kind: "pins", pins: pinsFor(frameId) });
      askTall(frameId);
      tellRest(frameId);
      if (frameId === layered) tell(frameId, { kind: "layers", on: true });
    }
    if (event.kind === "wrote") void wrote(frameId, event.key, event.text);
    if (event.kind === "layers") setLayers({ frameId, layers: event.layers });
    if (event.kind === "tall" && component) setTall(Math.min(6000, event.height));
    if (event.kind === "unscrolled") moveView({ ...at, y: at.y - event.dy * at.zoom });
    if (event.kind !== "moved") return;
    const now = useSelections.getState().byCanvas[viewId];
    const picked = pickedIn(now);
    if (picked.some((p) => p.frameId === frameId && p.hit.key in event.boxes)) {
      const next = picked.flatMap((p) => {
        const box = p.frameId === frameId ? event.boxes[p.hit.key] : p.hit.box;
        // The page took the element away, so there is nothing left to point at.
        return box === null ? [] : [{ ...p, hit: { ...p.hit, box: box ?? p.hit.box } }];
      });
      select(viewId, selectionOf(next, now!.frameId));
    }
    setPinBoxes((all) => ({ ...all, [frameId]: event.boxes }));
  });

  // ── Rest ──
  /** The page under the pointer. */
  const [near, setNear] = useState<string | null>(null);
  // Pages run while someone is at them. The others hold still, or a design with moving pages keeps the whole computer busy.
  const awake = (frameId: string) => !moving && (placed.length === 1 || frameId === near || frameId === selection?.frameId);
  const tellRest = (frameId: string) => tell(frameId, { kind: "rest", on: !awake(frameId) });
  const running = placed.filter((f) => awake(f.id)).map((f) => f.id).join();
  const ran = useRef<string | null>(null);
  useEffect(() => {
    const before = ran.current?.split(",");
    ran.current = running;
    // A page that loads is told by itself, so only ones that change are told here.
    for (const { id } of placed) if (!before || before.includes(id) !== awake(id)) tellRest(id);
  }, [running, playing]); // eslint-disable-line react-hooks/exhaustive-deps

  /** The height a component's own frame was given, which is its window's. */
  const given = component ? written[0]?.height : undefined;
  const askTall = (frameId: string) => given && tell(frameId, { kind: "tall", height: given });
  useEffect(() => {
    if (component) askTall(component);
  }, [given]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Agents ──
  const agents = useAgentsHere(canvas, frames);
  /** How often each page was loaded again. */
  const [loaded, setLoaded] = useState<Record<string, number>>({});

  // ── Layers ──
  /** The frame whose elements are listed beside the canvas. */
  const layered = details && !playing ? (placed.find((f) => f.id === (selection?.frameId ?? component))?.id ?? null) : null;
  const [layers, setLayers] = useState<{ frameId: string; layers: Layer[] } | null>(null);
  useEffect(() => {
    if (!layered) return;
    tell(layered, { kind: "layers", on: true });
    return () => tell(layered, { kind: "layers", on: false });
  }, [layered, tell]);
  const pickLayer = async (frame: CanvasFrame, path: string, add: boolean) => {
    if (!(add && talk?.kind === "new") && !leaveTalk()) return;
    const hit = await pick(frame, { path }, add);
    const el = surface.current;
    if (!hit || !el) return;
    // One that is out of sight is brought to the middle.
    const { at } = latest.current;
    const box = toScreen(at, { ...hit.box, x: frame.x + hit.box.x, y: frame.y + hit.box.y });
    const seen = box.x < el.clientWidth && box.x + box.width > 0 && box.y < el.clientHeight && box.y + box.height > 0;
    if (!seen) moveView({ ...at, x: at.x + el.clientWidth / 2 - box.x - box.width / 2, y: at.y + el.clientHeight / 2 - box.y - box.height / 2 });
  };
  /** Counts what was pointed at in the layers, so a late answer doesn't bring an outline back. */
  const pointed = useRef(0);
  const hoverLayer = async (frameId: string, path: string | null) => {
    const turn = ++pointed.current;
    if (path === null) return setHover(null);
    const hit = await ask(frameId, { kind: "hover", path });
    if (turn === pointed.current) setHover(hit && { frameId, hit });
  };

  const motion = useMotion(tell);
  const frameIds = placed.map((f) => f.id).join();
  useEffect(() => motion.keepOnly(placed.map((f) => f.id)), [frameIds]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Comments ──
  const pins = usePins(canvas.id);
  /** Where each page last said its pinned elements are. */
  const [pinBoxes, setPinBoxes] = useState<Record<string, Record<string, Box | null>>>({});
  const [talk, setTalk] = useState<Talk | null>(null);
  const [peek, setPeek] = useState<string | null>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const pinsFor = (frameId: string) =>
    pins.flatMap(({ id, pin }) =>
      pin.elements.flatMap((e, i) => (e.frameId === frameId && e.anchor ? [{ key: `${id}/${i}`, anchor: e.anchor }] : [])),
    );
  const pinKeys = pins.map((p) => p.id).join();
  useEffect(() => {
    for (const frame of placed) tell(frame.id, { kind: "pins", pins: pinsFor(frame.id) });
  }, [pinKeys, playing]); // eslint-disable-line react-hooks/exhaustive-deps
  const chat = useOpenChat();
  const canvases = useCanvases().data;
  /** The component of what is selected, to go to. */
  const goTo = useMemo(() => componentToShow(canvases ?? [], canvas.root, selection, component), [canvases, canvas.root, selection, component]);
  const goToComponent = () => goTo && leaveTalk() && usePanels.getState().open(goTo.content);
  const startTalk = (to: Start) => {
    const about: Selection | null = selection ?? (component ? { frameId: component, hit: null } : null);
    if (!about) return toast({ send: "Select something first, then press / to send it to the chat", agent: "Select something first, then press N to start a chat about it", people: "Select something first, then press C to comment on it" }[to]);
    if (!selection && component) selectFrame(component);
    // With no chat to send it to, one starts.
    if (to === "send" && chat) {
      setTalk(null);
      sendTo(chat.id, canvas, about);
    } else setTalk({ kind: "new", to: to === "people" ? "people" : "agent" });
  };
  /** It is in the open chat already, waiting for a message, so nothing more is offered. */
  const waits = useSent((s) => (chat && s.byChat[chat.id]) || null);
  const isSent = Boolean(selection && waits?.length && partsOf(canvas, selection).every((part) => waits.some((one) => one.key === part.key)));
  /** Selects what a comment is about and starts a chat with what it says, to send as it is or change first. */
  const askAbout = async (comment: DesignComment) => {
    selectFrame(null);
    const found = await Promise.all(
      comment.pin.elements.map(async ({ frameId, anchor }): Promise<Picked[]> => {
        const hit = anchor && (await ask(frameId, { kind: "pick", anchor, add: true }));
        return hit ? [{ frameId, hit }] : [];
      }),
    );
    // Its first element was the one picked last.
    select(viewId, selectionOf(found.flat().reverse(), comment.pin.elements[0]!.frameId));
    setTalk({ kind: "new", to: "agent", text: comment.messages.map((m) => m.text).join("\n\n") });
  };
  /** A click elsewhere puts the bubble away, but not one with something typed in it. */
  const leaveTalk = () => {
    const box = bubble.current?.querySelector("textarea");
    if (talk?.kind === "new" && box?.value.trim()) {
      box.focus();
      return false;
    }
    setTalk(null);
    return true;
  };

  const selectFrame = (frameId: string | null) => {
    for (const id of new Set(pickedIn(selection).map((p) => p.frameId))) tell(id, { kind: "clear" });
    select(viewId, frameId ? { frameId, hit: null } : null);
  };

  /** With `add` it joins what is selected, or leaves it when it already was. */
  const pick = async (frame: CanvasFrame, where: { x: number; y: number } | { path: string }, add: boolean): Promise<Hit | null> => {
    if (!add) for (const p of pickedIn(selection)) if (p.frameId !== frame.id) tell(p.frameId, { kind: "clear" });
    const hit = await ask(frame.id, { kind: "pick", ...where, add });
    if (!add) select(viewId, { frameId: frame.id, hit });
    if (!add || !hit) return hit;
    const before = pickedIn(useSelections.getState().byCanvas[viewId]);
    const again = before.find((p) => p.frameId === frame.id && p.hit.path === hit.path);
    if (again) for (const { key } of [again.hit, hit]) tell(frame.id, { kind: "clear", key });
    select(viewId, selectionOf(again ? before.filter((p) => p !== again) : [...before, { frameId: frame.id, hit }], frame.id));
    return hit;
  };

  // ── Changes by hand ──
  const editor = useDesignEdit(canvas.projectId, canvas.root);
  const fileOf = (frame: CanvasFrame) => `${canvas.slug}/${frame.file}`;
  const hitFrame = placed.find((f) => f.id === selection?.frameId) ?? null;
  const hit = selection?.hit ?? null;
  /** Whether the selected element's own look is in this file, rather than in a component it comes from. */
  const styled = hit?.styles && hit.own && hitFrame && hit.at?.file === fileOf(hitFrame) ? { ...hit, styles: hit.styles } : null;
  /** The same for where it is, which for a whole component is where it is used. */
  const movable = hit?.written && hitFrame && hit.written.file === fileOf(hitFrame) ? hit.written : null;
  /** What to select once the page shows a change. */
  const upcoming = useRef<{ file: string; n: number } | null>(null);
  const change = async (frame: CanvasFrame, edits: DesignEdit[], follow = true) => {
    const made = await editor.edit(fileOf(frame), edits);
    if (made && follow && made.n !== null) upcoming.current = { file: fileOf(frame), n: made.n };
    return made;
  };
  const wrong = () => {
    if (!hit) return toast("Select something first");
    const name = /^components\/([\w-]+)\.html$/.exec(hit.at?.file ?? "")?.[1];
    toast(name ? `This is part of ${name}. Open that component to change it` : "A script made this, so it can only be changed in the code");
  };
  const setStyles = async (set: Record<string, string | null>, alone: boolean) => {
    if (!styled || !hitFrame) return;
    const { file, line, n } = styled.at!;
    const at = { n: n!, line, tag: styled.tag };
    const made = await editor.edit(file, styleEdits(at, styled.styles, styled.classes, set, alone));
    // Not kept, so it isn't shown either.
    if (!made) tryStyles(Object.fromEntries(Object.keys(set).map((name) => [name, null])));
  };
  const tryStyles = (set: Record<string, string | null>) => hit && hitFrame && tell(hitFrame.id, { kind: "try", key: hit.key, set });
  const [writing, setWriting] = useState(false);
  const startWriting = (frame = hitFrame, on = hit) => {
    if (!on || !frame || on.says === null) return;
    if (on.written?.file !== fileOf(frame)) return wrong();
    setWriting(true);
    setHover(null);
    focus(frame.id);
    tell(frame.id, { kind: "write", key: on.key });
  };
  // ── Drawing ──
  const [tool, setTool] = useState<Tool | null>(null);
  /** The points of the selected drawing are on show. */
  const [pointing, setPointing] = useState(false);
  const canPoint = Boolean(styled && styled.paths.length && styled.paths.every((p) => p.at?.file === styled.at!.file));
  const startPoints = () => {
    if (!styled) return wrong();
    if (!canPoint) return toast(styled.paths.length ? "This drawing comes from a component" : "This drawing has no paths. Its shapes can be changed in the code");
    setPointing(true);
  };
  const shapeId = styled ? `${styled.at!.file}:${styled.at!.n}` : null;
  useEffect(() => setPointing(false), [shapeId]);
  const drew = async (made: { box: Box } | { lines: Line[] }) => {
    const shape = tool;
    setTool(null);
    const box = "box" in made ? made.box : boundsOf(made.lines);
    const frame = frameAtPoint({ x: box.x + box.width / 2, y: box.y + box.height / 2 }) ?? frameAtPoint(box);
    if (!frame) return toast("Draw it on a page");
    const room = await roomFor(frame.id, box.x - frame.x, box.y - frame.y, fileOf(frame));
    // After everything else, so it is on top.
    const outer = layers?.frameId === frame.id ? layers.layers.findLast((l) => l.depth === 0 && l.at?.file === fileOf(frame))?.at : null;
    const target = room?.at ?? outer;
    if (!target) return toast("There is nothing on this page to draw in yet. Ask for a page first");
    const px = (n: number) => `${Math.round(n)}px`;
    // Inside a flexbox it takes its place in line, as the others do. Elsewhere it stays where it was drawn.
    const free: Record<string, string> = room?.flows ? {} : { position: "absolute", left: px(box.x - frame.x - (room?.x ?? 0)), top: px(box.y - frame.y - (room?.y ?? 0)) };
    let html = '<div class="{class}"></div>';
    let css: Record<string, string> = { ...free, width: px(box.width), height: px(box.height), background: "light-dark(#d9d9de, #3a3a42)" };
    if (shape === "ellipse") css["border-radius"] = "50%";
    if ("lines" in made) {
      // Room for the line's own width.
      const edge = 2;
      const [w, h] = [Math.ceil(box.width) + edge * 2, Math.ceil(box.height) + edge * 2];
      const d = writePath(mapPoints(made.lines, (p) => ({ x: p.x - box.x + edge, y: p.y - box.y + edge })));
      html = `<svg class="{class}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="${d}" /></svg>`;
      css = { ...free, fill: made.lines[0]!.closed ? "light-dark(#d9d9de, #3a3a42)" : "none", stroke: "currentColor", "stroke-width": "2", overflow: "visible" };
      if (free.left) css = { ...css, left: px(box.x - frame.x - (room?.x ?? 0) - edge), top: px(box.y - frame.y - (room?.y ?? 0) - edge) };
    }
    void change(frame, [{ kind: "insert", at: place(target), where: room ? "inside" : "after", html, name: shape === "pen" ? "drawing" : shape!, css }]);
  };
  const frameAtPoint = (point: { x: number; y: number }) => boxAt(frames, point);

  // What is selected only changes with the next render.
  const startPointsOf = useRef(startPoints);
  useEffect(() => {
    startPointsOf.current = startPoints;
  });
  const onDouble = async (event: React.MouseEvent) => {
    const point = local(event);
    const frame = frameAt(point);
    if (!frame || talk) return;
    const inPage = toCanvas(at, point);
    // The clicks themselves select too, and a newer selection has another key.
    const on = await pick(frame, { x: inPage.x - frame.x, y: inPage.y - frame.y }, false);
    if (on?.tag === "svg") setTimeout(() => startPointsOf.current(), 30);
    else startWriting(frame, on);
  };
  const wrote = async (frameId: string, key: string, text: string | null) => {
    setWriting(false);
    // The page had the keyboard.
    (document.activeElement as HTMLElement | null)?.blur();
    const now = useSelections.getState().byCanvas[viewId]?.hit;
    const frame = placed.find((f) => f.id === frameId);
    if (text === null || !frame || now?.key !== key || !now.written) return;
    const { file: _, ...at } = now.written;
    if (!(await change(frame, [{ kind: "text", at, text }]))) tell(frameId, { kind: "say", key, text: now.says ?? "" });
  };
  const place = (written: { n: number; line: number; tag: string }) => ({ n: written.n, line: written.line, tag: written.tag });
  const removeElement = () => {
    if (!movable || !hitFrame) return wrong();
    void change(hitFrame, [{ kind: "remove", at: place(movable) }]).then((made) => made && selectFrame(hitFrame.id));
  };
  const duplicateElement = () => (movable && hitFrame ? void change(hitFrame, [{ kind: "duplicate", at: place(movable) }]) : wrong());
  const wrapElement = () =>
    movable && hitFrame ? void change(hitFrame, [{ kind: "wrap", at: place(movable), name: "row", css: { display: "flex", gap: "12px" } }]) : wrong();
  const addPart = (part: PartName) => {
    const { html, name, css } = PARTS[part];
    const frame = hitFrame ?? (placed.length === 1 ? placed[0]! : null);
    const list = frame && layers?.frameId === frame.id ? layers.layers : [];
    // Without a selection it goes at the end of the page.
    const outer = hit ? null : list.filter((l) => l.depth === 0 && l.at?.file === (frame && fileOf(frame))).at(-1);
    const target = movable ?? (hit ? null : outer?.at);
    if (!frame || !target) return hit ? wrong() : toast("Select where it should go first");
    const holds = HOLDS.test(target.tag) && !(hit ? hit.says : outer?.text);
    void change(frame, [{ kind: "insert", at: place(target), where: holds ? "inside" : "after", html, name, css: { ...css } }]);
  };
  const moveLayer = (from: Layer, to: Layer, where: "before" | "after" | "inside") => {
    const frame = placed.find((f) => f.id === layered);
    if (frame && from.at && to.at) void change(frame, [{ kind: "move", at: place(from.at), to: place(to.at), where }]);
  };
  /** Among what it is next to, one place up or down. */
  const nudge = (by: -1 | 1) => {
    if (!movable || !hitFrame || !hit) return wrong();
    const list = layers?.frameId === hitFrame.id ? layers.layers : [];
    const above = hit.path.split("/").slice(0, -1).join("/");
    const beside = list.filter((l) => l.path.split("/").slice(0, -1).join("/") === above && l.at?.file === movable.file);
    const from = beside.findIndex((l) => l.path === hit.path);
    const to = beside[from + by];
    if (from >= 0 && to) moveLayer(beside[from]!, to, by < 0 ? "before" : "after");
  };
  /** Pulls the corner of the selected element. */
  const resizeElement = (event: React.PointerEvent) => {
    if (event.button !== 0 || !hit) return;
    event.stopPropagation();
    const { width, height } = hit.box;
    let set: Record<string, string> = {};
    follow(
      event,
      (dx, dy) => {
        const size = (from: number, by: number) => `${Math.max(1, Math.round(from + by / at.zoom))}px`;
        // Straight along one side unless it is clearly pulled both ways.
        set = { ...(Math.abs(dx) > 3 ? { width: size(width, dx) } : {}), ...(Math.abs(dy) > 3 ? { height: size(height, dy) } : {}) };
        tryStyles(set);
      },
      (moved) => moved && Object.keys(set).length > 0 && void setStyles(set, false),
    );
  };

  /** The page was loaded again after a change, so what was selected in it is found again. */
  const onReloaded = async (frame: CanvasFrame) => {
    setLoaded((all) => ({ ...all, [frame.id]: (all[frame.id] ?? 0) + 1 }));
    setWriting(false);
    motion.onReloaded(frame.id);
    askTall(frame.id);
    tellRest(frame.id);
    if (frame.id === layered) tell(frame.id, { kind: "layers", on: true });
    tell(frame.id, { kind: "pins", pins: pinsFor(frame.id) });
    const wanted = upcoming.current;
    if (wanted?.file === fileOf(frame)) {
      upcoming.current = null;
      const hit = await ask(frame.id, { kind: "pick", at: wanted });
      if (hit) return select(viewId, { frameId: frame.id, hit });
    }
    const now = () => pickedIn(useSelections.getState().byCanvas[viewId]);
    const found = new Map<string, Hit | null>();
    await Promise.all(
      now()
        .filter((p) => p.frameId === frame.id)
        .map(async ({ hit }) => found.set(hit.key, await ask(frame.id, { kind: "pick", anchor: anchorOf(hit), add: true }))),
    );
    if (!found.size) return;
    const next = now().flatMap((p): Picked[] => {
      if (p.frameId !== frame.id || !found.has(p.hit.key)) return [p];
      const hit = found.get(p.hit.key);
      return hit ? [{ ...p, hit }] : [];
    });
    select(viewId, selectionOf(next, frame.id));
  };

  // ── Pointer ──
  const local = (event: { clientX: number; clientY: number }) => {
    const box = surface.current!.getBoundingClientRect();
    return { x: event.clientX - box.x, y: event.clientY - box.y };
  };
  const frameAt = (point: { x: number; y: number }) => boxAt(frames, toCanvas(at, point));

  /** Follows the pointer until it is let go. `done` gets whether it moved. */
  const follow = (event: React.PointerEvent, move: (dx: number, dy: number) => void, done: (moved: boolean) => void) => {
    const from = { x: event.clientX, y: event.clientY };
    let moved = false;
    const el = event.currentTarget;
    el.setPointerCapture(event.pointerId);
    const onMove = (raw: Event) => {
      const e = raw as PointerEvent;
      const dx = e.clientX - from.x;
      const dy = e.clientY - from.y;
      moved ||= Math.hypot(dx, dy) > 3;
      if (moved) move(dx, dy);
    };
    const end = () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", end);
      el.removeEventListener("pointercancel", end);
      done(moved);
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
  };

  const onDown = (event: React.PointerEvent) => {
    if (event.button > 1) return;
    const point = local(event);
    const frame = frameAt(point);
    const start = at;
    setHover(null);
    // One with a place of its own is moved, when it is already selected.
    const spot = target && point.x >= target.x && point.x <= target.x + target.width && point.y >= target.y && point.y <= target.y + target.height;
    if (spot && event.button === 0 && !event.shiftKey && styled && /absolute|fixed/.test(styled.styles.computed.position!) && !selection?.more?.length) {
      const [left, top] = [parseFloat(styled.styles.computed.left!) || 0, parseFloat(styled.styles.computed.top!) || 0];
      let set: Record<string, string> = {};
      return follow(
        event,
        (dx, dy) => {
          set = { left: `${Math.round(left + dx / start.zoom)}px`, top: `${Math.round(top + dy / start.zoom)}px` };
          tryStyles(set);
        },
        (moved) => (moved ? void setStyles(set, false) : void (leaveTalk() && frame && pick(frame, { x: toCanvas(start, point).x - frame.x, y: toCanvas(start, point).y - frame.y }, false))),
      );
    }
    // Dragging moves the canvas from anywhere. A click picks what is under it.
    follow(
      event,
      (dx, dy) => {
        setPanning(true);
        moveView({ ...start, x: start.x + dx, y: start.y + dy });
      },
      (moved) => {
        setPanning(false);
        if (moved || event.button === 1) return;
        // Adding to the selection adds to what the comment is about.
        const add = event.shiftKey && Boolean(frame);
        if (!(add && talk?.kind === "new") && !leaveTalk()) return;
        if (!frame) return selectFrame(null);
        const inPage = toCanvas(start, point);
        void pick(frame, { x: inPage.x - frame.x, y: inPage.y - frame.y }, add);
      },
    );
  };

  const hovering = useRef(false);
  const onHover = async (event: React.PointerEvent) => {
    if (event.buttons || moving || hovering.current) return;
    const point = local(event);
    const frame = frameAt(point);
    setNear(frame?.id ?? null);
    if (!frame) return setHover(null);
    // One question at a time. The next move asks again.
    hovering.current = true;
    const inPage = toCanvas(at, point);
    const hit = await ask(frame.id, { kind: "hover", x: inPage.x - frame.x, y: inPage.y - frame.y });
    hovering.current = false;
    setHover(hit && { frameId: frame.id, hit });
  };

  const dragFrame = (event: React.PointerEvent, frame: CanvasFrame, resize: boolean) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    let next = frame;
    follow(
      event,
      (dx, dy) => {
        // By itself it has nowhere to go.
        if (component && !resize) return;
        const x = dx / at.zoom;
        const y = dy / at.zoom;
        const size = (value: number) => Math.round(Math.min(6000, Math.max(100, value)));
        // Making a component wider by hand is seldom perfectly level.
        const level = component && Math.abs(dy) < 8;
        next = resize
          ? { ...frame, width: size(frame.width + x), height: level ? frame.height : size(frame.height + y) }
          : { ...frame, x: Math.round(frame.x + x), y: Math.round(frame.y + y) };
        setDraft(next);
      },
      (moved) => {
        if (selection?.frameId !== frame.id || !resize) selectFrame(frame.id);
        if (moved && (resize || !component)) saveFrame(next, () => setDraft(null));
      },
    );
  };

  // Wheel and pinch have to stop the page from zooming or going back, which React's own handlers can't.
  const latest = useRef({ at, frameAt, selection, tell });
  // One that was moved again before it was drawn goes on from there.
  latest.current = {
    get at() {
      return going.current.next ?? at;
    },
    frameAt: (point) => boxAt(frames, toCanvas(going.current.next ?? at, point)),
    selection,
    tell,
  };
  useEffect(() => {
    const el = surface.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const { at, frameAt, selection, tell } = latest.current;
      const point = local(event);
      setHover(null);
      if (event.ctrlKey || event.metaKey) {
        moveView(zoomAt(at, at.zoom * Math.exp(-Math.max(-50, Math.min(50, event.deltaY)) * 0.01), point));
        return;
      }
      // The selected frame scrolls its page. Anywhere else moves the canvas.
      const frame = frameAt(point);
      if (frame && frame.id === selection?.frameId && Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
        const inPage = toCanvas(at, point);
        tell(frame.id, { kind: "scroll", x: inPage.x - frame.x, y: inPage.y - frame.y, dy: event.deltaY / at.zoom });
      } else moveView({ ...at, x: at.x - event.deltaX, y: at.y - event.deltaY });
    };
    // Trackpad pinches come this way in the app's window on a Mac.
    let from = 1;
    const onPinch = (raw: Event) => {
      const event = raw as Event & { scale: number; clientX: number; clientY: number };
      event.preventDefault();
      if (event.type === "gesturestart") from = latest.current.at.zoom;
      else if (event.type === "gesturechange") moveView(zoomAt(latest.current.at, from * event.scale, local(event)));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    const pinches = ["gesturestart", "gesturechange", "gestureend"];
    for (const name of pinches) el.addEventListener(name, onPinch, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      for (const name of pinches) el.removeEventListener(name, onPinch);
    };
  }, [playing]); // The surface goes away while playing.

  // ── Actions ──
  const components = canvas.kind === "components";
  const shown = { ...canvas, frames: placed };
  const askNew = () => draftChat("Design a page for ");
  const addEntries: MenuEntry[] = [
    { kind: "header", label: "By hand" },
    ...(Object.keys(PARTS) as PartName[]).map((part) => ({ key: part, label: PARTS[part].label, onSelect: () => addPart(part) })),
    { kind: "header", label: "With an agent" },
    ...(components ? [] : [{ key: "page", label: "Page", onSelect: askNew }]),
    { key: "component", label: "Component", onSelect: () => draftChat("Make a component for ") },
    ...(canvas.hidden.length
      ? [
          { kind: "header" as const, label: "Taken off the canvas" },
          ...canvas.hidden.map((frame) => ({ key: frame.id, label: frame.name, onSelect: () => save.mutate(frame) })),
        ]
      : []),
  ];
  const removeFrame = (frame: CanvasFrame) => {
    selectFrame(null);
    remove.mutate(frame.id, {
      onSuccess: () => toast(`Removed “${frame.name}”`, { label: "Undo", run: () => save.mutate(frame) }),
      onError: (failure) => toast(failure.message),
    });
  };
  const play = () => {
    const first = selectedFrame ?? placed[0];
    if (first) setPlaying(first.id);
  };

  const keys = useRef<(event: KeyboardEvent) => void>(() => {});
  keys.current = (event) => {
    if (usePanels.getState().focused !== panelKey) return;
    if ((event.target as Element | null)?.closest?.("input, textarea, select, [contenteditable=true], [role=menu], .xterm")) return;
    const pressed = event.key.toLowerCase();
    if (!playing && !talk) {
      const command = (event.metaKey || event.ctrlKey) && !event.altKey;
      const made =
        command && pressed === "z" ? (event.shiftKey ? editor.redo : editor.undo)
        : command && pressed === "d" && hit ? duplicateElement
        : event.altKey && !command && hit && /^Arrow(Up|Down)$/.test(event.key) ? () => nudge(event.key === "ArrowUp" ? -1 : 1)
        : event.shiftKey && !command && !event.altKey && pressed === "a" && hit ? wrapElement
        : null;
      if (made) {
        event.preventDefault();
        return made();
      }
    }
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const selected = placed.find((f) => f.id === selection?.frameId);
    if (event.key === "Escape") {
      // An open menu closes by itself, and only that.
      if (document.querySelector("[data-menu]")) return;
      if (tool) setTool(null);
      else if (talk) setTalk(null);
      else if (playing) setPlaying(null);
      else if (selection) selectFrame(selection.hit ? selection.frameId : null);
      else return;
    } else if (!playing && !talk && DRAWN[pressed]) setTool(DRAWN[pressed]);
    else if (event.key === "Enter" && hit?.tag === "svg" && !playing) startPoints();
    else if (event.key === "Enter" && hit && !playing && !(event.target as Element | null)?.closest?.("button")) startWriting();
    else if ((event.key === "Backspace" || event.key === "Delete") && hit && !playing) removeElement();
    else if (event.key === "/" && !playing) startTalk("send");
    else if (pressed === "n" && !playing) startTalk("agent");
    else if (event.key === "c" && !playing) startTalk("people");
    else if (pressed === "g" && goTo && !playing) goToComponent();
    else if (event.key === "v") setPlaying(null);
    else if (event.key === "p") play();
    // A button with the focus takes the space bar itself.
    else if (event.key === " " && !playing && motion.any && !(event.target as Element | null)?.closest?.("button")) motion.toggle();
    else if ((event.key === "Backspace" || event.key === "Delete") && selected && !selection?.hit && !playing && !components) removeFrame(selected);
    else return;
    event.preventDefault();
  };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => keys.current(event);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const selectedFrame = frames.find((f) => f.id === selection?.frameId) ?? null;
  const outline = (frameId: string, box: Box) => {
    const frame = frames.find((f) => f.id === frameId);
    return frame ? toScreen(at, { ...box, x: box.x + frame.x, y: box.y + frame.y }) : null;
  };
  const shownPins = pinSpots(pins, frames, pinBoxes, at);
  const opened = talk && talk.kind !== "new" ? shownPins.find((p) => p.id === talk.id) : undefined;
  const outlined = shownPins.find((p) => p.id === peek) ?? opened;
  /** The selected element, or the frame, on the screen. */
  const target =
    selection && selectedFrame
      ? outline(selection.frameId, selection.hit?.box ?? { x: 0, y: 0, width: selectedFrame.width, height: selectedFrame.height })
      : null;
  const room = surface.current?.getBoundingClientRect();

  return (
    <div ref={root} className="flex min-h-0 min-w-0 flex-1">
      <div className="flex min-w-0 flex-1 flex-col">
        <header data-drag-region className="flex h-[44px] shrink-0 items-center gap-1 border-b border-line pr-2 pl-4">
          <span data-own-name data-mode-name className="mr-1.5 size-2 shrink-0 rounded-[2px]" style={{ background: projectColor(project?.color) }} />
          <span data-own-name data-mode-name className="min-w-0 flex-auto truncate pr-6 font-semibold">{component ? placed[0]!.name : canvas.name}</span>
          {!playing && <AgentChips projectId={canvas.projectId} canvasId={canvas.id} room={width - (details ? 270 : 0) < 820 ? "none" : "one"} />}
          {!playing && (
            <Menu
              align="right"
              width={260}
              entries={addEntries}
              trigger={({ toggle }) => (
                <Button variant="ghost" icon={Plus} title="Add" onClick={toggle}>
                  {!compact && "Add"}
                </Button>
              )}
            />
          )}
          {!playing && placed.length > 0 && <Export frame={selectedFrame ?? (component ? placed[0]! : null)} components={components} compact={compact} />}
          <ThemePicker projectId={canvas.projectId} root={canvas.root} />
          {!playing && !tight && (
            <Menu
              align="right"
              width={180}
              entries={[
                { key: "fit", label: component ? "Fit in view" : "Show all frames", onSelect: showAll },
                { kind: "divider" },
                ...[0.25, 0.5, 1, 2].map((zoom) => ({
                  key: String(zoom),
                  label: `${zoom * 100}%`,
                  checked: at.zoom === zoom,
                  onSelect: () => zoomTo(zoom),
                })),
              ]}
              trigger={({ toggle }) => <Picker onClick={toggle}>{Math.round(at.zoom * 100)}%</Picker>}
            />
          )}
          <MoreButton entries={() => (component ? componentMenu(canvas, placed[0]!) : menu(canvas))} className="flex" />
          <button
            type="button"
            title={details ? "Hide details" : "Show details"}
            onClick={() => setDetails(!details)}
            className="flex size-6 items-center justify-center rounded-xs text-ink-3 hover:bg-fill hover:text-ink-2"
          >
            <PanelRight size={14} strokeWidth={1.75} />
          </button>
        </header>

        <div className="relative min-h-0 flex-1 overflow-clip bg-sunken">
          {playing ? (
            <Play canvas={{ ...canvas, frames: written }} srcOf={srcOf} look={look} frameId={playing} onFrame={setPlaying} onClose={() => setPlaying(null)} />
          ) : (
            // Clipped, not hidden: a page that brings something of its own into view would scroll the canvas.
            <div ref={surface} className="absolute inset-0 overflow-clip">
              {/* The pages, scaled together. */}
              <div className="absolute top-0 left-0" style={{ transform: `translate(${at.x}px, ${at.y}px) scale(${at.zoom})`, transformOrigin: "0 0" }}>
                <Held held={moving}>
                  {frames.map((frame) => (
                    <div
                      key={frame.id}
                      className="absolute overflow-hidden rounded-card bg-surface shadow-[0_1px_3px_var(--shadow)]"
                      style={{ left: frame.x, top: frame.y, width: frame.width, height: frame.height }}
                    >
                      <AppFrame id={frame.id} title={frame.name} src={srcOf(frame)} look={look} register={register} onReloaded={() => onReloaded(frame)} />
                    </div>
                  ))}
                </Held>
              </div>
              {/* Everything on top of them, at its own size whatever the zoom. It takes the pointer, so the pages don't. */}
              <div
                className={`absolute inset-0 touch-none ${writing ? "pointer-events-none" : ""} ${panning ? "cursor-grabbing" : "cursor-default"}`}
                onPointerDown={onDown}
                onPointerMove={(event) => void onHover(event)}
                onPointerLeave={() => (setHover(null), setNear(null))}
                onDoubleClick={(event) => void onDouble(event)}
              >
                {frames.map((frame) => {
                  const box = toScreen(at, frame);
                  const chosen = selection?.frameId === frame.id;
                  const agent = agents.find((a) => a.frame.id === frame.id);
                  return (
                    <div key={frame.id} className="contents">
                      {(chosen || box.width >= NAMED) && (
                      <div
                        onPointerDown={(event) => dragFrame(event, frame, false)}
                        onDoubleClick={(event) => {
                          event.stopPropagation();
                          setPlaying(frame.id);
                        }}
                        title={component ? "Double-click to play." : "Drag to move. Double-click to play from here."}
                        className={`absolute flex h-6 ${component ? "" : "cursor-grab"} items-center gap-2 overflow-hidden text-[12px] whitespace-nowrap ${chosen ? "text-accent" : "text-ink-2"}`}
                        style={{ left: box.x, top: box.y - 26, width: Math.max(box.width, NAMED) }}
                      >
                        <span className="truncate font-medium">{frame.name}</span>
                        {agent && box.width >= SAID && <span className="ml-auto truncate pr-9 font-semibold text-ink">{agent.says}</span>}
                      </div>
                      )}
                      <div
                        className={`pointer-events-none absolute rounded-card border ${chosen && !selection.hit ? "border-accent ring-1 ring-accent" : "border-line"}`}
                        style={{ left: box.x, top: box.y, width: box.width, height: box.height, borderRadius: 10 * at.zoom }}
                      />
                      {box.width >= STEERED && (
                        <MotionBar control={motion} frameId={frame.id} name={frame.name} className="absolute" style={{ left: box.x, top: box.y + box.height + 4, width: box.width }} />
                      )}
                      {chosen && !selection.hit && (
                        <div
                          title="Drag to resize"
                          onPointerDown={(event) => dragFrame(event, frame, true)}
                          className="absolute size-3 cursor-nwse-resize rounded-[3px] border border-accent bg-lifted"
                          style={{ left: box.x + box.width - 6, top: box.y + box.height - 6 }}
                        />
                      )}
                    </div>
                  );
                })}
                {surface.current && (
                  <AgentsHere agents={agents} view={at} loaded={loaded} find={changed} />
                )}
                {hover && !panning && <Outline box={outline(hover.frameId, hover.hit.box)} label={null} />}
                {pickedIn(selection).map(({ frameId, hit }) => (
                  <Outline key={hit.key + frameId} box={outline(frameId, hit.box)} label={hitName(hit)} />
                ))}
                {outlined?.boxes.map((box, i) => <Outline key={i} box={box} label={null} />)}
                {shownPins.map((spot) => (
                  <Pin
                    key={spot.id}
                    spot={spot}
                    open={spot === opened}
                    onPeek={(on) => {
                      setHover(null);
                      setPeek(on ? spot.id : null);
                    }}
                    onOpen={() => (spot === opened || leaveTalk()) && setTalk(spot === opened ? null : { kind: spot.kind, id: spot.id })}
                  />
                ))}
                {styled && target && !panning && !writing && !pointing && (
                  <div
                    title="Drag to resize"
                    onPointerDown={resizeElement}
                    className="absolute size-2.5 cursor-nwse-resize rounded-[2px] border border-accent bg-lifted"
                    style={{ left: target.x + target.width - 5, top: target.y + target.height - 5 }}
                  />
                )}
                {target && room && !talk && !panning && !writing && !pointing && !isSent && <StartMenu target={target} room={room} pins={shownPins} chat={chat?.title ?? null} component={goTo?.name ?? null} onStart={startTalk} onGo={goToComponent} />}
              </div>
              {tool && <Draw key={tool} tool={tool} view={at} onDone={(made) => void drew(made)} onCancel={() => setTool(null)} />}
              {pointing && !tool && styled && hitFrame && (
                <EditPoints
                  paths={styled.paths}
                  frame={frames.find((f) => f.id === hitFrame.id)!}
                  view={at}
                  onTry={(path, text) => tell(hitFrame.id, { kind: "draw", key: styled.key, path, text })}
                  onSave={(path, d) => void change(hitFrame, [{ kind: "attr", at: place(styled.paths[path]!.at!), set: { d } }], false)}
                  onClose={() => setPointing(false)}
                />
              )}
              {!placed.length && (
                <div className="absolute inset-0 flex items-center justify-center pb-16">
                  <EmptyState
                    icon={FrameIcon}
                    headline="Nothing on the canvas yet"
                    detail="Describe a page. An agent makes it from your styles and components, and it shows up here."
                    action={
                      <Button variant="primary" onClick={askNew}>
                        Ask for a page
                      </Button>
                    }
                  />
                </div>
              )}
            </div>
          )}
          {!playing && talk && (talk.kind === "new" ? target : opened) && (
            <Bubble
              ref={bubble}
              key={talk.kind === "new" ? talk.to : talk.id}
              talk={talk}
              at={opened ?? { x: target!.x + target!.width, y: target!.y + PIN / 2 }}
              height={(opened?.boxes[0] ?? target)?.height ?? 0}
              room={room}
              canvas={canvas}
              selection={selection}
              onStarted={setTalk}
              onAsk={(comment) => void askAbout(comment)}
              onClose={() => setTalk(null)}
            />
          )}
          <div data-tools className="absolute bottom-[calc(20px+var(--over-box,0px))] left-1/2 flex -translate-x-1/2 gap-0.5 rounded-card border border-line bg-fill p-0.5">
            <Mode icon={MousePointer2} label="Select" shortcut="V" active={!playing && !tool} onClick={() => (setTool(null), setPlaying(null))} />
            {!playing &&
              ([["rectangle", Square, "Rectangle", "R"], ["ellipse", Circle, "Ellipse", "O"], ["pen", PenTool, "Pen", "D"]] as const).map(([key, Icon, name, shortcut]) => (
                <button
                  key={key}
                  type="button"
                  title={`${name} (${shortcut})`}
                  aria-label={name}
                  aria-pressed={tool === key}
                  onClick={() => setTool(tool === key ? null : key)}
                  className={`flex size-7 items-center justify-center rounded-[8px] ${tool === key ? "bg-lifted text-ink shadow-[0_1px_2px_var(--shadow)]" : "text-ink-2 hover:text-ink"}`}
                >
                  <Icon size={13} strokeWidth={1.75} />
                </button>
              ))}
            <Mode icon={PlayIcon} label="Play" shortcut="P" active={playing !== null} disabled={!placed.length} onClick={play} />
            {!playing && <MotionTools control={motion} />}
          </div>
        </div>
      </div>
      {details && (
        <Held held={moving}>
          <Details
            canvas={shown}
            selection={selection}
            frame={selectedFrame ?? (component ? placed[0]! : null)}
            onSelect={selectFrame}
            onSave={(frame) => saveFrame(frame)}
            onRemove={components ? undefined : removeFrame}
            onStart={startTalk}
            goTo={goTo}
            onGo={goToComponent}
            styles={
              styled ? (
                <StylePanel key={`${styled.at!.file}:${styled.at!.n}`} hit={styled} root={canvas.root} onTry={tryStyles} onSet={(set, alone) => void setStyles(set, alone)} />
              ) : null
            }
          >
            {layered && layers?.frameId === layered && layers.layers.length > 0 && (
              <Layers
                key={layered}
                layers={layers.layers}
                own={component ? placed[0]!.file.replace(".html", "") : null}
                chosen={pickedIn(selection).flatMap((p) => (p.frameId === layered ? [p.hit.path] : []))}
                current={selection?.hit?.path ?? null}
                onPick={(path, add) => void pickLayer(placed.find((f) => f.id === layered)!, path, add)}
                onHover={(path) => void hoverLayer(layered, path)}
                file={fileOf(placed.find((f) => f.id === layered)!)}
                onMove={moveLayer}
              />
            )}
          </Details>
        </Held>
      )}
    </div>
  );
}

/** Keeps what is in it as it was while it is held, for what doesn't change with the view. */
const Held = memo(
  ({ children }: { held: boolean; children: ReactNode }) => children,
  (_, next) => next.held,
);

/** How wide an element is, as it changes. */
function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(Infinity);
  useLayoutEffect(() => {
    const el = ref.current!;
    const measure = () => setWidth(el.offsetWidth);
    measure();
    const watcher = new ResizeObserver(measure);
    watcher.observe(el);
    return () => watcher.disconnect();
  }, []);
  return [ref, width] as const;
}

function Outline({ box, label }: { box: Box | null; label: string | null }) {
  if (!box) return null;
  return (
    <div
      className={`pointer-events-none absolute border-accent ${label ? "border-2" : "border opacity-60"}`}
      style={{ left: box.x, top: box.y, width: box.width, height: box.height }}
    >
      {label && (
        <span className="absolute -top-[21px] -left-0.5 flex h-[19px] items-center rounded-t-xs bg-accent px-1.5 text-[11px] font-medium whitespace-nowrap text-on-accent">
          {label}
        </span>
      )}
    </div>
  );
}

function Mode({
  icon: Icon,
  label,
  shortcut,
  active,
  disabled,
  onClick,
}: {
  icon: typeof MoreHorizontal;
  label: string;
  shortcut: string;
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={`flex h-7 items-center gap-2 rounded-[8px] px-2.5 text-[12.5px] font-medium disabled:opacity-50 ${active ? "bg-lifted text-ink shadow-[0_1px_2px_var(--shadow)]" : "text-ink-2 enabled:hover:text-ink"}`}
    >
      <Icon size={13} strokeWidth={1.75} />
      {label}
      <span className="text-[11px] font-normal text-ink-3">{shortcut}</span>
    </button>
  );
}

const FRAMEWORKS = ["SwiftUI", "Jetpack Compose", "Flutter", "React Native", "React", "Vue", "Svelte", "Angular", "HTML and CSS"];

/** Starts a message asking an agent to write the design in another framework (canvasText has how). */
export function Export({ frame, components, compact = false }: { frame: CanvasFrame | null; components: boolean; compact?: boolean }) {
  const [everything, setEverything] = useState(false);
  const whole = everything || !frame;
  const one = `${frame?.file.split("/").pop()!.replace(".html", "")} ${components ? "component" : "page"}`;
  const all = components ? "all components" : "the whole design";
  const ask = (framework: string) => draftChat(`Export ${whole ? all : `the ${one}`} to ${framework}`);
  return (
    <Menu
      align="right"
      width={220}
      entries={[
        ...(frame
          ? [
              { key: "one", label: one, checked: !whole, keepOpen: true, onSelect: () => setEverything(false) },
              { key: "whole", label: components ? "All components" : "Whole design", checked: whole, keepOpen: true, onSelect: () => setEverything(true) },
              { kind: "divider" as const },
            ]
          : []),
        { kind: "header", label: whole ? `Export ${all} to` : "Export it to" },
        ...FRAMEWORKS.map((framework) => ({ key: framework, label: framework, onSelect: () => ask(framework) })),
        { key: "other", label: "Something else…", onSelect: () => ask("") },
      ]}
      trigger={({ toggle }) => (
        <Button variant="ghost" icon={Share} title="Export" onClick={toggle}>
          {!compact && "Export"}
        </Button>
      )}
    />
  );
}

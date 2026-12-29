/// <reference lib="dom" />
/// <reference lib="dom.iterable" />
/// <reference lib="dom.asynciterable" />
// The script FlowADE adds to a design's page while it is on the canvas (files.ts). It
// says which element is at a point, the component it is in, and the line it was written on. It also runs the
// page's animations, so they can be played again, paused and slowed down. It only listens to the window that
// holds the frame.

/* The function is turned into text and runs in the page, so it can't use anything outside itself. */
function inspector() {
  if (window.parent === window) return;
  // ── Theme ──
  // The frame's name says how to show the page, so it is right from the start and stays so when a link
  // leads to another page. A message changes it without loading the page again.
  type Look = { theme: string | null; appearance: "light" | "dark" | null };
  const root = document.documentElement;
  /** What the page itself asks for, which is what it has while no theme is chosen. */
  const written = { theme: root.getAttribute("data-theme"), scheme: root.style.colorScheme };
  const wear = (look: Look) => {
    const theme = look.theme ?? written.theme;
    if (theme === null) root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", theme);
    root.style.colorScheme = look.appearance ?? written.scheme;
  };
  try {
    const { flowadeLook } = JSON.parse(window.name) as { flowadeLook?: Look };
    if (flowadeLook) wear(flowadeLook);
  } catch {
    // A frame without a name.
  }
  // ── Rest ──
  // A page nobody looks at closely holds still, so a canvas full of moving ones costs no more than one of them:
  // the browser keeps showing what it drew last. Its own scripts' frames and timers wait, and so do its endless
  // animations. The canvas says when. These are the page's from here on; the inspector uses the real ones.
  const nextFrame = window.requestAnimationFrame.bind(window);
  const later = window.setTimeout.bind(window) as unknown as (run: () => void, ms: number) => number;
  const dropFrame = window.cancelAnimationFrame.bind(window);
  const dropTimer = window.clearTimeout.bind(window) as (id?: number) => void;
  /** How long a page gets to draw itself after it loaded, and after its look or size changed. */
  const SETTLE = 1500;
  let resting = false;
  let wantsRest = false;
  /** Until when it goes on anyway. Infinity while it loads. */
  let awakeUntil = Infinity;
  let settling = 0;
  /** What came due while it rested, by the number the page knows it by. Frames have a number of their own kind. */
  const dueFrames = new Map<number, FrameRequestCallback>();
  const dueTimers = new Map<number, () => void>();
  const stilled = new Set<Animation>();
  const rest = () => {
    dropTimer(settling);
    const left = awakeUntil - performance.now();
    const now = wantsRest && left <= 0;
    if (wantsRest && left > 0 && left < Infinity) settling = later(rest, left + 1);
    if (now === resting) return;
    resting = now;
    if (resting) {
      for (const one of document.getAnimations()) {
        if (one.playState !== "running" || one.effect?.getComputedTiming().endTime !== Infinity) continue;
        one.pause();
        stilled.add(one);
      }
      return;
    }
    // One its own script or styles stopped meanwhile stays that way.
    for (const one of stilled) if (one.playState === "paused") one.play();
    stilled.clear();
    // On their own turn, in case one of them stops another.
    for (const id of dueTimers.keys())
      later(() => {
        const run = dueTimers.get(id);
        if (!resting && dueTimers.delete(id)) run?.();
      }, 0);
    for (const [id, run] of dueFrames) {
      dueFrames.delete(id);
      passed.set(id, nextFrame((time) => (passed.delete(id), run(time))));
    }
  };
  /** Frames that waited have another number now than the page was given. */
  const passed = new Map<number, number>();
  const wake = (ms: number) => {
    if (awakeUntil !== Infinity) awakeUntil = Math.max(awakeUntil, performance.now() + ms);
    rest();
  };
  window.requestAnimationFrame = (run) => {
    const id = nextFrame((time) => (resting ? void dueFrames.set(id, run) : run(time)));
    return id;
  };
  window.cancelAnimationFrame = (id) => {
    dueFrames.delete(id);
    dropFrame(passed.get(id) ?? id);
    passed.delete(id);
  };
  /** As a browser has them. Node's types, which the host is checked with, say otherwise. */
  type Timer = (run: unknown, ms?: number, ...args: unknown[]) => number;
  const timers = window as unknown as { setTimeout: Timer; setInterval: Timer; clearTimeout: (id?: number) => void; clearInterval: (id?: number) => void };
  const [start, every] = [window.setTimeout.bind(window) as unknown as Timer, window.setInterval.bind(window) as unknown as Timer];
  timers.setTimeout = (run, ms, ...args) => {
    if (typeof run !== "function") return start(run, ms);
    const go = () => run.apply(window, args);
    const id: number = start(() => (resting ? void dueTimers.set(id, go) : go()), ms);
    return id;
  };
  timers.setInterval = (run, ms, ...args) => (typeof run === "function" ? every(() => resting || run.apply(window, args), ms) : every(run, ms));
  // To a browser they are the same: either one stops both kinds.
  timers.clearTimeout = timers.clearInterval = (id) => {
    dueTimers.delete(id!);
    dropTimer(id);
  };
  window.addEventListener("load", () => {
    awakeUntil = performance.now() + SETTLE;
    rest();
  });
  window.addEventListener("resize", () => wake(400));

  const post = (message: object) => window.parent.postMessage({ flowade: message }, "*");
  const boxOf = (el: Element) => {
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  };
  /** "checkout/pages/Cart.html:12:3" */
  const placeOf = (text: string | null | undefined) => {
    const [, file, line, n] = /^(.+):(\d+):(\d+)$/.exec(text ?? "") ?? [];
    return file ? { file, line: Number(line), n: Number(n) } : null;
  };
  /**
   * What someone moves or deletes when they mean this element: where it is written, or for the outside of a
   * component, where that one is used. Null for one a script made.
   */
  const writtenAt = (el: Element) => {
    const use = el.getAttribute("data-flowade-use")?.split(";")[0]?.split("|");
    if (use) return { ...placeOf(use[1])!, tag: use[0]! };
    const at = placeOf(el.getAttribute("data-flowade-at"));
    return at && { ...at, tag: el.tagName.toLowerCase() };
  };

  /** The paths of a drawing, each with the way from its own numbers to the page. */
  const drawnIn = (svg: Element) =>
    [...svg.querySelectorAll("path")].map((path) => {
      const m = path.getScreenCTM();
      return { d: path.getAttribute("d") ?? "", matrix: m ? [m.a, m.b, m.c, m.d, m.e, m.f] : [1, 0, 0, 1, 0, 0], at: writtenAt(path) };
    });
  /** Where something drawn at a point goes: what it lands in, whether that lays things out by itself, and where its corner is. */
  const roomAt = (x: number, y: number, file: string) => {
    let el = document.elementFromPoint(x, y);
    while (el && !(!el.hasAttribute("data-flowade-use") && writtenAt(el)?.file === file && /^(div|section|main|header|footer|article|aside|nav|form|li|figure|body)$/i.test(el.tagName))) el = el.parentElement;
    if (!el) return null;
    const style = getComputedStyle(el);
    // What an absolute position counts from.
    let from: Element | null = el;
    while (from && getComputedStyle(from).position === "static") from = from.parentElement;
    const box = from?.getBoundingClientRect() ?? { x: -scrollX, y: -scrollY };
    return { at: writtenAt(el), flows: /flex|grid/.test(style.display), x: box.x + (from?.clientLeft ?? 0) - (from?.scrollLeft ?? 0), y: box.y + (from?.clientTop ?? 0) - (from?.scrollTop ?? 0) };
  };

  // ── Styles ──
  /** What the column beside the canvas shows and changes. */
  const SHOWN = (
    "display flex-direction flex-wrap justify-content align-items align-content align-self flex-grow flex-shrink flex-basis order column-gap row-gap grid-template-columns grid-template-rows " +
    "width height min-width min-height max-width max-height padding-top padding-right padding-bottom padding-left margin-top margin-right margin-bottom margin-left " +
    "position top right bottom left z-index overflow background-color color opacity border-top-width border-top-style border-top-color border-top-left-radius box-shadow " +
    "font-family font-size font-weight line-height letter-spacing text-align fill stroke stroke-width stroke-linecap stroke-linejoin"
  ).split(" ");
  /** What it is written as, for ones that are usually set together. */
  const SHORT: Record<string, string[]> = {
    "column-gap": ["gap"], "row-gap": ["gap"], "background-color": ["background"], "border-top-left-radius": ["border-radius"],
    "flex-grow": ["flex"], "flex-shrink": ["flex"], "flex-basis": ["flex"], "flex-direction": ["flex-flow"], "flex-wrap": ["flex-flow"],
  };
  for (const side of ["top", "right", "bottom", "left"]) {
    SHORT[`padding-${side}`] = ["padding"];
    SHORT[`margin-${side}`] = ["margin"];
    SHORT[side] = ["inset"];
  }
  for (const part of ["width", "style", "color"]) SHORT[`border-top-${part}`] = [`border-${part}`, "border-top", "border"];
  /** About how strongly a selector counts: ids, classes and tags. */
  const weightOf = (selector: string) => {
    const bare = selector.replace(/:where\([^)]*\)/g, "");
    const count = (what: RegExp) => bare.match(what)?.length ?? 0;
    return count(/#[\w-]+/g) * 10_000 + count(/\.[\w-]+|\[[^\]]*\]|(?<!:):(?!not|is|where)[\w-]+/g) * 100 + count(/(?<![\w.#:[-])[a-z][\w-]*/gi);
  };
  /** An element's styles: what they come to, and what the rules that a change can go in say. */
  const stylesOf = (el: Element) => {
    const own = placeOf(el.getAttribute("data-flowade-at"));
    const computed = getComputedStyle(el);
    const rules: { selector: string; count: number; weight: number; set: Record<string, string> }[] = [];
    for (const sheet of document.styleSheets) {
      if (!own || (sheet.ownerNode as Element | null)?.getAttribute("data-flowade-sheet") !== own.file) continue;
      for (const rule of sheet.cssRules) {
        // How it looks when hovered, or on a small screen, isn't how it looks now.
        if (!(rule instanceof CSSStyleRule) || /::|:(hover|active|focus|checked|disabled)/.test(rule.selectorText) || !el.matches(rule.selectorText)) continue;
        const hits = rule.selectorText.split(",").filter((one) => {
          try {
            return el.matches(one);
          } catch {
            return false;
          }
        });
        rules.push({ selector: rule.selectorText, count: document.querySelectorAll(rule.selectorText).length, weight: Math.max(0, ...hits.map(weightOf)), set: saidIn(rule.style) });
      }
    }
    // Weakest first, and later ones win from earlier ones as strong.
    rules.sort((a, b) => a.weight - b.weight);
    const parent = el.parentElement && getComputedStyle(el.parentElement);
    return {
      computed: Object.fromEntries(SHOWN.map((name) => [name, computed.getPropertyValue(name)])),
      rules: rules.map(({ selector, count, set }) => ({ selector, count, set })),
      inline: saidIn((el as HTMLElement).style),
      parent: parent && { display: parent.display, direction: parent.flexDirection },
    };
  };
  const saidIn = (style: CSSStyleDeclaration | undefined) => {
    const said: Record<string, string> = {};
    if (!style) return said;
    for (const name of SHOWN) {
      const value = style.getPropertyValue(name);
      if (value) said[name] = value;
      // A shorthand with a token in it can't be taken apart, so its sides say nothing.
      else for (const short of SHORT[name] ?? []) if (style.getPropertyValue(short).includes("var(")) said[name] ??= style.getPropertyValue(short);
    }
    return said;
  };
  /** The nearest component an element is in, and where that one is used. */
  const componentOf = (el: Element) => {
    const [name, at] = el.closest("[data-flowade-use]")?.getAttribute("data-flowade-use")?.split(";").pop()?.split("|") ?? [];
    return name ? { name, usedAt: placeOf(at) } : null;
  };
  /** The tokens an element and what holds it, up to its component, are drawn with. */
  const tokensOf = (el: Element) => {
    const found = new Set<string>();
    const rules: CSSStyleRule[] = [];
    const collect = (list: CSSRuleList) => {
      for (const rule of list) {
        if (rule instanceof CSSStyleRule) rules.push(rule);
        else if ("cssRules" in rule) collect(rule.cssRules as CSSRuleList);
      }
    };
    for (const sheet of document.styleSheets) {
      try {
        collect(sheet.cssRules);
      } catch {
        // styles.css is a file of its own, which a page can't read. It only has what every page starts from.
      }
    }
    const matches = (at: Element, selector: string) => {
      try {
        // How it looks when hovered, and its ::before, are its styles too.
        return at.matches(selector.replace(/::[\w-]+|:(hover|active|focus-visible|focus-within|focus)\b/g, ""));
      } catch {
        return false;
      }
    };
    const end = el.closest("[data-flowade-use]") ?? el;
    for (let at: Element | null = el; at; at = at === end ? null : at.parentElement) {
      const styles = [(at as HTMLElement).style?.cssText ?? "", ...rules.filter((r) => matches(at!, r.selectorText)).map((r) => r.style.cssText)];
      for (const text of styles) for (const [, name] of text.matchAll(/var\(\s*--([\w-]+)/g)) found.add(name!);
    }
    return [...found];
  };
  const textOf = (el: Element) => (el.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 80);
  /** The way to an element from the body, counting only the ones with its tag, so an added style or script doesn't matter. */
  const pathOf = (el: Element) => {
    const steps: string[] = [];
    for (let at = el; at !== document.body && at.parentElement; at = at.parentElement) {
      const same = [...at.parentElement.children].filter((c) => c.tagName === at.tagName);
      steps.unshift(`${at.tagName.toLowerCase()}:${same.indexOf(at)}`);
    }
    return steps.join("/");
  };
  type Anchor = { path: string; tag: string; classes: string[]; text: string };
  /** What is at the end of a way from the body. */
  const walk = (path: string): Element | null => {
    let there: Element | null = document.body;
    for (const step of path ? path.split("/") : []) {
      const [tag, n] = step.split(":");
      there = [...(there?.children ?? [])].filter((c) => c.tagName.toLowerCase() === tag)[Number(n)] ?? null;
    }
    return there;
  };
  /** The first element written, or used, at a place. */
  const placed = (file: string, n: number) =>
    [...document.querySelectorAll("[data-flowade-at],[data-flowade-use]")].find((el) => {
      const at = writtenAt(el);
      return at?.file === file && at.n === n;
    }) ?? null;
  /** What a change to a file is about: the elements a rule is for, or what is written at a line. Never what is out of sight. */
  const changedAt = (file: string, where: { line?: number; selector?: string; said?: string }) => {
    if (where.said) {
      const css = [...document.querySelectorAll("[data-flowade-sheet]")].filter((s) => s.getAttribute("data-flowade-sheet") === file).map((s) => s.textContent ?? "").join("\n");
      const parts = css.split(where.said);
      // Said by several rules, it could be any of them.
      const rule = parts.length === 2 && /(?:^|[{};]|\*\/)\s*([^{};]+?)\s*\{[^{}]*$/.exec(parts[0]!)?.[1];
      if (!rule) return null;
      where = { selector: rule.replace(/^[\s\S]*\*\/\s*/, "") };
    }
    const seen = (el: Element) => {
      const box = el.getBoundingClientRect();
      return box.width > 0 && box.height > 0 && box.bottom > 0 && box.right > 0 && box.top < innerHeight && box.left < innerWidth;
    };
    if (where.selector) {
      try {
        return [...document.body.querySelectorAll(where.selector.replace(/::?(before|after|hover|focus-visible|focus|active)\b/g, ""))].find(seen) ?? null;
      } catch {
        return null;
      }
    }
    let best: { el: Element; line: number } | null = null;
    for (const el of document.querySelectorAll("body [data-flowade-at], body [data-flowade-use]")) {
      const at = writtenAt(el);
      // Of the ones on the same line, the first holds the others.
      if (at?.file === file && at.line <= where.line! && at.line > (best?.line ?? 0) && seen(el)) best = { el, line: at.line };
    }
    return best?.el ?? null;
  };
  /** Finds an element again. The page may have been edited since, so it can have moved or say something else now. */
  const locate = (anchor: Anchor): Element | null => {
    const there = walk(anchor.path);
    const classed = (el: Element) => el.classList.length === anchor.classes.length && anchor.classes.every((c) => el.classList.contains(c));
    const said = (el: Element) => textOf(el) === anchor.text;
    if (there && classed(there) && said(there)) return there;
    const alike = anchor.text ? [...document.body.getElementsByTagName(anchor.tag)].filter(said) : [];
    return alike.find(classed) ?? there ?? alike[0] ?? null;
  };
  const details = (el: Element, picked = false) => ({
    tag: el.tagName.toLowerCase(),
    text: textOf(el),
    path: pathOf(el),
    box: boxOf(el),
    classes: [...el.classList],
    // One a script made has no line of its own, so it gets the one that holds it.
    at: placeOf(el.closest("[data-flowade-at]")?.getAttribute("data-flowade-at")),
    component: componentOf(el),
    tokens: picked ? tokensOf(el) : [],
    written: writtenAt(el),
    /** Whether `at` is its own, and not of what holds it. */
    own: el.hasAttribute("data-flowade-at"),
    styles: picked ? stylesOf(el) : null,
    paths: picked && el.tagName.toLowerCase() === "svg" ? drawnIn(el) : [],
    says: [...el.childNodes].every((c) => c.nodeType === 3) ? (el.textContent ?? "").trim() : null,
  });

  // ── Layers ──
  /** Every element, each right before what is in it (src/lib/layers.ts). */
  const layersOf = () => {
    const layers: object[] = [];
    const add = (parent: Element, way: string, depth: number, within: boolean) => {
      const counts: Record<string, number> = {};
      for (const el of parent.children) {
        const tag = el.tagName.toLowerCase();
        const n = (counts[tag] = (counts[tag] ?? -1) + 1);
        if (/^(script|style|template|link|meta)$/.test(tag) || layers.length >= 50_000) continue;
        const path = `${way}${tag}:${n}`;
        // What compose.ts puts a component's examples in isn't in anyone's file.
        const example = parent.matches("main.flowade-sheet");
        if (el.matches("body > main.flowade-sheet")) {
          add(el, `${path}/`, depth, within);
          continue;
        }
        if (parent.matches("main.flowade-sheet > figure") && tag === "figcaption") continue;
        const own = tag === "figure" ? el.querySelector(":scope > figcaption")?.textContent : [...el.childNodes].map((c) => (c.nodeType === 3 ? c.textContent : "")).join(" ");
        const hidden = within || getComputedStyle(el).display === "none";
        const component = el.getAttribute("data-flowade-use")?.split(";").pop()?.split("|")[0] || null;
        layers.push({ at: writtenAt(el), path, depth, tag: example && tag === "figure" ? "example" : tag, classes: [...el.classList], text: (own ?? "").trim().replace(/\s+/g, " ").slice(0, 80), component, hidden });
        // The parts of a drawing aren't worth picking apart.
        if (tag !== "svg") add(el, `${path}/`, depth + 1, hidden);
      }
    };
    if (document.body) add(document.body, "", 0, false);
    return layers;
  };
  let sent = "";
  let due = 0;
  /** How long to wait for more changes. Longer for a page that takes long to go through. */
  let patience = 150;
  const sendLayers = () => {
    due = 0;
    const start = performance.now();
    const layers = layersOf();
    const now = JSON.stringify(layers);
    if (now !== sent) post({ kind: "layers", layers });
    sent = now;
    patience = Math.max(150, (performance.now() - start) * 8);
  };
  /** Only while the canvas shows them. */
  const watcher = new MutationObserver(() => (due ||= later(sendLayers, patience)));
  const watchLayers = (on: boolean) => {
    watcher.disconnect();
    dropTimer(due);
    due = 0;
    if (!on) return;
    sent = "";
    watcher.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["class", "style", "hidden", "open"] });
    sendLayers();
  };
  /** Scrolls the page to an element. Its own scrollIntoView would move the canvas around the page too. */
  const reveal = (el: Element) => {
    for (let at = el.parentElement; at; at = at.parentElement) {
      const whole = at === document.scrollingElement;
      if (!whole && !/auto|scroll/.test(getComputedStyle(at).overflow)) continue;
      const box = el.getBoundingClientRect();
      const room = whole ? { top: 0, left: 0, bottom: innerHeight, right: innerWidth } : at.getBoundingClientRect();
      const by = (from: number, to: number, start: number, end: number) => (from < start || to - from > end - start ? from - start : Math.max(0, to - end));
      const out = box.top >= room.bottom || box.bottom <= room.top || box.left >= room.right || box.right <= room.left;
      if (out) at.scrollBy({ left: by(box.left, box.right, room.left, room.right), top: by(box.top, box.bottom, room.top, room.bottom), behavior: "instant" });
    }
  };

  /** What the canvas draws something on: the picked elements, and the ones with a pin. */
  const picked = new Map<string, Element>();
  let pinned: { key: string; anchor: Anchor; el: Element | null }[] = [];
  window.addEventListener("message", (event) => {
    if (event.source !== window.parent) return;
    const ask = (
      event.data as {
        flowadeAsk?: { id: number; kind: string; x: number; y: number; dy: number; key?: string; add?: boolean; on?: boolean; path?: string; at?: { file: string; n: number }; text?: string; line?: number; height?: number; selector?: string; said?: string; set?: Record<string, string | null>; anchor?: Anchor; pins?: { key: string; anchor: Anchor }[]; look?: Look } & MotionAsk;
      } | null
    )?.flowadeAsk;
    if (!ask) return;
    if (ask.kind === "clear") {
      if (ask.key) picked.delete(ask.key);
      else picked.clear();
      return;
    }
    if (ask.kind === "motion") return steer(ask);
    if (ask.kind === "rest") {
      wantsRest = ask.on!;
      return rest();
    }
    if (ask.kind === "look") {
      wear(ask.look!);
      // What a script draws takes its colors as it draws.
      return wake(700);
    }
    if (ask.kind === "tall") {
      const height = ask.height!;
      // Asked before its styles and elements are there.
      if (document.readyState === "complete") return measureIn(height);
      return window.addEventListener("load", () => measureIn(height), { once: true });
    }
    if (ask.kind === "try") {
      // Shows a change right away. The page is loaded again once the file has it.
      const el = picked.get(ask.key!) as HTMLElement | undefined;
      for (const [name, value] of Object.entries(ask.set!)) {
        if (value === null) el?.style.removeProperty(name);
        else el?.style.setProperty(name, value);
      }
      return;
    }
    if (ask.kind === "write") return write(ask.key!);
    if (ask.kind === "draw") {
      picked.get(ask.key!)?.querySelectorAll("path")[ask.path as unknown as number]?.setAttribute("d", ask.text!);
      return;
    }
    if (ask.kind === "changed") {
      const el = changedAt(ask.text!, ask);
      return post({ kind: "changed", id: ask.id, hit: el && boxOf(el) });
    }
    if (ask.kind === "room") return post({ kind: "room", id: ask.id, hit: roomAt(ask.x, ask.y, ask.text!) });
    if (ask.kind === "say") {
      const el = picked.get(ask.key!);
      if (el) el.textContent = ask.text!;
      return;
    }
    if (ask.kind === "layers") return watchLayers(ask.on!);
    if (ask.kind === "pins") {
      pinned = ask.pins!.map((pin) => ({ ...pin, el: null }));
      last = "";
      return;
    }
    if (ask.kind === "scroll") {
      // Scrolls whatever is under the pointer that can.
      let at = document.elementFromPoint(ask.x, ask.y);
      while (at && !(at.scrollHeight > at.clientHeight && /auto|scroll/.test(getComputedStyle(at).overflowY))) at = at.parentElement;
      // A page that is all in sight leaves it to the canvas.
      if (!at && root.scrollHeight <= innerHeight) return post({ kind: "unscrolled", dy: ask.dy });
      (at ?? document.scrollingElement)?.scrollBy(0, ask.dy);
      return;
    }
    if (ask.kind !== "hover" && ask.kind !== "pick") return;
    const found = ask.at ? placed(ask.at.file, ask.at.n) : ask.path !== undefined ? walk(ask.path) : ask.anchor ? locate(ask.anchor) : document.elementFromPoint(ask.x, ask.y);
    // The parts of a drawing aren't worth picking apart.
    const over = found?.closest("svg") ?? found;
    const el = over === document.documentElement ? null : over;
    if (ask.kind === "pick") {
      if (!ask.add) picked.clear();
      if (el) picked.set(String(ask.id), el);
      if (el && ask.path) reveal(el);
    }
    post({ kind: ask.kind, id: ask.id, hit: el && { key: String(ask.id), ...details(el, ask.kind === "pick") } });
  });

  /** Lets someone type in a picked element. Return or a click elsewhere keeps what they typed, Esc doesn't. */
  const write = (key: string) => {
    const el = picked.get(key) as HTMLElement | undefined;
    if (!el) return;
    const before = el.textContent ?? "";
    el.contentEditable = "plaintext-only";
    el.style.outline = "none";
    el.focus();
    getSelection()?.selectAllChildren(el);
    let over = false;
    const finish = (keep: boolean) => {
      if (over) return;
      over = true;
      el.removeEventListener("keydown", onKey);
      el.removeEventListener("blur", onBlur);
      el.contentEditable = "inherit";
      const text = (el.textContent ?? "").trim();
      const changed = keep && text !== before.trim();
      if (!changed) el.textContent = before;
      post({ kind: "wrote", key, text: changed ? text : null });
    };
    const onBlur = () => finish(true);
    const onKey = (event: KeyboardEvent) => {
      event.stopPropagation();
      if (event.key !== "Escape" && (event.key !== "Enter" || event.shiftKey)) return;
      event.preventDefault();
      finish(event.key === "Enter");
    };
    el.addEventListener("keydown", onKey);
    el.addEventListener("blur", onBlur);
  };

  // Keeps what is drawn on the elements in place as the page scrolls, resizes and changes.
  let last = "";
  const follow = () => {
    const boxes: Record<string, object | null> = {};
    for (const [key, el] of picked) {
      boxes[key] = el.isConnected ? boxOf(el) : null;
      if (!boxes[key]) picked.delete(key);
    }
    for (const pin of pinned) {
      if (!pin.el?.isConnected) pin.el = locate(pin.anchor);
      boxes[pin.key] = pin.el && boxOf(pin.el);
    }
    const now = JSON.stringify(boxes);
    if (now !== last && now !== "{}") post({ kind: "moved", boxes });
    last = now;
    later(follow, 120);
  };
  follow();

  // ── Height ──
  // A component's examples say how tall they are when the canvas asks, so its frame can hold all of them. The
  // frame grows with them, so what is sized to the window keeps to the height the canvas gives for it instead.
  const inWindow = document.createElement("style");
  /** The rules that use the window's height, again with that height in pixels. */
  const fixed = (rules: CSSRuleList, height: number): string =>
    [...rules]
      .map((rule) => {
        if (rule instanceof CSSKeyframesRule) return "";
        const { style, cssRules } = rule as CSSStyleRule;
        const own = [...(style ?? [])].flatMap((name) => {
          const value = style.getPropertyValue(name);
          const now = value.replace(/(\d*\.?\d+)[dsl]?vh\b/g, (_, n: string) => `${(Number(n) * height) / 100}px`);
          return now === value ? [] : [`${name}:${now}${style.getPropertyPriority(name) && " !important"};`];
        });
        const inner = own.join("") + (cssRules ? fixed(cssRules, height) : "");
        return inner && `${rule.cssText.slice(0, rule.cssText.indexOf("{"))}{${inner}}`;
      })
      .join("\n");
  let sheet: Element | null = null;
  /** The tallest they have been at this width, so an animation doesn't move the frame's edge. */
  let tallest = 0;
  let had = { width: 0, height: 0 };
  /** How often they grew because the frame did, as something a script sizes to the window would forever. */
  let echoes = 0;
  const measure = () => {
    if (!sheet || !innerWidth) return;
    const echo = innerWidth === had.width && innerHeight !== had.height;
    if (innerWidth !== had.width) tallest = echoes = 0;
    had = { width: innerWidth, height: innerHeight };
    const now = Math.ceil(sheet.scrollHeight);
    if (now <= tallest) return;
    tallest = now;
    if (!echo || ++echoes <= 2) post({ kind: "tall", height: now });
  };
  const measureIn = (height: number) => {
    const first = !sheet;
    sheet ??= document.querySelector("body > main.flowade-sheet");
    if (!sheet) return;
    inWindow.remove();
    inWindow.textContent = [...document.styleSheets]
      .map((s) => {
        try {
          return fixed(s.cssRules, height);
        } catch {
          // A linked one can't be read. It holds the tokens, not a component's sizes.
          return "";
        }
      })
      .join("\n");
    document.head.append(inWindow);
    tallest = echoes = 0;
    had = { width: innerWidth, height: innerHeight };
    measure();
    if (!first) return;
    // Before the observer hears of it, so it is known that the frame changed first.
    window.addEventListener("resize", measure);
    new ResizeObserver(measure).observe(sheet);
  };

  // ── Animations ──
  // The ones a page starts with that come to an end are one motion: they share a clock, which is run from here,
  // so they stay together at any speed and can be put at any moment. Ones that never end, like a spinner, and
  // ones that come from using the page are left alone.
  type MotionAsk = { time?: number; playing?: boolean; rate?: number; loop?: number | null };
  /** How long the end stays on show before it repeats. */
  const HOLD = 800;
  const parts = new Set<Animation>();
  const endOf = (part: Animation) => Number(part.effect?.getComputedTiming().endTime ?? 0);
  let length = 0;
  let time = 0;
  let playing = false;
  let rate = 1;
  /** How long a round is at least, so pages next to each other repeat together. Null plays once. */
  let loop: number | null = null;
  let before = 0;
  let ticking = false;
  const show = () => {
    for (const part of parts) if (part.playState !== "idle") part.currentTime = Math.min(time, length);
    post({ kind: "motion", motion: { length, time: Math.min(time, length), playing } });
  };
  const tick = () => {
    ticking = playing;
    if (!playing) return;
    const now = performance.now();
    time += (now - before) * rate;
    before = now;
    const round = loop === null ? length : Math.max(loop, length) + HOLD * rate;
    if (time >= round) {
      if (loop === null) playing = false;
      time = loop === null ? length : time % round;
    }
    show();
    nextFrame(tick);
  };
  const steer = (ask: MotionAsk) => {
    if (!length) return;
    rate = ask.rate ?? rate;
    if (ask.loop !== undefined) loop = ask.loop;
    // Playing from the end starts over.
    if (ask.playing && time >= length && ask.time === undefined && !playing) time = 0;
    time = ask.time ?? time;
    playing = ask.playing ?? playing;
    before = performance.now();
    if (playing && !ticking) {
      ticking = true;
      nextFrame(tick);
    }
    show();
  };
  const collect = () => {
    for (const part of document.getAnimations()) {
      if (part instanceof CSSTransition || !Number.isFinite(endOf(part)) || endOf(part) <= 0) continue;
      parts.add(part);
      part.pause();
    }
    const longest = Math.max(0, ...[...parts].map(endOf));
    if (longest <= length) return;
    length = longest;
    // Someone who asked for less motion starts it themselves.
    steer({ playing: playing || !matchMedia("(prefers-reduced-motion: reduce)").matches });
  };
  // Once its elements are there, and again for what its scripts and styles added since.
  document.addEventListener("DOMContentLoaded", collect);
  window.addEventListener("load", collect);

  // Links lead between pages. One to a website stays put.
  window.addEventListener("click", (event) => {
    const link = (event.target as Element | null)?.closest?.("a[href]");
    if (link && /^(https?|mailto|tel):/i.test(link.getAttribute("href")!)) event.preventDefault();
  });
  window.addEventListener("keydown", (event) => event.key === "Escape" && !event.defaultPrevented && post({ kind: "escape" }));
  post({ kind: "route", path: decodeURIComponent(location.pathname) });
}

export const INSPECTOR = `(${inspector.toString()})()`;

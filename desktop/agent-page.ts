// Runs inside a web page, in a world of its own that the page's scripts can't see. It is
// sent over as source text, so it can use nothing from outside the function.

export type PageRequest =
  | { do: "read" }
  | { do: "find"; element: number }
  | { do: "focus"; element: number | null; clear: boolean; text: string }
  | { do: "value" }
  | { do: "scroll"; to: string; element: number | null }
  | { do: "has"; text: string };

export type PageAnswer = { error?: string; text?: string; x?: number; y?: number; done?: boolean };

export function inPage(request: PageRequest): PageAnswer {
  type Known = { next: number; numbers: WeakMap<Element, number>; elements: Map<number, WeakRef<Element>> };
  const world = globalThis as unknown as { known?: Known };
  // An element keeps its number for as long as the page is open.
  const known = (world.known ??= { next: 1, numbers: new WeakMap(), elements: new Map() });
  const number = (el: Element) => {
    let n = known.numbers.get(el);
    if (!n) {
      n = known.next++;
      known.numbers.set(el, n);
      known.elements.set(n, new WeakRef(el));
    }
    return n;
  };
  const squash = (text: string | null | undefined, room = 160) => {
    const flat = (text ?? "").replace(/\s+/g, " ").trim();
    return flat.length > room ? `${flat.slice(0, room)}…` : flat;
  };
  // Elements in frames belong to another window, so tags are compared rather than classes.
  const tag = (el: Element) => el.localName;
  const kind = (el: Element) => (tag(el) === "input" ? (el as HTMLInputElement).type : "");

  const ROLES = "button link tab menuitem menuitemcheckbox menuitemradio checkbox radio switch option combobox textbox searchbox slider spinbutton treeitem".split(" ");
  const USABLE = `a[href],button,input:not([type=hidden]),select,textarea,summary,[contenteditable=""],[contenteditable=true],[onclick],${ROLES.map((r) => `[role=${r}]`).join()}`;
  const usable = (el: Element) => {
    if (el.matches(USABLE)) return true;
    if (tag(el) === "label" || !el.parentElement) return false;
    // Things made clickable by script alone usually still say so with the pointer.
    const pointer = (e: Element) => e.ownerDocument.defaultView!.getComputedStyle(e).cursor === "pointer";
    return pointer(el) && !pointer(el.parentElement) && !el.querySelector(USABLE) && !el.closest(USABLE);
  };
  const visible = (el: Element) => el.checkVisibility({ visibilityProperty: true });

  const label = (el: Element): string => {
    const by = el.getAttribute("aria-labelledby");
    const named = by && by.split(/\s+/).map((id) => el.ownerDocument.getElementById(id)?.textContent ?? "").join(" ");
    const field = el as HTMLInputElement;
    const button = ["submit", "button", "reset"].includes(kind(el));
    return squash(
      el.getAttribute("aria-label") ||
        named ||
        (button && field.value) ||
        [...(field.labels ?? [])].map((l) => l.textContent).join(" ").trim() ||
        el.getAttribute("placeholder") ||
        (["input", "select", "textarea"].includes(tag(el)) ? "" : (el as HTMLElement).innerText) ||
        el.getAttribute("title") ||
        el.querySelector("img[alt]")?.getAttribute("alt") ||
        el.querySelector("svg title")?.textContent ||
        el.getAttribute("name"),
    );
  };
  const describe = (el: Element, named = true): string => {
    const field = el as HTMLInputElement;
    const type = kind(el);
    const role = el.getAttribute("role");
    const what =
      role ??
      (tag(el) === "a"
        ? "link"
        : tag(el) === "select"
          ? "menu"
          : tag(el) === "textarea" || (el as HTMLElement).isContentEditable
            ? "text area"
            : tag(el) !== "input"
              ? "button"
              : type === "checkbox" || type === "radio"
                ? type
                : ["submit", "button", "reset", "image"].includes(type)
                  ? "button"
                  : type === "text"
                    ? "field"
                    : `${type} field`);
    const parts = [`[${number(el)}] ${what}`];
    const name = named ? label(el) : "";
    if (name) parts.push(`"${name}"`);
    if (tag(el) === "a") {
      const href = (el as HTMLAnchorElement).href;
      const short = href.startsWith(`${location.origin}/`) ? href.slice(location.origin.length) : href;
      if (/^(https?:|\/)/.test(short)) parts.push(`→ ${squash(short, 120)}`);
    } else if (tag(el) === "select") {
      const options = [...(el as HTMLSelectElement).options];
      parts.push(`= "${squash(options.filter((o) => o.selected).map((o) => o.label).join(", "))}"`);
      parts.push(`(choices: ${options.slice(0, 30).map((o) => squash(o.label, 60)).join(" | ")}${options.length > 30 ? " | …" : ""})`);
    } else if (type === "checkbox" || type === "radio") parts.push(field.checked ? "(on)" : "(off)");
    // What is in a password field stays there.
    else if (type === "password") parts.push(field.value ? "(filled in)" : "(empty)");
    else if (what.endsWith("field") || tag(el) === "textarea") parts.push(`= "${squash(field.value)}"`);
    for (const state of ["checked", "selected", "expanded", "pressed"]) {
      const value = el.getAttribute(`aria-${state}`);
      if (value) parts.push(`(${state}: ${value})`);
    }
    if (field.disabled || el.getAttribute("aria-disabled") === "true") parts.push("(disabled)");
    if (el.ownerDocument.activeElement === el) parts.push("(focused)");
    return parts.join(" ");
  };

  const read = () => {
    let out = "";
    const line = () => {
      out = out.replace(/ +$/, "");
      if (out && !out.endsWith("\n")) out += "\n";
    };
    const say = (text: string) => {
      const flat = text.replace(/\s+/g, " ");
      if (!flat.trim() && (!out || /\s$/.test(out))) return;
      out += /\s$/.test(out) || !out ? flat.trimStart() : flat;
    };
    const walk = (node: Node) => {
      if (node.nodeType === Node.TEXT_NODE) return say(node.nodeValue ?? "");
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      const el = node as HTMLElement;
      const name = tag(el);
      if (["script", "style", "noscript", "template", "head"].includes(name)) return;
      const shape = el.ownerDocument.defaultView!.getComputedStyle(el).display;
      if (shape !== "contents" && !visible(el)) return;
      const block = !shape.startsWith("inline") && shape !== "contents" && name !== "td" && name !== "th";
      if (block) line();
      if (name === "br") line();
      else if (name === "iframe" || name === "frame") {
        const inside = (() => {
          try {
            return (el as HTMLIFrameElement).contentDocument;
          } catch {
            return null;
          }
        })();
        if (inside?.body) walk(inside.body);
        else if (el.clientWidth > 40 && el.clientHeight > 40) say(` (a frame from another site, not read: ${squash((el as HTMLIFrameElement).src, 100)}) `);
      } else if (name === "img") {
        const alt = squash(el.getAttribute("alt"));
        if (alt) say(` (image: ${alt}) `);
      } else if (name === "svg") {
        if (usable(el)) say(` ${describe(el)} `);
      } else {
        const use = usable(el);
        const holds = use && !["select", "textarea"].includes(name) && el.querySelector(USABLE);
        if (use) say(` ${describe(el, !holds)} `);
        if (!use || holds) {
          if (/^h[1-6]$/.test(name)) out += `${"#".repeat(Number(name[1]))} `;
          else if (name === "li") out += "- ";
          for (const child of (el.shadowRoot ?? el).childNodes) walk(child);
          if (el.shadowRoot) for (const child of el.childNodes) if ((child as Element).slot || el.shadowRoot.querySelector("slot")) walk(child);
        }
      }
      if (name === "td" || name === "th") say(" | ");
      if (block) line();
    };
    if (document.body) walk(document.body);
    return out.replace(/\n{3,}/g, "\n\n").trim();
  };

  const get = (n: number): Element | string => {
    const el = known.elements.get(n)?.deref();
    return el?.isConnected ? el : `There's no element ${n} on this page now. Read the page again for the current numbers.`;
  };
  const deepest = (x: number, y: number, doc: Document | ShadowRoot): Element | null => {
    const hit = doc.elementFromPoint(x, y);
    return hit?.shadowRoot && hit.shadowRoot !== doc ? (deepest(x, y, hit.shadowRoot) ?? hit) : hit;
  };
  const within = (inner: Element | null, outer: Element) => {
    for (let at: Node | null = inner; at; at = at.parentNode ?? (at as ShadowRoot).host ?? null) if (at === outer) return true;
    return false;
  };

  switch (request.do) {
    case "read":
      return { text: read() };
    case "find": {
      const el = get(request.element);
      if (typeof el === "string") return { error: el };
      if (kind(el) === "file") return { error: "Only the person can choose a file. Ask them to do it in the tab." };
      el.scrollIntoView({ block: "center", inline: "center", behavior: "instant" });
      const labels = [...((el as HTMLInputElement).labels ?? [])];
      for (const target of [el, ...labels]) {
        const box = [...target.getClientRects()].find((r) => r.width > 1 && r.height > 1);
        if (!box) continue;
        let x = box.x + box.width / 2;
        let y = box.y + box.height / 2;
        const hit = deepest(x, y, target.ownerDocument);
        if (!hit || !(within(hit, target) || within(target, hit) || labels.some((l) => within(hit, l)))) {
          if (target === el && labels.length) continue;
          return { error: `Something else is on top of it: ${squash(`<${hit ? tag(hit) : "nothing"}> ${hit?.textContent ?? ""}`, 100)}. Deal with that first, or take a screenshot and click by position.` };
        }
        for (let frame = target.ownerDocument.defaultView!.frameElement; frame; frame = frame.ownerDocument.defaultView!.frameElement) {
          const outer = frame.getBoundingClientRect();
          x += outer.x + frame.clientLeft;
          y += outer.y + frame.clientTop;
        }
        return { x, y };
      }
      return { error: "That element isn't showing, so it can't be clicked. Read the page again." };
    }
    case "focus": {
      let el: Element | null = document.activeElement;
      if (request.element !== null) {
        const found = get(request.element);
        if (typeof found === "string") return { error: found };
        el = found;
        found.scrollIntoView({ block: "center", behavior: "instant" });
      }
      if (!el || el === document.body) return { error: "Nothing is focused. Say which element to type in." };
      const view = el.ownerDocument.defaultView!;
      const changed = () => {
        for (const name of ["input", "change"]) el!.dispatchEvent(new Event(name, { bubbles: true }));
      };
      if (tag(el) === "select") {
        const wanted = request.text.trim().toLowerCase();
        const option = [...(el as HTMLSelectElement).options].find((o) => o.label.trim().toLowerCase() === wanted || o.value.toLowerCase() === wanted);
        if (!option) return { error: `It has no choice called “${request.text}”.` };
        (el as HTMLSelectElement).value = option.value;
        changed();
        return { done: true };
      }
      const type = kind(el);
      if (["checkbox", "radio", "file", "submit", "button", "image", "reset"].includes(type)) return { error: "That isn't something to type in." };
      const field = el as HTMLInputElement;
      if (field.disabled || field.readOnly) return { error: "That field can't be changed right now." };
      field.focus();
      // Pickers have no text to type into, so their value is set as the browser would.
      if (["date", "time", "datetime-local", "month", "week", "color", "range"].includes(type)) {
        Object.getOwnPropertyDescriptor((view as unknown as typeof globalThis).HTMLInputElement.prototype, "value")!.set!.call(el, request.text);
        changed();
        return field.value ? { done: true } : { error: `A ${type} field needs a value such as ${type === "date" ? "2026-01-31" : "the one it shows"}.` };
      }
      if (request.clear) {
        if ("select" in field && typeof field.select === "function") field.select();
        else view.getSelection()?.selectAllChildren(el);
      }
      return { done: false };
    }
    case "value": {
      const el = document.activeElement as HTMLInputElement | null;
      if (!el || kind(el) === "password") return {};
      return { text: squash(el.value ?? (el.isContentEditable ? el.innerText : "")) };
    }
    case "scroll": {
      if (request.element !== null) {
        const el = get(request.element);
        if (typeof el === "string") return { error: el };
        el.scrollIntoView({ block: "center", behavior: "instant" });
      } else {
        const root = document.scrollingElement ?? document.documentElement;
        let target: Element = root;
        // The page itself may stand still around a part that scrolls.
        for (let at = deepest(innerWidth / 2, innerHeight / 2, document); at && at !== root && at !== document.body; at = at.parentElement)
          if (at.scrollHeight > at.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(at).overflowY)) {
            target = at;
            break;
          }
        const step = target.clientHeight * 0.85;
        const top = { up: target.scrollTop - step, down: target.scrollTop + step, top: 0, bottom: target.scrollHeight }[request.to] ?? target.scrollTop;
        target.scrollTo({ top, behavior: "instant" });
        const left = Math.max(0, Math.round(target.scrollHeight - target.clientHeight - target.scrollTop));
        return { text: `${Math.round(target.scrollTop)}px from the top, ${left}px left below` };
      }
      return { text: "the element is in view" };
    }
    case "has":
      return { done: (document.body?.innerText ?? "").toLowerCase().includes(request.text.toLowerCase()) };
  }
}

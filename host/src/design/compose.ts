// Puts components into a page. A component is one file, design/components/Button.html:
//
//   <style> .button { … } </style>
//   <button class="button {variant|primary}" disabled="{disabled}"><slot></slot></button>
//   <examples>
//     <example name="Primary"><Button>Save</Button></example>
//   </examples>
//
// Pages and other components use it by its name, <Button variant="quiet">Cancel</Button>.
// It happens as FlowADE reads the page, so there is nothing to build and the files hold
// only what someone wrote. Every element is marked with the file and line it came from.
import { posix } from "node:path";

const ATTRS = `(?:"[^"]*"|'[^']*'|[^'">])*`;
/** A comment, a script or style with what it holds, an end tag, or a start tag. Capital letters matter: <Title> is a component. */
export const token = () => new RegExp(`<!--[\\s\\S]*?-->|<(script|style|textarea|title)\\b${ATTRS}>[\\s\\S]*?</\\1\\s*>|</([A-Za-z][\\w-]*)\\s*>|<([A-Za-z][\\w-]*)(${ATTRS})>`, "g");
const START = new RegExp(`<[A-Za-z][\\w-]*${ATTRS}>`, "g");
const VOID = /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/;
export const isComponent = (name: string) => /^[A-Z]/.test(name);
const AT = "data-flowade-at";
const USE = "data-flowade-use";
const SHEET_OF = "data-flowade-sheet";

const escape = (text: string) => text.replace(/&(?!#?\w+;)/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Writes on each element where it is: the file, the line, and how many start before it, which edit.ts finds it by. */
export function mark(html: string, file: string): string {
  let line = 1;
  let from = 0;
  let n = 0;
  return html.replace(token(), (all, raw: string | undefined, _end, tag: string | undefined, _attrs, at: number) => {
    for (; from < at; from++) if (html.charCodeAt(from) === 10) line++;
    const name = tag ?? (raw === "textarea" ? raw : undefined);
    // Styles say whose they are too, so the canvas knows which rules a change can go in.
    if (raw === "style") return `<style ${SHEET_OF}="${file}"${all.slice(6)}`;
    return name ? `<${name} ${AT}="${file}:${line}:${n++}"${all.slice(name.length + 1)}` : all;
  });
}

function attributes(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [, name, double, single, bare] of text.replace(/\/\s*$/, "").matchAll(/([^\s=/"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"']+)))?/g))
    out[name!] ??= double ?? single ?? bare ?? "";
  return out;
}

export type Element = { name: string; attrs: string; start: number; inner: [number, number]; end: number };

/** The element whose start tag was just matched, up to its end tag. */
export function elementAt(text: string, tag: RegExpMatchArray): Element {
  const name = tag[3]!;
  const attrs = tag[4]!;
  const start = tag.index!;
  const after = start + tag[0].length;
  const empty: Element = { name, attrs, start, inner: [after, after], end: after };
  if (VOID.test(name) || /\/\s*$/.test(attrs)) return empty;
  const next = token();
  next.lastIndex = after;
  let depth = 1;
  for (let m = next.exec(text); m; m = next.exec(text)) {
    if (m[3] === name && !/\/\s*$/.test(m[4]!)) depth++;
    else if (m[2] === name && --depth === 0) return { ...empty, inner: [after, m.index], end: m.index + m[0].length };
  }
  return empty;
}

/** Each element that isn't inside another. */
function* outer(text: string): Generator<Element> {
  const next = token();
  for (let m = next.exec(text); m; m = next.exec(text)) {
    if (!m[3]) continue;
    const el = elementAt(text, m);
    yield el;
    next.lastIndex = el.end;
  }
}

type Slots = Record<string, string>;
type Part = { body: string; style: string; script: string; examples: string };

/** A component's file as written, or null when there is none. */
export type Source = (name: string) => string | null;

class Composer {
  private parts = new Map<string, Part | null>();
  /** In the order they are first used. A component's styles come after those it is made of. */
  used = new Set<string>();

  constructor(
    private source: Source,
    /** From the page to the design folder, "../../". */
    private home: string,
  ) {}

  part(name: string): Part | null {
    const known = this.parts.get(name);
    if (known !== undefined) return known;
    const text = this.source(name);
    let part: Part | null = null;
    if (text !== null) {
      part = { body: "", style: "", script: "", examples: "" };
      let rest = mark(this.rebase(text), `components/${name}.html`);
      rest = rest.replace(/<examples\b[^>]*>([\s\S]*)<\/examples\s*>/, (_, inner: string) => ((part!.examples = inner), ""));
      part.body = rest
        .replace(token(), (all, raw: string | undefined) => {
          if (raw !== "style" && raw !== "script") return all.startsWith("<!--") ? "" : all;
          part![raw] += all;
          return "";
        })
        .trim();
    }
    this.parts.set(name, part);
    return part;
  }

  /** A component's own images and links are written from its folder, and are used from a page's. */
  private rebase(text: string): string {
    const to = (path: string) =>
      /^([a-z][\w+.-]*:|[/#{])/i.test(path) || !path ? path : this.home + posix.normalize(`components/${path}`);
    return text
      .replace(/(\s(?:src|href|poster)\s*=\s*)("([^"]*)"|'([^']*)')/g, (_, start: string, _q, a?: string, b?: string) => `${start}"${to(a ?? b ?? "")}"`)
      .replace(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^"')\s]+))\s*\)/g, (all, a?: string, b?: string, c?: string) => {
        const path = a ?? b ?? c ?? "";
        return to(path) === path ? all : `url("${to(path)}")`;
      });
  }

  /** Puts in the components of some markup, and what goes in its slots when it is a component's own. */
  fill(text: string, slots: Slots | null, stack: string[]): string {
    let out = "";
    let from = 0;
    const next = token();
    for (let m = next.exec(text); m; m = next.exec(text)) {
      const name = m[3];
      if (!name || !(isComponent(name) || (slots && name === "slot"))) continue;
      const el = elementAt(text, m);
      const inner = text.slice(...el.inner);
      out += text.slice(from, el.start);
      const attrs = attributes(el.attrs);
      if (name === "slot") {
        const given = slots![attrs.name ?? ""];
        out += given?.trim() ? given : this.fill(inner, slots, stack);
      } else out += this.use(name, attrs, this.split(inner, slots, stack), stack);
      from = next.lastIndex = el.end;
    }
    return out + text.slice(from);
  }

  /** What was put inside a component, by the slot it is for. */
  private split(inner: string, slots: Slots | null, stack: string[]): Slots {
    const out: Slots = {};
    let rest = "";
    let from = 0;
    for (const el of outer(inner)) {
      const { slot } = attributes(el.attrs);
      if (!slot || el.name === "slot") continue;
      rest += inner.slice(from, el.start);
      const whole = el.name === "template" ? inner.slice(...el.inner) : inner.slice(el.start, el.end).replace(/\sslot\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/, "");
      out[slot] = (out[slot] ?? "") + this.fill(whole, slots, stack);
      from = el.end;
    }
    out[""] = this.fill(rest + inner.slice(from), slots, stack);
    return out;
  }

  private use(name: string, given: Record<string, string>, slots: Slots, stack: string[]): string {
    const { [AT]: at = "", ...props } = given;
    const part = this.part(name);
    if (!part) return missing(`There is no component called ${name}`, at);
    if (stack.includes(name)) return missing(`${name} is made of itself`, at);
    const value = (prop: string, fallback?: string) => props[prop] ?? fallback;
    const PROP = /\{([\w-]+)(?:\|([^{}]*))?\}/g;
    const written = (text: string) => text.replace(PROP, (_, prop: string, fallback?: string) => escape(value(prop, fallback) ?? ""));
    // An attribute that is only a prop goes away when the prop isn't given, so disabled="{disabled}" works.
    const body = part.body.replace(START, (tag) =>
      tag.replace(/\s[^\s=/"']+\s*=\s*(["'])\{([\w-]+)\}\1/g, (whole, _quote, prop: string) => (props[prop] === undefined ? "" : whole)),
    );
    const html = this.fill(written(body), slots, [...stack, name]);
    this.used.add(name);
    let out = "";
    let from = 0;
    for (const el of outer(html)) {
      const place = el.start + el.name.length + 1;
      const already = new RegExp(`\\s${USE}="([^"]*)"`).exec(el.attrs);
      const mine = `${name}|${at}`;
      const attrs = already ? el.attrs.replace(already[0], ` ${USE}="${mine};${already[1]}"`) : ` ${USE}="${mine}"${el.attrs}`;
      out += html.slice(from, place) + attrs;
      from = place + el.attrs.length;
    }
    return out + html.slice(from);
  }

  /** What the page needs for the components it used. */
  extras() {
    const parts = [...this.used].map((name) => this.parts.get(name)!);
    return { styles: parts.map((p) => p.style).join(""), scripts: parts.map((p) => p.script).join("") };
  }
}

const missing = (text: string, at: string) =>
  `<span ${AT}="${at}" style="display:inline-block;padding:2px 8px;border:1px dashed #d0423a;border-radius:4px;color:#d0423a;font:12px system-ui">${escape(text)}</span>`;

/** Evens out what browsers do differently. Everything else is the person's own. */
const BASE = `<style>*,*::before,*::after{box-sizing:border-box}body{margin:0}button,input,select,textarea{font:inherit;color:inherit}[hidden]{display:none!important}</style>`;

const SHEET = `<style>.flowade-sheet{display:flex;flex-wrap:wrap;align-items:flex-start;gap:32px 40px;padding:32px}.flowade-sheet>figure{margin:0;max-width:100%}.flowade-sheet>figure>figcaption{margin-bottom:10px;font:11px/1.4 system-ui,sans-serif;opacity:.55}</style>`;

/** A page as the canvas shows it. `file` is its path in the design folder. */
export function composePage(html: string, file: string, source: Source, head = ""): string {
  const home = "../".repeat(file.split("/").length - 1);
  const composer = new Composer(source, home);
  const name = /^components\/([\w-]+)\.html$/.exec(file)?.[1];
  const body = name ? sheet(name, composer) : composer.fill(mark(html, file), null, []);
  const { styles, scripts } = composer.extras();
  const add = `${head}${BASE}<link rel="stylesheet" href="${home}styles.css">${styles}${name ? SHEET : ""}`;
  let end = 0;
  for (const found of body.matchAll(/<head\b[^>]*>|<html\b[^>]*>|<!doctype[^>]*>/gi)) end = found.index + found[0].length;
  const page = end ? body.slice(0, end) + add + body.slice(end) : `<!doctype html><meta charset="utf-8">${add}${body}`;
  const close = page.lastIndexOf("</body>");
  return close < 0 ? page + scripts : page.slice(0, close) + scripts + page.slice(close);
}

/** A component's own page: each of its examples, or the component by itself. */
function sheet(name: string, composer: Composer): string {
  const examples = composer.part(name)?.examples ?? "";
  const shown = [...outer(examples)].filter((el) => el.name === "example");
  const figures = shown.map((el) => {
    const attrs = attributes(el.attrs);
    const width = Number.parseInt(attrs.width ?? "", 10);
    return `<figure${width ? ` style="width:${width}px"` : ""}><figcaption>${escape(attrs.name ?? "")}</figcaption>${composer.fill(examples.slice(...el.inner), null, [])}</figure>`;
  });
  return `<title>${name}</title><main class="flowade-sheet">${figures.join("") || `<figure>${composer.fill(`<${name}></${name}>`, null, [])}</figure>`}</main>`;
}

/**
 * Whether a page has an animation of its own that plays through. One that repeats forever,
 * or that a component brings along, isn't what the page is there to show.
 */
export function playsThrough(html: string): boolean {
  let css = "";
  let js = "";
  html.replace(token(), (all, raw: string | undefined) => {
    if (raw === "style") css += all;
    if (raw === "script") js += all;
    return "";
  });
  css = css.replace(/\/\*[\s\S]*?\*\//g, "");
  js = js.replace(/\/\*[\s\S]*?\*\/|(^|[\s;{}])\/\/[^\n]*/g, "$1");
  // Between braces, so rules inside a rule or a @media are looked at one by one.
  for (const rule of css.split(/[{}]/)) {
    if (/animation-iteration-count\s*:\s*infinite/.test(rule)) continue;
    for (const [, value] of rule.matchAll(/(?<![\w-])animation(?:-name)?\s*:\s*([^;]+)/g))
      if (value!.split(/,(?![^(]*\))/).some((one) => !/\binfinite\b|^\s*(none|inherit|initial|unset|revert)\b/.test(one))) return true;
  }
  const count = (what: RegExp) => js.match(what)?.length ?? 0;
  return count(/\.animate\(/g) > count(/iterations\s*:\s*Infinity/g);
}

/** The components a page or component uses directly. Its examples only count for its own page. */
export function componentsIn(html: string, examples = false): string[] {
  return [...new Set([...(examples ? html : html.replace(/<examples\b[^>]*>[\s\S]*<\/examples\s*>/, "")).matchAll(token())].flatMap((m) => (m[3] && isComponent(m[3]) ? [m[3]] : [])))];
}

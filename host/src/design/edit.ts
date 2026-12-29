// Changes a design's file the way someone would by hand: only the element or the CSS rule
// that is meant, with everything else in the file left as it was written.
//
// An element is known by its number: how many start tags come before it in the file, which
// compose.ts writes on each one with its line. The line and tag have to match too, so a file
// that was edited since is never changed in the wrong place.
import type { DesignEdit } from "../../../shared/protocol";
import { elementAt, isComponent, mark, token, type Element } from "./compose";

type At = { n: number; line: number; tag: string };
type Found = Element & { open: [number, number] };

const CHANGED = "The file changed in the meantime. Select it again and repeat your change.";

export function findElement(html: string, at: At): Found {
  let n = 0;
  for (const m of html.matchAll(token())) {
    const name = m[3] ?? (m[1] === "textarea" ? m[1] : undefined);
    if (!name || n++ < at.n) continue;
    if (name.toLowerCase() !== at.tag.toLowerCase() || html.slice(0, m.index).split("\n").length !== at.line) break;
    if (!m[3]) throw new Error("A text area can only be changed in the code");
    const el = elementAt(html, m);
    return { ...el, open: [el.start, el.start + m[0].length] };
  }
  throw new Error(CHANGED);
}

const splice = (text: string, from: number, to: number, put: string) => text.slice(0, from) + put + text.slice(to);

/** The spaces a line starts with, when nothing else is before `at` on it. */
function indentAt(html: string, at: number): string | null {
  const before = html.slice(html.lastIndexOf("\n", at - 1) + 1, at);
  return /^\s*$/.test(before) ? before : null;
}

// ── Attributes ──

const escapeAttr = (text: string) => text.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
const escapeText = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Sets an attribute of an element, or takes it off. */
function setAttr(html: string, el: Found, name: string, value: string | null): string {
  if (!/^[\w:-]+$/.test(name)) throw new Error(`${name} isn't an attribute`);
  const open = html.slice(...el.open);
  const has = new RegExp(`\\s${name}(?:\\s*=\\s*(?:"[^"]*"|'[^']*'|[^\\s"'>]+))?(?=[\\s/>])`, "i");
  // Not one that is only written inside another's value.
  const bare = open.replace(/"[^"]*"|'[^']*'/g, (quoted) => quoted[0] + "_".repeat(quoted.length - 2) + quoted[0]);
  const found = has.exec(bare);
  const put = value === null ? "" : ` ${name}="${escapeAttr(value)}"`;
  if (found) return splice(html, el.open[0] + found.index, el.open[0] + found.index + found[0].length, put);
  const end = /\s*\/?>$/.exec(open)!.index;
  return splice(html, el.open[0] + end, el.open[0] + end, put);
}

function attr(html: string, el: Found, name: string): string {
  const found = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i").exec(html.slice(...el.open));
  return (found?.[1] ?? found?.[2] ?? "").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
}

// ── Styles ──

/** What a shorthand also sets, so setting it takes these away. */
const LONGHANDS: Record<string, RegExp> = {
  padding: /^padding-/,
  margin: /^margin-/,
  gap: /^(row|column)-gap$/,
  flex: /^flex-(grow|shrink|basis)$/,
  border: /^border-(width|style|color|top|right|bottom|left)/,
  "border-radius": /^border-.*-radius$/,
  background: /^background-/,
  font: /^font-/,
  overflow: /^overflow-/,
  inset: /^(top|right|bottom|left)$/,
};

type Declaration = { name: string; start: number; end: number };

/** The parts of CSS between `from` and `to` that end in ; or are a block, leaving out what is in strings, comments and brackets. */
function* pieces(css: string, from: number, to: number): Generator<{ start: number; end: number; brace: number | null }> {
  let start = from;
  let brace: number | null = null;
  let depth = 0;
  let round = 0;
  for (let i = from; i < to; i++) {
    const c = css[i]!;
    if (c === "/" && css[i + 1] === "*") {
      const end = css.indexOf("*/", i + 2);
      i = end < 0 ? to : end + 1;
      // One between two pieces belongs to neither.
      if (!css.slice(start, i + 1).replace(/\/\*[\s\S]*?\*\//g, "").trim()) start = i + 1;
    } else if (c === '"' || c === "'") {
      for (i++; i < to && css[i] !== c; i++) if (css[i] === "\\") i++;
    } else if (c === "(") round++;
    else if (c === ")") round--;
    else if (c === "{" && depth++ === 0) brace = i;
    else if (c === "}" && --depth === 0) {
      yield { start, end: i + 1, brace };
      start = i + 1;
      brace = null;
    } else if (c === ";" && depth === 0 && round <= 0) {
      yield { start, end: i + 1, brace: null };
      start = i + 1;
    }
  }
  if (css.slice(start, to).trim()) yield { start, end: to, brace: null };
}

/** A selector the way it can be compared, as the browser writes it differently than people do. */
export const plainSelector = (selector: string) =>
  selector
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/["']/g, "")
    .replace(/\s+/g, " ")
    .replace(/\s*([>+~,()])\s*/g, "$1")
    .trim()
    .toLowerCase();

/** Sets properties in the declarations between `from` and `to`. */
function setDeclarations(css: string, from: number, to: number, set: Record<string, string | null>, inline = false): string {
  let body = css.slice(from, to);
  for (const [name, value] of Object.entries(set)) {
    if (!/^(--)?[a-z][\w-]*$/i.test(name)) throw new Error(`${name} isn't a property`);
    if (value !== null && !isValue(value)) throw new Error("That isn't a value CSS can use");
    const all = [...pieces(body, 0, body.length)];
    const own: Declaration[] = all.flatMap((p) => {
      const found = p.brace === null && /^\s*([\w-]+)\s*:/.exec(body.slice(p.start, p.end));
      return found ? [{ name: found[1]!.toLowerCase(), start: p.start + found[0].search(/\S/), end: p.start + body.slice(p.start, p.end).trimEnd().length }] : [];
    });
    const old = own.filter((d) => d.name === name || LONGHANDS[name]?.test(d.name));
    // A shorthand that comes later would win, so the new one goes after it.
    const covering = own.findLast((d) => LONGHANDS[d.name]?.test(name));
    const same = old.filter((d) => d.name === name).at(-1);
    const keep = value !== null && same && !(covering && covering.start > same.start) ? same : null;
    for (const d of [...old].reverse()) {
      if (d === keep) body = splice(body, d.start, d.end, `${name}: ${value}${body.slice(d.start, d.end).endsWith(";") || !inline ? ";" : ""}`);
      else {
        // With the line it is on, when it has it to itself.
        const line = /(^|\n)[ \t]*$/.exec(body.slice(0, d.start));
        const alone = line && /^[ \t]*(\n|$)/.test(body.slice(d.end));
        body = splice(body, alone ? line.index : d.start, alone ? d.end : d.end + /^ */.exec(body.slice(d.end))![0].length, "");
      }
    }
    if (value === null || keep) continue;
    // After the last declaration, before any rule nested in this one.
    const now = [...pieces(body, 0, body.length)];
    const nested = now.findIndex((p) => p.brace !== null);
    const last = now.slice(0, nested < 0 ? undefined : nested).at(-1);
    if (!last) {
      body = inline ? `${name}: ${value}` : `\n${" ".repeat(4)}${name}: ${value};${body.trim() ? body : `\n  `}`;
      continue;
    }
    const text = body.slice(last.start, last.end);
    const end = last.start + text.trimEnd().length;
    const semi = text.trimEnd().endsWith(";") ? "" : ";";
    const indent = /\n([ \t]*)\S/.exec(body.slice(0, end))?.[1];
    body = splice(body, end, end, `${semi}${indent === undefined ? " " : `\n${indent}`}${name}: ${value}${inline ? "" : ";"}`);
  }
  return css.slice(0, from) + body + css.slice(to);
}

/** Can't end the declaration it goes in, or the style around it. */
export function isValue(value: string): boolean {
  if (!value.trim() || /[{}<]|\/\*|\*\//.test(value)) return false;
  const bare = value.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, "");
  if (/["';\n]/.test(bare)) return false;
  let depth = 0;
  for (const c of bare) if ((c === "(" ? ++depth : c === ")" ? --depth : 0) < 0) return false;
  return depth === 0;
}

/** Where the text of each <style> of the file itself is. The ones in a component's examples aren't its own. */
function styleBlocks(html: string): [number, number][] {
  const examples = /<examples\b/.exec(html)?.index ?? Infinity;
  return [...html.matchAll(token())].flatMap((m): [number, number][] => {
    if (m[1] !== "style" || m.index > examples) return [];
    const from = m.index + m[0].indexOf(">") + 1;
    return [[from, m.index + m[0].lastIndexOf("</")]];
  });
}

/** Sets properties in a rule, which is added when the file doesn't have it. */
function setRule(html: string, selector: string, set: Record<string, string | null>): string {
  const wanted = plainSelector(selector);
  const blocks = styleBlocks(html);
  const rules = blocks.flatMap(([from, to]) =>
    [...pieces(html, from, to)].flatMap((p) => (p.brace !== null && plainSelector(html.slice(p.start, p.brace)) === wanted ? [[p.brace + 1, p.end - 1] as const] : [])),
  );
  const rule = rules.at(-1);
  if (rule) return setDeclarations(html, rule[0], rule[1], set);
  if (Object.values(set).every((v) => v === null)) return html;
  if (!/^[\w.\-#:() >+~,[\]="*]+$/.test(selector)) throw new Error("That rule can't be added here");
  const text = setDeclarations(`  ${selector} {}`, selector.length + 4, selector.length + 4, set);
  const block = blocks.at(-1);
  if (block) {
    const end = block[0] + html.slice(...block).trimEnd().length;
    return splice(html, end, end, `\n${text}`);
  }
  // After what has to come first in a page.
  const head = [...html.matchAll(/<head\b[^>]*>|<html\b[^>]*>|<!doctype[^>]*>|<\/title\s*>/gi)].at(-1);
  const place = head ? head.index + head[0].length : 0;
  return splice(html, place, place, `${place ? "\n" : ""}<style>\n${text}\n</style>\n`);
}

// ── Elements ──

function remove(html: string, el: Element): string {
  const indent = indentAt(html, el.start);
  const after = /^[ \t]*(\r?\n|$)/.exec(html.slice(el.end));
  if (indent !== null && after) return splice(html, el.start - indent.length, el.end + after[0].length, "");
  return splice(html, el.start, el.end, "");
}

type Where = "before" | "after" | "inside";

function insert(html: string, el: Element, where: Where, put: string): string {
  const indent = indentAt(html, el.start);
  if (where !== "inside") {
    const at = where === "before" ? el.start : el.end;
    if (indent === null) return splice(html, at, at, put);
    return splice(html, at, at, where === "before" ? `${put}\n${indent}` : `\n${indent}${put}`);
  }
  if (el.inner[0] === el.end) throw new Error("Nothing can go inside this");
  const inner = html.slice(...el.inner);
  const end = el.inner[0] + inner.trimEnd().length;
  if (indent === null || (inner.trim() && !inner.includes("\n"))) return splice(html, end, end, put);
  return splice(html, end, el.inner[1], `\n${indent}  ${put}\n${indent}`);
}

/** Moves the lines after the first to another indent. */
function reindent(text: string, from: string, to: string): string {
  return from === to ? text : text.replace(/\n([ \t]*)/g, (_, spaces: string) => `\n${spaces.startsWith(from) ? to + spaces.slice(from.length) : spaces}`);
}

/** A class the file doesn't use yet: "row", or "row-2". */
function freeClass(html: string, name: string): string {
  const taken = (one: string) => new RegExp(`(?<![\\w-])${one}(?![\\w-])`).test(html);
  if (!taken(name)) return name;
  let n = 2;
  while (taken(`${name}-${n}`)) n++;
  return `${name}-${n}`;
}

/** Adds the rule for a new element and gives it its class. `{class}` in the markup is where the class goes. */
function named(html: string, make: { html: string; name: string; css: Record<string, string> }): { put: string; rule: (html: string) => string } {
  const name = freeClass(html, make.name);
  if (Object.keys(make.css).length === 0) return { put: make.html.replaceAll("{class}", name), rule: (text) => text };
  return { put: make.html.replaceAll("{class}", name), rule: (text) => setRule(text, `.${name}`, make.css) };
}

/** The file after a change. Throws when it can't be made, with the reason for the person. */
export function applyEdit(html: string, edit: DesignEdit): string {
  const el = findElement(html, edit.at);
  switch (edit.kind) {
    case "style": {
      if (edit.rule !== null) return setRule(html, edit.rule, edit.set);
      if (isComponent(el.name)) throw new Error("A component's own styles are changed in the component");
      const was = attr(html, el, "style");
      const now = setDeclarations(was, 0, was.length, edit.set, true).trim();
      return setAttr(html, el, "style", now || null);
    }
    case "attr":
      return Object.entries(edit.set).reduce((text, [name, value]) => setAttr(text, findElement(text, edit.at), name, value), html);
    case "text": {
      const inner = html.slice(...el.inner);
      const what = isComponent(el.name) ? `This ${el.name}` : "This";
      if (el.inner[0] === el.end) throw new Error(isComponent(el.name) ? `${what} has no text of its own. It comes from its settings, or from the component` : `${what} can't hold text`);
      if (/<[a-z/!]/i.test(inner)) throw new Error(`${what} holds other elements. Select the one with the text`);
      if (/\{[\w-]+(\|[^{}]*)?\}/.test(inner)) throw new Error("This text comes from the component's settings, so change it where the component is used");
      const [, before, , after] = /^(\s*)([\s\S]*?)(\s*)$/.exec(inner)!;
      return splice(html, ...el.inner, before + escapeText(edit.text) + after);
    }
    case "remove":
      return remove(html, el);
    case "duplicate":
      return insert(html, el, "after", html.slice(el.start, el.end));
    case "insert": {
      const { put, rule } = named(html, edit);
      return rule(insert(html, el, edit.where, put));
    }
    case "wrap": {
      const { put, rule } = named(html, { ...edit, html: `<div class="{class}">` });
      const indent = indentAt(html, el.start);
      const whole = html.slice(el.start, el.end);
      const held = indent === null ? `${put}${whole}</div>` : `${put}\n${indent}  ${reindent(whole, indent, `${indent}  `)}\n${indent}</div>`;
      return rule(splice(html, el.start, el.end, held));
    }
    case "move": {
      const to = findElement(html, edit.to);
      if (to.start >= el.start && to.end <= el.end) throw new Error("It can't go inside itself");
      const own = indentAt(html, el.start) ?? "";
      const base = indentAt(html, to.start) ?? "";
      const text = reindent(html.slice(el.start, el.end), own, edit.where === "inside" ? `${base}  ` : base);
      // The later of the two first, so the other's place stays right.
      if (el.start > to.start) {
        const without = remove(html, el);
        // Taking out what was inside moves the end of the one it was in.
        return insert(without, findElement(without, edit.to), edit.where, text);
      }
      return remove(insert(html, to, edit.where, text), el);
    }
  }
}

const count = (html: string) => [...html.matchAll(token())].filter((m) => m[3] || m[1] === "textarea").length;

/** The number of the element an edit is about, once it is made: the new one, or the same one where it is now. Null when it is gone. */
export function madeBy(html: string, edit: DesignEdit): number | null {
  const el = findElement(html, edit.at);
  const size = count(html.slice(el.start, el.end));
  switch (edit.kind) {
    case "remove":
      return null;
    case "duplicate":
      return edit.at.n + size;
    case "insert":
      return edit.where === "before" ? edit.at.n : edit.at.n + size;
    case "move": {
      const to = findElement(html, edit.to);
      const n = edit.where === "before" ? edit.to.n : edit.to.n + count(html.slice(to.start, to.end));
      return n > edit.at.n ? n - size : n;
    }
    default:
      return edit.at.n;
  }
}

/** Only for tests: each element's number and line. */
export const numbered = (html: string) => [...mark(html, "f").matchAll(/<([\w-]+) data-flowade-at="f:(\d+):(\d+)"/g)].map(([, tag, line, n]) => ({ tag: tag!, line: Number(line), n: Number(n) }));

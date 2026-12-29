// A project's design/styles.css: the tokens its components and pages use, as CSS
// variables in :root. One value, or light-dark(light, dark) for one that changes.
// Reads and edits the text in place, so comments and order stay as the person has them.
//
// A theme is a block after :root that gives some of the tokens another value:
//
//   [data-theme="midnight"] { --theme-name: "Midnight"; --surface: #10131f; }
//
// A page shows it with <html data-theme="midnight">. What a theme doesn't set stays as :root has it.

export type TokenKind = "color" | "type" | "space" | "corner" | "shadow" | "other";
export type StyleToken = {
  name: string;
  value: string;
  light: string;
  /** Null when it is the same in dark. */
  dark: string | null;
  kind: TokenKind;
  line: number;
  /** Whether the theme it was read for sets it. Without a theme, always true. */
  own: boolean;
};
/** `id` is what data-theme says. It never changes, so pages and apps that name it keep working. */
export type StyleTheme = { id: string; name: string };

const blank = (text: string) => text.replace(/[^\n]/g, " ");
const COLOR = /^(#[\da-f]{3,8}$|(rgb|hsl|hwb|lab|lch|oklab|oklch|color|color-mix)a?\(|(transparent|currentcolor|white|black)$)/i;

/** Holds a theme's name, in its block. */
const NAME = "theme-name";
const THEME = /^(?::root|html)?\[data-theme=(["']?)([\w-]+)\1\]$/;

/** The blocks that hold tokens: :root, whose theme is null, and each theme's. */
function blocks(css: string) {
  // Comments become spaces, so places in the text stay the same.
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, blank);
  return [...clean.matchAll(/([^{}]*)\{([^{}]*)\}/g)].flatMap((found) => {
    // What is before the last ; is a rule of its own, such as @import.
    const selector = found[1]!.split(";").at(-1)!.trim();
    const theme = THEME.exec(selector)?.[2] ?? null;
    if (!theme && !selector.endsWith(":root")) return [];
    const at = found.index + found[1]!.length + 1;
    const from = found.index + found[1]!.lastIndexOf(selector);
    return [{ theme, from, at, text: found[2]!, end: found.index + found[0].length }];
  });
}

/** Every declaration in :root, or in a theme, with where its value sits in the text. */
function declarations(css: string, theme: string | null = null) {
  const out: { name: string; value: string; start: number; end: number; from: number }[] = [];
  for (const { at, text } of blocks(css).filter((b) => b.theme === theme)) {
    for (const d of text.matchAll(/--([\w-]+)\s*:\s*((?:"[^"]*"|'[^']*'|[^;"'])*)/g)) {
      const start = at + d.index + d[0].length - d[2]!.length;
      const value = d[2]!.trimEnd();
      out.push({ name: d[1]!, value, start, end: start + value.length, from: at + d.index });
    }
  }
  return out;
}

/** The two sides of light-dark(a, b). */
function sides(value: string): [string, string] | null {
  const inner = /^light-dark\(([\s\S]*)\)$/i.exec(value)?.[1];
  if (inner === undefined) return null;
  let depth = 0;
  for (let i = 0; i < inner.length; i++) {
    if (inner[i] === "(") depth++;
    else if (inner[i] === ")") depth--;
    else if (inner[i] === "," && depth === 0) return [inner.slice(0, i).trim(), inner.slice(i + 1).trim()];
  }
  return null;
}

/** The tokens as :root has them, or as they are in a theme. */
export function readTokens(css: string, theme: string | null = null): StyleToken[] {
  const own = theme === null ? null : new Map(declarations(css, theme).map((d) => [d.name, d]));
  const byName = new Map([...declarations(css).map((d) => [d.name, d] as const), ...(own ?? [])]);
  byName.delete(NAME);
  const kindOf = (name: string, value: string, depth = 0): TokenKind => {
    const light = sides(value)?.[0] ?? value;
    if (COLOR.test(light)) return "color";
    if (/shadow|elevation/.test(name)) return "shadow";
    if (/radius|corner|rounded/.test(name)) return "corner";
    if (/spac|gap|inset/.test(name)) return "space";
    if (/font|text|leading|tracking|type|weight/.test(name)) return "type";
    if (/^(inset )?-?[\d.]+(px|rem)? -?[\d.]+(px|rem)?/.test(light)) return "shadow";
    const other = /^var\(--([\w-]+)\)$/.exec(light)?.[1];
    const target = other && depth < 5 ? byName.get(other) : undefined;
    return target ? kindOf(target.name, target.value, depth + 1) : "other";
  };
  return [...byName.values()].map(({ name, value, from }) => {
    const both = sides(value);
    return {
      name,
      value,
      light: both?.[0] ?? value,
      dark: both?.[1] ?? null,
      kind: kindOf(name, value),
      line: css.slice(0, from).split("\n").length,
      own: own?.has(name) ?? true,
    };
  });
}

/** Whether a value can be written without ending the declaration it goes in. */
export function isTokenValue(value: string): boolean {
  if (!value.trim() || /[;{}<>]|\/\*|\*\//.test(value)) return false;
  let depth = 0;
  for (const c of value) {
    if (c === "(") depth++;
    if (c === ")" && --depth < 0) return false;
  }
  return depth === 0 && (value.match(/"/g)?.length ?? 0) % 2 === 0 && (value.match(/'/g)?.length ?? 0) % 2 === 0;
}

export const isTokenName = (name: string) => /^[a-zA-Z_][\w-]*$/.test(name);

/** Changes a token, or what it is in one theme. */
export function setToken(css: string, name: string, light: string, dark: string | null, theme: string | null = null): string {
  const at = declarations(css, theme).findLast((d) => d.name === name);
  const value = dark === null ? light : `light-dark(${light}, ${dark})`;
  if (!at && theme === null) return css;
  const next = at ? css.slice(0, at.start) + value + css.slice(at.end) : declare(css, theme!, name, value);
  // light-dark() is always light until the page says it has both.
  return dark === null || /color-scheme\s*:/.test(next) ? next : next.replace(/:root\s*\{/, "$&\n  color-scheme: light dark;\n");
}

/** Writes a declaration at the end of a theme's block. */
function declare(css: string, theme: string, name: string, value: string): string {
  const block = blocks(css).findLast((b) => b.theme === theme);
  if (!block) return css;
  const written = block.text.trimEnd();
  const end = block.at + written.length;
  const close = block.end - 1;
  // A comment can come after the last declaration. It stays where it is.
  const rest = css.slice(end, close).trimEnd();
  return `${css.slice(0, end)}${!written || written.endsWith(";") ? "" : ";"}${rest}\n  --${name}: ${value};\n${css.slice(close)}`;
}

// ── Themes ──

const nameOf = (id: string) => id.charAt(0).toUpperCase() + id.slice(1).replace(/-/g, " ");
/** A name as CSS text, without what would end it. */
const quoted = (name: string) => `"${name.replace(/["'\\{};<>\n]|\/\*|\*\//g, "").trim() || "Theme"}"`;

export function readThemes(css: string): StyleTheme[] {
  const ids = [...new Set(blocks(css).flatMap((b) => b.theme ?? []))];
  return ids.map((id) => {
    const name = declarations(css, id).findLast((d) => d.name === NAME)?.value.replace(/^["']|["']$/g, "");
    return { id, name: name || nameOf(id) };
  });
}

/** A new theme at the end, with what `from` sets. Without that it starts out as the default. */
export function addTheme(css: string, name: string, from: string | null = null): { css: string; id: string } {
  const taken = readThemes(css).map((t) => t.id);
  const base = name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "theme";
  let id = base;
  for (let n = 2; taken.includes(id); n++) id = `${base}-${n}`;
  const tokens = from === null ? [] : readTokens(css, from).filter((t) => t.own);
  return { id, css: `${css.trimEnd()}\n\n${themeBlock(id, name, tokens)}` };
}

const themeBlock = (id: string, name: string, tokens: StyleToken[]) =>
  `[data-theme="${id}"] {\n  --${NAME}: ${quoted(name)};\n${tokens.map((t) => `  --${t.name}: ${t.value};\n`).join("")}}\n`;

export function renameTheme(css: string, id: string, name: string): string {
  return setToken(css, NAME, quoted(name), null, id);
}

export function removeTheme(css: string, id: string): string {
  let out = css;
  for (const b of blocks(css).filter((b) => b.theme === id).reverse()) out = out.slice(0, b.from).replace(/\n\s*$/, "\n") + out.slice(b.end).replace(/^[ \t]*\n/, "");
  return out;
}

/** Adds a token after the others of its kind. */
export function addToken(css: string, name: string, value: string, kind: TokenKind): string {
  const last = readTokens(css).findLast((t) => t.kind === kind)?.name;
  const after = declarations(css).findLast((d) => d.name === last);
  const line = `  --${name}: ${value};`;
  if (after) {
    const ended = css[after.end] === ";";
    const at = ended ? after.end + 1 : after.end;
    return `${css.slice(0, at)}${ended ? "" : ";"}\n${line}${css.slice(at)}`;
  }
  const root = /:root\s*\{[^{}]*(?=\})/.exec(css.replace(/\/\*[\s\S]*?\*\//g, blank));
  if (!root) return `:root {\n${line}\n}\n${css ? `\n${css}` : ""}`;
  const end = root.index + root[0].trimEnd().length;
  return `${css.slice(0, end)}${/[;{/]$/.test(css.slice(0, end).trimEnd()) ? "" : ";"}\n\n${line}\n${css.slice(root.index + root[0].length)}`;
}

/** Gives a token its new name wherever some text has it. */
export const renameIn = (text: string, from: string, to: string) => text.replace(new RegExp(`(?<![\\w-])--${from}(?![\\w-])`, "g"), `--${to}`);

/** Takes tokens out of one theme, so they are the default's again, or out of everything. */
export function removeTokens(css: string, names: string[], theme: string | null = null): string {
  let out = css;
  const from = theme === null ? [null, ...readThemes(css).map((t) => t.id)] : [theme];
  const found = from.flatMap((t) => declarations(css, t)).filter((d) => names.includes(d.name));
  for (const d of found.sort((a, b) => b.from - a.from)) {
    const end = out[d.end] === ";" ? d.end + 1 : d.end;
    const line = out.lastIndexOf("\n", d.from) + 1;
    // The whole line, when nothing else is on it.
    const alone = !out.slice(line, d.from).trim() && /^[ \t]*(\n|$)/.test(out.slice(end));
    out = alone ? out.slice(0, line) + out.slice(end).replace(/^[ \t]*\n?/, "") : out.slice(0, d.from) + out.slice(end);
  }
  return out;
}

/**
 * The names used as var(--name) in some text, with how often. A component can choose one
 * with a prop, var(--project-{color}), which counts as "project-*".
 */
export function countUses(texts: string[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const text of texts)
    for (const [, start, prop] of text.matchAll(/var\(\s*--([\w-]*)(\{)?/g)) {
      const name = prop ? `${start}*` : start!;
      if (name) out[name] = (out[name] ?? 0) + 1;
    }
  return out;
}

export const usesOf = (uses: Record<string, number>, name: string): number =>
  Object.entries(uses).reduce((sum, [used, count]) => sum + (used === name || (used.endsWith("*") && name.startsWith(used.slice(0, -1))) ? count : 0), 0);

/**
 * Starts the styles again from a template. Tokens the design still uses that the template
 * doesn't have are kept, so nothing on the canvas loses its value, and so are fonts and themes.
 */
export function applyTemplate(css: string, template: string, uses: Record<string, number>): string {
  const theirs = new Set(readTokens(template).map((t) => t.name));
  const mine = readTokens(css);
  const keep = new Map<string, StyleToken>();
  const add = (token: StyleToken) => {
    if (theirs.has(token.name) || keep.has(token.name)) return;
    keep.set(token.name, token);
    // What a kept token refers to is needed too.
    for (const [, name] of token.value.matchAll(/var\(\s*--([\w-]+)/g)) {
      const other = mine.find((t) => t.name === name);
      if (other) add(other);
    }
  };
  for (const token of mine) if (usesOf(uses, token.name)) add(token);
  const fonts = css.match(/@font-face\s*\{[^}]*\}/g) ?? [];
  const kept = [...keep.values()];
  const names = new Set([...theirs, ...keep.keys()]);
  const themes = readThemes(css).map(({ id, name }) => themeBlock(id, name, readTokens(css, id).filter((t) => t.own && names.has(t.name))));
  return [
    ...fonts.map((f) => `${f}\n`),
    template,
    ...(kept.length ? [`/* Kept from before, because the design still uses them. */\n:root {\n${kept.map((t) => `  --${t.name}: ${t.value};`).join("\n")}\n}\n`] : []),
    ...themes,
  ].join("\n");
}

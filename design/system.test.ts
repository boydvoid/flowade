// What keeps the design system one system (design/system): each component is documented and in a
// layer, takes its type, space and corners from styles.css, and can be read in every theme.
import { expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const read = (file: string) => readFileSync(join(import.meta.dir, file), "utf8");
const names = readdirSync(join(import.meta.dir, "components"))
  .filter((file) => file.endsWith(".html"))
  .map((file) => file.slice(0, -5));
const sources = new Map(names.map((name) => [name, read(`components/${name}.html`)]));

const canvas: { frames: { file: string; folderId?: string | null }[]; folders: { id: string; parentId: string | null }[] } = JSON.parse(read("components/canvas.json"));

/** The folder at the top that a component is in: its layer. */
function layerOf(name: string) {
  let at = canvas.frames.find((frame) => frame.file === `${name}.html`)?.folderId ?? null;
  for (let parent = at; parent; parent = canvas.folders.find((folder) => folder.id === parent)?.parentId ?? null) at = parent;
  return at;
}

const markup = (html: string) => html.replace(/<examples>[\s\S]*|<!--[\s\S]*?-->|<style>[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/g, "");

test("every component says what it is for, and has examples", () => {
  expect(names.filter((name) => !/^\s*<!--\s*\S/.test(sources.get(name)!) || !sources.get(name)!.includes("<example "))).toEqual([]);
});

test("every component is a primitive or a pattern", () => {
  expect(names.filter((name) => !["primitives", "patterns"].includes(layerOf(name) ?? ""))).toEqual([]);
});

test("primitives are made only of primitives", () => {
  const wrong = names
    .filter((name) => layerOf(name) === "primitives")
    .flatMap((name) => [...markup(sources.get(name)!).matchAll(/<([A-Z]\w*)/g)].map((match) => match[1]!).filter((used) => layerOf(used) !== "primitives").map((used) => `${name} uses ${used}`));
  expect(wrong).toEqual([]);
});

// These draw a phone, or a page of someone's app, with the measures those have.
const DRAWN = ["RemoteApp", "PhoneLock", "PhonePair", "PhoneScreen", "Device", "TouchKeys", "TouchRow", "FakeCode", "Glass", "GlassGroup", "Stage", "SelectBench", "Workbench", "ModesWindow"];

test("type, space and corners come from styles.css", () => {
  const loose = names
    .filter((name) => !DRAWN.includes(name))
    .flatMap((name) => {
      const css = [...sources.get(name)!.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((match) => match[1]).join("").replace(/\/\*[\s\S]*?\*\//g, "");
      return [...css.matchAll(/(?<![\w-])(font-size|font-weight|font|gap|row-gap|column-gap|padding[\w-]*|border-radius):\s*([^;}]+)/g)]
        .filter(([, property, value]) => {
          // What is worked out from a token is fine, and so is the height of a line of code.
          const plain = value!.replace(/(var|calc|min|max|clamp)\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/g, "").replace(/\/\s*[\d.]+px/g, "");
          if (property === "font-weight") return /\d/.test(plain);
          // A hairline isn't a space, and neither is the room a screen leaves for what lies over it.
          return [...plain.matchAll(/([\d.]+)px/g)].some(([, size]) => property!.startsWith("font") || (Number(size) > 2 && Number(size) <= 32));
        })
        .map(([rule]) => `${name}: ${rule}`);
    });
  expect(loose).toEqual([]);
});

test("a button that is only an icon says what it does", () => {
  const pages = readdirSync(import.meta.dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== "components")
    .flatMap((entry) => {
      try {
        return readdirSync(join(import.meta.dir, entry.name, "pages")).filter((file) => file.endsWith(".html")).map((file) => `${entry.name}/pages/${file}`);
      } catch {
        return [];
      }
    });
  const silent = [...names.map((name) => `components/${name}.html`), ...pages].flatMap((file) => {
    const html = read(file).replace(/<!--[\s\S]*?-->|<script[\s\S]*?<\/script>/g, "");
    const icons = [...html.matchAll(/<IconButton\b[^>]*>/g)].map((match) => match[0]);
    const buttons = [...html.matchAll(/<button\b[^>]*>\s*<Icon\b[^>]*\/>\s*<\/button>/g)].map((match) => match[0]);
    return [...icons, ...buttons].filter((button) => !/\b(title|aria-label)="[^"]/.test(button)).map((button) => `${file}: ${button}`);
  });
  expect(silent).toEqual([]);
});

// ── Contrast ──

type Color = [number, number, number, number];
const css = read("styles.css").replace(/\/\*[\s\S]*?\*\//g, "");
const themes = new Map([...css.matchAll(/(?::root|\[data-theme="(\w+)"\])\s*\{([^}]*)\}/g)].map((block) => [block[1] ?? "root", Object.fromEntries([...block[2]!.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((token) => [token[1]!, token[2]!]))]));
const root = themes.get("root")!;

function colorOf(value: string, theme: Record<string, string>, dark: boolean): Color {
  const either = value.match(/^light-dark\(((?:[^,()]|\([^()]*\))+),\s*(.+)\)$/);
  if (either) return colorOf(either[dark ? 2 : 1]!.trim(), theme, dark);
  const token = value.match(/^var\((--[\w-]+)\)$/);
  if (token) return colorOf(theme[token[1]!] ?? root[token[1]!]!, theme, dark);
  if (!/^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(value)) throw new Error(`Can't read the color ${value}`);
  const digits = value.length < 6 ? value.slice(1).split("").map((digit) => digit + digit) : value.slice(1).match(/../g)!;
  const [r, g, b, a = 255] = digits.map((digit) => parseInt(digit, 16));
  return [r!, g!, b!, a / 255];
}

const over = (top: Color, under: Color): Color => [0, 1, 2].map((i) => top[i]! * top[3] + under[i]! * (1 - top[3])).concat(1) as Color;

function contrast(one: Color, other: Color) {
  const light = (color: Color) => {
    const [r, g, b] = color.slice(0, 3).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  const [low, high] = [light(one), light(other)].sort((a, b) => a - b);
  return (high! + 0.05) / (low! + 0.05);
}

const LAYERS = ["chrome", "sunken", "surface", "lifted"];
const PAIRS: [ink: string, on: string, least: number][] = [
  ...["ink", "ink-2", "ink-3", "accent-ink", "ok", "warn", "bad"].flatMap((ink) => LAYERS.map((layer): [string, string, number] => [ink, layer, 4.5])),
  // The focus ring and whatever is chosen, and the edge of what you type in or press.
  ...LAYERS.map((layer): [string, string, number] => ["accent", layer, 3]),
  ...LAYERS.map((layer): [string, string, number] => ["line-control", layer, 3]),
  ["on-accent", "accent", 4.5],
  ["surface", "bad", 4.5],
  ["surface", "ink", 4.5],
  ["ok", "ok-soft", 4.5],
  ["warn", "warn-soft", 4.5],
  ["bad", "bad-soft", 4.5],
  ["accent-ink", "accent-soft", 4.5],
  ["bar-ink", "bar", 4.5],
  ["bar-ink-2", "bar", 4.5],
  ["band-ink", "band", 4.5],
  ["band-ink-2", "band", 4.5],
  ["term-ink", "term", 4.5],
  ["term-dim", "term", 4.5],
];

for (const [name, theme] of themes)
  test(`everything can be read in ${name}`, () => {
    const weak = [false, true].flatMap((dark) =>
      PAIRS.flatMap(([ink, on, least]) => {
        const color = (token: string) => colorOf(`var(--${token})`, theme, dark);
        // What is see-through lies on a panel, or on a card on one.
        const ratio = Math.min(
          ...["surface", "lifted"].map((layer) => {
            const under = over(color(on), color(layer));
            return contrast(over(color(ink), under), under);
          }),
        );
        return ratio < least ? [`${ink} on ${on}, ${dark ? "dark" : "light"}: ${ratio.toFixed(2)}`] : [];
      }),
    );
    expect(weak).toEqual([]);
  });

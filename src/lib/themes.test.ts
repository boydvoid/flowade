// Run with `bun test src/lib`. The app's own themes, in src/styles.
import { expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { THEMES } from "./appearance";

const styles = new URL("../styles/", import.meta.url).pathname;
const read = (file: string) => readFileSync(`${styles}${file}`, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const themes = read("themes.css");
const COLOR = /^(#[0-9a-f]{6}([0-9a-f]{2})?|light-dark\(#[0-9a-f]{6}([0-9a-f]{2})?, #[0-9a-f]{6}([0-9a-f]{2})?\))$/;

test("a theme only gives colors", () => {
  const rules = [...themes.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
  expect(rules.length).toBeGreaterThan(THEMES.length);
  for (const [, selector, body] of rules) {
    expect(selector!.trim()).toMatch(/^\[data-theme="[a-z]+"\]$/);
    for (const line of body!.split(";").map((one) => one.trim()).filter(Boolean)) {
      const [name, value] = line.split(/:\s*/) as [string, string];
      expect(name).toStartWith("--");
      expect(value, `${selector!.trim()} ${name}`).toMatch(COLOR);
    }
  }
});

test("every theme gives the same tokens, so nothing is left over from another", () => {
  const tokens = (id: string) => {
    const body = themes.split(`\n[data-theme="${id}"] {`)[1]!.split("}")[0]!;
    return [...body.matchAll(/^\s*(--[\w-]+):/gm)].map((m) => m[1]).sort();
  };
  const own = THEMES.filter(({ id }) => id !== "classic");
  for (const { id } of own) expect(tokens(id), id).toEqual(tokens("pure"));
});

// The app is colored as it was designed. Change a color there, and then here.
test("every color is the one in design/styles.css", () => {
  const colorsIn = (css: string, root: string) => {
    const found = new Map<string, string>();
    const plain = css.replace(/\/\*[\s\S]*?\*\//g, "");
    for (const [, dark, theme = root, body] of plain.matchAll(/(@media \(prefers-color-scheme: dark\) \{\s*)?(?::root|:where\(:root, \[data-theme="classic"\]\)|\[data-theme="(\w+)"\])\s*\{([^}]*)\}/g))
      for (const [, name, value] of body!.matchAll(/(--[\w-]+):\s*([^;]*#[^;]+);/g)) {
        const sides = value!.match(/^light-dark\((\S+), (\S+)\)$/)?.slice(1) ?? [value!, value!];
        const key = `${theme} ${name!.replace("--terminal", "--term")}`;
        if (!dark) found.set(`${key} light`, sides[0]!);
        found.set(`${key} dark`, sides[1]!);
      }
    return found;
  };
  const designed = colorsIn(readFileSync(new URL("../../design/styles.css", import.meta.url).pathname, "utf8"), "classic");
  const app = colorsIn(read("app.css") + themes, "classic");
  expect(designed.size).toBeGreaterThan(500);
  expect([...app].filter(([key, color]) => designed.has(key) && designed.get(key) !== color).map(([key, color]) => `${key}: ${color}, designed ${designed.get(key)}`)).toEqual([]);
});

test("no other styles go by the theme", () => {
  for (const file of readdirSync(styles).filter((one) => one !== "themes.css")) expect(read(file).replaceAll('[data-theme="classic"]', ""), file).not.toContain("data-theme");
});

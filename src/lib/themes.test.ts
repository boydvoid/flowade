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

test("no other styles go by the theme", () => {
  for (const file of readdirSync(styles).filter((one) => one !== "themes.css")) expect(read(file).replaceAll('[data-theme="classic"]', ""), file).not.toContain("data-theme");
});

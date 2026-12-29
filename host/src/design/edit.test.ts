import { describe, expect, test } from "bun:test";
import type { DesignEdit } from "../../../shared/protocol";
import { applyEdit, isValue, numbered } from "./edit";

const PAGE = `<!doctype html>
<title>Cart</title>
<style>
  .row {
    display: flex; /* a { b } */
    padding: 8px 12px;
    padding-left: 4px;
  }
  .row > b { color: red }
  @media (width < 500px) { .row { display: block } }
</style>
<main>
  <div class="row" title="a > b">
    <b>One</b>
    <i style="color: blue">Two</i>
  </div>
  <p>Text &amp; more</p>
  <Button variant="quiet">Save</Button>
  <Icon name="plus" />
</main>
`;
/** The nth element with a tag. */
const at = (html: string, tag: string, nth = 0) => {
  const found = numbered(html).filter((e) => e.tag === tag)[nth]!;
  return { n: found.n, line: found.line, tag };
};
const apply = (edit: DesignEdit, html = PAGE) => applyEdit(html, edit);
const style = (rule: string | null, set: Record<string, string | null>, tag = "div", html = PAGE) => apply({ kind: "style", at: at(html, tag), rule, set }, html);

describe("styles by hand", () => {
  test("change one declaration, in the rule that is meant", () => {
    expect(style(".row", { display: "grid" })).toBe(PAGE.replace("display: flex;", "display: grid;"));
    expect(style(".row>b", { color: "var(--ink)" })).toBe(PAGE.replace("{ color: red }", "{ color: var(--ink); }"));
    expect(style(".row", { gap: "8px" })).toBe(PAGE.replace("padding-left: 4px;", "padding-left: 4px;\n    gap: 8px;"));
    expect(style(".row > b", { "font-size": "12px" })).toBe(PAGE.replace("color: red }", "color: red; font-size: 12px; }"));
  });

  test("keep shorthands and their sides from hiding each other", () => {
    expect(style(".row", { padding: "2px" })).toBe(PAGE.replace("padding: 8px 12px;\n    padding-left: 4px;", "padding: 2px;"));
    expect(style(".row", { "padding-top": "1px" })).toContain("padding-left: 4px;\n    padding-top: 1px;");
    const wrong = "<style>.a { padding-left: 1px; padding: 2px; }</style><p class=a>";
    expect(style(".a", { "padding-left": "9px" }, "p", wrong)).toBe("<style>.a { padding: 2px; padding-left: 9px; }</style><p class=a>");
  });

  test("take a declaration out with its line", () => {
    expect(style(".row", { "padding-left": null })).toBe(PAGE.replace("    padding-left: 4px;\n", ""));
    expect(style(".row > b", { color: null })).toMatch(/\.row > b \{\s*\}/);
    expect(style(".none", { color: null })).toBe(PAGE);
  });

  test("add a rule, and the style around it when there is none", () => {
    expect(style(".new", { gap: "4px" })).toContain("{ .row { display: block } }\n  .new {\n    gap: 4px;\n  }\n</style>");
    expect(style(".a", { gap: "4px" }, "p", "<!doctype html>\n<p class=a>x")).toBe("<!doctype html>\n<style>\n  .a {\n    gap: 4px;\n  }\n</style>\n\n<p class=a>x");
  });

  test("go on the element itself when asked", () => {
    expect(style(null, { color: "red" }, "b")).toContain('<b style="color: red">One</b>');
    expect(style(null, { color: "red", "font-family": '"A", serif' }, "i")).toContain('<i style="color: red; font-family: &quot;A&quot;, serif">');
    expect(style(null, { color: null }, "i")).toContain("<i>Two</i>");
  });

  test("leave nested rules and data in strings alone", () => {
    const html = `<style>.a { background: url("x;y{") ; &:hover { color: red } }</style><p class="a">`;
    expect(style(".a", { color: "blue" }, "p", html)).toBe(`<style>.a { background: url("x;y{") ; color: blue; &:hover { color: red } }</style><p class="a">`);
  });

  test("never take a value that could end the rule", () => {
    for (const bad of ["", "red; }", "a(b", "x)", "</style>", '"x', "/* x"]) {
      expect(isValue(bad)).toBe(false);
      expect(() => style(".row", { color: bad })).toThrow();
    }
    for (const good of ["1fr", 'url("a;b")', "calc(1px + (2px))", "#fff"]) expect(isValue(good)).toBe(true);
  });
});

describe("elements by hand", () => {
  test("say something else", () => {
    expect(apply({ kind: "text", at: at(PAGE, "p"), text: "a < b" })).toContain("<p>a &lt; b</p>");
    expect(apply({ kind: "text", at: at(PAGE, "Button"), text: "Go" })).toContain('<Button variant="quiet">Go</Button>');
    expect(() => apply({ kind: "text", at: at(PAGE, "div"), text: "x" })).toThrow(/holds other elements/);
    expect(() => apply({ kind: "text", at: at(PAGE, "Icon"), text: "x" })).toThrow(/no text of its own/);
    expect(() => apply({ kind: "text", at: { n: 0, line: 1, tag: "h2" }, text: "x" }, "<h2>{title}</h2>")).toThrow(/settings/);
  });

  test("are taken out, repeated and moved, with their lines", () => {
    expect(apply({ kind: "remove", at: at(PAGE, "b") })).toBe(PAGE.replace("    <b>One</b>\n", ""));
    expect(apply({ kind: "duplicate", at: at(PAGE, "b") })).toBe(PAGE.replace("    <b>One</b>\n", "    <b>One</b>\n    <b>One</b>\n"));
    const after = apply({ kind: "move", at: at(PAGE, "b"), to: at(PAGE, "i"), where: "after" });
    expect(after).toContain(`<i style="color: blue">Two</i>\n    <b>One</b>\n  </div>`);
    // And back, which is the file as it was.
    expect(apply({ kind: "move", at: at(after, "b"), to: at(after, "i"), where: "before" }, after)).toBe(PAGE);
    const inside = apply({ kind: "move", at: at(PAGE, "p"), to: at(PAGE, "div"), where: "inside" });
    expect(inside).toContain(`Two</i>\n    <p>Text &amp; more</p>\n  </div>\n  <Button`);
    expect(() => apply({ kind: "move", at: at(PAGE, "div"), to: at(PAGE, "b"), where: "after" })).toThrow(/inside itself/);
  });

  test("are added with a class and rule of their own", () => {
    const out = apply({ kind: "insert", at: at(PAGE, "p"), where: "before", html: '<div class="{class}"></div>', name: "row", css: { display: "flex" } });
    expect(out).toContain('  <div class="row-2"></div>\n  <p>');
    expect(out).toContain("  .row-2 {\n    display: flex;\n  }\n</style>");
    const wrapped = apply({ kind: "wrap", at: at(PAGE, "div"), name: "stack", css: { display: "flex" } });
    expect(wrapped).toContain('  <div class="stack">\n    <div class="row" title="a > b">\n      <b>One</b>');
    expect(wrapped).toContain("    </div>\n  </div>\n  <p>");
  });

  test("have attributes set in place", () => {
    const icon = { at: at(PAGE, "Icon"), kind: "attr" as const };
    expect(apply({ ...icon, set: { name: "x", size: "2" } })).toContain('<Icon name="x" size="2" />');
    expect(apply({ ...icon, set: { name: null } })).toContain("<Icon />");
    expect(apply({ at: at(PAGE, "div"), kind: "attr", set: { title: "c" } })).toContain('<div class="row" title="c">');
  });

  test("are never changed in the wrong place", () => {
    const p = at(PAGE, "p");
    for (const wrong of [{ ...p, n: p.n + 1 }, { ...p, line: p.line + 1 }, { ...p, tag: "b" }, { ...p, n: 99 }]) expect(() => apply({ kind: "remove", at: wrong })).toThrow(/changed in the meantime/);
  });
});

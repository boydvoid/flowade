// Which changes are designs, and what they are called. Run with `bun test src/lib/design-changes.test.ts`.
import { expect, test } from "bun:test";
import type { Canvas } from "@shared/protocol";
import { countOf, designGroups, designName, firstKind, ofKind, stampOf, tokensIn, wordsIn } from "./design-changes";

const canvases = [{ slug: "cart", name: "The cart", frames: [{ file: "pages/Pay.html", name: "1. Paying" }] }] as unknown as Canvas[];
const file = (path: string) => ({ path, design: path.startsWith("design/") ? path.slice(7) : null });

test("the code comes first, unless only designs changed", () => {
  const both = [file("design/styles.css"), file("a.ts")];
  expect(firstKind(both)).toBe("code");
  expect(firstKind([both[0]!])).toBe("design");
  expect(firstKind([])).toBe("code");
  expect(ofKind(both, "code").map((one) => one.path)).toEqual(["a.ts"]);
  expect(countOf(both, { code: 0, design: 12 }, "design")).toBe(13);
});

test("a design goes by its name", () => {
  expect(designName("cart/pages/Pay.html", canvases)).toMatchObject({ name: "1. Paying", is: "page", group: "The cart" });
  // One that is gone, or in someone else's branch, isn't on a canvas here.
  expect(designName("new-list/pages/Empty.html", canvases)).toMatchObject({ name: "Empty", group: "New list", canvas: null });
  expect(designName("components/Button.html", canvases)).toMatchObject({ name: "Button", is: "component", group: "Components" });
  expect(designName("fonts/a.woff2", canvases)).toMatchObject({ name: "fonts/a.woff2", group: "Other files" });
});

test("they are listed by design, then the components, the styles and the rest", () => {
  const files = ["design/README.md", "design/styles.css", "design/components/B.html", "design/zoo/pages/A.html", "design/cart/canvas.json", "design/cart/pages/Pay.html"].map(file);
  const groups = designGroups(files, canvases);
  expect(groups.map((one) => one.name)).toEqual(["The cart", "Zoo", "Components", "Styles", "Other files"]);
  expect(groups[0]!.files.map((one) => one.design)).toEqual(["cart/pages/Pay.html", "cart/canvas.json"]);
});

test("the tokens that changed are listed, each with the one of its theme", () => {
  const patch = "@@ -1,8 +1,8 @@\n :root {\n-  --go: #111;\n+  --go: #222;\n+  --new: 4px;\n }\n [data-theme=x] {\n-  --go: #333;\n+  --go: #444;\n }";
  expect(tokensIn(patch)).toEqual({ all: true, tokens: [{ name: "--go", was: "#111", now: "#222" }, { name: "--new", was: null, now: "4px" }, { name: "--go", was: "#333", now: "#444" }] });
  expect(tokensIn("@@ -1 +1 @@\n-body { margin: 0 }\n+body { margin: 1px }")).toEqual({ tokens: [], all: false });
});

test("the words that changed are told without the markup, and not what only moved", () => {
  const patch = '@@ -1,4 +1,4 @@\n-<h3 class="a">Do these match?</h3>\n-<p>Stays</p>\n+<h3 class="b">Same on your Mac?</h3>\n+<div><p>Stays</p></div>\n+<style>.a > b { color: red }</style>';
  expect(wordsIn(patch)).toEqual({ was: ["Do these match?"], now: ["Same on your Mac?"] });
});

test("a page is drawn again when its own file or a shared one changes", () => {
  const files = [{ design: "cart/pages/A.html", patch: "a" }, { design: "cart/pages/B.html", patch: "b" }, { design: "components/C.html", patch: "c" }];
  const a = stampOf(files, "cart/pages/A.html");
  expect(stampOf(files.with(1, { design: "cart/pages/B.html", patch: "bb" }), "cart/pages/A.html")).toBe(a);
  expect(stampOf(files.with(2, { design: "components/C.html", patch: "cc" }), "cart/pages/A.html")).not.toBe(a);
});

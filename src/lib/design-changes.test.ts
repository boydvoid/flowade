// Which changes are designs, and what they are called. Run with `bun test src/lib/design-changes.test.ts`.
import { expect, test } from "bun:test";
import type { Canvas } from "@shared/protocol";
import { countOf, designGroups, designName, firstKind, ofKind } from "./design-changes";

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

import { expect, test } from "bun:test";
import type { Canvas, Item } from "@shared/protocol";
import { designsNamedIn, shownDesigns, withDesigns } from "./shown-designs";
import { foldSteps } from "./steps";

const frame = (name: string, folder = "pages/") => ({ id: `${folder}${name}.html`, name, file: `${folder}${name}.html`, x: 0, y: 0, width: 400, height: 800 });
const canvases = [
  { id: "parts", root: "/app", slug: "components", kind: "components", frames: [frame("Button", "")] },
  { id: "shop", root: "/app", slug: "shop", kind: "pages", frames: [frame("Cart"), frame("Pay")] },
] as unknown as Canvas[];
const user = (id: string): Item => ({ type: "user", id, text: "Go on", at: "2026-01-01T00:00:00Z" });
const says = (id: string, text: string): Item => ({ type: "text", id, text });
const tool = (id: string, over: object): Item => ({ type: "tool", id, kind: "edit", title: "Edited", target: null, status: "done", diff: null, output: null, ...over });
const edit = (id: string, path: string, over = {}) => tool(id, { diff: { path, added: 1, removed: 0, patch: "" }, ...over });
const names = (items: Item[]) => shownDesigns(designsNamedIn(items, "/app"), canvases).map((one) => [one.canvas?.id ?? "styles", ...one.frames.map((f) => f.name)]);

test("what it drew, with its tools or a command, once and in the design's order", () => {
  expect(names([edit("1", "design/shop/pages/Pay.html"), edit("2", "/app/design/shop/pages/Pay.html"), tool("3", { files: ["/app/design/shop/pages/Cart.html", "/app/design/styles.css", "/app/design/components/Button.html"] })])).toEqual([["shop", "Cart", "Pay"], ["parts", "Button"], ["styles"]]);
});
test("what it links comes first", () => {
  expect(names([edit("1", "design/shop/pages/Pay.html"), says("2", "See [the button](design/components/Button.html).")])).toEqual([["parts", "Button"], ["shop", "Pay"]]);
});
test("a linked design has all its pages", () => {
  for (const to of ["design/shop", "design/shop/", "/app/design/shop"]) expect(names([says("1", `It is [the shop](${to}).`)])).toEqual([["shop", "Cart", "Pay"]]);
});
test("code, websites, failed edits and pages that are gone aren't shown", () => {
  expect(names([edit("1", "src/app.ts"), edit("2", "design/shop/pages/Pay.html", { status: "failed" }), edit("3", "design/shop/pages/Old.html"), says("4", "[a](https://x.com/design/shop) [b](src/design/button.tsx)")])).toEqual([]);
});
test("each answer has its own, before what came after it", () => {
  const notice = { type: "notice", id: "n", kind: "committed", title: "Committed", body: "" } as unknown as Item;
  const items = [user("a"), edit("b", "design/shop/pages/Pay.html"), says("c", "Done."), notice, user("d"), edit("e", "design/shop/pages/Cart.html")];
  const kinds = (running: boolean) => withDesigns(foldSteps(items), "/app", running).map((block) => (block.kind === "item" ? block.item.id : block.kind));
  expect(kinds(false)).toEqual(["a", "steps", "c", "designs", "n", "d", "steps", "designs"]);
  expect(kinds(true)).toEqual(["a", "steps", "c", "designs", "n", "d", "steps"]);
});

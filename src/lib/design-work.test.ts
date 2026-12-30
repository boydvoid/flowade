import { expect, test } from "bun:test";
import type { Canvas } from "@shared/protocol";
import type { Work } from "./at-work";
import { onDesigns } from "./design-work";

const frame = (name: string, folder = "pages/") => ({ id: `${name}.html`, name, file: `${folder}${name}.html`, x: 0, y: 0, width: 10, height: 10 });
const canvases = [
  { id: "film", projectId: "p", root: "/app", slug: "launch", name: "Launch film", kind: "pages", frames: [frame("Map")] },
  { id: "parts", projectId: "p", root: "/app", slug: "components", name: "Components", kind: "components", frames: [frame("Button", "")] },
] as unknown as Canvas[];
const threads = [{ id: "a", title: "One", cwd: "/app" }, { id: "b", title: "Two", cwd: "/app" }];
const work = (over: Partial<Work>): Work => ({ is: "draw", says: "Editing", target: null, file: null, page: null, spot: null, styles: null, begun: [], at: null, before: null, turn: 1, ...over });
const on = (works: Record<string, Work>, project: string | null = "p") => onDesigns(works, threads, canvases, project);

test("a page it edits", () => {
  expect(on({ a: work({ file: "/app/design/launch/pages/Map.html" }) })).toMatchObject([{ says: "Editing Map", where: "Launch film", canvas: { id: "film" }, frame: { name: "Map" }, status: "running", hue: null }]);
});
test("a component, and not the page that uses it", () => {
  expect(on({ a: work({ file: "/app/design/components/Button.html", page: "/app/design/launch/pages/Map.html" }) })).toMatchObject([{ says: "Editing Button", where: "Components", canvas: { id: "parts" } }]);
});
test("something else while it is on a page", () => {
  expect(on({ a: work({ is: "ask", says: "Needs you", file: "/app/design/launch/pages/Map.html" }) })).toMatchObject([{ says: "Needs you", where: "Map in Launch film", status: "needsYou" }]);
});
test("a page it is on while it thinks or runs a command", () => {
  for (const is of ["think", "run"] as const) expect(on({ a: work({ is, says: "Thinking", file: "/app/design/launch/pages/Map.html" }) })).toMatchObject([{ says: "Working on Map", where: "Launch film" }]);
});
test("the styles, from where the thread works", () => {
  expect(on({ a: work({ is: "paint", says: "Changing styles", target: "design/styles.css" }) })).toMatchObject([{ where: "Styles", canvas: null, path: "design/styles.css" }]);
});
test("the styles, while it thinks about them", () => {
  expect(on({ a: work({ is: "think", says: "Thinking", styles: "/app/design/styles.css" }) })).toMatchObject([{ says: "Thinking", where: "Styles", canvas: null }]);
});
test("a page that isn't there yet is on its design", () => {
  expect(on({ a: work({ is: "layout", says: "Laying out", file: "/app/design/launch/pages/New.html" }) })).toMatchObject([{ says: "Laying out New", where: "Launch film", canvas: { id: "film" }, frame: null }]);
});
test("code, another project and a design that isn't there are nowhere", () => {
  expect(on({ a: work({ target: "src/app.ts" }) })).toEqual([]);
  expect(on({ a: work({ file: "/app/design/launch/pages/Map.html" }) }, "other")).toEqual([]);
  expect(on({ a: work({ file: "/app/design/other/pages/New.html" }) })).toEqual([]);
});
test("two have a color each, in the order they began", () => {
  const both = on({ b: work({ file: "/app/design/launch/pages/Map.html", turn: 2 }), a: work({ file: "/app/design/components/Button.html" }) });
  expect(both.map((one) => one.id)).toEqual(["a", "b"]);
  expect(new Set(both.map((one) => one.hue)).size).toBe(2);
});

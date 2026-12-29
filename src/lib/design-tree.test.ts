import { expect, test } from "bun:test";
import type { Canvas, CanvasFrame } from "@shared/protocol";
import { byAge, byUse, designThing, DESIGNS, fits, frameThings, inFolders, pick, type Folder } from "./design-tree";

const frame = (file: string, more: Partial<CanvasFrame> = {}): CanvasFrame => ({ id: file, name: file.replace(/^pages\/|\.html$/g, ""), file, x: 0, y: 0, width: 100, height: 100, ...more });
const canvas = (id: string, kind: Canvas["kind"], frames: CanvasFrame[], more: Partial<Canvas> = {}): Canvas => ({
  id, kind, frames, slug: id, name: id, projectId: "p", root: "/r", folder: `/r/design/${id}`, folderId: null, folders: [], hidden: [], address: "", versions: {}, changed: {}, usedIn: {}, animated: false, updatedAt: "2026-01-01T00:00:00.000Z", ...more,
});
const folder = (id: string, parentId: string | null = null): Folder => ({ id, name: id, parentId });

test("folders come first, each with what is in it when it is open", () => {
  const parts = canvas("c", "components", [frame("Tab.html", { folderId: "gone" }), frame("Input.html", { folderId: "b" }), frame("Button.html", { folderId: "a" })]);
  const show = (open: string[]) => inFolders([folder("b", "a"), folder("a")], frameThings(parts), (id) => open.includes(id)).map((r) => ("thing" in r ? `${r.depth} ${r.thing.name}` : `${r.depth} ${r.folder.name} ${r.count}`));
  expect(show([])).toEqual(["0 a 2", "0 Tab"]);
  expect(show(["a", "b"])).toEqual(["0 a 2", "1 b 1", "2 Input", "1 Button", "0 Tab"]);
});

test("pages keep the order they have on the canvas", () => {
  const design = canvas("d", "pages", [frame("pages/C.html", { y: 500 }), frame("pages/B.html", { x: 200 }), frame("pages/A.html", { x: 900 })]);
  expect(frameThings(design).map((t) => t.name)).toEqual(["B", "A", "C"]);
});

test("components are grouped by the one design they are in, also through other components", () => {
  const parts = canvas("c", "components", ["Button", "Icon", "Lane", "Row", "Old"].map((n) => frame(`${n}.html`)), {
    // Two that use each other don't go round forever.
    usedIn: { Button: ["one/pages/A.html", "two/pages/B.html"], Icon: ["components/Button.html"], Lane: ["components/Row.html", "one/pages/A.html"], Row: ["components/Lane.html"], Old: ["gone/pages/X.html"] },
  });
  const groups = byUse(parts, frameThings(parts), [canvas("two", "pages", []), canvas("one", "pages", [])]);
  expect(groups.map((g) => [g.name, g.things.map((t) => t.name)])).toEqual([["In several designs", ["Button", "Icon"]], ["one", ["Lane", "Row"]], ["Not used on a page", ["Old"]]]);
});

test("what changed today comes before this week and earlier", () => {
  const now = new Date(2026, 5, 20, 12).getTime();
  const at = (days: number) => new Date(now - days * 86_400_000).toISOString();
  const parts = canvas("c", "components", ["A", "B", "C", "D"].map((n) => frame(`${n}.html`)), { changed: { "A.html": at(3), "B.html": at(0), "C.html": at(300), "D.html": at(20) } });
  expect(byAge(frameThings(parts), now).map((g) => [g.id, g.things[0]!.name])).toEqual([["today", "B"], ["week", "A"], ["month", "D"], ["earlier", "C"]]);
});

test("things go in folders of their own part, and a folder not inside itself", () => {
  const folders = [folder("a"), folder("b", "a")];
  const [button] = frameThings(canvas("c", "components", [frame("Button.html", { folderId: "a" })]));
  expect(fits({ things: [button!] }, "c", "b", folders)).toBe(true);
  expect(fits({ things: [button!] }, "c", null, folders)).toBe(true);
  expect(fits({ things: [button!] }, "c", "a", folders)).toBe(false);
  expect(fits({ things: [button!] }, "other", "b", folders)).toBe(false);
  expect(fits({ things: [], folder: { ...folders[0]!, scope: "c" } }, "c", "b", folders)).toBe(false);
  expect(fits({ things: [], folder: { ...folders[1]!, scope: "c" } }, "c", null, folders)).toBe(true);
  // A design stays in its own project folder.
  const elsewhere = { ...folder("x"), root: "/other" };
  expect(fits({ things: [designThing(canvas("d", "pages", []))] }, DESIGNS, "x", [elsewhere])).toBe(false);
});

test("picking adds and removes one, or takes everything up to it", () => {
  const order = [designThing(canvas("d", "pages", [])), ...frameThings(canvas("c", "components", ["A", "B", "C"].map((n) => frame(`${n}.html`))))];
  const [d, a, b, c] = order.map((t) => t.key) as [string, string, string, string];
  const one = pick(new Set(), a, b, "one", order);
  expect([...one]).toEqual([a, b]);
  expect([...pick(one, b, a, "one", order)]).toEqual([b]);
  expect([...pick(new Set(), c, a, "range", order)]).toEqual([a, b, c]);
  // Only things of one part can be picked together.
  expect([...pick(one, b, d, "one", order)]).toEqual([d]);
});

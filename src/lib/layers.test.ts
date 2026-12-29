import { expect, test } from "bun:test";
import { layerRows, pathsAbove, type Layer } from "./layers";

const layer = (path: string, component: string | null = null): Layer => ({
  at: null,
  path,
  depth: path.split("/").length - 1,
  tag: path.split("/").pop()!.split(":")[0]!,
  classes: [],
  text: "",
  component,
  hidden: false,
});
const layers = [
  layer("figure:0"),
  layer("figure:0/div:0", "Address"),
  layer("figure:0/div:0/button:0", "IconButton"),
  layer("figure:0/div:0/button:0/svg:0", "Icon"),
  layer("figure:0/div:0/label:0"),
  layer("figure:1"),
];
const paths = (folds = {}, own: string | null = "Address") => layerRows(layers, folds, own).map((r) => r.path);

test("what is in another component starts closed", () => {
  expect(paths()).toEqual(["figure:0", "figure:0/div:0", "figure:0/div:0/button:0", "figure:0/div:0/label:0", "figure:1"]);
  expect(paths({}, null)).toEqual(["figure:0", "figure:0/div:0", "figure:1"]);
});

test("opening and closing by hand", () => {
  expect(paths({ "figure:0/div:0/button:0": true })).toHaveLength(6);
  // One inside keeps its own state, but doesn't show.
  expect(paths({ "figure:0": false, "figure:0/div:0/button:0": true })).toEqual(["figure:0", "figure:1"]);
  expect(layerRows(layers, {}, "Address").map((r) => [r.parent, r.open])).toEqual([[true, true], [true, true], [true, false], [false, false], [false, false]]);
});

test("what an element is in", () => {
  expect(pathsAbove("main:0/div:2/p:1")).toEqual(["main:0", "main:0/div:2"]);
  expect(pathsAbove("main:0")).toEqual([]);
});

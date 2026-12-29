import { expect, test } from "bun:test";
import type { FileEntry } from "@shared/protocol";
import { fileKey, foldersAbove, fromKey, marksByPath, movedPath, shownFolders, treeRows } from "./tree";

const entry = (name: string, folder = false, ignored = false): FileEntry => ({ name, folder, ignored });
const listing: Record<string, FileEntry[]> = {
  [fileKey("/a", "")]: [entry("dist", true, true), entry("src", true), entry("x.ts")],
  [fileKey("/a", "src")]: [entry("ui", true), entry("app.ts")],
  [fileKey("/a", "src/ui")]: [entry("b.ts")],
  [fileKey("/a", "dist")]: [entry("out.js")],
  [fileKey("/b", "")]: [entry("y.ts")],
};
const shown = (roots: string[], open: string[]) => treeRows(roots, open, (key) => listing[key]).map((r) => `${r.depth} ${r.path || r.name}${r.ignored ? " (ignored)" : ""}`);

test("one project folder shows what is in it, and only open folders show theirs", () => {
  expect(shown(["/a"], [])).toEqual(["0 dist (ignored)", "0 src", "0 x.ts"]);
  expect(shown(["/a"], [fileKey("/a", "src"), fileKey("/a", "dist")])).toEqual([
    "0 dist (ignored)",
    "1 dist/out.js (ignored)",
    "0 src",
    "1 src/ui",
    "1 src/app.ts",
    "0 x.ts",
  ]);
});

test("several project folders each have a row", () => {
  expect(shown(["/a", "/b"], [fileKey("/b", "")])).toEqual(["0 a", "0 b", "1 y.ts"]);
});

test("a folder left open inside a closed one isn't asked for", () => {
  const open = [fileKey("/a", "src/ui"), fileKey("/b", "")];
  expect(shownFolders(["/a"], open)).toEqual([{ root: "/a", path: "" }]);
  expect(shownFolders(["/a", "/b"], open)).toEqual([{ root: "/b", path: "" }]);
  expect(shownFolders(["/a"], [...open, fileKey("/a", "src")]).map((f) => f.path)).toEqual(["", "src/ui", "src"]);
});

test("follows a file into the folder it moved with", () => {
  expect(movedPath("src/ui/b.ts", "src/ui", "lib")).toBe("lib/b.ts");
  expect(movedPath("src/ui", "src/ui", "lib")).toBe("lib");
  expect(movedPath("src/uikit.ts", "src/ui", "lib")).toBeNull();
});

test("keys and marks", () => {
  expect(fromKey(fileKey("/a b", "src/x.ts"))).toEqual({ root: "/a b", path: "src/x.ts" });
  expect(foldersAbove("src/ui/b.ts")).toEqual(["src", "src/ui"]);
  const { files, folders } = marksByPath("/a", [{ path: "src/ui/b.ts", status: "modified" }]);
  expect(files.get(fileKey("/a", "src/ui/b.ts"))).toBe("modified");
  expect(folders.has(fileKey("/a", "src"))).toBe(true);
  expect(folders.has(fileKey("/a", "dist"))).toBe(false);
});

import { describe, expect, test } from "bun:test";
import type { Canvas, DesignFolder } from "@shared/protocol";
import { designRows, linesOver } from "./design-rows";

const frame = (name: string, folderId: string | null = null) => ({ id: `${name}.html`, name, file: `${name}.html`, folderId });
const canvas = (id: string, name: string, more: object) => ({ id, name, kind: "pages", projectId: "p", root: "/r", folderId: null, folders: [], frames: [], ...more }) as unknown as Canvas;
const canvases = [
  canvas("remote", "Remote", { folderId: "phone", frames: [frame("Scan"), frame("Compare", "in")], folders: [{ id: "in", name: "Pairing", parentId: null }] }),
  canvas("alive", "Alive", { frames: [frame("Asleep")] }),
  canvas("other", "Not here", { projectId: "q" }),
  canvas("shared", "Components", { kind: "components", frames: [frame("Switch", "deep"), frame("Button", "controls"), frame("Stage", "gone")], folders: [
    { id: "controls", name: "Controls", parentId: null }, { id: "deep", name: "Small", parentId: "controls" }, { id: "empty", name: "Empty", parentId: null },
  ] }),
];
const folders = [{ id: "phone", name: "Phone", parentId: null, projectId: "p", root: "/r" }] as DesignFolder[];
const drawn = (open: string[] = []) => designRows(canvases, folders, "p", (key, normally) => normally || open.includes(key)).map((r) => `${"  ".repeat(r.depth)}${r.name}`);

describe("the list of designs", () => {
  test("has designs in their folders, then the components, with those folded", () => {
    expect(drawn()).toEqual(["Designs", "All designs", "Phone", "  Remote", "Alive", "Components", "Styles", "All components", "Controls", "Stage"]);
  });
  test("opens what is over the page or component that is open", () => {
    const page = linesOver(canvases, folders, "remote", "Compare.html");
    expect(page).toEqual(["part:designs", "folder:phone", "remote", "remote/in"]);
    expect(drawn(page).slice(2, 7)).toEqual(["Phone", "  Remote", "    Pairing", "      Compare", "    Scan"]);
    const component = linesOver(canvases, folders, "shared", "Switch.html");
    expect(component).toEqual(["part:shared", "shared/deep", "shared/controls"]);
    expect(drawn(component).slice(-5)).toEqual(["Controls", "  Small", "    Switch", "  Button", "Stage"]);
    expect(linesOver(canvases, folders, "deleted", null)).toEqual([]);
  });
});

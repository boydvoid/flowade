import { describe, expect, test } from "bun:test";
import type { NoteFolder } from "@shared/protocol";
import { folderLabel, folderRows, folderTree, withInside } from "./folders";

const folder = (id: string, name: string, parentId: string | null = null, projectId = "p"): NoteFolder => ({
  id, name, parentId, projectId, spaceId: "personal", createdBy: "", updatedBy: "", createdAt: "", updatedAt: "",
});
const folders = [folder("s", "Specs"), folder("o", "Old", "s"), folder("x", "Older", "o"), folder("a", "Archive"), folder("q", "Q", null, "other")];

describe("note folders", () => {
  test("list a project's folders in order, each with what's inside it", () => {
    expect(folderRows(folders, "p").map((r) => `${r.depth}${r.folder.id}`)).toEqual(["0a", "0s", "1o", "2x"]);
  });
  test("leave out what a closed folder holds", () => {
    expect(folderRows(folders, "p", (id) => id !== "s").map((r) => r.folder.id)).toEqual(["a", "s"]);
  });
  test("know their insides and their path", () => {
    expect([...withInside(folders, "s")]).toEqual(["s", "o", "x"]);
    expect(folderLabel(folders, "x")).toBe("Specs / Old / Older");
    expect(folderLabel(folders, null)).toBeNull();
  });
  test("list what each open folder holds after its folders, and the rest apart", () => {
    const items = [{ n: 1, folderId: "s" }, { n: 2, folderId: "o" }, { n: 3, folderId: null }, { n: 4, folderId: "gone" }, { n: 5, folderId: "a" }];
    const { branches, loose } = folderTree(folders, "p", (id) => id !== "a", items);
    expect(branches.map((b) => `${b.depth}${"item" in b ? b.item.n : b.folder.id}`)).toEqual(["0a", "0s", "1o", "2x", "22", "11"]);
    expect(loose.map((i) => i.n)).toEqual([3, 4]);
  });
});

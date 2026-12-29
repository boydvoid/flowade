import { expect, test } from "bun:test";
import { commandFor } from "./system";

test("each platform reveals in its file manager and opens a terminal in the folder", () => {
  expect(commandFor("darwin", "/a/b.txt", "/a", "finder")).toEqual(["open", "-R", "/a/b.txt"]);
  expect(commandFor("darwin", "/a", "/a", "terminal")).toEqual(["open", "-a", "Terminal", "/a"]);
  expect(commandFor("linux", "/a/b.txt", "/a", "finder")).toEqual(["xdg-open", "/a"]);
  expect(commandFor("win32", "C:\\\\a", "C:\\\\a", "finder")[0]).toBe("explorer.exe");
});

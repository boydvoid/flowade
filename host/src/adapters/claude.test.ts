import { expect, test } from "bun:test";
import { writtenFile } from "./claude";

test("the file a tool is for is known once its whole path is written", () => {
  expect(writtenFile('{"file_path": "/app/design/pa')).toBeNull();
  expect(writtenFile('{"file_path": "/app/design/pages/A.html", "old_string": "<p')).toBe("/app/design/pages/A.html");
  expect(writtenFile('{"replace_all":false,"file_path":"/a \\"b\\".ts"')).toBe('/a "b".ts');
  expect(writtenFile('{"command": "ls')).toBeNull();
});

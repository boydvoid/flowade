import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { userContent } from "./adapters/claude";
import { Attachments, imageSize } from "./attachments";

// A 3×2 PNG.
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAMAAAACCAYAAACddGYaAAAAEklEQVR4nGP8z8DwnwEJMDIwMAAzAQMB5o0y5gAAAABJRU5ErkJggg==",
  "base64",
);

let dir: string;
let attachments: Attachments;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "flowade-attach-"));
  attachments = new Attachments(dir);
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

test("a pasted image is kept with its size, and only FlowADE's copies can be read back", () => {
  expect(imageSize(PNG)).toEqual({ width: 3, height: 2 });
  const kept = attachments.save(PNG.toString("base64"), "image/png");
  expect(kept).toMatchObject({ mime: "image/png", width: 3, height: 2 });
  expect(kept.path.startsWith(join(dir, "attachments"))).toBe(true);
  expect(attachments.read(kept.path).data).toBe(PNG.toString("base64"));
  expect(() => attachments.read(join(dir, "flowade.db"))).toThrow("Only FlowADE's attachments");
  expect(() => attachments.read(join(dir, "attachments", "..", "x.png"))).toThrow("Only FlowADE's attachments");
  expect(() => attachments.save("aGk=", "text/plain")).toThrow("Only PNG");
});

test("a dropped file is copied, and files that aren't images are refused", async () => {
  const source = join(dir, "shot.png");
  writeFileSync(source, PNG);
  const kept = await attachments.import(source);
  expect(kept.path).not.toBe(source);
  expect(kept).toMatchObject({ width: 3, height: 2 });
  writeFileSync(join(dir, "notes.txt"), "hi");
  await expect(attachments.import(join(dir, "notes.txt"))).rejects.toThrow("isn't an image");
});

test("Claude gets each image as a base64 block before the text", () => {
  const kept = attachments.save(PNG.toString("base64"), "image/png");
  expect(userContent("What's wrong here?", [kept])).toEqual([
    { type: "image", source: { type: "base64", media_type: "image/png", data: PNG.toString("base64") } },
    { type: "text", text: "What's wrong here?" },
  ]);
  expect(userContent("", [kept])).toHaveLength(1);
});

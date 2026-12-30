// Run by scripts/check-desktop.ts in Electron's own Node.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { attachedFile } from "./attached";

const root = mkdtempSync(join(tmpdir(), "flowade-attached-"));
const folder = join(root, "attachments");
mkdirSync(folder);
writeFileSync(join(folder, "a-1.mp4"), "0123456789");
writeFileSync(join(folder, "a.png"), "x");
writeFileSync(join(root, "secret.mp4"), "x");
after(() => rmSync(root, { recursive: true, force: true }));

const get = (name: string, range?: string) => attachedFile(folder, new Request(`attachment://localhost/${name}`, range ? { headers: { range } } : {}), "app://flowade");

test("a video is given whole or in parts, for the app's page only", async () => {
  const whole = await get("a-1.mp4");
  assert.equal(await whole.text(), "0123456789");
  assert.equal(whole.headers.get("access-control-allow-origin"), "app://flowade");
  const part = await get("a-1.mp4", "bytes=2-4");
  assert.deepEqual([part.status, await part.text(), part.headers.get("content-range")], [206, "234", "bytes 2-4/10"]);
  assert.equal(await (await get("a-1.mp4", "bytes=7-")).text(), "789");
  assert.equal(await (await get("a-1.mp4", "bytes=-2")).text(), "89");
  assert.equal((await get("a-1.mp4", "bytes=20-")).status, 416);
});

test("nothing else is given", async () => {
  for (const name of ["b.mp4", "a.png", "..%2Fsecret.mp4", "%2e%2e/secret.mp4"]) assert.equal((await get(name)).status, 404, name);
});

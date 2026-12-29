// Run by scripts/check-desktop.ts.
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { freePath, isAppKey, ownKey } from "./browser";

const press = (key: string, held: Partial<Record<"meta" | "control" | "alt" | "shift", boolean>> = {}, code = "") => ({
  key,
  code,
  meta: false,
  control: false,
  alt: false,
  shift: false,
  ...held,
});

test("FlowADE takes its own keys and leaves the page's", { skip: process.platform !== "darwin" }, () => {
  for (const key of ["t", "w", "l", "f", "k", "1"]) assert.ok(isAppKey(press(key, { meta: true })), key);
  assert.ok(isAppKey(press("Tab", { control: true })));
  for (const key of ["c", "v", "a", "z", "b", "s", "Enter"]) assert.ok(!isAppKey(press(key, { meta: true })), key);
  assert.ok(!isAppKey(press("t")));
  assert.ok(!isAppKey(press("k", { meta: true, shift: true })));
  assert.equal(ownKey(press("[", { meta: true })), "back");
  assert.equal(ownKey(press("{", { meta: true, shift: true }, "BracketLeft")), null);
  assert.equal(ownKey(press("r")), null);
});

test("a download never replaces a file", () => {
  const folder = mkdtempSync(join(tmpdir(), "flowade-"));
  assert.equal(freePath(folder, "a.pdf"), join(folder, "a.pdf"));
  writeFileSync(join(folder, "a.pdf"), "");
  writeFileSync(join(folder, "a (1).pdf"), "");
  assert.equal(freePath(folder, "a.pdf"), join(folder, "a (2).pdf"));
});

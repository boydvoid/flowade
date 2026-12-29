import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Files, scoreOf, versionOf } from "./files";

let dir: string;
let root: string;
let files: Files;
const git = (...args: string[]) => Bun.spawnSync(["git", "-c", "user.name=t", "-c", "user.email=t@t", ...args], { cwd: root });

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "flowade-files-"));
  root = join(dir, "repo");
  mkdirSync(join(root, "src"), { recursive: true });
  writeFileSync(join(root, "src/app.ts"), "export const a = 1;\n");
  writeFileSync(join(root, "README.md"), "# Hi\n");
  writeFileSync(join(root, ".gitignore"), "dist\n");
  writeFileSync(join(dir, "secret.txt"), "no");
  files = new Files(() => [root]);
});
afterEach(() => {
  files.watch({ roots: [] });
  rmSync(dir, { recursive: true, force: true });
});

describe("what can be reached", () => {
  test("nothing outside the project's folders", () => {
    const refused = (path: string, at = root) => expect(() => files.read({ root: at, path })).toThrow();
    refused("../secret.txt");
    refused(join(dir, "secret.txt"));
    refused("secret.txt", dir);
    symlinkSync(join(dir, "secret.txt"), join(root, "link.txt"));
    symlinkSync(dir, join(root, "out"));
    refused("link.txt");
    refused("out/secret.txt");
    expect(() => files.write({ root, path: "out/new.txt", text: "x", version: null })).toThrow("outside");
    expect(() => files.create({ root, path: "../x", folder: false })).toThrow();
    expect(() => files.move({ root, from: "README.md", to: "../README.md" })).toThrow();
    expect(() => files.move({ root, from: "README.md", to: "out/README.md" })).toThrow("outside");
    expect(() => files.locate({ root, path: "out/secret.txt" })).toThrow("outside");
    // The link itself is the project's own, so it can go.
    expect(files.locate({ root, path: "link.txt" }).file).toBe(join(root, "link.txt"));
  });

  test("not Git's own files, nor the project folder as a whole", () => {
    git("init", "-q");
    expect(() => files.write({ root, path: ".git/hooks/pre-commit", text: "x", version: null })).toThrow("Git");
    symlinkSync(join(root, ".git"), join(root, "g"));
    expect(() => files.read({ root, path: "g/config" })).toThrow("Git");
    expect(() => files.locate({ root, path: "." })).toThrow("own folder");
    expect(() => files.locate({ root, path: "src/.." })).toThrow("own folder");
  });
});

test("lists folders first, without Git's, and marks what Git ignores", async () => {
  git("init", "-q");
  mkdirSync(join(root, "dist"));
  writeFileSync(join(root, "a10.ts"), "");
  writeFileSync(join(root, "a9.ts"), "");
  const { entries } = await files.list({ root, path: "" });
  expect(entries.map((e) => e.name)).toEqual(["dist", "src", ".gitignore", "a9.ts", "a10.ts", "README.md"]);
  expect(entries.filter((e) => e.ignored).map((e) => e.name)).toEqual(["dist"]);
});

test("marks what changed since the commit, by path from the project folder", async () => {
  expect(await files.marks({ root })).toEqual({ marks: [] });
  git("init", "-q");
  git("add", ".");
  git("commit", "-qm", "one");
  writeFileSync(join(root, "src/app.ts"), "export const a = 2;\n");
  writeFileSync(join(root, "src/é new.ts"), "");
  const both = [{ path: "src/app.ts", status: "modified" }, { path: "src/é new.ts", status: "untracked" }];
  expect((await files.marks({ root })).marks).toEqual(both as never);
  const inner = new Files(() => [join(root, "src")]);
  expect((await inner.marks({ root: join(root, "src") })).marks.map((m) => m.path)).toEqual(["app.ts", "é new.ts"]);
  expect(await inner.committed({ root: join(root, "src"), path: "app.ts" })).toEqual({ text: "export const a = 1;\n" });
  expect(await files.committed({ root, path: "src/é new.ts" })).toEqual({ text: null });
});

describe("saving", () => {
  test("writes in place, and gives the version it saved", () => {
    const path = "src/app.ts";
    chmodSync(join(root, path), 0o755);
    const read = files.read({ root, path });
    if (read.kind !== "text") throw new Error("not text");
    const { saved } = files.write({ root, path, text: "two\r\n", version: read.version });
    expect(saved).toBe(versionOf("two\r\n"));
    expect(readFileSync(join(root, path), "utf8")).toBe("two\r\n");
    expect(statSync(join(root, path)).mode & 0o777).toBe(0o755);
    expect(files.read({ root, path })).toEqual({ kind: "text", text: "two\r\n", version: saved! });
  });

  test("leaves a file alone when the disk holds something else", () => {
    expect(files.write({ root, path: "README.md", text: "mine", version: versionOf("older") })).toEqual({ saved: null });
    expect(files.write({ root, path: "README.md", text: "mine", version: null })).toEqual({ saved: null });
    expect(files.write({ root, path: "gone.md", text: "mine", version: versionOf("x") })).toEqual({ saved: null });
    expect(readFileSync(join(root, "README.md"), "utf8")).toBe("# Hi\n");
    expect(existsSync(join(root, "gone.md"))).toBe(false);
    expect(files.write({ root, path: "gone.md", text: "mine", version: null }).saved).toBe(versionOf("mine"));
  });

  test("text keeps its byte order mark, and other files aren't opened as text", () => {
    writeFileSync(join(root, "bom.txt"), "\ufeffhi");
    expect(files.read({ root, path: "bom.txt" })).toMatchObject({ kind: "text", text: "\ufeffhi" });
    writeFileSync(join(root, "latin.txt"), Buffer.from([0x63, 0x61, 0x66, 0xe9]));
    expect(files.read({ root, path: "latin.txt" })).toEqual({ kind: "binary", bytes: 4 });
    writeFileSync(join(root, "a.png"), Buffer.from([1, 0, 2]));
    expect(files.read({ root, path: "a.png" })).toMatchObject({ kind: "image", type: "image/png" });
    expect(files.read({ root, path: "nope" })).toEqual({ kind: "gone" });
  });
});

test("makes and moves files without writing over any", () => {
  files.create({ root, path: "src/deep/new.ts", folder: false });
  files.create({ root, path: "lib", folder: true });
  expect(() => files.create({ root, path: "README.md", folder: false })).toThrow("already");
  files.move({ root, from: "src/deep/new.ts", to: "lib/new.ts" });
  expect(existsSync(join(root, "lib/new.ts"))).toBe(true);
  expect(() => files.move({ root, from: "lib/new.ts", to: "README.md" })).toThrow("already");
  expect(() => files.move({ root, from: "src", to: "src/deep/src" })).toThrow("inside itself");
  files.move({ root, from: "README.md", to: "readme.md" });
  expect(readdirSync(root)).toContain("readme.md");
});

test("finds files by a few letters, leaving out what Git ignores", async () => {
  git("init", "-q");
  mkdirSync(join(root, "dist"));
  writeFileSync(join(root, "dist/app.js"), "");
  writeFileSync(join(root, "src/my-app-list.tsx"), "");
  const find = async (text: string) => (await files.find({ roots: [root], text })).files.map((f) => f.path);
  expect(await find("app")).toEqual(["src/app.ts", "src/my-app-list.tsx"]);
  expect(await find("mal")).toEqual(["src/my-app-list.tsx"]);
  expect(await find("")).toEqual([]);
  expect(scoreOf("src/app.ts", "app.ts")!).toBeGreaterThan(scoreOf("app.ts/other", "app.ts")!);
});

test("says what changed in a watched folder", async () => {
  const seen: { root: string; paths: string[] | null; git: boolean }[] = [];
  files = new Files(() => [root], (change) => seen.push(change));
  files.watch({ roots: [root] });
  await Bun.sleep(300);
  seen.length = 0;
  writeFileSync(join(root, "src/app.ts"), "changed\n");
  for (let i = 0; i < 40 && !seen.some((c) => c.paths?.includes("src/app.ts")); i++) await Bun.sleep(50);
  expect(seen.some((c) => c.root === root && c.paths?.includes("src/app.ts"))).toBe(true);
  files.watch({ roots: [] });
  await Bun.sleep(300);
  const before = seen.length;
  writeFileSync(join(root, "src/app.ts"), "again\n");
  await Bun.sleep(400);
  expect(seen.length).toBe(before);
});

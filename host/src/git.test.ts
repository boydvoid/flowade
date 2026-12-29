import { afterEach, beforeEach, expect, test } from "bun:test";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { branches, clone, parseStatus, startRepo } from "./git";

let repo: string;
const run = (...args: string[]) => Bun.spawnSync(["git", "-C", repo, ...args], { env: { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@t", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@t" } });

beforeEach(() => {
  repo = mkdtempSync(join(tmpdir(), "flowade-git-"));
  run("init", "-q", "-b", "main");
  run("config", "user.name", "t");
  run("config", "user.email", "t@t");
  run("config", "commit.gpgsign", "false");
  writeFileSync(join(repo, "a.txt"), "one\ntwo\n");
  writeFileSync(join(repo, "gone.txt"), "bye\n");
  run("add", ".");
  run("commit", "-qm", "init");
});
afterEach(() => rmSync(repo, { recursive: true, force: true }));

test("status parsing covers renames, adds, deletes and untracked files", () => {
  const raw = ["R  new.ts", "old.ts", " M a.ts", "A  b.ts", " D c.ts", "?? d.ts", ""].join("\0");
  expect(parseStatus(raw)).toEqual([
    { path: "new.ts", status: "renamed" },
    { path: "a.ts", status: "modified" },
    { path: "b.ts", status: "added" },
    { path: "c.ts", status: "deleted" },
    { path: "d.ts", status: "untracked" },
  ]);
});

test("a repository is cloned into a folder with its name, and only when that is free", async () => {
  const into = mkdtempSync(join(tmpdir(), "flowade-clone-"));
  try {
    const path = await clone(`${repo}/`, into);
    expect(path).toBe(join(into, repo.split("/").pop()!));
    expect(existsSync(join(path, "a.txt"))).toBe(true);
    await expect(clone(repo, into)).rejects.toThrow(/already is something/);
    await expect(clone("--upload-pack=x", into)).rejects.toThrow(/isn't the address/);
    await expect(clone(join(into, "missing"), into)).rejects.toThrow();
  } finally {
    rmSync(into, { recursive: true, force: true });
  }
});

test("an empty project is a folder with a repository in it", async () => {
  const into = mkdtempSync(join(tmpdir(), "flowade-start-"));
  try {
    const path = await startRepo("Field notes", into);
    expect(path).toBe(join(into, "Field notes"));
    expect((await branches(path)).current).toBe("main");
    await expect(startRepo("Field notes", into)).rejects.toThrow(/already is something/);
    await expect(startRepo("../out", into)).rejects.toThrow(/name of a folder/);
  } finally {
    rmSync(into, { recursive: true, force: true });
  }
});

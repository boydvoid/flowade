// The git a thread needs before it starts: which branches exist, and a worktree. What it
// changed, and the way from there to main, is in ./changes and ./pulls.
import { existsSync, mkdirSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import type { ChangedFile } from "../../shared/protocol";
import { loginEnv } from "./env";
import { exec } from "./exec";

/** Nobody can answer a question here, so Git fails when it would ask for a password. */
export async function git(repo: string, args: string[], timeoutMs = 15_000, env: Record<string, string> = {}) {
  const result = await exec("git", ["-C", repo, ...args], { env: { ...(await loginEnv()), GIT_TERMINAL_PROMPT: "0", ...env }, timeoutMs });
  return { ...result, ok: result.code === 0 };
}

export async function branches(path: string) {
  const inside = await git(path, ["rev-parse", "--is-inside-work-tree"]);
  if (!inside.ok || inside.stdout.trim() !== "true") {
    return { isRepo: false, current: null, branches: [] as string[] };
  }
  const [current, list] = await Promise.all([
    git(path, ["branch", "--show-current"]),
    git(path, ["for-each-ref", "--sort=-committerdate", "--format=%(refname:short)", "refs/heads"]),
  ]);
  const name = current.stdout.trim() || null;
  const names = list.stdout.split("\n").map((line) => line.trim()).filter(Boolean);
  return { isRepo: true, current: name, branches: names };
}

/** Lowercase words joined by dashes, short enough for a branch name. */
export function slug(text: string, max = 32): string {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  let out = "";
  for (const word of words) {
    const next = out ? `${out}-${word}` : word;
    if (next.length > max) break;
    out = next;
  }
  return out || "thread";
}

/** A place for a new folder, once its name can be one and nothing is there yet. */
function placeFor(name: string, into: string): string {
  if (!name || name.startsWith(".") || /[/\\\0]/.test(name)) throw new Error("That can't be the name of a folder");
  const parent = resolve(into);
  if (!existsSync(parent)) throw new Error(`There is no folder at ${parent}`);
  const path = join(parent, name);
  if (existsSync(path)) throw new Error(`There already is something called ${name} in ${parent}`);
  return path;
}

/** Clones a repository into a folder with its name, and says where that is. */
export async function clone(address: string, into: string): Promise<string> {
  const url = address.trim();
  if (url.startsWith("-")) throw new Error("That isn't the address of a repository");
  const path = placeFor(url.replace(/\/+$/, "").replace(/\.git$/, "").split(/[/:]/).pop() ?? "", into);
  // Nobody can answer a question here, so Git fails when it would ask for a password.
  const env = { ...(await loginEnv()), GIT_TERMINAL_PROMPT: "0" };
  const result = await exec("git", ["clone", "--", url, path], { env, timeoutMs: 15 * 60_000 });
  if (result.code !== 0) throw new Error(result.timedOut ? "Cloning took too long and was stopped" : result.stderr.trim().split("\n").pop() || "The repository couldn't be cloned");
  return path;
}

/** Makes an empty folder with a Git repository in it, and says where that is. */
export async function startRepo(name: string, into: string): Promise<string> {
  const path = placeFor(name.trim(), into);
  mkdirSync(path);
  const made = await git(path, ["init", "-b", "main"]);
  if (!made.ok) throw new Error(made.stderr.trim() || "Git couldn't start a repository there");
  return path;
}

export type Worktree = { path: string; branch: string };

/**
 * Makes a worktree for a thread under the app's data folder.
 * `branch: null` makes a new branch from `base` (or HEAD); a name checks out that existing branch.
 */
export async function addWorktree(options: {
  repo: string;
  dataDir: string;
  title: string;
  threadId: string;
  existing: string | null;
  base: string | null;
}): Promise<Worktree> {
  const short = options.threadId.slice(-6);
  const root = join(options.dataDir, "worktrees", slug(basename(options.repo), 24));
  mkdirSync(root, { recursive: true });
  const path = join(root, `${slug(options.title, 24)}-${short}`);
  const branch = options.existing ?? `flowade/${slug(options.title)}-${short}`;
  const args = options.existing
    ? ["worktree", "add", path, options.existing]
    : ["worktree", "add", "-b", branch, path, ...(options.base ? [options.base] : [])];
  const result = await git(options.repo, args, 60_000);
  if (!result.ok) {
    const reason = result.stderr.trim().split("\n").pop() || "git worktree add failed";
    throw new Error(`Could not make a worktree: ${reason}`);
  }
  return { path, branch };
}

// ── What changed ──

type Status = ChangedFile["status"];

/** Reads `git status --porcelain=v1 -z` into paths and what happened to them. */
export function parseStatus(raw: string): { path: string; status: Status }[] {
  const parts = raw.split("\0");
  const out: { path: string; status: Status }[] = [];
  for (let i = 0; i < parts.length; i++) {
    const entry = parts[i]!;
    if (entry.length < 4) continue;
    const code = entry.slice(0, 2);
    const path = entry.slice(3);
    if (code === "??") out.push({ path, status: "untracked" });
    else if (code.includes("R")) {
      out.push({ path, status: "renamed" });
      i++; // the old path follows a rename
    } else if (code.includes("A")) out.push({ path, status: "added" });
    else if (code.includes("D")) out.push({ path, status: "deleted" });
    else out.push({ path, status: "modified" });
  }
  return out;
}

export async function defaultBranch(cwd: string): Promise<string | null> {
  const head = await git(cwd, ["symbolic-ref", "--short", "refs/remotes/origin/HEAD"]);
  if (head.ok) return head.stdout.trim().replace(/^origin\//, "") || null;
  for (const name of ["main", "master"]) {
    if ((await git(cwd, ["rev-parse", "--verify", "--quiet", `refs/heads/${name}`])).ok) return name;
  }
  return null;
}

export function lastLine(text: string) {
  return text.trim().split("\n").filter(Boolean).pop() ?? "unknown error";
}

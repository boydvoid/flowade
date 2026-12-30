// What changed in a folder, and the way from there to its branch: commits of all or some of it, putting a
// change back, and bringing the base in. Nothing here throws work away: a file is only written when it still
// says what the person saw, and the person's own staging area is left alone.
import { existsSync, readdirSync, readFileSync, rmSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve, sep } from "node:path";
import type { ChangedFile, Changes, Clash, Commit, CommitPick, More } from "../../shared/protocol";
import { linesOf, withChanges } from "../../shared/diff";
import { defaultBranch, git, lastLine } from "./git";

const MAX_FILES = 300;
/** A longer diff isn't shown, so a generated file doesn't stall the app. */
const MAX_PATCH = 400_000;
const MAX_COMMITS = 100;
/** What Git calls a repository with nothing in it. */
const EMPTY_TREE = "4b825dc642cb6eb9a060e54bf8d69288fbee4904";
const NETWORK = 120_000;
const DIFF = ["-c", "core.quotepath=false", "diff", "--no-color", "--no-ext-diff", "--no-textconv", "-M"];

const fail = (what: string, { stderr, stdout, timedOut }: { stderr: string; stdout: string; timedOut: boolean }) =>
  new Error(timedOut ? `${what}: it took too long` : `${what}: ${lastLine(stderr.trim() || stdout)}`);

export async function topOf(cwd: string): Promise<{ top: string; prefix: string } | null> {
  if (!existsSync(cwd)) return null;
  const found = await git(cwd, ["rev-parse", "--show-toplevel", "--show-prefix"]);
  if (!found.ok) return null;
  const [top, prefix] = found.stdout.split("\n");
  return top ? { top, prefix: prefix ?? "" } : null;
}

async function repo(cwd: string) {
  const at = await topOf(cwd);
  if (!at) throw new Error("This folder isn't kept in Git");
  return at.top;
}

/** A path in the repository, on disk. */
function place(top: string, path: string) {
  const file = resolve(top, path);
  const inside = relative(top, file);
  if (!inside || inside.startsWith("..") || inside.split(sep)[0] === ".git") throw new Error("That file isn't in the repository");
  return file;
}

/** Runs with a staging area of its own, which starts as the person's. Theirs never changes. */
async function apart<T>(work: (env: Record<string, string>) => Promise<T>): Promise<T> {
  const index = join(tmpdir(), `flowade-index-${crypto.randomUUID()}`);
  const env = { GIT_INDEX_FILE: index };
  try {
    return await work(env);
  } finally {
    rmSync(index, { force: true });
    rmSync(`${index}.lock`, { force: true });
  }
}

const STATUS: Record<string, ChangedFile["status"]> = { A: "added", D: "deleted", R: "renamed", C: "added" };

type Read = Omit<ChangedFile, "byThread" | "design">;
/** Reads `git diff --raw -z`, and the diff itself, which has its files in the same order. */
export function readDiff(raw: string, diff: string): Read[] {
  const parts = raw.split("\0");
  const patches = diff.split(/^(?=diff --git )/m).filter((part) => part.startsWith("diff --git "));
  const files: Read[] = [];
  for (let i = 0; i < parts.length; ) {
    const head = parts[i++]!;
    if (!head.startsWith(":")) continue;
    const letter = head.split(" ").at(-1)![0]!;
    const first = parts[i++]!;
    const path = letter === "R" || letter === "C" ? parts[i++]! : first;
    const patch = patches[files.length] ?? "";
    files.push({ path, from: letter === "R" ? first : null, status: STATUS[letter] ?? "modified", ...hunksOf(patch) });
  }
  return files;
}

/** What only a design folder has (./design/designs.ts), so a folder that is just called design stays code. */
const DESIGNED = /^(styles\.css$|components\/|[^/]+\/canvas\.json$)/;

function isDesigned(home: string) {
  try {
    return readdirSync(home).some((name) => name === "styles.css" || name === "components" || existsSync(join(home, name, "canvas.json")));
  } catch {
    return false;
  }
}

/** Says which files are of the design folder in `cwd`, and lists so many of each, so designs never push the code out. */
export async function parted<T extends Pick<ChangedFile, "path" | "from">>(cwd: string, files: T[]): Promise<{ files: (T & { design: string | null })[]; more: More }> {
  const at = await topOf(cwd);
  const home = `${at?.prefix ?? ""}design/`;
  const inside = (path: string) => (path.startsWith(home) ? path.slice(home.length) : null);
  // It can be gone here, or only be in someone else's branch.
  const designed = files.some((file) => [file.path, file.from ?? ""].some((path) => DESIGNED.test(inside(path) ?? ""))) || (at !== null && isDesigned(join(at.top, home)));
  const all = files.map((file) => ({ ...file, design: designed ? inside(file.path) : null }));
  const count = { code: 0, design: 0 };
  const listed = all.filter((file) => ++count[file.design === null ? "code" : "design"] <= MAX_FILES);
  return { files: listed, more: { code: Math.max(0, count.code - MAX_FILES), design: Math.max(0, count.design - MAX_FILES) } };
}

/** The hunks in one file's part of a diff, with how much they add and take away. */
export function hunksOf(patch: string): Pick<ChangedFile, "added" | "removed" | "patch" | "binary" | "tooLong"> {
  const start = patch.search(/^@@ /m);
  const body = start < 0 ? "" : patch.slice(start).replace(/\n$/, "");
  let [added, removed] = [0, 0];
  for (const line of body.split("\n")) {
    if (line[0] === "+") added++;
    else if (line[0] === "-") removed++;
  }
  const tooLong = body.length > MAX_PATCH;
  return { added, removed, patch: tooLong ? "" : body, binary: start < 0 && /^(Binary files|GIT binary patch)/m.test(patch), tooLong };
}

async function diffWith(top: string, args: string[], env: Record<string, string> = {}) {
  const [raw, patch] = await Promise.all([git(top, [...DIFF, "--raw", "-z", ...args], 60_000, env), git(top, [...DIFF, "--src-prefix=a/", "--dst-prefix=b/", "-p", ...args], 60_000, env)]);
  if (!raw.ok || !patch.ok) throw fail("Git couldn't compare the files", raw.ok ? patch : raw);
  return readDiff(raw.stdout, patch.stdout);
}

/** Everything that isn't committed, also files Git doesn't know yet. */
async function working(top: string) {
  const [head, index] = await Promise.all([git(top, ["rev-parse", "--verify", "--quiet", "HEAD"]), git(top, ["rev-parse", "--git-path", "index"])]);
  const known = resolve(top, index.stdout.trim());
  return apart(async (env) => {
    if (existsSync(known)) writeFileSync(env.GIT_INDEX_FILE!, readFileSync(known));
    const untracked = await git(top, ["ls-files", "--others", "--exclude-standard", "-z"], 30_000);
    const fresh = new Set(untracked.stdout.split("\0").filter(Boolean));
    // Only their names, so the diff shows them and sees what was renamed.
    if (fresh.size) await git(top, ["add", "--intent-to-add", "--", "."], 30_000, env);
    const found = await diffWith(top, [head.ok ? "HEAD" : EMPTY_TREE], env);
    return found.map((file) => (file.status === "added" && fresh.has(file.path) ? { ...file, status: "untracked" as const } : file));
  });
}

const EMPTY: Changes = { isRepo: false, gone: false, top: "", branch: null, baseBranch: null, hasRemote: false, files: [], more: { code: 0, design: 0 }, commits: [], unpushed: 0, behind: 0, behindBase: 0, clashes: null };

/** The newest that is known of the base: the remote's, or the one here. */
export async function baseRef(top: string, base: string | null) {
  if (!base) return null;
  for (const ref of [`refs/remotes/origin/${base}`, `refs/heads/${base}`]) if ((await git(top, ["rev-parse", "--verify", "--quiet", ref])).ok) return ref;
  return null;
}

const count = async (top: string, range: string) => {
  const run = await git(top, ["rev-list", "--count", range]);
  return run.ok ? Number(run.stdout.trim()) || 0 : null;
};

async function commitsIn(top: string, range: string): Promise<Commit[]> {
  const log = await git(top, ["log", `--max-count=${MAX_COMMITS}`, "--no-merges", "--format=%H%x1f%h%x1f%s%x1f%an%x1f%aI%x1e", range]);
  if (!log.ok) return [];
  return log.stdout.split("\x1e").flatMap((line) => {
    const [sha, short, title, by, at] = line.trim().split("\x1f");
    return sha && at ? [{ sha, short: short!, title: title!, by: by!, at }] : [];
  });
}

/** `touched` are paths from `cwd` that a thread changed. */
export async function changes(cwd: string, touched: Set<string> = new Set()): Promise<Changes> {
  const found = await topOf(cwd);
  if (!found) return { ...EMPTY, gone: !existsSync(cwd) };
  const { top, prefix } = found;
  const [branchRun, remotes, baseBranch, merging] = await Promise.all([git(top, ["branch", "--show-current"]), git(top, ["remote"]), defaultBranch(top), isUpdating(top)]);
  const branch = branchRun.stdout.trim() || null;
  const hasRemote = remotes.stdout.split("\n").includes("origin");
  const base = await baseRef(top, baseBranch);
  const onBase = branch !== null && branch === baseBranch;
  const [work, commits, ahead, behind, behindBase] = await Promise.all([
    working(top).then((files) => parted(cwd, files)),
    onBase ? commitsIn(top, "@{upstream}..HEAD") : base ? commitsIn(top, `${base}..HEAD`) : [],
    hasRemote && branch ? count(top, "@{upstream}..HEAD") : 0,
    hasRemote && branch ? count(top, "HEAD..@{upstream}") : 0,
    !onBase && base ? count(top, `HEAD..${base}`) : 0,
  ]);
  const mine = new Set([...touched].map((path) => (path.startsWith("/") ? relative(top, path) : join(prefix, path))));
  return {
    isRepo: true,
    gone: false,
    top,
    branch,
    baseBranch,
    hasRemote,
    files: work.files.map((file) => ({ ...file, byThread: mine.has(file.path) || (file.from !== null && mine.has(file.from)) })),
    more: work.more,
    commits,
    // Without an upstream it has never been pushed.
    unpushed: ahead ?? -1,
    behind: behind ?? 0,
    behindBase: behindBase ?? 0,
    clashes: merging ? await clashesIn(top) : null,
  };
}

/** What one commit changed, or with "branch" everything since it left the base. */
export async function diffOf(cwd: string, of: string) {
  const top = await repo(cwd);
  let range: string[];
  if (of === "branch") {
    const base = await baseRef(top, await defaultBranch(top));
    if (!base) throw new Error("There is no main branch to compare with");
    range = [`${base}...HEAD`];
  } else {
    if (!/^[0-9a-f]{7,64}$/.test(of)) throw new Error("That isn't a commit");
    const parent = await git(top, ["rev-parse", "--verify", "--quiet", `${of}^`]);
    range = [parent.ok ? `${of}^` : EMPTY_TREE, of];
  }
  const { files, more } = await parted(cwd, await diffWith(top, range));
  return { files: files.map((file) => ({ ...file, byThread: false })), more };
}

/** Some of a file's lines as they are now. */
export async function linesFrom(cwd: string, path: string, from: number, to: number) {
  const all = linesOf(textOf(place(await repo(cwd), path)));
  return { lines: all.slice(from - 1, to).map((line) => line.replace(/\n$/, "")), last: to >= all.length };
}

/** A file's text. It has to be text all the way, or writing it again would spoil it. */
function textOf(file: string): string {
  if (!existsSync(file)) return "";
  if (!statSync(file).isFile()) throw new Error("That isn't a file");
  return decode(readFileSync(file));
}
const decode = (body: Uint8Array) => {
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(body);
  } catch {
    throw new Error("This file isn't plain text, so only all of it can be changed");
  }
};

/** A file as it was in the last commit. */
async function committed(top: string, path: string) {
  const run = Bun.spawnSync(["git", "-C", top, "cat-file", "blob", `HEAD:${path}`], { stderr: "ignore" });
  return run.success ? decode(run.stdout) : "";
}

/** The file's diff now. It has to be the one the person saw. */
async function sameAs(top: string, path: string, patch: string) {
  const file = (await working(top)).find((one) => one.path === path);
  if (!file || file.patch !== patch) throw new Error(`${path} changed in the meantime. Look at it again first.`);
  return file;
}

// ── Commit ──

export async function commit(cwd: string, message: string, picks: CommitPick[]) {
  const top = await repo(cwd);
  if (await isUpdating(top)) throw new Error("Finish updating the branch first");
  for (const { path } of picks) place(top, path);
  const head = await git(top, ["rev-parse", "--verify", "--quiet", "HEAD"]);
  const paths = [...new Set(picks.flatMap(({ path, from }) => (from ? [path, from] : [path])))];
  await apart(async (env) => {
    const start = await git(top, ["read-tree", head.ok ? "HEAD" : "--empty"], 30_000, env);
    if (!start.ok) throw fail("Git couldn't start a commit", start);
    const whole: string[] = [];
    for (const pick of picks) {
      if (!pick.keep || pick.patch === undefined) {
        whole.push(pick.path, ...(pick.from ? [pick.from] : []));
        continue;
      }
      const file = await sameAs(top, pick.path, pick.patch);
      const keep = new Set(pick.keep);
      const text = withChanges(await committed(top, file.from ?? file.path), pick.patch, (index) => keep.has(index));
      const held = join(tmpdir(), `flowade-blob-${crypto.randomUUID()}`);
      try {
        writeFileSync(held, text);
        const blob = await git(top, ["hash-object", "-w", "--no-filters", held]);
        if (!blob.ok) throw fail("Git couldn't keep a part of the file", blob);
        const mode = (await git(top, ["ls-files", "--stage", "--", file.from ?? file.path], 15_000, env)).stdout.slice(0, 6) || (statSync(place(top, file.path)).mode & 0o111 ? "100755" : "100644");
        const put = await git(top, ["update-index", "--add", "--cacheinfo", `${mode},${blob.stdout.trim()},${file.path}`], 15_000, env);
        if (!put.ok) throw fail("Git couldn't take a part of the file", put);
        if (file.from) await git(top, ["update-index", "--force-remove", "--", file.from], 15_000, env);
      } finally {
        rmSync(held, { force: true });
      }
    }
    // A path that is gone here, and was never committed, has nothing to add.
    const there = [];
    for (const path of new Set(whole)) if (existsSync(place(top, path)) || (await git(top, ["cat-file", "-e", `HEAD:${path}`])).ok) there.push(path);
    if (there.length) {
      const add = await git(top, ["--literal-pathspecs", "add", "--all", "--", ...there], 60_000, env);
      if (!add.ok) throw fail("Git couldn't take the files", add);
    }
    const made = await git(top, ["commit", "--no-edit", "-m", message], 300_000, env);
    if (!made.ok) throw new Error(`The commit wasn't made: ${hookSays(made.stderr || made.stdout)}`);
  });
  // The person's staging area only learns about what went in.
  await git(top, ["--literal-pathspecs", "reset", "--quiet", "HEAD", "--", ...paths], 30_000);
  const [sha, branch] = await Promise.all([git(top, ["rev-parse", "--short", "HEAD"]), git(top, ["branch", "--show-current"])]);
  return { sha: sha.stdout.trim(), branch: branch.stdout.trim() || null };
}

/** A hook can say a lot. Its last lines are what went wrong. */
const hookSays = (text: string) => text.trim().split("\n").filter(Boolean).slice(-4).join("\n") || "Git didn't say why";

// ── Typing in the diff ──

export async function editLine(cwd: string, path: string, line: number, was: string, text: string) {
  const file = place(await repo(cwd), path);
  const lines = linesOf(textOf(file));
  const end = lines[line - 1]?.match(/\r?\n$/)?.[0] ?? "";
  if (lines[line - 1] === undefined || lines[line - 1]!.slice(0, lines[line - 1]!.length - end.length) !== was.replace(/\r$/, "")) throw new Error(`${path} changed in the meantime, so that line was left as it is`);
  lines[line - 1] = text.replace(/\r/g, "").split("\n").join(end || "\n") + end;
  writeFileSync(file, lines.join(""));
}

/** Puts one change back as it was in the last commit, or with -1 the whole file. */
export async function putBack(cwd: string, path: string, patch: string, change: number) {
  const top = await repo(cwd);
  const file = place(top, path);
  const { from } = await sameAs(top, path, patch);
  const now = textOf(file);
  const old = await committed(top, from ?? path);
  if (withChanges(old, patch, () => true) !== now) throw new Error("This file is kept with other line ends than it has here, so it can't be put back in parts");
  const text = withChanges(old, patch, (index) => change >= 0 && index !== change);
  writeFileSync(file, text);
  return { undo: { path, was: text, text: now } };
}

/** Brings back what putBack took away. */
export async function restore(cwd: string, path: string, was: string, text: string) {
  const file = place(await repo(cwd), path);
  if (textOf(file) !== was) throw new Error(`${path} changed in the meantime, so it was left as it is`);
  writeFileSync(file, text);
}

// ── The branch ──

export async function startKeeping(cwd: string) {
  if (await topOf(cwd)) return;
  const made = await git(cwd, ["init", "-b", "main"]);
  if (!made.ok) throw fail("Git couldn't start here", made);
}

export async function newBranch(cwd: string, name: string) {
  const top = await repo(cwd);
  if (name.startsWith("-") || !(await git(top, ["check-ref-format", "--branch", name])).ok) throw new Error("A branch can't be called that");
  const made = await git(top, ["switch", "-c", name]);
  if (!made.ok) throw fail("The branch wasn't made", made);
}

/** Git ends with general advice when it can't reach a remote. What went wrong is in its first line. */
const unreached = ({ stderr, timedOut }: { stderr: string; timedOut: boolean }) =>
  new Error(`The remote couldn't be reached: ${timedOut ? "it took too long" : (stderr.split("\n").find((line) => line.trim() && !/^warning:/i.test(line)) ?? "Git didn't say why").replace(/^(fatal|error): /, "").trim()}`);

const fetched = new Map<string, number>();
/** Asks the remote what is new, at most once a minute unless it has to be now. */
export async function fetchNew(cwd: string, now = false) {
  const at = await topOf(cwd);
  if (!at || (!now && Date.now() - (fetched.get(at.top) ?? 0) < 60_000)) return;
  fetched.set(at.top, Date.now());
  const run = await git(at.top, ["fetch", "--quiet", "origin"], NETWORK);
  if (now && !run.ok) throw unreached(run);
}

/** As the person asks for it: every remote, as a branch can follow another than origin. */
export async function fetchAll(cwd: string) {
  const run = await git(await repo(cwd), ["fetch", "--all", "--quiet"], NETWORK);
  if (!run.ok) throw unreached(run);
}

export async function push(cwd: string) {
  const top = await repo(cwd);
  const branch = (await git(top, ["branch", "--show-current"])).stdout.trim();
  if (!branch) throw new Error("This folder isn't on a branch");
  const run = await git(top, ["push", "--set-upstream", "origin", `refs/heads/${branch}:refs/heads/${branch}`], NETWORK);
  if (run.ok) return;
  if (/\[rejected\]|fetch first|non-fast-forward/.test(run.stderr)) {
    await fetchNew(top, true).catch(() => {});
    throw new Error(`Someone else pushed to ${branch}. Get their commits before you push yours.`);
  }
  throw fail("Your commits weren't pushed", run);
}

/** Gets others' commits on this branch, and puts them together with yours. `got` is null when the branch isn't on the remote. */
export async function getTheirs(cwd: string): Promise<{ branch: string; got: number | null; clashes: number }> {
  const top = await repo(cwd);
  const branch = (await git(top, ["branch", "--show-current"])).stdout.trim();
  if (!branch) throw new Error("This folder isn't on a branch");
  if (await isUpdating(top)) return { branch, got: 0, clashes: (await clashesIn(top)).length };
  // From the remote the branch follows, which can be another than origin.
  const run = await git(top, ["fetch", "--quiet"], NETWORK);
  if (!run.ok) throw unreached(run);
  const follows = (await git(top, ["rev-parse", "--symbolic-full-name", "@{upstream}"])).stdout.trim();
  // A branch pushed from a terminal may follow nothing, and still be there.
  const ref = follows || `refs/remotes/origin/${branch}`;
  if (!(await git(top, ["rev-parse", "--verify", "--quiet", ref])).ok) return { branch, got: null, clashes: 0 };
  const [got, mine] = await Promise.all([count(top, `HEAD..${ref}`), count(top, `${ref}..HEAD`)]);
  if (!got) return { branch, got: 0, clashes: 0 };
  if (mine) return { branch, got, clashes: await merge(top, ref) };
  // Nothing to put together, so what isn't committed can stay. Git refuses when it is in the same files.
  const moved = await git(top, ["merge", "--ff-only", "--quiet", ref], 120_000);
  if (moved.ok) return { branch, got, clashes: 0 };
  if (/would be overwritten/.test(moved.stderr)) throw new Error("The new commits change files you changed too. Commit or put back yours first.");
  throw fail("The new commits weren't put in", moved);
}

export async function update(cwd: string) {
  const top = await repo(cwd);
  if (await isUpdating(top)) return clashesIn(top).then((all) => all.length);
  const base = await defaultBranch(top);
  if ((await git(top, ["remote"])).stdout.split("\n").includes("origin")) await fetchNew(top, true);
  const ref = await baseRef(top, base);
  if (!ref) throw new Error("There is no main branch to update from");
  return merge(top, ref);
}

/** How many files have to be put together before it is done. */
async function merge(top: string, ref: string): Promise<number> {
  // What isn't committed could get mixed up with it, and then there is no going back.
  const left = await git(top, ["status", "--porcelain", "--untracked-files=no"]);
  if (left.stdout.trim()) throw new Error("Commit or put back what you changed first, so this can't mix it up");
  const branch = (await git(top, ["branch", "--show-current"])).stdout.trim();
  const from = ref.replace(/^refs\/(remotes\/origin|heads)\//, "");
  const run = await git(top, ["merge", "-m", from === branch ? `Merge what others pushed to ${branch}` : `Merge ${from}${branch && ` into ${branch}`}`, ref], 120_000);
  if (run.ok) return 0;
  if (await isUpdating(top)) return (await clashesIn(top)).length;
  throw fail("The branch wasn't updated", run);
}

async function isUpdating(top: string) {
  return (await git(top, ["rev-parse", "--verify", "--quiet", "MERGE_HEAD"])).ok;
}

const MARKED = /^<{7}[^\n]*\n([\s\S]*?)(?:^\|{7}[^\n]*\n[\s\S]*?)?^={7}\r?\n([\s\S]*?)^>{7}[^\n]*(?:\n|$)/gm;

async function clashesIn(top: string): Promise<Clash[]> {
  const run = await git(top, ["ls-files", "--unmerged", "-z"]);
  const stages = new Map<string, Set<string>>();
  for (const entry of run.stdout.split("\0").filter(Boolean)) {
    const [head, path] = entry.split("\t");
    stages.set(path!, (stages.get(path!) ?? new Set()).add(head!.split(" ")[2]!));
  }
  return [...stages].map(([path, has]) => {
    const gone = !has.has("2") ? "yours" : !has.has("3") ? "main" : null;
    if (gone) return { path, gone, places: [] };
    let text = "";
    try {
      text = textOf(place(top, path));
    } catch {
      // An image or the like: one side or the other.
      return { path, gone: null, places: [] };
    }
    const places = [...text.matchAll(MARKED)].map((match) => {
      const before = linesOf(text.slice(0, match.index));
      return {
        line: before.length + 1,
        before: before.slice(-2).join(""),
        yours: match[1]!,
        main: match[2]!,
        after: linesOf(text.slice(match.index + match[0].length)).slice(0, 2).join(""),
      };
    });
    return { path, gone: null, places };
  });
}

export async function stopUpdate(cwd: string) {
  const run = await git(await repo(cwd), ["merge", "--abort"]);
  if (!run.ok) throw fail("The branch couldn't go back", run);
}

/** `places` are the marked places as the person saw them, and `texts` what each will say. */
export async function finishUpdate(cwd: string, files: { path: string; texts: string[]; places: string[]; keep: boolean | null }[]) {
  const top = await repo(cwd);
  if (!(await isUpdating(top))) throw new Error("The branch isn't being updated any more");
  for (const clash of await clashesIn(top)) {
    const file = files.find((one) => one.path === clash.path);
    if (!file) throw new Error(`${clash.path} still has to be put together`);
    const disk = place(top, clash.path);
    if (clash.gone) {
      if (file.keep === null) throw new Error(`Say whether to keep ${clash.path}`);
      if (!file.keep && existsSync(disk)) unlinkSync(disk);
      const run = await git(top, ["--literal-pathspecs", ...(file.keep ? ["add"] : ["rm", "--quiet", "--cached", "--ignore-unmatch"]), "--", clash.path]);
      if (!run.ok) throw fail(`${clash.path} couldn't be put together`, run);
      continue;
    }
    if (clash.places.length) {
      if (clash.places.length !== file.texts.length || clash.places.some((one, i) => one.yours + one.main !== file.places[i])) throw new Error(`${clash.path} changed in the meantime. Look at it again first.`);
      let i = 0;
      writeFileSync(disk, textOf(disk).replace(MARKED, () => {
        const text = file.texts[i++]!;
        return text && !text.endsWith("\n") ? `${text}\n` : text;
      }));
    }
    const add = await git(top, ["--literal-pathspecs", "add", "--", clash.path]);
    if (!add.ok) throw fail(`${clash.path} couldn't be put together`, add);
  }
  const made = await git(top, ["commit", "--no-edit"], 300_000);
  if (!made.ok) throw new Error(`Updating wasn't finished: ${hookSays(made.stderr || made.stdout)}`);
}

/** Whether the branch has a place on the remote, so what is added to it goes there too. */
export const isPushed = async (cwd: string) => (await git(cwd, ["rev-parse", "--verify", "--quiet", "@{upstream}"])).ok;

/**
 * After a merge: removes the branch and its worktree. `sha` is the commit that was merged, and a branch
 * with anything after it stays.
 */
export async function tidy(cwd: string, sha: string, what: { branch: boolean; worktree: boolean }) {
  const top = await repo(cwd);
  const [head, branchRun, common, base] = await Promise.all([
    git(top, ["rev-parse", "HEAD"]),
    git(top, ["branch", "--show-current"]),
    git(top, ["rev-parse", "--path-format=absolute", "--git-common-dir"]),
    defaultBranch(top),
  ]);
  const branch = branchRun.stdout.trim();
  if (head.stdout.trim() !== sha) throw new Error("There are commits here that weren't merged, so nothing was removed");
  if ((await git(top, ["status", "--porcelain"])).stdout.trim()) throw new Error("There is work here that isn't committed, so nothing was removed");
  // Never the base, whatever is checked out.
  if (!branch || branch === base) throw new Error("This folder isn't on the branch that was merged");
  const main = common.stdout.trim().replace(/\/\.git$/, "");
  let from = top;
  if (main !== top) {
    if (!what.worktree) return;
    const gone = await git(main, ["worktree", "remove", top], 60_000);
    if (!gone.ok) throw fail("The worktree wasn't removed", gone);
    from = main;
  } else if (what.branch) {
    if (!base) return;
    const back = await git(top, ["switch", base]);
    if (!back.ok) throw fail(`Git couldn't go back to ${base}`, back);
    await git(top, ["pull", "--ff-only", "--quiet"], NETWORK);
  }
  if (!what.branch) return;
  const deleted = await git(from, ["branch", "-D", branch]);
  if (!deleted.ok) throw fail("The branch wasn't deleted", deleted);
  // GitHub may have deleted its own already.
  const theirs = await git(from, ["ls-remote", "--heads", "origin", `refs/heads/${branch}`], NETWORK);
  if (theirs.ok && theirs.stdout.startsWith(sha)) await git(from, ["push", "origin", "--delete", branch], NETWORK);
}

import { afterEach, beforeEach, expect, test } from "bun:test";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { blocksOf, withChanges } from "../../shared/diff";
import { changes, commit, diffOf, editLine, fetchAll, finishUpdate, getTheirs, linesFrom, newBranch, push, putBack, restore, startKeeping, stopUpdate, tidy, update } from "./changes";
import { actOn, command, filesIn, getPull, listedOf, openPull, pullDiff, pullOf, review, type RawPull } from "./pulls";

let dir: string;
let repo: string;
const inside = (folder: string, ...args: string[]) => {
  const run = Bun.spawnSync(["git", "-C", folder, ...args]);
  if (!run.success) throw new Error(`git ${args.join(" ")}: ${run.stderr}`);
  return run.stdout.toString().trim();
};
const run = (...args: string[]) => inside(repo, ...args);
const write = (path: string, text: string) => writeFileSync(join(repo, path), text);
const read = (path: string) => readFileSync(join(repo, path), "utf8");
const configure = (folder: string) => {
  inside(folder, "config", "user.name", "Test");
  inside(folder, "config", "user.email", "test@example.com");
  inside(folder, "config", "commit.gpgsign", "false");
  inside(folder, "config", "core.hooksPath", join(folder, ".git/hooks"));
};
const TEN = "1\n2\n3\n4\n5\n6\n7\n8\n9\n10\n11\n12\n13\n14\n15\n16\n17\n18\n19\n20\n";

beforeEach(() => {
  dir = realpathSync(mkdtempSync(join(tmpdir(), "flowade-changes-")));
  repo = join(dir, "repo");
  mkdirSync(repo);
  run("init", "-q", "-b", "main");
  configure(repo);
  write("a.txt", TEN);
  write("gone.txt", "bye\n");
  write("old name.txt", "a long enough text\nto be known again\nafter a rename\n");
  run("add", ".");
  run("commit", "-qm", "init");
});
afterEach(() => {
  command.gh = null;
  rmSync(dir, { recursive: true, force: true });
});

/** A remote for the repository, and someone else's clone of it. */
function remote() {
  const origin = join(dir, "origin.git");
  inside(dir, "init", "-q", "--bare", "-b", "main", origin);
  run("remote", "add", "origin", origin);
  run("push", "-q", "-u", "origin", "main");
  const maya = join(dir, "maya");
  inside(dir, "clone", "-q", origin, maya);
  configure(maya);
  return { origin, maya };
}

test("every kind of change is listed once, and the person's staging area stays as it is", async () => {
  write("a.txt", TEN.replace("2\n", "two\n"));
  write("ünï code.txt", "hello");
  unlinkSync(join(repo, "gone.txt"));
  renameSync(join(repo, "old name.txt"), join(repo, "new name.txt"));
  run("add", "a.txt");
  const before = run("status", "--porcelain=v1");
  const found = await changes(repo, new Set(["a.txt"]));
  expect(found).toMatchObject({ isRepo: true, top: repo, branch: "main", baseBranch: "main", hasRemote: false, commits: [], clashes: null, more: { code: 0, design: 0 } });
  const by = Object.fromEntries(found.files.map((f) => [f.path, f]));
  expect(Object.keys(by).sort()).toEqual(["a.txt", "gone.txt", "new name.txt", "ünï code.txt"]);
  expect(by["a.txt"]).toMatchObject({ status: "modified", added: 1, removed: 1, byThread: true });
  expect(by["ünï code.txt"]).toMatchObject({ status: "untracked", added: 1, removed: 0, byThread: false });
  expect(by["gone.txt"]).toMatchObject({ status: "deleted", removed: 1 });
  expect(by["new name.txt"]).toMatchObject({ status: "renamed", from: "old name.txt", added: 0, removed: 0 });
  expect(run("status", "--porcelain=v1")).toBe(before);
});

test("a project in a part of a repository, one with no commits, and a folder without Git", async () => {
  mkdirSync(join(repo, "app"));
  write("app/x.txt", "x\n");
  const part = await changes(join(repo, "app"), new Set(["x.txt"]));
  expect(part.files).toMatchObject([{ path: "app/x.txt", byThread: true }]);
  const fresh = join(dir, "fresh");
  mkdirSync(fresh);
  expect(await changes(fresh)).toMatchObject({ isRepo: false, gone: false });
  expect(await changes(join(dir, "never"))).toMatchObject({ isRepo: false, gone: true });
  await startKeeping(fresh);
  configure(fresh);
  writeFileSync(join(fresh, "x.txt"), "x\n");
  expect((await changes(fresh)).files).toMatchObject([{ path: "x.txt", status: "untracked" }]);
  await commit(fresh, "First", [{ path: "x.txt", from: null }]);
  expect((await changes(fresh)).files).toEqual([]);
});

test("a commit takes only what was chosen: files, renames and some of a file's changes", async () => {
  const now = TEN.replace("2\n", "two\n").replace("18\n", "eighteen\nand a half\n");
  write("a.txt", now);
  write("other.txt", "not mine\n");
  write("staged.txt", "staged by hand\n");
  run("add", "staged.txt");
  renameSync(join(repo, "old name.txt"), join(repo, "new name.txt"));
  const file = (await changes(repo)).files.find((f) => f.path === "a.txt")!;
  const made = await commit(repo, "Some of it\n\nAnd why.", [
    { path: "a.txt", from: null, patch: file.patch, keep: [1] },
    { path: "new name.txt", from: "old name.txt" },
  ]);
  expect(made).toMatchObject({ branch: "main", sha: expect.stringMatching(/^[0-9a-f]{7,}$/) });
  expect(run("show", "HEAD:a.txt")).toBe(TEN.replace("18\n", "eighteen\nand a half\n").trim());
  expect(run("log", "-1", "--format=%B")).toBe("Some of it\n\nAnd why.");
  expect(read("a.txt")).toBe(now);
  const left = (await changes(repo)).files;
  expect(left.map((f) => f.path)).toEqual(["a.txt", "other.txt", "staged.txt"]);
  expect(left[0]).toMatchObject({ added: 1, removed: 1 });
  expect(run("diff", "--cached", "--name-only")).toBe("staged.txt");
});

test("part of a file that is new, or can be run, keeps what it is", async () => {
  write("run.sh", "one\ntwo\n");
  chmodSync(join(repo, "run.sh"), 0o755);
  const file = (await changes(repo)).files[0]!;
  await commit(repo, "Add it", [{ path: "run.sh", from: null, patch: file.patch, keep: [0] }]);
  expect(run("ls-files", "--stage", "run.sh")).toStartWith("100755");
});

test("a part isn't committed or put back when the file is no longer what the person saw", async () => {
  write("a.txt", TEN.replace("2\n", "two\n"));
  const { patch } = (await changes(repo)).files[0]!;
  write("a.txt", TEN.replace("2\n", "zwei\n"));
  await expect(commit(repo, "x", [{ path: "a.txt", from: null, patch, keep: [0] }])).rejects.toThrow("changed in the meantime");
  await expect(putBack(repo, "a.txt", patch, 0)).rejects.toThrow("changed in the meantime");
  expect(read("a.txt")).toContain("zwei");
  expect(run("rev-list", "--count", "HEAD")).toBe("1");
});

test("a hook that refuses the commit says why, and nothing changes", async () => {
  mkdirSync(join(repo, ".git/hooks"), { recursive: true });
  writeFileSync(join(repo, ".git/hooks/pre-commit"), "#!/bin/sh\necho 'The linter found a mistake' >&2\nexit 1\n", { mode: 0o755 });
  write("a.txt", "changed\n");
  await expect(commit(repo, "x", [{ path: "a.txt", from: null }])).rejects.toThrow("The linter found a mistake");
  expect(run("status", "--porcelain")).toBe("M a.txt");
});

test("a change is put back, and brought back again", async () => {
  const now = TEN.replace("2\n", "two\n").replace("18\n", "").replace("20\n", "20");
  write("a.txt", now);
  const { patch } = (await changes(repo)).files[0]!;
  const { undo } = await putBack(repo, "a.txt", patch, 0);
  expect(read("a.txt")).toBe(TEN.replace("18\n", "").replace("20\n", "20"));
  await restore(repo, undo.path, undo.was, undo.text);
  expect(read("a.txt")).toBe(now);
  await expect(restore(repo, undo.path, undo.was, undo.text)).rejects.toThrow("changed in the meantime");
  await putBack(repo, "a.txt", patch, -1);
  expect(read("a.txt")).toBe(TEN);
});

test("a line is typed over only while it says what it did, and nothing outside can be reached", async () => {
  await editLine(repo, "a.txt", 2, "2", "two\nand more");
  expect(read("a.txt")).toStartWith("1\ntwo\nand more\n3\n");
  await expect(editLine(repo, "a.txt", 2, "2", "x")).rejects.toThrow("left as it is");
  await expect(editLine(repo, "../x", 1, "", "x")).rejects.toThrow("isn't in the repository");
  await expect(editLine(repo, ".git/config", 1, "", "x")).rejects.toThrow("isn't in the repository");
  expect(await linesFrom(repo, "a.txt", 3, 4)).toEqual({ lines: ["and more", "3"], last: false });
});

test("blocks have the numbers of both sides, and the same changes as a commit", () => {
  const patch = "@@ -2,3 +2,4 @@\n b\n-c\n+C\n+D\n d\n@@ -20,2 +21,1 @@\n t\n-u\n\\ No newline at end of file";
  expect(blocksOf(patch).map((b) => (b.kind === "gap" ? [b.kind, b.n, b.m, b.lines] : [b.kind, b.rows.length]))).toEqual([["gap", 1, 1, 1], ["same", 1], ["change", 2], ["same", 1], ["gap", 5, 6, 15], ["same", 1], ["change", 1], ["gap", 22, 22, null]]);
  expect(withChanges("a\nb\n", "@@ -1,2 +1,2 @@\n a\n-b\n+c\n\\ No newline at end of file", () => true)).toBe("a\nc");
});

test("commits of the branch, what isn't pushed, and what others pushed", async () => {
  const { maya } = remote();
  await newBranch(repo, "feat/x");
  await expect(newBranch(repo, "bad name")).rejects.toThrow("can't be called that");
  write("a.txt", TEN.replace("2\n", "two\n"));
  await commit(repo, "Two", [{ path: "a.txt", from: null }]);
  expect(await changes(repo)).toMatchObject({ branch: "feat/x", unpushed: -1, commits: [{ title: "Two", by: "Test" }] });
  expect((await diffOf(repo, "branch")).files).toMatchObject([{ path: "a.txt", added: 1, removed: 1 }]);
  await push(repo);
  expect(await changes(repo)).toMatchObject({ unpushed: 0, behind: 0 });
  inside(maya, "fetch", "-q");
  inside(maya, "switch", "-q", "feat/x");
  writeFileSync(join(maya, "m.txt"), "m\n");
  inside(maya, "add", ".");
  inside(maya, "commit", "-qm", "From Maya");
  inside(maya, "push", "-q");
  write("b.txt", "b\n");
  await commit(repo, "B", [{ path: "b.txt", from: null }]);
  await expect(push(repo)).rejects.toThrow("Someone else pushed");
  expect(await changes(repo)).toMatchObject({ unpushed: 1, behind: 1 });
  expect(await getTheirs(repo)).toEqual({ branch: "feat/x", got: 1, clashes: 0 });
  expect(existsSync(join(repo, "m.txt"))).toBe(true);
  expect(run("log", "-1", "--format=%s")).toBe("Merge what others pushed to feat/x");
  await push(repo);
});

test("getting what is new leaves work that isn't committed alone, and says when there is nothing", async () => {
  const { maya } = remote();
  const send = (text: string) => {
    writeFileSync(join(maya, "a.txt"), text);
    inside(maya, "commit", "-qam", "From Maya");
    inside(maya, "push", "-q");
  };
  write("gone.txt", "mine\n");
  expect(await getTheirs(repo)).toEqual({ branch: "main", got: 0, clashes: 0 });
  send("one\n");
  // Fetching alone only tells.
  await fetchAll(repo);
  expect(await changes(repo)).toMatchObject({ behind: 1 });
  expect(read("a.txt")).toBe(TEN);
  expect(await getTheirs(repo)).toEqual({ branch: "main", got: 1, clashes: 0 });
  expect([read("a.txt"), read("gone.txt")]).toEqual(["one\n", "mine\n"]);
  send("two\n");
  write("a.txt", "mine\n");
  await expect(getTheirs(repo)).rejects.toThrow("change files you changed too");
  expect(read("a.txt")).toBe("mine\n");
  // Both changed the same line, so the person puts it together. Asking again changes nothing.
  run("checkout", "-q", "gone.txt");
  await commit(repo, "Mine", [{ path: "a.txt", from: null }]);
  expect(await getTheirs(repo)).toEqual({ branch: "main", got: 1, clashes: 1 });
  expect(await getTheirs(repo)).toMatchObject({ clashes: 1 });
  await stopUpdate(repo);
  await newBranch(repo, "feat/x");
  expect(await getTheirs(repo)).toEqual({ branch: "feat/x", got: null, clashes: 0 });
  // Pushed without following it.
  run("push", "-q", "origin", "feat/x");
  expect(await getTheirs(repo)).toMatchObject({ got: 0 });
  run("remote", "set-url", "origin", join(dir, "nowhere"));
  await expect(fetchAll(repo)).rejects.toThrow("does not appear to be a git repository");
});

test("a new branch takes what isn't committed along, and never the name of another", async () => {
  write("a.txt", TEN.replace("2\n", "two\n"));
  await newBranch(repo, "feat/x");
  expect(await changes(repo)).toMatchObject({ branch: "feat/x", files: [{ path: "a.txt", added: 1, removed: 1 }] });
  await expect(newBranch(repo, "main")).rejects.toThrow("already exists");
  expect(run("branch", "--show-current")).toBe("feat/x");
});

test("updating from main: clashes are put together, or all of it goes back", async () => {
  const { maya } = remote();
  await newBranch(repo, "feat/x");
  write("a.txt", TEN.replace("2\n", "mine\n"));
  unlinkSync(join(repo, "gone.txt"));
  await commit(repo, "Mine", [{ path: "a.txt", from: null }, { path: "gone.txt", from: null }]);
  writeFileSync(join(maya, "a.txt"), TEN.replace("2\n", "theirs\n"));
  writeFileSync(join(maya, "gone.txt"), "still here\n");
  inside(maya, "commit", "-qam", "Theirs");
  inside(maya, "push", "-q");
  write("a.txt", "not committed\n");
  await expect(update(repo)).rejects.toThrow("Commit or put back");
  run("checkout", "-q", "a.txt");
  const head = run("rev-parse", "HEAD");
  expect(await update(repo)).toBe(2);
  await stopUpdate(repo);
  expect([run("rev-parse", "HEAD"), run("status", "--porcelain")]).toEqual([head, ""]);
  await update(repo);
  const { clashes } = await changes(repo);
  expect(clashes).toEqual([
    { path: "a.txt", gone: null, places: [{ line: 2, before: "1\n", yours: "mine\n", main: "theirs\n", after: "3\n4\n" }] },
    { path: "gone.txt", gone: "yours", places: [] },
  ]);
  const place = "mine\ntheirs\n";
  await expect(finishUpdate(repo, [{ path: "a.txt", texts: ["x"], places: ["other"], keep: null }, { path: "gone.txt", texts: [], places: [], keep: false }])).rejects.toThrow("in the meantime");
  await finishUpdate(repo, [{ path: "a.txt", texts: ["both $& ways"], places: [place], keep: null }, { path: "gone.txt", texts: [], places: [], keep: false }]);
  expect(read("a.txt")).toStartWith("1\nboth $& ways\n3\n");
  expect(existsSync(join(repo, "gone.txt"))).toBe(false);
  expect(await changes(repo)).toMatchObject({ clashes: null, files: [], behindBase: 0 });
});

test("tidying removes a merged branch and its worktree, and nothing with work in it", async () => {
  const { origin } = remote();
  const tree = join(dir, "tree");
  run("worktree", "add", "-q", "-b", "feat/x", tree);
  writeFileSync(join(tree, "x.txt"), "x\n");
  await commit(tree, "X", [{ path: "x.txt", from: null }]);
  await push(tree);
  const sha = inside(tree, "rev-parse", "HEAD");
  writeFileSync(join(tree, "y.txt"), "y\n");
  await expect(tidy(tree, sha, { branch: true, worktree: true })).rejects.toThrow("isn't committed");
  await commit(tree, "Y", [{ path: "y.txt", from: null }]);
  await expect(tidy(tree, sha, { branch: true, worktree: true })).rejects.toThrow("weren't merged");
  expect(existsSync(tree)).toBe(true);
  await push(tree);
  await tidy(tree, inside(tree, "rev-parse", "HEAD"), { branch: true, worktree: true });
  expect(existsSync(tree)).toBe(false);
  expect(run("branch", "--list", "feat/x")).toBe("");
  expect(inside(origin, "branch", "--list", "feat/x")).toBe("");
  await expect(tidy(repo, run("rev-parse", "HEAD"), { branch: true, worktree: true })).rejects.toThrow("isn't on the branch");
});

// ── Pull requests, with a stand-in for gh ──

/** Writes a gh that notes what it was asked and answers with `says`. */
function fakeGh(says: string, code = 0) {
  const path = join(dir, "gh");
  writeFileSync(join(dir, "says"), says);
  writeFileSync(path, `#!/bin/sh\nfor a in "$@"; do printf '%s\\n' "$a" >> "${dir}/asked"; [ -f "$a" ] && cat "$a" >> "${dir}/files"; done\n${code ? `cat "${dir}/says" >&2` : `cat "${dir}/says"`}\nexit ${code}\n`, { mode: 0o755 });
  command.gh = path;
  return { asked: () => readFileSync(join(dir, "asked"), "utf8"), files: () => readFileSync(join(dir, "files"), "utf8") };
}

const check = (name: string, status: string, conclusion: string | null, title: string | null = null) => ({ __typename: "CheckRun" as const, name, status, conclusion, title, startedAt: "2026-01-01T00:00:00Z", completedAt: conclusion && "2026-01-01T00:00:41Z", detailsUrl: "https://x", databaseId: 7, checkSuite: { workflowRun: { databaseId: 9, workflow: { name: "CI" } } } });
const RAW: RawPull = {
  id: "P", number: 42, url: "https://github.com/o/r/pull/42", title: "Rename it", body: "Why", state: "OPEN", isDraft: false, createdAt: "2026-01-01T00:00:00Z", mergedAt: null,
  headRefName: "feat/x", baseRefName: "main", headRefOid: "abc", mergeable: "MERGEABLE", mergeStateStatus: "BLOCKED", changedFiles: 4, viewerDidAuthor: true, author: { login: "me" }, mergedBy: null, mergeCommit: null,
  commits: { nodes: [{ commit: { oid: "1", abbreviatedOid: "1", messageHeadline: "First", authoredDate: "", author: { name: "Me" } } }, { commit: { oid: "2", abbreviatedOid: "2", messageHeadline: "Second", authoredDate: "", author: null } }] },
  last: { nodes: [{ commit: { statusCheckRollup: { contexts: { nodes: [check("Tests", "COMPLETED", "FAILURE", "1 of 214 failed"), check("Lint", "COMPLETED", "SUCCESS"), check("Build", "IN_PROGRESS", null), { __typename: "StatusContext", context: "deploy", state: "PENDING", description: null, targetUrl: null }] } } } }] },
  latestOpinionatedReviews: { nodes: [{ author: { login: "maya" }, state: "CHANGES_REQUESTED", body: "" }, { author: { login: "jonas" }, state: "APPROVED", body: "Nice" }] },
  reviewRequests: { nodes: [{ requestedReviewer: { login: "jonas" } }, { requestedReviewer: null }] },
  viewerCanUpdate: true, viewerCanUpdateBranch: false, viewerCanClose: true, viewerCanReopen: false, viewerCanEnableAutoMerge: true, autoMergeRequest: null, viewerLatestReview: { fullDatabaseId: "88", state: "APPROVED" },
  labels: { nodes: [{ name: "bug" }] },
  comments: { nodes: [{ id: "S2", body: "Later", createdAt: "2026-01-01T00:03:00Z", author: { login: "sam" } }] },
  reviews: { nodes: [{ id: "S1", body: "Two things", submittedAt: "2026-01-01T00:01:00Z", author: { login: "maya" } }, { id: "S0", body: "", submittedAt: "2026-01-01T00:01:00Z", author: { login: "maya" } }] },
  reviewThreads: { nodes: [{ id: "T", isResolved: false, path: "a.txt", line: 2, diffSide: "RIGHT", resolvedBy: null, comments: { nodes: [{ id: "C", body: "Why?", createdAt: "", author: { login: "maya" } }] } }] },
};
const WAYS = { viewerPermission: "WRITE", squashMergeAllowed: true, mergeCommitAllowed: false, rebaseMergeAllowed: true };

test("a pull request says what it still needs", () => {
  const pull = pullOf(RAW, "me", WAYS, Date.parse("2026-01-01T00:02:00Z"));
  expect(pull).toMatchObject({ state: "open", mine: true, canMerge: false, ways: ["squash", "rebase"], wantsYou: false });
  expect(pull.checks.map((c) => [c.name, c.is, c.says])).toEqual([["Tests", "bad", "1 of 214 failed"], ["Lint", "ok", "passed in 41s"], ["Build", "wait", "running for 2m"], ["deploy", "wait", "waiting"]]);
  // Asked to look again, an earlier approval doesn't count.
  expect(pull.reviews).toEqual([{ by: "maya", is: "changes", text: "" }, { by: "jonas", is: "waiting", text: "" }]);
  expect(pull.commits.map((c) => c.title)).toEqual(["Second", "First"]);
  expect(pullOf({ ...RAW, mergeStateStatus: "CLEAN" }, "me", WAYS).canMerge).toBe(true);
  expect(pull).toMatchObject({ me: "me", said: [{ by: "maya", text: "Two things" }, { by: "sam", text: "Later" }], myReview: "88", labels: ["bug"], auto: false, can: { write: true, edit: true, auto: true, update: false } });
  // Without being let to write, nothing is merged or taken back.
  expect(pullOf({ ...RAW, mergeStateStatus: "CLEAN" }, "me", { ...WAYS, viewerPermission: "READ" })).toMatchObject({ canMerge: false, myReview: null, can: { write: false } });
  expect(pullOf({ ...RAW, mergeStateStatus: "CLEAN", isDraft: true }, "me", WAYS)).toMatchObject({ canMerge: false, state: "draft" });
});

test("a branch's pull request is found, and gh that is missing or signed out is a state", async () => {
  run("switch", "-qc", "feat/x");
  const nodes = [{ ...RAW, number: 50, isCrossRepository: true }, { ...RAW, isCrossRepository: false }];
  fakeGh(JSON.stringify({ data: { viewer: { login: "me" }, repository: { ...WAYS, pullRequests: { nodes } } } }));
  expect((await getPull(repo, null)).pull?.number).toBe(42);
  fakeGh(JSON.stringify({ data: { viewer: { login: "me" }, repository: { ...WAYS, pullRequests: { nodes: [{ ...RAW, state: "MERGED", isCrossRepository: false }] } } } }));
  // An old one, from before what is on the branch now.
  expect((await getPull(repo, null)).pull).toBeNull();
  fakeGh("To get started with GitHub CLI, please run:  gh auth login", 4);
  expect(await getPull(repo, null)).toEqual({ github: "signedOut", pull: null });
  fakeGh("none of the git remotes configured for this repository point to a known GitHub host", 1);
  expect(await getPull(repo, null)).toEqual({ github: "elsewhere", pull: null });
  fakeGh("HTTP 502", 1);
  await expect(getPull(repo, null)).rejects.toThrow("GitHub said: HTTP 502");
});

test("opening one pushes the branch first, and a review goes as one", async () => {
  const { origin } = remote();
  await expect(openPull(repo, { title: "T", body: "", draft: false, reviewers: [] })).rejects.toThrow("other than main");
  await newBranch(repo, "feat/x");
  write("x.txt", "x\n");
  await commit(repo, "X", [{ path: "x.txt", from: null }]);
  const gh = fakeGh("https://github.com/o/r/pull/7\n");
  expect(await openPull(repo, { title: "-T `x`", body: "Body\n- one", draft: true, reviewers: ["maya"] })).toEqual({ number: 7, url: "https://github.com/o/r/pull/7" });
  expect(inside(origin, "branch", "--list", "feat/x")).toContain("feat/x");
  expect(gh.asked()).toContain("pr\ncreate\n--title\n-T `x`\n--body-file\n");
  expect(gh.asked()).toContain("--head\nfeat/x\n--base\nmain\n--draft\n--reviewer\nmaya\n");
  expect(gh.files()).toBe("Body\n- one");
  await review(repo, 7, "abc", "changes", "All", [{ path: "x.txt", line: 4, start: 2, side: "now", text: "Hm" }, { path: "x.txt", line: 1, start: null, side: "was", text: "Oh" }]);
  expect(JSON.parse(gh.files().slice("Body\n- one".length))).toEqual({
    commit_id: "abc",
    event: "REQUEST_CHANGES",
    body: "All",
    comments: [{ path: "x.txt", line: 4, side: "RIGHT", body: "Hm", start_line: 2, start_side: "RIGHT" }, { path: "x.txt", line: 1, side: "LEFT", body: "Oh" }],
  });
});

test("the list says how each one stands", () => {
  const raw = { number: 1, url: "u", title: "T", headRefName: "h", updatedAt: "", viewerDidAuthor: false, isDraft: false, mergeable: "MERGEABLE", mergeStateStatus: "CLEAN", author: null, reviewRequests: RAW.reviewRequests, latestOpinionatedReviews: { nodes: [{ author: { login: "maya" }, state: "CHANGES_REQUESTED" }, { author: { login: "jonas" }, state: "CHANGES_REQUESTED" }] }, reviewThreads: { nodes: [{ isResolved: true }, { isResolved: false }] }, last: { nodes: [{ commit: { statusCheckRollup: { state: "ERROR" } } }] } };
  expect(listedOf(raw, "jonas", "ADMIN")).toMatchObject({ by: "someone", wantsYou: true, checks: "bad", canMerge: true, changes: ["maya"], asked: ["jonas"], talks: 1 });
  expect(listedOf({ ...raw, last: { nodes: [{ commit: { statusCheckRollup: null } }] } }, "me", "READ")).toMatchObject({ wantsYou: false, checks: null, canMerge: false });
});

test("what is done with one goes to GitHub as it was typed", async () => {
  const gh = fakeGh("{}");
  await actOn(repo, 7, { kind: "comment", text: "--help @x\n`y`" });
  expect(gh.asked()).toContain("api\n--method\nPOST\nrepos/{owner}/{repo}/issues/7/comments\n--input\n");
  expect(gh.files()).toBe(JSON.stringify({ body: "--help @x\n`y`" }));
  await actOn(repo, 7, { kind: "label", name: "a/b c", on: false });
  expect(gh.asked()).toContain("DELETE\nrepos/{owner}/{repo}/issues/7/labels/a%2Fb%20c\n");
  await actOn(repo, 7, { kind: "auto", way: "squash", sha: "abcdef1" });
  expect(gh.asked()).toContain("pr\nmerge\n7\n--auto\n--squash\n--match-head-commit\nabcdef1\n");
  expect(() => actOn(repo, 7, { kind: "takeBack", review: "1/../2" })).toThrow("isn't a number");
  await pullDiff(repo, 7, { from: "abcdef1", to: "abcdef2" });
  expect(gh.asked()).toContain("repos/{owner}/{repo}/compare/abcdef1...abcdef2\n");
  await expect(pullDiff(repo, 7, { from: "../x", to: "abcdef2" })).rejects.toThrow("isn't a commit");
});

test("GitHub's diff is read into files", () => {
  const diff = `diff --git a/a.txt b/a.txt
index 1..2 100644
--- a/a.txt
+++ b/a.txt
@@ -1 +1 @@
-diff --git a/no b/no
+--- a/no
diff --git a/old b/new
similarity index 100%
rename from old
rename to new
diff --git a/pic.png b/pic.png
new file mode 100644
index 0..1
Binary files /dev/null and b/pic.png differ
diff --git a/gone b/gone
deleted file mode 100644
--- a/gone
+++ /dev/null
@@ -1 +0,0 @@
-x
`;
  expect(filesIn(diff).map((f) => [f.path, f.from, f.status, f.added, f.removed, f.binary])).toEqual([["a.txt", null, "modified", 1, 1, false], ["new", "old", "renamed", 0, 0, false], ["pic.png", null, "added", 0, 0, true], ["gone", null, "deleted", 0, 1, false]]);
});

test("what is in the design folder is told apart from the code, and never pushes it out", async () => {
  // A folder that is only called design is code.
  mkdirSync(join(repo, "design/cart/pages"), { recursive: true });
  write("design/notes.md", "hello\n");
  expect((await changes(repo)).files.map((f) => f.design)).toEqual([null]);
  write("design/cart/canvas.json", "{}");
  for (let i = 0; i < 310; i++) write(`design/cart/pages/P${i}.html`, "<p>hi</p>\n");
  write("z.ts", "1\n");
  const found = await changes(repo);
  expect(found.files.find((f) => f.path === "z.ts")!.design).toBe(null);
  expect(found.files.find((f) => f.path === "design/cart/canvas.json")!.design).toBe("cart/canvas.json");
  expect(found.files).toHaveLength(301);
  expect(found.more).toEqual({ code: 0, design: 12 });
  // Each goes in a commit of its own.
  const { sha } = await commit(repo, "Code", [{ path: "z.ts", from: null }]);
  expect((await diffOf(repo, sha)).files.map((f) => [f.path, f.design])).toEqual([["z.ts", null]]);
  run("add", ".");
  run("commit", "-qm", "designs");
  // Gone here, a design folder is still known by what was in it.
  rmSync(join(repo, "design"), { recursive: true });
  expect((await changes(repo)).files.every((f) => f.design !== null)).toBe(true);
});

test("a project in a folder of the repository has its design folder there", async () => {
  mkdirSync(join(repo, "app/design/components"), { recursive: true });
  mkdirSync(join(repo, "design"));
  write("app/design/components/Button.html", "<button>\n");
  write("design/a.txt", "a\n");
  expect(Object.fromEntries((await changes(join(repo, "app"))).files.map((f) => [f.path, f.design]))).toEqual({ "app/design/components/Button.html": "components/Button.html", "design/a.txt": null });
});

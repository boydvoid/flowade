// What goes in a commit, and where the way to main begins. Run with `bun test src/lib/changes.test.ts`.
import { beforeEach, expect, test } from "bun:test";
import type { ChangedFile, Changes, PullListed, PullRequest } from "@shared/protocol";
const store = new Map<string, string>();
(globalThis as any).window ??= globalThis;
(globalThis as any).localStorage ??= { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) };
const { branchFrom, changesIn, firstStop, forgetChoices, groupsOf, leftToDo, linesIn, picksOf, short, standOf, takeChange, takeFile, takenOf, useChoices } = await import("./changes");

const at = { threadId: "t", root: null };
const patch = "@@ -1,7 +1,7 @@\n-a\n+A\n b\n c\n d\n e\n f\n-g\n+G\n";
const file = (path: string, byThread: boolean, more: Partial<ChangedFile> = {}) => ({ path, from: null, status: "modified", added: 2, removed: 2, patch, binary: false, tooLong: false, byThread, ...more }) as ChangedFile;
const taken = (files: ChangedFile[]) => takenOf(files, useChoices.getState().byPlace.t);
beforeEach(() => forgetChoices(at));

test("what the thread didn't touch stays out until it is ticked", () => {
  const files = [file("mine", true), file("other", false)];
  expect(picksOf(files, taken(files))).toEqual([{ path: "mine", from: null }]);
  takeFile(at, "other", true);
  takeFile(at, "mine", false);
  expect(picksOf(files, taken(files))).toEqual([{ path: "other", from: null }]);
  // Without a thread there is nobody else's.
  expect(picksOf([file("x", false)], taken([file("x", false)]))).toHaveLength(1);
});

test("one change of a file can stay out, and keeps its tick when the lines move", () => {
  const one = file("a", true);
  const [first, second] = changesIn(one);
  takeChange(at, one, taken([one]).get("a")!, second!.rows, false);
  expect(taken([one]).get("a")!.on).toBe("mixed");
  expect(picksOf([one], taken([one]))).toEqual([{ path: "a", from: null, patch, keep: [0] }]);
  const moved = file("a", true, { patch: "@@ -1,7 +1,8 @@\n+new\n-a\n+A\n b\n c\n d\n e\n f\n-g\n+G\n" });
  expect(picksOf([moved], taken([moved]))).toMatchObject([{ keep: [0] }]);
  takeChange(at, one, taken([one]).get("a")!, first!.rows, false);
  expect(taken([one]).get("a")!.on).toBe(false);
  // Ticking one in a file that is out takes only that one.
  takeFile(at, "a", false);
  takeChange(at, one, taken([one]).get("a")!, second!.rows, true);
  expect(picksOf([one], taken([one]))).toMatchObject([{ keep: [1] }]);
});

test("it begins at the first place with something to do", () => {
  const data = (more: Partial<Changes>) => ({ files: [], commits: [], clashes: null, ...more }) as unknown as Changes;
  const pull = (more: Partial<PullRequest> = {}) => ({ state: "open", me: "sam", mine: true, checks: [], reviews: [], clashes: false, ...more }) as unknown as PullRequest;
  const commits = [{}] as Changes["commits"];
  expect(firstStop(data({ files: [file("a", true)], commits }), pull())).toBe("work");
  expect(firstStop(data({ commits }), null)).toBe("commits");
  expect(firstStop(data({ commits }), pull())).toBe("pull");
  expect(firstStop(data({ files: [file("a", true)] }), pull({ state: "merged" }))).toBe("pull");
  expect(firstStop(data({}), null)).toBe("work");
  const checks = [{ is: "bad" }, { is: "ok" }, { is: "wait" }] as PullRequest["checks"];
  const reviews = [{ is: "approved" }, { is: "changes" }] as PullRequest["reviews"];
  expect(leftToDo(pull({ checks, reviews }), 2)).toBe(4);
  expect(leftToDo(pull(), 0)).toBe(0);
  // Someone else's counts the person's own review, asked for or not.
  expect(leftToDo(pull({ mine: false }), 0)).toBe(1);
  expect(leftToDo(pull({ mine: false, reviews: [{ by: "sam", is: "approved", text: "" }] }), 0)).toBe(0);
});

test("the list has what waits for the person first, and says the one thing to know", () => {
  const pull = (more: Partial<PullListed> = {}) => ({ number: 1, mine: false, wantsYou: false, draft: false, checks: "ok", clashes: false, canMerge: false, changes: [], asked: [], ...more }) as PullListed;
  const [asked, theirs, mine, fix] = [pull({ wantsYou: true, checks: "bad" }), pull({ changes: ["maya"], canMerge: true }), pull({ mine: true, canMerge: true }), pull({ mine: true, changes: ["maya"] })];
  expect(groupsOf([theirs, mine, asked, fix])).toEqual([{ name: "Waiting for you", pulls: [asked, fix] }, { name: "Yours", pulls: [mine] }, { name: "Everyone else's", pulls: [theirs] }]);
  expect([asked, theirs, mine, fix].map((one) => standOf(one).says)).toEqual(["Wants your review", "maya asked for changes", "Ready to merge", "maya asked for changes"]);
  expect(standOf(pull({ asked: ["tom", "priya"] })).says).toBe("Waiting for tom and 1 more");
  expect(standOf(pull({ draft: true, checks: "bad" })).says).toBe("Draft");
  expect(standOf(pull({ checks: "bad", canMerge: true })).tone).toBe("bad");
});

test("the lines of every file are counted together, and a large count is short", () => {
  expect(linesIn([{ added: 3, removed: 1 }, { added: 0, removed: 4 }])).toEqual({ added: 3, removed: 5 });
  expect(linesIn([])).toEqual({ added: 0, removed: 0 });
  expect([999, 9_999, 12_840].map(short)).toEqual(["999", "9999", "12k"]);
});

test("a branch is named after its thread, in a few words", () => {
  expect(branchFrom("Rename the release script to ship, please")).toBe("rename-the-release-script-to");
  expect(branchFrom("…")).toBe("");
});

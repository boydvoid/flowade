// Pull requests, through GitHub's own command, gh: what one still needs, what reviewers said, and opening,
// reviewing and merging one. gh keeps the person's sign-in, so FlowADE never sees it.
import { rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ChangedFile, PullAct, PullListed, PullRequest, ReviewComment } from "../../shared/protocol";
import { hunksOf, push } from "./changes";
import { defaultBranch, git, lastLine } from "./git";
import { loginEnv } from "./env";
import { exec } from "./exec";

/** Set in tests, to stand in for gh. */
export const command = { gh: null as string | null };

/** gh reads a token from the environment before its own login; a narrow token there breaks PRs. */
async function run(cwd: string, args: string[], timeoutMs = 30_000) {
  const env = { ...(await loginEnv()), GH_PROMPT_DISABLED: "1" } as Record<string, string>;
  delete env.GITHUB_TOKEN;
  delete env.GH_TOKEN;
  const bin = command.gh ?? Bun.which("gh", { PATH: env.PATH });
  if (!bin) return null;
  const result = await exec(bin, args, { env, cwd, timeoutMs });
  return { ...result, ok: result.code === 0 };
}

type State = "missing" | "signedOut" | "elsewhere";
class NoGitHub extends Error {
  constructor(readonly state: State) {
    super({ missing: "This needs GitHub's own command, gh. It isn't installed.", signedOut: "Sign in to GitHub first, with gh auth login.", elsewhere: "This repository isn't on GitHub." }[state]);
  }
}

async function gh(cwd: string, args: string[], timeoutMs?: number): Promise<string> {
  const result = await run(cwd, args, timeoutMs);
  if (!result) throw new NoGitHub("missing");
  if (result.ok) return result.stdout;
  const said = result.stderr || result.stdout;
  if (/auth login|not logged in|HTTP 401|Bad credentials/i.test(said)) throw new NoGitHub("signedOut");
  if (/known GitHub host|no git remotes found|not a git repository/i.test(said)) throw new NoGitHub("elsewhere");
  throw new Error(result.timedOut ? "GitHub took too long to answer" : `GitHub said: ${lastLine(said).replace(/^(GraphQL|gh): /, "")}`);
}

/** With a file for what is too long, or too odd, for the command line. */
async function withFile<T>(body: string, work: (path: string) => Promise<T>): Promise<T> {
  const path = join(tmpdir(), `flowade-gh-${crypto.randomUUID()}`);
  writeFileSync(path, body, { mode: 0o600 });
  try {
    return await work(path);
  } finally {
    rmSync(path, { force: true });
  }
}

/** gh fills in the owner and name of the repository it is run in. */
const query = async <T>(cwd: string, text: string, fields: Record<string, string | number> = {}) =>
  JSON.parse(
    await gh(cwd, [
      "api",
      "graphql",
      "-F",
      "owner={owner}",
      "-F",
      "name={repo}",
      ...Object.entries(fields).flatMap(([key, value]) => (typeof value === "number" ? ["-F", `${key}=${value}`] : ["-f", `${key}=${value}`])),
      "-f",
      `query=${text}`,
    ]),
  ).data as T;

/** Turns a missing or signed out gh into a state for the app to show. */
async function orState<T>(work: Promise<T>, none: T): Promise<{ github: "ok" | State; found: T }> {
  try {
    return { github: "ok", found: await work };
  } catch (error) {
    if (error instanceof NoGitHub) return { github: error.state, found: none };
    throw error;
  }
}

const PULL = `id number url title body state isDraft createdAt mergedAt headRefName baseRefName headRefOid mergeable mergeStateStatus changedFiles viewerDidAuthor
viewerCanUpdate viewerCanUpdateBranch viewerCanClose viewerCanReopen viewerCanEnableAutoMerge autoMergeRequest { enabledAt } viewerLatestReview { fullDatabaseId state }
labels(first: 50) { nodes { name } }
comments(last: 100) { nodes { id body createdAt author { login } } }
reviews(last: 100) { nodes { id body submittedAt author { login } } }
author { login } mergedBy { login } mergeCommit { abbreviatedOid }
commits(last: 100) { nodes { commit { oid abbreviatedOid messageHeadline authoredDate author { name } } } }
last: commits(last: 1) { nodes { commit { statusCheckRollup { contexts(first: 100) { nodes {
  __typename
  ... on CheckRun { name status conclusion startedAt completedAt detailsUrl databaseId title checkSuite { workflowRun { databaseId workflow { name } } } }
  ... on StatusContext { context state description targetUrl }
} } } } } }
latestOpinionatedReviews(first: 50) { nodes { author { login } state body } }
reviewRequests(first: 50) { nodes { requestedReviewer { ... on User { login } ... on Team { name } } } }
reviewThreads(first: 100) { nodes { id isResolved path line diffSide resolvedBy { login } comments(first: 50) { nodes { id body createdAt author { login } } } } }`;

type Nodes<T> = { nodes: T[] };
type Who = { login: string } | null;
type Check =
  | { __typename: "CheckRun"; name: string; status: string; conclusion: string | null; startedAt: string | null; completedAt: string | null; detailsUrl: string | null; databaseId: number; title: string | null; checkSuite: { workflowRun: { databaseId: number; workflow: { name: string } } | null } | null }
  | { __typename: "StatusContext"; context: string; state: string; description: string | null; targetUrl: string | null };
export type RawPull = {
  id: string; number: number; url: string; title: string; body: string; state: "OPEN" | "MERGED" | "CLOSED"; isDraft: boolean; createdAt: string; mergedAt: string | null;
  headRefName: string; baseRefName: string; headRefOid: string; mergeable: string; mergeStateStatus: string; changedFiles: number; viewerDidAuthor: boolean;
  viewerCanUpdate: boolean; viewerCanUpdateBranch: boolean; viewerCanClose: boolean; viewerCanReopen: boolean; viewerCanEnableAutoMerge: boolean;
  autoMergeRequest: { enabledAt: string } | null; viewerLatestReview: { fullDatabaseId: string | number; state: string } | null;
  labels: Nodes<{ name: string }> | null; comments: Nodes<{ id: string; body: string; createdAt: string; author: Who }>; reviews: Nodes<{ id: string; body: string; submittedAt: string | null; author: Who }> | null;
  author: Who; mergedBy: Who; mergeCommit: { abbreviatedOid: string } | null;
  commits: Nodes<{ commit: { oid: string; abbreviatedOid: string; messageHeadline: string; authoredDate: string; author: { name: string } | null } }>;
  last: Nodes<{ commit: { statusCheckRollup: { contexts: Nodes<Check> } | null } }>;
  latestOpinionatedReviews: Nodes<{ author: Who; state: string; body: string }> | null;
  reviewRequests: Nodes<{ requestedReviewer: { login?: string; name?: string } | null }>;
  reviewThreads: Nodes<{ id: string; isResolved: boolean; path: string; line: number | null; diffSide: string; resolvedBy: Who; comments: Nodes<{ id: string; body: string; createdAt: string; author: Who }> }>;
};
type Repo = { viewerPermission: string | null; squashMergeAllowed: boolean; mergeCommitAllowed: boolean; rebaseMergeAllowed: boolean };

const took = (from: string | null, to: string | number | null) => {
  if (!from || !to) return "";
  const seconds = Math.max(0, Math.round((new Date(to).getTime() - Date.parse(from)) / 1000));
  return seconds < 90 ? `${seconds}s` : seconds < 90 * 60 ? `${Math.round(seconds / 60)}m` : `${Math.round(seconds / 3600)}h`;
};

function checkOf(check: Check, now: number): PullRequest["checks"][number] {
  if (check.__typename === "StatusContext") {
    const is = check.state === "SUCCESS" ? "ok" : check.state === "PENDING" || check.state === "EXPECTED" ? "wait" : "bad";
    return { name: check.context, is, says: check.description || { ok: "passed", wait: "waiting", bad: "failed" }[is], url: check.targetUrl, run: null, job: null };
  }
  const flow = check.checkSuite?.workflowRun;
  const link = { name: check.name, url: check.detailsUrl, run: flow ? String(flow.databaseId) : null, job: flow ? String(check.databaseId) : null };
  if (check.status !== "COMPLETED") return { ...link, is: "wait", says: check.startedAt && check.status === "IN_PROGRESS" ? `running for ${took(check.startedAt, now)}` : "waiting to start" };
  if (check.conclusion === "SKIPPED" || check.conclusion === "NEUTRAL") return { ...link, is: "ok", says: check.conclusion === "SKIPPED" ? "skipped" : "nothing to say" };
  const time = took(check.startedAt, check.completedAt);
  if (check.conclusion === "SUCCESS") return { ...link, is: "ok", says: time ? `passed in ${time}` : "passed" };
  return { ...link, is: "bad", says: check.title || { CANCELLED: "was stopped", TIMED_OUT: "took too long", ACTION_REQUIRED: "needs someone to look at it" }[check.conclusion ?? ""] || (time ? `failed after ${time}` : "failed") };
}

const REVIEWS: Record<string, PullRequest["reviews"][number]["is"]> = { APPROVED: "approved", CHANGES_REQUESTED: "changes" };

export function pullOf(raw: RawPull, viewer: string, repo: Repo, now = Date.now()): PullRequest {
  const asked = raw.reviewRequests.nodes.flatMap(({ requestedReviewer: who }) => (who?.login ?? who?.name ? [who!.login ?? who!.name!] : []));
  const reviews = (raw.latestOpinionatedReviews?.nodes ?? []).flatMap(({ author, state, body }) => (author && REVIEWS[state] && !asked.includes(author.login) ? [{ by: author.login, is: REVIEWS[state]!, text: body }] : []));
  const write = ["ADMIN", "MAINTAIN", "WRITE"].includes(repo.viewerPermission ?? "");
  const said = [
    ...raw.comments.nodes.map(({ id, body, createdAt, author }) => ({ id, by: author?.login ?? "someone", at: createdAt, text: body })),
    // A review with only comments on lines has nothing to say here.
    ...(raw.reviews?.nodes ?? []).flatMap(({ id, body, submittedAt, author }) => (body.trim() && submittedAt ? [{ id, by: author?.login ?? "someone", at: submittedAt, text: body }] : [])),
  ].toSorted((a, b) => a.at.localeCompare(b.at));
  return {
    id: raw.id,
    number: raw.number,
    url: raw.url,
    title: raw.title,
    body: raw.body,
    state: raw.state === "MERGED" ? "merged" : raw.state === "CLOSED" ? "closed" : raw.isDraft ? "draft" : "open",
    by: raw.author?.login ?? "someone",
    mine: raw.viewerDidAuthor,
    wantsYou: asked.includes(viewer),
    head: raw.headRefName,
    base: raw.baseRefName,
    sha: raw.headRefOid,
    createdAt: raw.createdAt,
    merged: raw.mergedAt ? { by: raw.mergedBy?.login ?? "someone", at: raw.mergedAt, sha: raw.mergeCommit?.abbreviatedOid ?? "" } : null,
    checks: (raw.last.nodes[0]?.commit.statusCheckRollup?.contexts.nodes ?? []).map((check) => checkOf(check, now)),
    reviews: [...reviews, ...asked.map((by) => ({ by, is: "waiting" as const, text: "" }))],
    talks: raw.reviewThreads.nodes.map((talk) => ({
      id: talk.id,
      path: talk.path,
      line: talk.line,
      side: talk.diffSide === "LEFT" ? ("was" as const) : ("now" as const),
      settled: talk.isResolved,
      settledBy: talk.resolvedBy?.login ?? null,
      remarks: talk.comments.nodes.map(({ id, body, createdAt, author }) => ({ id, by: author?.login ?? "someone", at: createdAt, text: body })),
    })),
    commits: raw.commits.nodes.map(({ commit: c }) => ({ sha: c.oid, short: c.abbreviatedOid, title: c.messageHeadline, by: c.author?.name ?? "someone", at: c.authoredDate })).reverse(),
    files: raw.changedFiles,
    // UNSTABLE is when only checks that aren't required fail.
    canMerge: write && raw.state === "OPEN" && !raw.isDraft && ["CLEAN", "HAS_HOOKS", "UNSTABLE"].includes(raw.mergeStateStatus),
    clashes: raw.mergeable === "CONFLICTING",
    me: viewer,
    said,
    myReview: write && raw.viewerLatestReview && REVIEWS[raw.viewerLatestReview.state] ? String(raw.viewerLatestReview.fullDatabaseId) : null,
    labels: (raw.labels?.nodes ?? []).map((label) => label.name),
    auto: Boolean(raw.autoMergeRequest),
    can: { write, edit: raw.viewerCanUpdate, auto: raw.viewerCanEnableAutoMerge, update: raw.viewerCanUpdateBranch, close: raw.viewerCanClose, reopen: raw.viewerCanReopen },
    ways: [repo.squashMergeAllowed && "squash", repo.mergeCommitAllowed && "merge", repo.rebaseMergeAllowed && "rebase"].filter((way): way is "squash" | "merge" | "rebase" => Boolean(way)),
  };
}

const WAYS = "viewerPermission squashMergeAllowed mergeCommitAllowed rebaseMergeAllowed";

export async function getPull(cwd: string, number: number | null) {
  const { github, found } = await orState(find(cwd, number), null);
  return { github, pull: found };
}

async function find(cwd: string, number: number | null): Promise<PullRequest | null> {
  if (number !== null) {
    const { viewer, repository } = await query<{ viewer: { login: string }; repository: Repo & { pullRequest: RawPull | null } }>(
      cwd,
      `query($owner: String!, $name: String!, $number: Int!) { viewer { login } repository(owner: $owner, name: $name) { ${WAYS} pullRequest(number: $number) { ${PULL} } } }`,
      { number },
    );
    return repository.pullRequest && pullOf(repository.pullRequest, viewer.login, repository);
  }
  const branch = (await git(cwd, ["branch", "--show-current"])).stdout.trim();
  if (!branch || branch === (await defaultBranch(cwd))) return null;
  const { viewer, repository } = await query<{ viewer: { login: string }; repository: Repo & { pullRequests: Nodes<RawPull & { isCrossRepository: boolean }> } }>(
    cwd,
    `query($owner: String!, $name: String!, $head: String!) { viewer { login } repository(owner: $owner, name: $name) { ${WAYS} pullRequests(headRefName: $head, first: 5, orderBy: {field: CREATED_AT, direction: DESC}) { nodes { isCrossRepository ${PULL} } } } }`,
    { head: branch },
  );
  const own = repository.pullRequests.nodes.filter((pull) => !pull.isCrossRepository);
  const open = own.find((pull) => pull.state === "OPEN");
  if (open) return pullOf(open, viewer.login, repository);
  // One that is done only counts until there is something new on the branch.
  const head = (await git(cwd, ["rev-parse", "HEAD"])).stdout.trim();
  const done = own.find((pull) => pull.state === "MERGED" && pull.headRefOid === head);
  return done ? pullOf(done, viewer.login, repository) : null;
}

type RawListed = {
  number: number; url: string; title: string; headRefName: string; updatedAt: string; viewerDidAuthor: boolean; isDraft: boolean; mergeable: string; mergeStateStatus: string; author: Who;
  reviewRequests: Nodes<{ requestedReviewer: { login?: string; name?: string } | null }>;
  latestOpinionatedReviews: Nodes<{ author: Who; state: string }> | null;
  reviewThreads: Nodes<{ isResolved: boolean }>;
  last: Nodes<{ commit: { statusCheckRollup: { state: string } | null } }>;
};
const ROLLUP: Record<string, PullListed["checks"]> = { SUCCESS: "ok", PENDING: "wait", EXPECTED: "wait", FAILURE: "bad", ERROR: "bad" };

export function listedOf(raw: RawListed, viewer: string, permission: string | null): PullListed {
  const asked = raw.reviewRequests.nodes.flatMap(({ requestedReviewer: who }) => who?.login ?? who?.name ?? []);
  return {
    number: raw.number,
    url: raw.url,
    title: raw.title,
    by: raw.author?.login ?? "someone",
    head: raw.headRefName,
    updatedAt: raw.updatedAt,
    mine: raw.viewerDidAuthor,
    wantsYou: asked.includes(viewer),
    draft: raw.isDraft,
    checks: ROLLUP[raw.last.nodes[0]?.commit.statusCheckRollup?.state ?? ""] ?? null,
    clashes: raw.mergeable === "CONFLICTING",
    canMerge: ["ADMIN", "MAINTAIN", "WRITE"].includes(permission ?? "") && !raw.isDraft && ["CLEAN", "HAS_HOOKS", "UNSTABLE"].includes(raw.mergeStateStatus),
    // Asked to look again, their earlier answer doesn't count.
    changes: (raw.latestOpinionatedReviews?.nodes ?? []).flatMap(({ author, state }) => (author && state === "CHANGES_REQUESTED" && !asked.includes(author.login) ? [author.login] : [])),
    asked,
    talks: raw.reviewThreads.nodes.filter((talk) => !talk.isResolved).length,
  };
}

export async function listPulls(cwd: string): Promise<{ github: "ok" | State; pulls: PullListed[] }> {
  const { github, found } = await orState(
    query<{ viewer: { login: string }; repository: { viewerPermission: string | null; pullRequests: Nodes<RawListed> } }>(
      cwd,
      `query($owner: String!, $name: String!) { viewer { login } repository(owner: $owner, name: $name) { viewerPermission pullRequests(states: OPEN, first: 50, orderBy: {field: UPDATED_AT, direction: DESC}) { nodes {
  number url title headRefName updatedAt viewerDidAuthor isDraft mergeable mergeStateStatus author { login }
  reviewRequests(first: 50) { nodes { requestedReviewer { ... on User { login } ... on Team { name } } } }
  latestOpinionatedReviews(first: 20) { nodes { author { login } state } }
  reviewThreads(first: 100) { nodes { isResolved } }
  last: commits(last: 1) { nodes { commit { statusCheckRollup { state } } } }
} } } }`,
    ),
    null,
  );
  return { github, pulls: (found?.repository.pullRequests.nodes ?? []).map((pull) => listedOf(pull, found!.viewer.login, found!.repository.viewerPermission)) };
}

const unquote = (path: string) => (path.startsWith('"') ? (JSON.parse(path) as string) : path);

/** Reads a diff as GitHub gives it, which has no list of its files. */
export function filesIn(diff: string): ChangedFile[] {
  return diff
    .split(/^(?=diff --git )/m)
    .filter((part) => part.startsWith("diff --git "))
    .map((part) => {
      const head = part.slice(0, Math.max(0, part.search(/^@@ /m)) || undefined);
      const line = (start: string) => new RegExp(`^${start}(.+)$`, "m").exec(head)?.[1]?.replace(/\t$/, "");
      const side = (start: string, letter: string) => {
        const found = line(start);
        return found && found !== "/dev/null" ? unquote(found).slice(letter.length) : null;
      };
      const from = line("rename from ");
      // An empty or binary file has only the first line, where both names are the same.
      const both = /^diff --git a\/(.+) b\/\1$/m.exec(head)?.[1];
      const path = (line("rename to ") && unquote(line("rename to ")!)) ?? side("\\+\\+\\+ ", "b/") ?? side("--- ", "a/") ?? both ?? "a file";
      const status = from ? "renamed" : /^new file/m.test(head) ? "added" : /^deleted file/m.test(head) ? "deleted" : "modified";
      return { path, from: from ? unquote(from) : null, status, ...hunksOf(part), byThread: false } as ChangedFile;
    });
}

export async function pullDiff(cwd: string, number: number, since: { from: string; to: string } | null = null) {
  const diff = since
    ? await gh(cwd, ["api", "-H", "Accept: application/vnd.github.diff", `repos/{owner}/{repo}/compare/${commit(since.from)}...${commit(since.to)}`], 60_000)
    : await gh(cwd, ["pr", "diff", String(number), "--color", "never"], 60_000);
  const files = filesIn(diff);
  return { files: files.slice(0, 300), more: Math.max(0, files.length - 300) };
}

const commit = (sha: string) => {
  if (!/^[0-9a-f]{7,64}$/i.test(sha)) throw new Error("That isn't a commit");
  return sha;
};

export async function choices(cwd: string) {
  const { viewer, repository } = await query<{ viewer: { login: string }; repository: { assignableUsers: Nodes<{ login: string }>; labels: Nodes<{ name: string }> | null; refs: Nodes<{ name: string }> | null } }>(
    cwd,
    `query($owner: String!, $name: String!) { viewer { login } repository(owner: $owner, name: $name) { assignableUsers(first: 100) { nodes { login } } labels(first: 100, orderBy: {field: NAME, direction: ASC}) { nodes { name } } refs(refPrefix: "refs/heads/", first: 100) { nodes { name } } } }`,
  );
  return {
    people: repository.assignableUsers.nodes.map((one) => one.login).filter((login) => login !== viewer.login),
    labels: (repository.labels?.nodes ?? []).map((one) => one.name),
    branches: (repository.refs?.nodes ?? []).map((one) => one.name),
  };
}

export async function openPull(cwd: string, pull: { title: string; body: string; draft: boolean; reviewers: string[] }) {
  const [branch, base] = [(await git(cwd, ["branch", "--show-current"])).stdout.trim(), await defaultBranch(cwd)];
  if (!branch) throw new Error("This folder isn't on a branch");
  if (branch === base) throw new Error(`A pull request needs a branch other than ${base}`);
  await push(cwd);
  const said = await withFile(pull.body, (file) =>
    gh(cwd, ["pr", "create", "--title", pull.title, "--body-file", file, "--head", branch, ...(base ? ["--base", base] : []), ...(pull.draft ? ["--draft"] : []), ...pull.reviewers.flatMap((who) => ["--reviewer", who])], 60_000),
  );
  const url = /https?:\/\/\S+\/pull\/(\d+)/.exec(said);
  return { number: Number(url?.[1] ?? 0), url: url?.[0] ?? "" };
}

/** Asks GitHub's REST, with the body in a file so that nothing in it is read as an option. */
const rest = (cwd: string, method: "POST" | "PUT" | "PATCH" | "DELETE", path: string, body: unknown = {}) =>
  withFile(JSON.stringify(body), (file) => gh(cwd, ["api", "--method", method, `repos/{owner}/{repo}/${path}`, "--input", file]));

export const editPull = (cwd: string, number: number, title: string, body: string) => rest(cwd, "PATCH", `pulls/${number}`, { title, body });
export const readyPull = (cwd: string, number: number) => gh(cwd, ["pr", "ready", String(number)]);
export const askPeople = (cwd: string, number: number, who: string[]) => rest(cwd, "POST", `pulls/${number}/requested_reviewers`, { reviewers: who });

export function actOn(cwd: string, number: number, act: PullAct) {
  switch (act.kind) {
    case "comment":
      return rest(cwd, "POST", `issues/${number}/comments`, { body: act.text });
    case "close":
      return rest(cwd, "PATCH", `pulls/${number}`, { state: "closed" });
    case "reopen":
      return rest(cwd, "PATCH", `pulls/${number}`, { state: "open" });
    case "draft":
      return gh(cwd, ["pr", "ready", String(number), "--undo"]);
    case "auto":
      return gh(cwd, ["pr", "merge", String(number), "--auto", `--${act.way}`, "--match-head-commit", commit(act.sha)]);
    case "stopAuto":
      return gh(cwd, ["pr", "merge", String(number), "--disable-auto"]);
    case "update":
      return rest(cwd, "PUT", `pulls/${number}/update-branch`, { expected_head_sha: act.sha });
    case "label":
      return act.on ? rest(cwd, "POST", `issues/${number}/labels`, { labels: [act.name] }) : rest(cwd, "DELETE", `issues/${number}/labels/${encodeURIComponent(act.name)}`);
    case "base":
      return rest(cwd, "PATCH", `pulls/${number}`, { base: act.name });
    case "takeBack":
      return rest(cwd, "PUT", `pulls/${number}/reviews/${digits(act.review)}/dismissals`, { message: "Taken back", event: "DISMISS" });
  }
}

const change = (cwd: string, text: string, fields: Record<string, string>) => gh(cwd, ["api", "graphql", ...Object.entries(fields).flatMap(([key, value]) => ["-f", `${key}=${value}`]), "-f", `query=${text}`]);
export const reply = (cwd: string, talk: string, text: string) =>
  change(cwd, "mutation($talk: ID!, $text: String!) { addPullRequestReviewThreadReply(input: {pullRequestReviewThreadId: $talk, body: $text}) { comment { id } } }", { talk, text });
export const settle = (cwd: string, talk: string, settled: boolean) => change(cwd, `mutation($talk: ID!) { ${settled ? "resolve" : "unresolve"}ReviewThread(input: {threadId: $talk}) { thread { id } } }`, { talk });

const digits = (id: string) => {
  if (!/^\d+$/.test(id)) throw new Error("That isn't a number GitHub gives");
  return id;
};
export async function logOf(cwd: string, job: string) {
  const all = await gh(cwd, ["run", "view", "--job", digits(job), "--log-failed"], 60_000);
  // Each line starts with the job, the step and the time.
  const lines = all.split("\n").map((line) => (line.split("\t").at(-1) ?? "").replace(/^\uFEFF?\d{4}-\S+Z /, "")).filter((line) => line.trim() && !/^##\[(group|endgroup)\]|^Post job cleanup/.test(line));
  const errors = lines.findIndex((line) => line.startsWith("##[error]"));
  return lines.slice(0, errors < 0 ? undefined : errors + 1).slice(-14).join("\n").replaceAll("##[error]", "");
}
export const rerun = (cwd: string, id: string) => gh(cwd, ["run", "rerun", digits(id), "--failed"]);

export const mergePull = (cwd: string, number: number, sha: string, way: "squash" | "merge" | "rebase") => gh(cwd, ["pr", "merge", String(number), `--${way}`, "--match-head-commit", sha], 60_000);

export async function review(cwd: string, number: number, sha: string, as: "comment" | "changes" | "approve", text: string, comments: ReviewComment[]) {
  const side = (one: "was" | "now") => (one === "was" ? "LEFT" : "RIGHT");
  const body = {
    commit_id: sha,
    event: { comment: "COMMENT", changes: "REQUEST_CHANGES", approve: "APPROVE" }[as],
    body: text,
    comments: comments.map((one) => ({ path: one.path, line: one.line, side: side(one.side), body: one.text, ...(one.start !== null && one.start < one.line ? { start_line: one.start, start_side: side(one.side) } : {}) })),
  };
  await rest(cwd, "POST", `pulls/${number}/reviews`, body);
}

/** Gets a pull request's commits, also from someone's fork, and says what they are called here. */
export async function fetchPull(cwd: string, number: number) {
  const ref = `refs/flowade/pull/${number}`;
  const got = await git(cwd, ["fetch", "--quiet", "origin", `+refs/pull/${number}/head:${ref}`], 120_000);
  if (!got.ok) throw new Error(`The pull request couldn't be fetched: ${lastLine(got.stderr)}`);
  return ref;
}

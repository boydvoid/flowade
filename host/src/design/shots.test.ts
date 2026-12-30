import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readDesignFile } from "./files";
import { pagesWith, shotAt, shots } from "./shots";

let repo: string;
const run = (...args: string[]) => {
  const done = Bun.spawnSync(["git", "-C", repo, "-c", "user.name=T", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", ...args]);
  if (!done.success) throw new Error(done.stderr.toString());
  return done.stdout.toString().trim();
};
const write = (path: string, text: string) => writeFileSync(join(repo, path), text);
const page = (side: string | null, path = "cart/pages/Pay.html") => (side ? (readDesignFile(`${side}${path}`, [], shotAt)?.body.toString() ?? null) : null);

beforeEach(() => {
  repo = realpathSync(mkdtempSync(join(tmpdir(), "flowade-shots-")));
  run("init", "-q", "-b", "main");
  mkdirSync(join(repo, "design/cart/pages"), { recursive: true });
  mkdirSync(join(repo, "design/components"));
  write("secret.html", "outside");
  write("design/styles.css", ":root { --go: red; }");
  write("design/components/Go.html", "<button>Öld</button>");
  write("design/components/Two.html", "<i>two</i>");
  write("design/cart/canvas.json", JSON.stringify({ frames: [{ file: "pages/Pay.html", width: 390, height: 844 }] }));
  write("design/cart/pages/Pay.html", "<title>Pay</title><Go /><Two />");
  run("add", ".");
  run("commit", "-qm", "one");
});
afterEach(() => rmSync(repo, { recursive: true, force: true }));

test("a page shows as it was, with the components it had then", async () => {
  write("design/components/Go.html", "<button>New</button>");
  const work = await shots(repo, { kind: "work" }, ["cart", "nothing"]);
  expect(page(work.was)).toContain(">Öld</button>");
  expect(page(work.was)).toContain(">two</i>");
  expect(page(work.now)).toContain(">New</button>");
  expect(work.sizes).toEqual({ "cart/pages/Pay.html": { width: 390, height: 844 } });
  expect(page(work.was, "styles.css")).toContain("--go: red");
  // Committing it, or only code, doesn't change where the same designs are shown from.
  run("commit", "-qam", "two");
  const sha = run("rev-parse", "HEAD");
  const commit = await shots(repo, { kind: "commit", sha }, []);
  expect(commit.was).toBe(work.was);
  expect(page(commit.now)).toContain(">New</button>");
  // Nothing is before the first commit.
  expect((await shots(repo, { kind: "commit", sha: run("rev-parse", "HEAD^") }, [])).was).toBe(null);
});

test("a branch is compared with where it left the base, also once it is merged", async () => {
  run("switch", "-qc", "feat");
  write("design/components/Go.html", "<button>Mine</button>");
  run("commit", "-qam", "mine");
  const sha = run("rev-parse", "HEAD");
  run("switch", "-q", "main");
  write("design/components/Two.html", "<i>theirs</i>");
  run("commit", "-qam", "theirs");
  run("switch", "-q", "feat");
  const branch = await shots(repo, { kind: "branch" }, []);
  expect([page(branch.was)!.includes("Öld"), page(branch.was)!.includes("theirs"), page(branch.now)!.includes("Mine")]).toEqual([true, false, true]);
  run("switch", "-q", "main");
  run("merge", "-q", "--no-edit", "feat");
  const pull = await shots(repo, { kind: "pull", number: 1, base: "main", sha, first: sha, from: null }, []);
  expect(page(pull.was)).toContain("Öld");
  expect(page(pull.now)).toContain("Mine");
});

test("nothing outside the design folder can be read, and only what was asked for has a place", async () => {
  const { was, now } = await shots(repo, { kind: "work" }, []);
  for (const side of [was, now]) for (const path of ["../secret.html", "..%2Fsecret.html", "cart/../../secret.html"]) expect(page(side, path)).toBe(null);
  expect(page("/0123456789abcdef/")).toBe(null);
  await expect(shots(repo, { kind: "commit", sha: "--output=x" }, [])).rejects.toThrow("isn't here");
});

test("a component is on the pages it is on by way of another one too", async () => {
  write("design/components/Go.html", "<button>New</button>");
  write("design/components/Bar.html", "<nav><Two /></nav><examples><example><Go /></example></examples>");
  write("design/cart/pages/Bar.html", "<Bar />");
  const { on } = await shots(repo, { kind: "work" }, [], ["Go", "Two", "Bar", "None"]);
  expect(on).toEqual({ Go: ["cart/pages/Pay.html"], Two: ["cart/pages/Bar.html", "cart/pages/Pay.html"], Bar: ["cart/pages/Bar.html"], None: [] });
  // One that is gone was on the pages that had it, and a commit is read the same way.
  rmSync(join(repo, "design/components/Go.html"));
  const gone = await shots(repo, { kind: "work" }, [], ["Go"]);
  expect([gone.on, gone.sizes["cart/pages/Pay.html"]]).toEqual([{ Go: ["cart/pages/Pay.html"] }, { width: 390, height: 844 }]);
  run("add", ".");
  run("commit", "-qm", "two");
  expect((await shots(repo, { kind: "commit", sha: run("rev-parse", "HEAD") }, [], ["Two"])).on.Two).toHaveLength(2);
  // Two that have each other don't go round forever.
  expect(pagesWith("A", new Map([["components/A.html", ["B"]], ["components/B.html", ["A"]], ["x/pages/P.html", ["B"]]]))).toEqual(["x/pages/P.html"]);
});

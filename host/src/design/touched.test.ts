import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { changedBy, designsNamed, designsWritten } from "./touched";

let root: string;
const put = (path: string, at: number) => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), "x");
  utimesSync(join(root, path), at, at);
};
beforeEach(() => {
  root = realpathSync(mkdtempSync(join(tmpdir(), "flowade-touched-")));
  for (const path of ["design/styles.css", "design/components/Button.html", "design/pair/pages/Code.html", "src/a.ts", "src/b.ts"]) put(path, 100);
});
afterEach(() => rmSync(root, { recursive: true, force: true }));
const at = (...paths: string[]) => paths.map((path) => join(root, path));

test("the design files a command names, from wherever its shell is", () => {
  expect(designsNamed("sed -i '' s/a/b/ design/components/Button.html", root)).toEqual(at("design/components/Button.html"));
  // An earlier command went to the design folder. A page's links aren't what is written.
  expect(designsNamed(`cat > components/New.html <<'E'\n<link href="../../styles.css"><a href="Other.html">\nE`, root)).toEqual(at("design/components/New.html"));
  expect(designsNamed(`cd ${root}/design/pair && cat > pages/One.html; cat > pages/Two.html`, "/elsewhere")).toEqual(at("design/pair/pages/One.html", "design/pair/pages/Two.html"));
  // Code that mentions a component isn't work on it.
  expect(designsNamed("cat > src/a.ts <<'E'\n// As design/components/Button.html\nE\ncat > design/pair/pages/Code.html", root)).toEqual(at("design/pair/pages/Code.html"));
  expect(designsNamed("cat > src/a.ts <<'E'\n// As design/components/Button.html\n", root)).toEqual([]);
  expect(designsNamed("cat src/a.ts src/index.html; bun test", root)).toEqual([]);
});

test("a command that is still being written", () => {
  expect(designsWritten(String.raw`{"command":"cd design\ncat > components/New.html <<'E'\n<b class=\"x`, root)).toEqual(at("design/components/New.html"));
  expect(designsWritten(String.raw`{"command":"cd design\ncat > components/Ne`, root)).toEqual([]);
});

test("what it changed, whether it says so or not", () => {
  put("design/pair/pages/Code.html", 300);
  put("design/components/Button.html", 200);
  put("src/a.ts", 250);
  expect(changedBy("python3 make.py", root, 150_000)).toEqual(at("design/components/Button.html", "design/pair/pages/Code.html"));
  expect(changedBy("sed -i '' s/a/b/ src/a.ts src/b.ts", root, 220_000)).toEqual(at("src/a.ts", "design/pair/pages/Code.html"));
  expect(changedBy("cat design/styles.css", root, 400_000)).toEqual([]);
  // Another agent's, or a checkout's.
  expect(changedBy("bun test", root, 150_000, false)).toEqual([]);
  expect(changedBy("cat > components/Button.html", root, 150_000, false)).toEqual(at("design/components/Button.html"));
  expect(changedBy("git checkout main", root, 150_000)).toEqual([]);
});

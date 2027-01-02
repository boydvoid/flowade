import { expect, test } from "bun:test";
import type { FileDiff, Item, Thread, ToolKind } from "@shared/protocol";
import { afterItem, afterThread, changeIn, followWork, lookOf, setWork, useAtWork, workFrom, type Work } from "./at-work";

const diff = (path: string, patch: string): FileDiff => ({ path, added: 1, removed: 1, patch });
const PAGE = "design/pairing/pages/Compare.html";
const HEADING = diff(PAGE, "@@ -10,3 +10,3 @@\n <main>\n-  <h1>Same?</h1>\n+  <h1>Same on your Mac?</h1>\n </main>");
const ROUNDER = diff("design/components/Button.html", "@@ -2,4 +2,4 @@\n   .button {\n     color: red;\n-    border-radius: 4px;\n+    border-radius: 99px;\n   }");
let n = 0;
const tool = (kind: ToolKind, target: string | null, change: FileDiff | null = null, id = `t${n++}`) =>
  ({ type: "tool", id, kind, title: "Did", target, status: "running", diff: change, output: null }) as Item;
const running = { status: "running", attention: null } as const;
const after = (...items: Item[]) => items.reduce((work, item) => afterItem(work, item, "/app"), afterThread(null, running)!);

test("a change says which line it is on, or what its rule is for", () => {
  expect(changeIn(HEADING)).toEqual({ spot: { line: 11 }, styles: false });
  expect(changeIn(ROUNDER)).toEqual({ spot: { selector: ".button" }, styles: true });
  expect(changeIn(diff(PAGE, "@@ -1,2 +1,3 @@\n   }\n+  .code b:nth-child(4) { margin-left: 9px; }\n   .go {"))).toEqual({ spot: { selector: ".code b:nth-child(4)" }, styles: true });
  // An edit of one line comes without its rule.
  expect(changeIn(diff(PAGE, "@@ -4,1 +4,1 @@\n-    border-radius: 4px;\n+    border-radius: 99px;"))).toEqual({ spot: { said: "border-radius: 99px;" }, styles: true });
  // A script isn't styles.
  expect(changeIn(diff(PAGE, "@@ -1,1 +1,1 @@\n-  open();\n+  close();")).styles).toBe(false);
});

test("the shape follows the kind of step", () => {
  const is = (...step: Parameters<typeof tool>) => lookOf(tool(...step) as never)[0];
  expect(is("write", PAGE)).toBe("layout");
  expect(is("write", "src/app.ts")).toBe("draw");
  expect(is("edit", PAGE, HEADING)).toBe("draw");
  expect(is("edit", "design/components/Button.html", ROUNDER)).toBe("paint");
  expect(is("edit", "design/styles.css")).toBe("paint");
  expect(is("run", "bun test")).toBe("run");
});

test("it stays on its page while it thinks and tests, and leaves for other work", () => {
  const work = after(tool("edit", PAGE, HEADING), tool("run", "ls"), tool("read", "src/app.ts"), tool("edit", "design/styles.css"));
  expect(work).toMatchObject({ is: "paint", file: `/app/${PAGE}`, spot: { line: 11 } });
  // Changing a component is still for the page it was on.
  expect(afterItem(work, tool("edit", "design/components/Button.html", ROUNDER), "/app")).toMatchObject({ file: "/app/design/components/Button.html", page: `/app/${PAGE}` });
  expect(afterItem(work, tool("edit", "src/app.ts"), "/app")).toMatchObject({ file: null, page: null, spot: null });
});

test("a step that ends doesn't take over from the one after it", () => {
  const first = tool("read", "a.ts", null, "first");
  const work = after(first, tool("search", "b"));
  expect(afterItem(work, { ...first, status: "done" } as Item, "/app")).toBe(work);
});

test("how the thread stands comes first", () => {
  const work: Work = after(tool("edit", PAGE, HEADING));
  const asking = afterThread(work, { status: "needsYou", attention: { kind: "approval", approvalId: "a", title: "", text: "" } })!;
  expect(asking).toMatchObject({ is: "ask", file: `/app/${PAGE}` });
  expect(afterThread(asking, running)).toMatchObject({ is: "think", file: `/app/${PAGE}` });
  expect(afterThread(work, { status: "needsYou", attention: { kind: "problem", text: "" } })?.is).toBe("failed");
  expect(afterThread(work, { status: "done", attention: null })?.is).toBe("done");
  expect(afterThread(null, { status: "done", attention: null })).toBeNull();
  // The next turn starts clean.
  expect(afterThread(afterThread(work, { status: "done", attention: null }), running)).toMatchObject({ is: "think", file: null });
});

test("a thread that already worked is picked up from its last message on", () => {
  const user = { type: "user", id: "u", text: "", at: "" } as Item;
  expect(workFrom({ ...running, cwd: "/app" } as Thread, [tool("edit", PAGE, HEADING), user, tool("run", "ls")])).toMatchObject({ is: "run", file: null });
});

test("an agent is in the place for what it does", () => {
  expect(after().at).toBeNull();
  expect(after(tool("read", "src/a.ts")).at).toBe("code");
  expect(after(tool("edit", "design/pair/pages/Code.html")).at).toBe("design");
  expect(after(tool("edit", "src/components/design/canvas.tsx")).at).toBe("code");
  expect(after(tool("fetch", "https://a.b")).at).toBe("web");
  const design = tool("edit", "design/styles.css");
  // Reading leaves it where it is, and changing something else moves it.
  expect(after(design, tool("read", "src/a.ts"), tool("search", "b")).at).toBe("design");
  expect(after(design, tool("edit", "src/a.ts")).at).toBe("code");
});

test("a document is beside what is on the screen, whatever its name looks like", () => {
  const design = afterThread(null, running)!;
  const wrote = { ...tool("write", "v1.2 / plan.md"), title: "Wrote an artifact" } as Item;
  expect(afterItem(design, wrote, "/app")).toMatchObject({ is: "draw", at: design.at, file: null, page: null });
});

test("a command that writes a page is on that page", () => {
  const command = (status: string, files?: string[]) => ({ ...tool("run", "cat > design/pairing/pages/Compare.html", null, "c"), status, files }) as Item;
  const page = `/app/${PAGE}`;
  // While it is still being written.
  const work = afterThread(null, running)!;
  setWork("t", work);
  followWork("t", { type: "step", kind: "run", target: null, files: [page] }, "/app");
  expect(useAtWork.getState().byThread.t).toMatchObject({ is: "run", file: page, page });
  // What it changed is known at its end, and the step after it stays as it is.
  const after = afterItem(afterItem(afterItem(work, command("running"), "/app"), tool("search", "x"), "/app"), command("done", ["/app/design/components/Button.html", page]), "/app");
  expect(after).toMatchObject({ is: "search", file: page, at: "design" });
  // Code it changed takes it away, and only looking at something doesn't.
  expect(afterItem(after, { ...command("done", ["/app/src/a.ts"]), id: "d" } as Item, "/app")).toMatchObject({ file: null, page: null, at: "code" });
  expect(afterItem(after, { ...command("done"), id: "e" } as Item, "/app")).toMatchObject({ file: page });
});

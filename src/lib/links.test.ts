import { expect, mock, test } from "bun:test";

mock.module("./browser", () => ({ openWeb: () => {} }));
const { inFolder } = await import("./links");
const { readLink } = await import("./read-link");

test("a link is a website, a file with maybe a line, or nothing", () => {
  expect(readLink("https://a.co/x#y")).toEqual({ url: "https://a.co/x#y" });
  expect(readLink("src/app.ts")).toEqual({ path: "src/app.ts", line: null });
  expect(readLink("app.ts:12")).toEqual({ path: "app.ts", line: 12 });
  expect(readLink("./src/app.ts:12:4")).toEqual({ path: "src/app.ts", line: 12 });
  expect(readLink("/r/app.ts#L7-L9")).toEqual({ path: "/r/app.ts", line: 7 });
  expect(readLink("file:///r/a%20b.md")).toEqual({ path: "/r/a b.md", line: null });
  for (const nothing of ["#top", "", "javascript:alert(1)", "data:text/html,x"]) expect(readLink(nothing)).toBeNull();
});

test("a file belongs to the deepest folder that holds it", () => {
  const folders = ["/r", "/r/web", "/x"];
  expect(inFolder("/r/web/a.ts", folders)).toEqual({ root: "/r/web", path: "a.ts" });
  expect(inFolder("/r/a.ts", folders)).toEqual({ root: "/r", path: "a.ts" });
  expect(inFolder("design/styles.css", folders)).toEqual({ root: "/r", path: "design/styles.css" });
  expect(inFolder("/rest/a.ts", folders)).toBeNull();
});

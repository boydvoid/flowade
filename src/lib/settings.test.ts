// Run with `bun test src/lib`. The settings as the window has them, and the look they give.
import { expect, test } from "bun:test";
import { Settings } from "@shared/settings";
const store = new Map<string, string>();
(globalThis as any).window = globalThis; (globalThis as any).localStorage ??= { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) };
const { changed } = await import("./settings");
const { lookOf, ownStyles, readableOn } = await import("./appearance");
const plain = Settings.parse({});

test("light and dark follow the Mac, in the theme FlowADE comes with", () => {
  expect(lookOf(plain, "Shop")).toEqual({ theme: "pure", mode: "system", colors: {} });
});

test("a change leaves the rest of its section as it was", () => {
  const next = changed(plain, { appearance: { mode: "dark" }, editor: { minimap: true } });
  expect(next.appearance).toEqual({ ...plain.appearance, mode: "dark" });
  expect(next.editor).toEqual({ wrapLines: false, minimap: true });
  // One that can't be is no change.
  expect(changed(plain, { appearance: { mode: "dusk" as "dark" } })).toBe(plain);
});

test("a project's look is on top of the one every project has", () => {
  const next = changed(plain, { appearance: { mode: "dark" }, projects: { Shop: { theme: "pond" } } });
  expect(lookOf(next, "Shop")).toEqual({ theme: "pond", mode: "dark", colors: {} });
  expect(lookOf(next, "FlowADE").theme).toBe("pure");
  expect(lookOf(next, null).theme).toBe("pure");
  expect(changed(next, { projects: { Shop: null } }).projects).toEqual({});
});

test("a project's colors are for the side they were picked for", () => {
  expect(ownStyles({})).toBe("");
  const css = ownStyles({ light: { accent: "#ff5500" } });
  expect(css).toContain("(prefers-color-scheme: light)");
  expect(css).toContain("--accent: #ff5500;");
  expect(css).toContain("--accent-ink:");
  expect(css).not.toContain("dark");
});

test("what is written on a color can be read", () => {
  expect([readableOn("#ffe94d"), readableOn("#1d2a8a"), readableOn("#ffffff"), readableOn("#000000")]).toEqual(["#000000", "#ffffff", "#000000", "#ffffff"]);
});

import { expect, test } from "bun:test";
import { isNewer, latestVersion, versionParts } from "./updates";

test("versions compare by their numbers", () => {
  expect(versionParts("2.1.340 (Claude Code)")).toEqual([2, 1, 340]);
  expect(isNewer("2.1.355", "2.1.340")).toBe(true);
  expect(isNewer("2.1.340", "2.1.340 (Claude Code)")).toBe(false);
  expect(isNewer("2.2", "2.1.999")).toBe(true);
  expect(isNewer("2.1.9", "2.1.10")).toBe(false);
});

test("the newest version comes from the registry, and is unknown when it can't be reached", async () => {
  const ok = (async () => new Response(JSON.stringify({ version: "9.9.9" }))) as unknown as typeof fetch;
  expect(await latestVersion("claude", ok)).toBe("9.9.9");
  expect(await latestVersion("nothing", ok)).toBeNull();
});

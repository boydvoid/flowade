import { expect, test } from "bun:test";
import { safetyReason } from "./safety";

test("Claude Code's safety checks are explained", () => {
  // As Claude Code 2.1.356 words them.
  const said = (reason: string) => safetyReason(reason, "safetyCheck");
  expect(said("Dangerous rm operation on working directory or its ancestor: /tmp/work")).toContain("the folder the thread works in");
  expect(said("Dangerous rm operation on '*': Claude Code can't follow the directory changes in this command, so it can't tell what that would remove")).toContain("changes folder");
  expect(said("Dangerous rm operation on statically-unresolvable target: command substitution output")).toContain("isn't known until it runs");
  expect(said("Dangerous rm operation on critical path: /")).toContain("system folder");
  expect(said("Dangerous rm operation of a new kind")).toBe("Dangerous rm operation of a new kind");
  expect(said("Claude requested permissions to edit a sensitive file")).toBe("Claude requested permissions to edit a sensitive file");
  expect(safetyReason("Dangerous rm operation", "rule")).toBeNull();
  expect(safetyReason(undefined, "safetyCheck")).toBeNull();
});

const FOLLOW = "Dangerous rm operation on 'k/*': Claude Code can't follow the directory changes in this command, so it can't tell what that would remove";
const PROJECT = "Dangerous rm operation on working directory or its ancestor: /tmp/work";

test("A check inside a compound command is explained too", () => {
  expect(safetyReason(FOLLOW, "subcommandResults")).toContain("changes folder");
  expect(safetyReason(PROJECT, "subcommandResults")).toContain("the folder the thread works in");
  expect(safetyReason("Matched a rule", "subcommandResults")).toBeNull();
});

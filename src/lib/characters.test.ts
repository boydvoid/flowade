// Run with `bun test src/lib`. Which character each agent has.
import { expect, test } from "bun:test";
import { CHARACTERS, characterOf, ownCharacter, sameCharacter } from "@shared/characters";
const store = new Map<string, string>();
(globalThis as any).window = globalThis; (globalThis as any).localStorage ??= { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) };
const { BODY_SHAPES, drawnOf, TOP_SHAPES } = await import("./characters");

const KNOWN = ["claude", "codex", "antigravity", "gemini", "opencode", "cursor", "copilot", "qwen", "goose", "pi"];

test("there are well over a hundred, and the agents FlowADE finds all differ", () => {
  expect(CHARACTERS).toHaveLength(144);
  const own = KNOWN.map((agent) => ownCharacter(agent));
  expect(own.filter((one, i) => own.findIndex((other) => sameCharacter(one, other)) !== i)).toEqual([]);
  expect(own[0]).toEqual({ body: "sun", top: "none" });
});

test("an agent that isn't known gets one nobody has, always the same", () => {
  const one = ownCharacter("something-new");
  expect(ownCharacter("something-new")).toEqual(one);
  expect(KNOWN.some((agent) => sameCharacter(ownCharacter(agent), one))).toBe(false);
  // Another account of an agent is still that agent, and a name that only begins like one isn't.
  expect(ownCharacter("claude-work")).toEqual(ownCharacter("claude"));
  expect(ownCharacter("pilot")).not.toEqual(ownCharacter("pi"));
});

test("what the person picked goes before its own", () => {
  const ghost = { body: "ghost", top: "crown" } as const;
  expect(characterOf("codex", { codex: ghost })).toEqual(ghost);
  expect(characterOf("codex-work", { codex: ghost })).toEqual(ghost);
  expect(characterOf("claude", { codex: ghost })).toEqual(ownCharacter("claude"));
});

test("each stands on the ground with its eyes on its body", () => {
  for (const one of CHARACTERS) {
    const { eyes, body } = drawnOf(one);
    expect(BODY_SHAPES[one.body].path && TOP_SHAPES[one.top]).toBeTruthy();
    expect(eyes.y).toBeGreaterThan(6);
    expect(eyes.y).toBeLessThan(13);
    expect(body.high * 14.5 + body.down).toBeCloseTo(14.5);
  }
});

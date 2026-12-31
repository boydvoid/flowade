// The characters agents have: a body, and what is on top of it (design/characters). Their shapes are in src/lib/characters.ts.
import { z } from "zod";

export const BODIES = ["dome", "block", "ball", "sun", "pear", "gem", "hex", "ghost", "clover", "cup", "saucer", "hill"] as const;
export const TOPS = ["none", "antenna", "feelers", "cat", "bear", "bunny", "horns", "sprout", "crown", "flame", "halo", "hat"] as const;
export const Character = z.object({ body: z.enum(BODIES), top: z.enum(TOPS) });
export type Character = z.infer<typeof Character>;

/** Which one each agent comes with, by its provider's id. No two are the same. */
const OWN: Record<string, readonly [Character["body"], Character["top"]]> = {
  gemini: ["dome", "feelers"],
  aider: ["dome", "horns"],
  junie: ["dome", "sprout"],
  rovo: ["dome", "antenna"],
  codex: ["block", "antenna"],
  openhands: ["block", "hat"],
  zed: ["block", "cat"],
  tabnine: ["block", "bunny"],
  antigravity: ["ball", "none"],
  devin: ["ball", "halo"],
  kimi: ["ball", "cat"],
  claude: ["sun", "none"],
  cody: ["sun", "hat"],
  goose: ["pear", "flame"],
  roo: ["pear", "bunny"],
  "amazon-q": ["pear", "crown"],
  gptme: ["pear", "none"],
  amp: ["gem", "flame"],
  augment: ["gem", "crown"],
  warp: ["gem", "none"],
  opencode: ["hex", "sprout"],
  kilo: ["hex", "bear"],
  grok: ["hex", "horns"],
  qodo: ["hex", "none"],
  qwen: ["ghost", "bunny"],
  windsurf: ["ghost", "flame"],
  kiro: ["ghost", "none"],
  pi: ["clover", "crown"],
  crush: ["clover", "bear"],
  replit: ["clover", "none"],
  copilot: ["cup", "hat"],
  continue: ["cup", "none"],
  trae: ["cup", "feelers"],
  letta: ["cup", "bear"],
  cline: ["saucer", "antenna"],
  droid: ["saucer", "feelers"],
  jules: ["saucer", "hat"],
  cursor: ["hill", "none"],
  vibe: ["hill", "cat"],
  plandex: ["hill", "flame"],
};

/** "claude" for "claude-work" too. Null for an agent that isn't known here. */
const known = (agent: string) => (agent in OWN ? agent : (Object.keys(OWN).find((one) => agent.startsWith(`${one}-`)) ?? null));

export const sameCharacter = (a: Character, b: Character) => a.body === b.body && a.top === b.top;

/** Every character there is. */
export const CHARACTERS: Character[] = BODIES.flatMap((body) => TOPS.map((top) => ({ body, top })));
/** Those no known agent comes with. */
const FREE = CHARACTERS.filter((one) => !Object.values(OWN).some(([body, top]) => sameCharacter(one, { body, top })));

/** The character an agent comes with. One that isn't known gets one that is free, always the same. */
export function ownCharacter(agent: string): Character {
  const name = known(agent);
  if (name) return { body: OWN[name]![0], top: OWN[name]![1] };
  let sum = 7;
  for (const letter of agent) sum = (sum * 31 + letter.charCodeAt(0)) >>> 0;
  return FREE[sum % FREE.length]!;
}

/** The character an agent has: the one the person picked, or its own. */
export function characterOf(agent: string, picked: Record<string, Character>): Character {
  return picked[agent] ?? picked[known(agent) ?? agent] ?? ownCharacter(agent);
}

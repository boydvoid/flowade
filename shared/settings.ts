// The settings, as they are in settings.json (host/src/settings.ts). The host checks the file with
// this, and the window what the host sends. What isn't known here is kept in the file as it is.
import { z } from "zod";
import { Character } from "./characters";
import { AgentSwitches } from "./extensions";

/** FlowADE's themes, by their names in src/styles/themes.css. The first is the default. */
export const THEME_IDS = ["pure", "classic", "tide", "transit", "multitrack", "greenbar", "cyanotype", "riso", "pond", "folio", "clear"] as const;
export const ThemeId = z.enum(THEME_IDS);
export type ThemeId = z.infer<typeof ThemeId>;

/** Light or dark, or as the system has it. */
export const LightOrDark = z.enum(["system", "light", "dark"]);
export type LightOrDark = z.infer<typeof LightOrDark>;

const Color = z.string().regex(/^#[0-9a-f]{6}$/i, "not a color");
/** The colors of a theme that a project can change. */
export const OwnColors = z.looseObject({ window: Color.optional(), screen: Color.optional(), text: Color.optional(), accent: Color.optional() });
export type OwnColors = z.infer<typeof OwnColors>;

/** How FlowADE looks in one project. What isn't here is the same as in every project. */
export const ProjectLook = z.looseObject({
  theme: ThemeId.optional(),
  mode: LightOrDark.optional(),
  colors: z.looseObject({ light: OwnColors.optional(), dark: OwnColors.optional() }).optional(),
  /** Skills and hooks that are on or off only here. */
  agents: AgentSwitches.optional(),
});
export type ProjectLook = z.infer<typeof ProjectLook>;

/** What agents may do through External access. */
export const ExternalSettings = z.object({
  /** The local MCP server. Off: threads don't get it and outside CLIs are refused. */
  enabled: z.boolean(),
  read: z.boolean(),
  write: z.boolean(),
  link: z.boolean(),
  /** Off: every deletion waits for the person's approval. */
  deleteFreely: z.boolean(),
  /** Use the browser tabs. Only for threads in FlowADE. */
  browser: z.boolean(),
  /** Sites every thread may use without asking, as origins such as "https://example.com". */
  sites: z.array(z.string()),
});
export type ExternalSettings = z.infer<typeof ExternalSettings>;

const Appearance = z.looseObject({
  theme: ThemeId.default("pure"),
  mode: LightOrDark.default("system"),
  /** Where you write to an agent: the agent itself, or a plain box. */
  agents: z.enum(["character", "plain"]).default("character"),
});
const Editor = z.looseObject({ wrapLines: z.boolean().default(false), minimap: z.boolean().default(false) });
/** A change in one column or two. "auto" goes by the room there is. */
const Changes = z.looseObject({
  view: z.enum(["auto", "one", "sides"]).default("auto"),
  /** Designs as pictures, beside each other or one over the other, or as their lines. */
  designs: z.enum(["sides", "over", "lines"]).default("sides"),
});
const Access = z.looseObject({
  enabled: z.boolean().default(true),
  read: z.boolean().default(true),
  write: z.boolean().default(true),
  link: z.boolean().default(true),
  deleteFreely: z.boolean().default(false),
  browser: z.boolean().default(true),
  sites: z.array(z.string()).default([]),
});
const Links = z.looseObject({ openInFlowADE: z.boolean().default(true) });
const Artifacts = z.looseObject({ theme: z.string().default("") });

export const Settings = z.looseObject({
  appearance: Appearance.prefault({}),
  editor: Editor.prefault({}),
  changes: Changes.prefault({}),
  links: Links.prefault({}),
  /** The theme of artifacts that have none of their own, by its id. Empty is FlowADE's. */
  artifacts: Artifacts.prefault({}),
  externalAccess: Access.prefault({}),
  /** Skills and hooks that were switched on or off, by the agent. The agents' own files don't change. */
  agents: AgentSwitches.default({}),
  /** The characters the person picked, by the agent. The others have their own. */
  characters: z.record(z.string(), Character).default({}),
  /** By the project's name, and what is switched only there by its folder. */
  projects: z.record(z.string(), ProjectLook).default({}),
});
export type Settings = z.infer<typeof Settings>;

/** Some settings, each with its new value. A project with null goes back to what every project has, and an agent's character to its own. */
export const SettingsPatch = z.object({
  appearance: z.record(z.string(), z.unknown()).optional(),
  editor: z.record(z.string(), z.unknown()).optional(),
  changes: z.record(z.string(), z.unknown()).optional(),
  links: z.record(z.string(), z.unknown()).optional(),
  artifacts: z.record(z.string(), z.unknown()).optional(),
  externalAccess: z.record(z.string(), z.unknown()).optional(),
  agents: AgentSwitches.optional(),
  characters: z.record(z.string(), Character.nullable()).optional(),
  projects: z.record(z.string(), ProjectLook.nullable()).optional(),
});
export type SettingsPatch = z.infer<typeof SettingsPatch>;

/** The characters with some changed. One with null is the agent's own again. */
export function withCharacters(now: Settings["characters"], patch: SettingsPatch["characters"]): Settings["characters"] {
  return Object.fromEntries(Object.entries({ ...now, ...patch }).flatMap(([agent, one]) => (one ? [[agent, one]] : [])));
}

/** Reads the text of the file. What is wrong with it is said so the person can put it right. */
export function readSettings(text: string): { settings: Settings; error: null } | { settings: null; error: string } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { settings: null, error: "It can’t be read. Look for a missing or extra comma, quote or bracket." };
  }
  const read = Settings.safeParse(raw);
  if (read.success) return { settings: read.data, error: null };
  return { settings: null, error: explain(read.error.issues[0]!, raw) };
}

function explain(issue: z.core.$ZodIssue, raw: unknown): string {
  const path = issue.path.map(String);
  if (!path.length) return "The file has to begin with { and end with }.";
  const value = path.reduce<unknown>((at, key) => (at as Record<string, unknown> | undefined)?.[key], raw);
  const name = `“${path.join(" → ")}”`;
  if (issue.code === "invalid_value") return `${name} can’t be ${JSON.stringify(value)}. It is one of ${issue.values.join(", ")}.`;
  if (issue.code === "invalid_format") return `${name} isn’t a color. Write it as #1b1b1f.`;
  if (issue.code === "invalid_type") {
    const wants = { boolean: "true or false", string: "text in quotes", object: "a group, in { }", record: "a group, in { }", array: "a list, in [ ]" } as Record<string, string>;
    return `${name} has to be ${wants[issue.expected] ?? issue.expected}.`;
  }
  return `${name} isn’t right.`;
}

// Skills and hooks, in the one form FlowADE has for every agent. Each adapter in host/src/adapters
// fills it in from the agent's own files, which stay as they are. An agent added later does the same,
// and the message box, the threads and the settings show what it has.
import { z } from "zod";

/** Where a skill or a hook comes from. */
export const ExtensionSource = z.object({
  /** "agent" comes with the agent itself, or is set by an organization. */
  kind: z.enum(["project", "personal", "plugin", "agent"]),
  /** The plugin's name, or what else says more than the kind. */
  name: z.string().nullable(),
});
export type ExtensionSource = z.infer<typeof ExtensionSource>;

export const Skill = z.object({
  /** What is typed after the slash, and what its switch is kept under. */
  name: z.string(),
  description: z.string(),
  /** What can be written after its name, such as "[reason for the change]". */
  hint: z.string().nullable(),
  source: ExtensionSource,
  /** Its SKILL.md, when the agent says. */
  path: z.string().nullable(),
  /** As the agent's own settings have it, before FlowADE's switches. */
  on: z.boolean(),
});
export type Skill = z.infer<typeof Skill>;

export const Hook = z.object({
  /** The same each time the agent lists it, wherever it stands by then. Its switch is kept under this. */
  id: z.string(),
  /** Where it stands now, for an agent that keeps trust by that. Another hook can take its place. */
  place: z.string().optional(),
  /** The agent's own name for when it runs, such as "PreToolUse". */
  event: z.string(),
  /** What it is limited to, such as "Bash". */
  matcher: z.string().nullable(),
  /** What it runs, in full. */
  command: z.string(),
  /** What it ran when the person last trusted it, for a hook that changed since. Left out when FlowADE never saw that. */
  was: z.string().optional(),
  source: ExtensionSource,
  /** The file it is written in. */
  path: z.string().nullable(),
  /** As the agent's own settings have it, before FlowADE's switches. */
  on: z.boolean(),
  /** Whether the person said it may run. Null when the agent doesn't ask for that. */
  trust: z.enum(["trusted", "untrusted", "changed"]).nullable(),
  /** The agent doesn't trust its project yet, so trusting the hook does that too. The project's own settings for the agent then count. */
  trustsProject: z.boolean().optional(),
  /** Another one once the hook is changed. Trusting it is for this version only. */
  version: z.string().nullable(),
  /** Set by an organization, so it can't be switched off. */
  fixed: z.boolean(),
});
export type Hook = z.infer<typeof Hook>;

/** Everything one agent has in one folder. */
export const Extensions = z.object({
  skills: z.array(Skill),
  hooks: z.array(Hook),
  /** What FlowADE can switch for this agent. "all": its hooks only go on or off together. */
  switches: z.object({ skills: z.boolean(), hooks: z.enum(["each", "all", "none"]) }),
  /** What the agent couldn't read, in words for the person. */
  problems: z.array(z.string()),
});
export type Extensions = z.infer<typeof Extensions>;

/** The switch for all hooks of an agent whose hooks only go together. */
export const ALL_HOOKS = "*";

/** What the person switched, by a skill's name and a hook's id. What isn't here is as the agent has it. */
export const Switches = z.looseObject({
  skills: z.record(z.string(), z.boolean()).optional(),
  hooks: z.record(z.string(), z.boolean()).optional(),
});
export type Switches = z.infer<typeof Switches>;

/** By the agent's id, such as "claude". */
export const AgentSwitches = z.record(z.string(), Switches);
export type AgentSwitches = z.infer<typeof AgentSwitches>;

type Held = { agents?: AgentSwitches; projects: Record<string, { agents?: AgentSwitches }> };

type Folders = { name: string; folders: string[] };

/** What a project's own switches are kept under in the settings: its folder, as two projects can have the same name. */
export const switchesKey = ({ name, folders }: Folders) => folders[0] ?? name;

/** An agent's switches in one project: those for every project, with the project's own on top. */
export function switchesFor(settings: Held, project: Folders | null, agent: string): Required<Pick<Switches, "skills" | "hooks">> {
  const every = settings.agents?.[agent];
  const own = project === null ? undefined : settings.projects[switchesKey(project)]?.agents?.[agent];
  return { skills: { ...every?.skills, ...own?.skills }, hooks: { ...every?.hooks, ...own?.hooks } };
}

export const isSkillOn = (skill: Skill, switches: Switches) => switches.skills?.[skill.name] ?? skill.on;

export const isHookOn = (hook: Hook, switches: Switches) => hook.fixed || (switches.hooks?.[ALL_HOOKS] !== false && (switches.hooks?.[hook.id] ?? hook.on));

/** The skill or command a message begins with: "/df-commit the docs" is "df-commit". A path such as "/Users/me" is none. */
export function calledIn(text: string): { name: string; rest: string } | null {
  const [, name, rest] = /^\/([\w][\w:.-]*)(?:\s+([\s\S]*))?$/.exec(text.trim()) ?? [];
  return name ? { name, rest: rest?.trim() ?? "" } : null;
}

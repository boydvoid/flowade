// The agents' skills and hooks in the window: what each agent has, which of them are on, and switching them
// (shared/extensions.ts). The switches are in settings.json, and the agents' own files stay as they are.
import { useQuery } from "@tanstack/react-query";
import { ALL_HOOKS, isHookOn, isSkillOn, switchesFor, switchesKey, type ExtensionSource, type Extensions, type Hook, type Skill, type Switches } from "@shared/extensions";
import type { Project } from "@shared/protocol";
import type { Settings } from "@shared/settings";
import { hostCall } from "./host";
import { changeLook, changeSettings, useSettings } from "./settings";

export const extensionsKey = ["extensions"] as const;

/** Where an agent looks for skills and hooks: a thread's folder, a project's, or neither. */
export type Where = { providerId: string; threadId?: string | null; projectId?: string | null };

export const extensionsQuery = ({ providerId, threadId = null, projectId = null }: Where) => ({
  queryKey: [...extensionsKey, providerId, threadId, projectId],
  queryFn: async () => (await hostCall("extensions.list", { providerId, threadId, projectId })).extensions,
  // They are files that can change at any time, and listing them starts the agent for a moment.
  staleTime: 20_000,
});

/** The skills that are on for an agent, each name once. */
export function useSkills(where: Where | null, project: Project | null, enabled: boolean) {
  const found = useQuery({ ...extensionsQuery(where ?? { providerId: "" }), enabled: enabled && where !== null });
  const settings = useSettings((s) => s.settings);
  const switches = where && found.data?.switches.skills ? switchesFor(settings, project, where.providerId) : {};
  const names = new Set<string>();
  const skills = (found.data?.skills ?? []).filter((skill) => isSkillOn(skill, switches) && !names.has(skill.name) && names.add(skill.name));
  return { skills, looking: found.isLoading, failed: found.isError };
}

const KINDS: ExtensionSource["kind"][] = ["project", "personal", "plugin", "agent"];
export const bySource = (a: { source: ExtensionSource }, b: { source: ExtensionSource }) => KINDS.indexOf(a.source.kind) - KINDS.indexOf(b.source.kind);
export const SOURCE_NAMES: Record<ExtensionSource["kind"], string> = { project: "This project", personal: "Personal", plugin: "Plugins", agent: "Comes with the agent" };

// ── When hooks run ──

const MOMENTS: [name: string, events: string[]][] = [
  ["When a session begins", ["sessionstart"]],
  ["Before your message", ["userpromptsubmit"]],
  ["Before the model answers", ["preinvocation", "premodelrequest"]],
  ["Before a step", ["pretooluse"]],
  ["When a step needs your OK", ["permissionrequest"]],
  ["After a step", ["posttooluse", "posttoolusefailure"]],
  ["After the model answers", ["postinvocation", "postmodelrequest"]],
  ["When an agent is started", ["subagentstart"]],
  ["When an agent finishes", ["subagentstop"]],
  ["Before compacting", ["precompact"]],
  ["After compacting", ["postcompact"]],
  ["When you press Stop", ["interrupt"]],
  ["When the turn ends", ["stop"]],
  ["When the session ends", ["sessionend"]],
];

/** When a hook runs, in words, and its place in a turn. One FlowADE doesn't know has the agent's own name. */
export function momentOf(event: string): { name: string; at: number } {
  const at = MOMENTS.findIndex(([, events]) => events.includes(event.toLowerCase()));
  return at === -1 ? { name: `On ${event}`, at: MOMENTS.length } : { name: MOMENTS[at]![0], at };
}

/** Whether it runs around a step, which it can be limited to some of. */
export const isAroundStep = (event: string) => /^(pretooluse|permissionrequest|posttooluse|posttoolusefailure)$/i.test(event);

/** What a hook is limited to, in words where it is only a list of names: "^(Bash|Edit)$" is "Bash, Edit". */
export function limitOf({ event, matcher }: Hook): string {
  if (!matcher || matcher === "*" || matcher === ".*") return isAroundStep(event) ? "Every step" : "";
  return (/^\^?\(?([\w|]+)\)?\$?$/.exec(matcher)?.[1] ?? matcher).replaceAll("|", ", ");
}

// ── Switches ──

/** One switch: a skill, a hook, or all hooks of an agent whose hooks only go together. */
export type Switched = { agent: string } & ({ skill: Skill } | { hook: Hook } | { all: true });

const place = (one: Switched) => ("skill" in one ? { kind: "skills" as const, key: one.skill.name } : { kind: "hooks" as const, key: "hook" in one ? one.hook.id : ALL_HOOKS });
const own = (one: Switched) => ("skill" in one ? one.skill.on : "hook" in one ? one.hook.on : true);

/** How it stands in a project, or in every project that has no switch of its own. */
export function isOn(settings: Settings, project: Project | null, one: Switched): boolean {
  const switches = switchesFor(settings, project, one.agent);
  return "skill" in one ? isSkillOn(one.skill, switches) : "hook" in one ? isHookOn(one.hook, switches) : switches.hooks[ALL_HOOKS] !== false;
}

const word = (on: boolean) => (on ? "on" : "off");

/** Where it stands otherwise than what the page shows: "Off in Shop" for every project, or "Off here, on elsewhere" for one. */
export function differing(settings: Settings, project: Project | null, projects: Project[], one: Switched, who = ""): string | null {
  const every = isOn(settings, null, one);
  // One of the project's own is nowhere else.
  if (("skill" in one ? one.skill : "hook" in one ? one.hook : null)?.source.kind === "project") return null;
  if (project !== null) return isOn(settings, project, one) === every ? null : `${every ? "Off" : "On"}${who} here, ${word(every)} elsewhere`;
  const others = projects.filter((other) => isOn(settings, other, one) !== every).map(({ name }) => name);
  return others.length ? `${every ? "Off" : "On"}${who} in ${others.join(", ")}` : null;
}

/** `switches` with one set, or with none for it when null. */
function having(switches: Switches | undefined, one: Switched, on: boolean | null): Switches {
  const { kind, key } = place(one);
  const { [key]: _, ...rest } = switches?.[kind] ?? {};
  return { ...switches, [kind]: on === null ? rest : { ...rest, [key]: on } };
}

/** Switches it for one project, or for every one. What is as it would be anyway isn't kept. */
export function setSwitch(project: Project | null, one: Switched, on: boolean): Promise<void> {
  const { settings } = useSettings.getState();
  if (project === null) return changeSettings({ agents: { [one.agent]: having(settings.agents[one.agent], one, on === own(one) ? null : on) } });
  const key = switchesKey(project);
  const look = settings.projects[key]?.agents;
  const agents = { ...look, [one.agent]: having(look?.[one.agent], one, on === isOn(settings, null, one) ? null : on) };
  const any = Object.values(agents).some((switches) => Object.values(switches).some((group) => group && Object.keys(group).length));
  return changeLook(key, { agents: any ? agents : undefined });
}

// ── The settings page ──

export type SkillRow = { name: string; description: string; source: ExtensionSource; has: Record<string, Skill> };

/** The agents' skills by name, as an agent has the one it calls that. */
export function skillRows(agents: { id: string; extensions: Extensions }[]): SkillRow[] {
  const rows = new Map<string, SkillRow>();
  for (const { id, extensions } of agents)
    for (const skill of extensions.skills) {
      const row = rows.get(skill.name);
      if (!row) rows.set(skill.name, { name: skill.name, description: skill.description, source: skill.source, has: { [id]: skill } });
      else row.has[id] ??= skill;
    }
  return [...rows.values()].sort((a, b) => bySource(a, b) || a.name.localeCompare(b.name));
}

/** Hooks an agent leaves out until the person says they may run. */
export const needsTrust = (hook: Hook) => (hook.trust === "untrusted" || hook.trust === "changed") && hook.version !== null;

/** A command to tell hooks apart by: '"/opt/node/bin/node" "/Users/me/.codex/hooks/guard.ts"' is "node ~/.codex/hooks/guard.ts". Never for one the person has to judge. */
export function atAGlance(command: string): string {
  return command
    .replace(/^("?)\/(?:[^"\s]*\/)?bin\/([\w.-]+)\1(?=\s)/, "$2")
    .replace(/(["']?)\/(?:Users|home)\/[^/\s"']+(\/[^\s"']*)\1/g, "~$2");
}

/** Two commands in parts: what both begin and end with, and what is in between in each. */
export function compared(was: string, now: string): { start: string; was: string; now: string; end: string } {
  const [a, b] = [was.split(/(?<=\s)/), now.split(/(?<=\s)/)];
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let end = 0;
  while (end < a.length - start && end < b.length - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++;
  return { start: a.slice(0, start).join(""), was: a.slice(start, a.length - end).join(""), now: b.slice(start, b.length - end).join(""), end: end ? a.slice(-end).join("") : "" };
}

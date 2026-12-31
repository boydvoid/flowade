// What the person decided about hooks: which they left out, and what the trusted ones ran. An agent only keeps
// a fingerprint of that, so once a hook changes, this is what FlowADE can show the new command beside.
import type { Hook } from "../../shared/extensions";
import type { Store } from "./store";

/** Commands by the agent, then the hook's place, which stays while its command changes. */
const TRUSTED_HOOKS = "hooks.trusted";

/** The versions the person had left out of a message, by the agent, then the hook's id. */
const LEFT_OUT = "hooks.leftOut";

type LeftOut = Record<string, Record<string, string[]>>;

const leftOut = (store: Store): LeftOut => JSON.parse(store.setting(LEFT_OUT) ?? "{}");

export const leftOutIds = (store: Store, agent: string) => Object.keys(leftOut(store)[agent] ?? {});

export const isLeftOut = (store: Store, agent: string, { id, version }: Hook) => version !== null && Boolean(leftOut(store)[agent]?.[id]?.includes(version));

/** Until the person trusts it in FlowADE. */
export function leaveOut(store: Store, agent: string, hooks: Hook[]) {
  const all = leftOut(store);
  const own = (all[agent] ??= {});
  for (const { id, version } of hooks) if (version) own[id] = [...new Set([...(own[id] ?? []), version])];
  store.setSetting(LEFT_OUT, JSON.stringify(all));
}

export function letIn(store: Store, agent: string, ids: string[]) {
  const all = leftOut(store);
  for (const id of ids) delete all[agent]?.[id];
  store.setSetting(LEFT_OUT, JSON.stringify(all));
}

/** An agent's hooks as the person decided about them in FlowADE: with what the changed ones ran before, and none trusted that they left out. */
export function withBefore(store: Store, agent: string, listed: Hook[]): Hook[] {
  // Codex starts to trust a project by itself, and with that a hook it had the trust of from before.
  const hooks = listed.map((hook) => (hook.trust === "trusted" && !hook.fixed && isLeftOut(store, agent, hook) ? { ...hook, trust: "untrusted" as const } : hook));
  const all: Record<string, Record<string, string>> = JSON.parse(store.setting(TRUSTED_HOOKS) ?? "{}");
  const known = { ...all[agent] };
  let fresh = false;
  for (const { id, place = id, trust, command } of hooks) {
    if (trust !== "trusted" || known[place] === command) continue;
    known[place] = command;
    fresh = true;
  }
  if (fresh) store.setSetting(TRUSTED_HOOKS, JSON.stringify({ ...all, [agent]: known }));
  return hooks.map((hook) => {
    const was = known[hook.place ?? hook.id];
    return hook.trust === "changed" && was !== undefined ? { ...hook, was } : hook;
  });
}

// What a hook did, as a line in a thread. The same words for every agent, whose names for when a hook
// runs are nearly the same. A hook that ran and had nothing to say has no line.
import type { ItemOf } from "../../../shared/protocol";
import { tail } from "./diff";

type HookItem = ItemOf<"hook">;

const WHEN: Record<string, string> = {
  sessionstart: "as the session began",
  sessionend: "as the session ended",
  userpromptsubmit: "before your message",
  preinvocation: "before the model answered",
  postinvocation: "after the model answered",
  premodelrequest: "before the model answered",
  postmodelrequest: "after the model answered",
  interrupt: "as you pressed Stop",
  pretooluse: "before a step",
  permissionrequest: "before a step",
  posttooluse: "after a step",
  posttoolusefailure: "after a step",
  precompact: "before compacting",
  postcompact: "after compacting",
  subagentstart: "as an agent was started",
  subagentstop: "as an agent finished",
  stop: "as the turn ended",
};

const BLOCKED: Record<string, (agent: string) => string> = {
  userpromptsubmit: () => "A hook stopped this message",
  pretooluse: () => "A hook blocked a step",
  permissionrequest: () => "A hook blocked a step",
  precompact: () => "A hook stopped compacting",
  subagentstop: () => "A hook kept an agent going",
  stop: (agent) => `A hook kept ${agent} going`,
};

/** `agent` is how it is called in a sentence, such as "Claude". */
export function hookItem(agent: string, hook: Pick<HookItem, "id" | "outcome" | "event" | "command"> & { text: string }): HookItem {
  const event = hook.event.toLowerCase();
  const when = WHEN[event];
  const title =
    hook.outcome === "blocked"
      ? (BLOCKED[event]?.(agent) ?? `A hook stopped ${agent}`)
      : `${hook.outcome === "failed" ? "A hook failed" : "A message from a hook"}${when ? ` ${when}` : ""}`;
  return { type: "hook", ...hook, title, text: tail(hook.text.trim()) ?? "" };
}

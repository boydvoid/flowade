// Skills and hooks of every agent, with their switches (design/components/SkillsSettings.html). Each agent keeps
// its own, and FlowADE only leaves out what is off when it starts one.
import { Fragment, useRef, useState } from "react";
import { useMutation, useQueries, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Check, ChevronDown, Search } from "lucide-react";
import type { Extensions, Hook } from "@shared/extensions";
import { PERSONAL_PROJECT } from "@shared/protocol";
import { HookCommand } from "@/components/agents/hooks";
import { shortName, useRunnableProviders } from "@/components/agents/composer";
import { Menu } from "@/components/menu";
import { useInOrder } from "@/components/project-pick";
import { Button, Spinner } from "@/components/ui";
import { differing, extensionsKey, extensionsQuery, isOn, limitOf, momentOf, needsTrust, setSwitch, skillRows, SOURCE_NAMES, type Switched } from "@/lib/extensions";
import { hostCall } from "@/lib/host";
import { useSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";
import { Switch } from "./external-page";

type Agent = { id: string; name: string; extensions: Extensions };

const joined = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]);

export function SkillsPage() {
  const projects = useInOrder().filter((p) => p.id !== PERSONAL_PROJECT);
  const [projectId, setProjectId] = useState<string | null>(null);
  const project = projects.find((p) => p.id === projectId) ?? null;
  const settings = useSettings((s) => s.settings);
  const { usable, loading } = useRunnableProviders();
  const found = useQueries({ queries: usable.map((p) => extensionsQuery({ providerId: p.id, projectId })) });
  const [query, setQuery] = useState("");
  const hooksAt = useRef<HTMLElement>(null);

  const agents = usable.flatMap((p, i): Agent[] => (found[i]?.data ? [{ id: p.id, name: shortName(p, p.id), extensions: found[i].data }] : []));
  const looking = loading || found.some((one) => one.isLoading);
  const failed = usable.flatMap((p, i) => (found[i]?.error ? [`${shortName(p, p.id)}'s couldn't be listed: ${found[i].error.message}`] : []));
  const problems = [...failed, ...agents.flatMap(({ name, extensions }) => extensions.problems.map((text) => `${name}: ${text}`))];
  const onlyListed = agents.filter(({ extensions: { switches } }) => !switches.skills && switches.hooks === "none").map(({ name }) => `${name}'s`);

  const wanted = query.trim().toLowerCase();
  const finds = (...texts: (string | null)[]) => !wanted || texts.some((text) => text?.toLowerCase().includes(wanted));
  const skills = skillRows(agents).filter((row) => finds(row.name, row.description));
  const hooks = agents
    .flatMap((agent) => agent.extensions.hooks.map((hook) => ({ agent, hook, moment: momentOf(hook.event) })))
    .filter(({ agent, hook, moment }) => finds(hook.command, hook.matcher, moment.name, agent.name))
    .sort((a, b) => a.moment.at - b.moment.at);
  const moments = [...new Set(hooks.map(({ moment }) => moment.name))];
  const waiting = agents.flatMap((agent) => {
    const many = agent.extensions.hooks.filter((hook) => needsTrust(hook) && isOn(settings, project, { agent: agent.id, hook })).length;
    return many ? [many === 1 ? `A ${agent.name} hook waits for your trust` : `${many} ${agent.name} hooks wait for your trust`] : [];
  });
  const flip = (one: Switched, label: string) => (
    <Switch label={label} on={isOn(settings, project, one)} onChange={(on) => void setSwitch(project, one, on)} />
  );
  const differs = (one: Switched, who?: string) => {
    const words = differing(settings, project, projects, one, who);
    return words && <span className="text-[12px] text-accent">{words}</span>;
  };

  return (
    <div className="@container flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <h1 className="m-0 text-[22px] font-semibold tracking-[-0.015em]">Skills and hooks</h1>
        <Menu
          align="right"
          width={240}
          entries={[
            { key: "every", label: "Every project", checked: !project, onSelect: () => setProjectId(null) },
            ...(projects.length ? [{ kind: "header" as const, label: "Only in" }] : []),
            ...projects.map((p) => ({ key: p.id, label: p.name, checked: p === project, onSelect: () => setProjectId(p.id) })),
          ]}
          trigger={({ toggle }) => (
            <Button onClick={toggle} title="Which projects the switches are for">
              <span className="font-normal text-ink-2">For</span> {project?.name ?? "Every project"} <ChevronDown size={13} strokeWidth={1.75} className="text-ink-3" />
            </Button>
          )}
        />
      </div>
      <p className="m-0 mt-1.5 leading-[1.5] text-ink-2">
        Switches hold in FlowADE only, from the next message on.
        {onlyListed.length > 0 && ` ${joined(onlyListed)} are only listed, as FlowADE can't switch them.`}
      </p>
      {waiting.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-warn">
          <AlertTriangle size={14} strokeWidth={1.75} className="shrink-0" />
          <span>{joined(waiting)}</span>
          <Button className="ml-1" onClick={() => (hooksAt.current?.querySelector("[data-untrusted]") ?? hooksAt.current)?.scrollIntoView({ block: "center", behavior: "smooth" })}>
            Show
          </Button>
        </div>
      )}
      {problems.map((text) => (
        <p key={text} className="m-0 mt-2 text-[12.5px] leading-[1.5] text-bad select-text">
          {text}
        </p>
      ))}
      <label className="mt-5 flex h-9 items-center gap-2 rounded-control border border-line-control bg-lifted px-3 focus-within:border-accent focus-within:ring-1 focus-within:ring-accent">
        <Search size={14} strokeWidth={1.75} className="shrink-0 text-ink-3" />
        <input
          value={query}
          placeholder="Search skills and hooks"
          aria-label="Search skills and hooks"
          onChange={(event) => setQuery(event.target.value)}
          className="min-w-0 flex-1 bg-transparent text-ink outline-none select-text placeholder:text-ink-3"
        />
      </label>

      <div className="mt-6 grid" style={{ gridTemplateColumns: `minmax(0, 1fr) repeat(${agents.length}, minmax(60px, 92px))` }}>
        <h2 className="sticky -top-8 z-10 m-0 flex h-9 items-center border-b border-line-strong bg-surface text-[15px] font-semibold">Skills</h2>
        {agents.map((agent) => (
          <div key={agent.id} className="sticky -top-8 z-10 flex h-9 min-w-0 items-center justify-center border-b border-line-strong bg-surface font-semibold">
            <span className="truncate">{agent.name}</span>
          </div>
        ))}
        {skills.map((row, i) => (
          <Fragment key={row.name}>
            {row.source.kind !== skills[i - 1]?.source.kind && <h3 className="col-span-full m-0 pt-4 text-[12px] font-medium text-ink-2">{SOURCE_NAMES[row.source.kind]}</h3>}
            <div className="min-w-0 border-b border-line py-2 pr-5">
              <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
                <b className="min-w-0 font-semibold wrap-anywhere text-ink select-text">{row.name}</b>
                {agents.map((agent) => {
                  const skill = agent.extensions.switches.skills && row.has[agent.id];
                  return skill && <Fragment key={agent.id}>{differs({ agent: agent.id, skill }, ` for ${agent.name}`)}</Fragment>;
                })}
              </div>
              <p title={row.description} className="m-0 truncate text-[12.5px] leading-[1.5] text-ink-2">
                {row.description}
              </p>
            </div>
            {agents.map((agent) => {
              const skill = row.has[agent.id];
              return (
                <div key={agent.id} className="flex items-center justify-center border-b border-line">
                  {!skill ? null : agent.extensions.switches.skills ? (
                    flip({ agent: agent.id, skill }, `${row.name} in ${agent.name}`)
                  ) : skill.on ? (
                    <Check size={15} strokeWidth={1.75} aria-label={`${agent.name} has it`} className="text-ink-2" />
                  ) : (
                    <span className="text-[12px] text-ink-2">Off</span>
                  )}
                </div>
              );
            })}
          </Fragment>
        ))}
      </div>
      {skills.length === 0 && (
        <p className="m-0 py-6 text-ink-2">{looking ? "Looking for skills…" : wanted ? "No skill matches." : usable.length ? "Your agents have no skills here." : "Connect an agent under Providers first."}</p>
      )}

      <section ref={hooksAt} className="mt-10 flex flex-col">
        <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2">
          <h2 className="m-0 mr-auto text-[15px] font-semibold">Hooks, in the order they run</h2>
          {agents
            .filter(({ extensions }) => extensions.switches.hooks === "all")
            .map((agent) => (
              <span key={agent.id} className="flex items-center gap-2.5">
                {differs({ agent: agent.id, all: true })}
                Run {agent.name}'s hooks
                {flip({ agent: agent.id, all: true }, `Run ${agent.name}'s hooks`)}
              </span>
            ))}
          {agents
            .filter(({ extensions }) => extensions.switches.hooks === "all")
            .map(({ id, name }) => (
              <p key={id} className="m-0 w-full text-[12.5px] leading-[1.5] text-ink-2">
                Turning {name}'s hooks off also stops guards and tools that its plugins add, which {name} doesn't list here.
              </p>
            ))}
        </div>
        <ol className="m-0 flex list-none flex-col p-0">
          {moments.map((name) => (
            <li
              key={name}
              className="relative pb-5 pl-6 before:absolute before:top-[5px] before:left-0.5 before:size-2.5 before:rounded-full before:bg-accent not-last:after:absolute not-last:after:top-[19px] not-last:after:bottom-0 not-last:after:left-[6.5px] not-last:after:w-px not-last:after:bg-line-strong"
            >
              <b className="font-semibold">{name}</b>
              {hooks
                .filter(({ moment }) => moment.name === name)
                .map(({ agent, hook }) => (
                  <HookRow key={`${agent.id}:${hook.place ?? hook.id}`} agent={agent} hook={hook} projectId={projectId} off={agent.extensions.switches.hooks !== "none" && !isOn(settings, project, { agent: agent.id, hook })}>
                    {agent.extensions.switches.hooks === "each" &&
                      (hook.fixed ? (
                        <span className="text-[12px] text-ink-2">Set by your organization</span>
                      ) : (
                        <>
                          {differs({ agent: agent.id, hook })}
                          {flip({ agent: agent.id, hook }, `${hook.command} in ${agent.name}`)}
                        </>
                      ))}
                  </HookRow>
                ))}
            </li>
          ))}
        </ol>
        {hooks.length === 0 && <p className="m-0 text-ink-2">{looking ? "Looking for hooks…" : wanted ? "No hook matches." : "Your agents have no hooks here."}</p>}
      </section>
    </div>
  );
}

function HookRow({ agent, hook, projectId, off, children }: { agent: Agent; hook: Hook; projectId: string | null; off: boolean; children: React.ReactNode }) {
  const client = useQueryClient();
  const trust = useMutation({
    mutationFn: () => hostCall("extensions.trust", { providerId: agent.id, projectId, hooks: [{ id: hook.id, version: hook.version! }] }),
    onSettled: () => client.invalidateQueries({ queryKey: extensionsKey }),
  });
  const untrusted = needsTrust(hook);
  return (
    <div data-untrusted={untrusted || undefined} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-4 gap-y-0.5 py-1.5 leading-[1.6] @min-[620px]:grid-cols-[84px_104px_minmax(0,1fr)_auto]">
      <span title={hook.path ?? undefined}>{agent.name}</span>
      <span className="min-w-0 wrap-anywhere text-ink-2">{limitOf(hook)}</span>
      <div className={cn("min-w-0 @max-[620px]:order-last @max-[620px]:col-span-full", off && "opacity-60")}>
        <HookCommand hook={hook} brief />
        {hook.source.kind === "project" && (
          <p className="m-0 text-[12px] text-ink-2">Only this project{hook.trustsProject && `. Trusting it also makes ${agent.name} trust the project and use the settings the project has for it.`}</p>
        )}
        {trust.error && <p className="m-0 text-[12px] text-bad select-text">{trust.error.message}</p>}
      </div>
      <span className="flex min-h-[22px] flex-wrap items-center justify-end gap-3">
        {untrusted && (
          <>
            <span className="text-[12px] text-warn">{hook.trust === "changed" ? "Changed" : "New"}</span>
            <Button className="-my-1" disabled={trust.isPending} aria-busy={trust.isPending} onClick={() => trust.mutate()}>
              {trust.isPending && <Spinner />}
              Trust
            </Button>
          </>
        )}
        {children}
      </span>
    </div>
  );
}

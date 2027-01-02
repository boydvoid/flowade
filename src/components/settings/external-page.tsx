// External access: the local MCP server
// that lets agent CLIs read and change FlowADE's own projects and notes.
import { useState, type ReactNode } from "react";
import { AlertTriangle, Check, Copy } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ExternalSettings } from "@shared/protocol";
import { Badge, Button } from "@/components/ui";
import { hostCall } from "@/lib/host";

const externalKey = ["external"] as const;

export function Switch({
  on,
  disabled,
  label,
  onChange,
}: {
  on: boolean;
  disabled?: boolean;
  label: string;
  onChange: (on: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={`reach relative flex h-[18px] w-[30px] shrink-0 items-center rounded-full p-[2px] transition-colors disabled:opacity-50 ${
        on ? "justify-end bg-accent" : "justify-start bg-line-control"
      }`}
    >
      <span className="size-[14px] rounded-full bg-lifted shadow-[0_1px_2px_var(--shadow)]" />
    </button>
  );
}

function Row({ title, detail, children, last }: { title: ReactNode; detail: ReactNode; children?: ReactNode; last?: boolean }) {
  return (
    <div className={`flex min-h-[52px] items-center gap-4 px-3.5 py-2.5 ${last ? "" : "border-b border-line"}`}>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-ink">{title}</span>
        <span className="text-[12px] leading-[1.45] text-ink-3">{detail}</span>
      </div>
      {children}
    </div>
  );
}

const RIGHTS: { key: Exclude<keyof ExternalSettings, "sites">; title: string; detail: string }[] = [
  { key: "read", title: "Read projects, notes and boards", detail: "Search, list and open." },
  { key: "write", title: "Create and edit notes and cards", detail: "Each edit to a note is kept in its history, so it can be undone. Cards are how agents keep their task list on the board." },
  { key: "link", title: "Link a thread to a note or design", detail: "The link shows in the thread's details and on the note." },
  {
    key: "deleteFreely",
    title: "Delete without asking",
    detail: "While this is off, every deletion waits for your approval in the thread, or in the Inbox for a CLI outside FlowADE.",
  },
  {
    key: "browser",
    title: "Use the browser",
    detail: "Threads in FlowADE can open and use web pages in its browser tabs, with your sign-ins there. They ask before each new site, except with Full access.",
  },
];

export function ExternalPage() {
  const client = useQueryClient();
  const external = useQuery({
    queryKey: externalKey,
    queryFn: () => hostCall("external.get", {}),
    // "Using it now" follows threads starting and stopping.
    refetchInterval: 5_000,
  });
  const set = useMutation({
    mutationFn: (patch: Partial<ExternalSettings>) => hostCall("external.set", patch),
    onMutate: (patch) =>
      client.setQueryData(externalKey, (data: typeof external.data) =>
        data ? { ...data, settings: { ...data.settings, ...patch } } : data,
      ),
    onSettled: () => client.invalidateQueries({ queryKey: externalKey }),
  });
  const [copied, setCopied] = useState(false);
  const settings = external.data?.settings;
  const on = settings?.enabled ?? false;

  const copy = async () => {
    if (!external.data) return;
    await navigator.clipboard.writeText(external.data.command);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <>
      <div className="flex flex-col gap-1.5 pb-2">
        <h1 className="m-0 text-[22px] font-semibold tracking-[-0.015em]">External access</h1>
        <p className="m-0 leading-[1.5] text-ink-2">
          Agents can read and change your projects and notes through a local MCP server. It reads the same database
          file the app does, so nothing leaves this device.
        </p>
      </div>

      {external.error && (
        <div className="flex items-center gap-2 rounded-card bg-bad-soft px-3.5 py-2.5 text-bad">
          <AlertTriangle size={15} strokeWidth={1.75} />
          <span className="flex-1">{external.error.message}</span>
        </div>
      )}

      <section className="flex flex-col overflow-hidden rounded-card border border-line bg-lifted">
        <Row
          title="Local MCP server"
          detail="Runs inside the agent host while FlowADE is open. Threads started here get it automatically."
        >
          <Switch label="Local MCP server" on={on} disabled={!settings} onChange={(value) => set.mutate({ enabled: value })} />
        </Row>
        <Row
          last
          title={
            <code className="block truncate font-mono text-[12px] text-ink select-text" title={external.data?.command}>
              {external.data?.command ?? "…"}
            </code>
          }
          detail="Add this command as a stdio MCP server to a CLI you run outside FlowADE. It works while FlowADE is open."
        >
          <Button icon={copied ? Check : Copy} disabled={!external.data} onClick={() => void copy()}>
            {copied ? "Copied" : "Copy"}
          </Button>
        </Row>
      </section>

      <h2 className="m-0 pt-4 text-[13px] font-semibold text-ink">What agents may do</h2>
      <section className={`flex flex-col overflow-hidden rounded-card border border-line bg-lifted ${on ? "" : "opacity-60"}`}>
        {RIGHTS.map((right, index) => (
          <Row key={right.key} title={right.title} detail={right.detail} last={index === RIGHTS.length - 1}>
            <Switch
              label={right.title}
              on={Boolean(settings?.[right.key])}
              disabled={!on || (right.key === "deleteFreely" && !settings?.write)}
              onChange={(value) => set.mutate({ [right.key]: value })}
            />
          </Row>
        ))}
      </section>

      {Boolean(settings?.sites.length) && (
        <>
          <h2 className="m-0 pt-4 text-[13px] font-semibold text-ink">Sites agents may use without asking</h2>
          <section className="flex flex-col overflow-hidden rounded-card border border-line bg-lifted">
            {settings!.sites.map((site, index, list) => (
              <div key={site} className={`flex h-11 items-center gap-4 px-3.5 ${index === list.length - 1 ? "" : "border-b border-line"}`}>
                <span className="min-w-0 flex-1 truncate text-ink select-text">{site.replace(/^https:\/\//, "")}</span>
                <Button aria-label={`Remove ${site}`} onClick={() => set.mutate({ sites: list.filter((other) => other !== site) })}>
                  Remove
                </Button>
              </div>
            ))}
          </section>
        </>
      )}

      <h2 className="m-0 pt-4 text-[13px] font-semibold text-ink">Using it now</h2>
      <section className="flex flex-col overflow-hidden rounded-card border border-line bg-lifted">
        {external.data?.clients.length ? (
          external.data.clients.map((entry, index, list) => (
            <Row
              key={entry.name}
              title={entry.name}
              last={index === list.length - 1}
              detail={
                entry.threads === null
                  ? "Connected from outside FlowADE"
                  : `${entry.threads} ${entry.threads === 1 ? "thread" : "threads"}${entry.active ? "" : ", idle"}`
              }
            >
              <Badge tone={entry.active ? "accent" : "neutral"}>{entry.active ? "Active" : "Idle"}</Badge>
            </Row>
          ))
        ) : (
          <p className="m-0 px-3.5 py-4 text-[12.5px] text-ink-3">
            {on ? "No agent is connected right now." : "The server is off, so no agent can connect."}
          </p>
        )}
      </section>
    </>
  );
}

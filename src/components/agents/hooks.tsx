// The agent's hooks in a thread: what one said, under the step it is about, and the question before a
// message goes whether hooks may run (design/components/HookLine.html and TrustHooks.html).
import { useLayoutEffect, useRef, useState } from "react";
import { AlertTriangle, Check, MessageSquareText, ShieldX, ShieldQuestion, type LucideIcon } from "lucide-react";
import type { Hook } from "@shared/extensions";
import type { ItemOf } from "@shared/protocol";
import { Button, Spinner } from "@/components/ui";
import { atAGlance, compared, limitOf, momentOf, needsTrust, SOURCE_NAMES } from "@/lib/extensions";
import { cn } from "@/lib/utils";

const OUTCOMES: Record<ItemOf<"hook">["outcome"], { icon: LucideIcon; tone: string }> = {
  blocked: { icon: ShieldX, tone: "text-bad" },
  failed: { icon: AlertTriangle, tone: "text-warn" },
  message: { icon: MessageSquareText, tone: "text-accent" },
};

/** One that blocked something, failed or has a message. `under`: it belongs to the step above it. */
export function HookLine({ item, under }: { item: ItemOf<"hook">; under: boolean }) {
  const { icon: Icon, tone } = OUTCOMES[item.outcome];
  const said = useRef<HTMLParagraphElement>(null);
  const [cut, setCut] = useState(false);
  const [open, setOpen] = useState(false);
  useLayoutEffect(() => {
    const el = said.current!;
    const look = () => !open && setCut(el.scrollHeight > el.clientHeight + 1);
    look();
    const watch = new ResizeObserver(look);
    watch.observe(el);
    return () => watch.disconnect();
  }, [open, item.text]);
  return (
    <div className={cn("flex min-w-0 items-start gap-2", under && "-mt-1.5 ml-[21px]")}>
      <Icon size={13} strokeWidth={1.75} className={cn("mt-[3px] shrink-0", tone)} />
      <div className="min-w-0 flex-1 text-[12.5px] leading-[1.5]">
        <p ref={said} className={cn("m-0 wrap-anywhere whitespace-pre-wrap text-ink select-text", !open && "line-clamp-4")}>
          <b className={cn("font-semibold", tone)}>
            {item.title}
            {item.text && "."}
          </b>{" "}
          {item.text}
        </p>
        {(cut || open) && (
          <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="text-ink-2 underline underline-offset-2 hover:text-ink">
            {open ? "Show less" : "Show all"}
          </button>
        )}
      </div>
    </div>
  );
}

const CODE = "font-mono text-[12px] leading-[1.6] break-words whitespace-pre-wrap text-ink select-text";

/**
 * What a hook runs. One that changed has the command it was trusted with above it, with what differs marked.
 * `brief`: in a list, where one that waits for trust is still whole.
 */
export function HookCommand({ hook, brief = false }: { hook: Hook; brief?: boolean }) {
  if (brief && !needsTrust(hook)) return <code title={hook.command} className={CODE}>{atAGlance(hook.command)}</code>;
  if (hook.trust !== "changed" || hook.was === undefined) return <code className={CODE}>{hook.command}</code>;
  if (hook.was === hook.command)
    return (
      <div className="flex min-w-0 flex-col gap-1">
        <code className={CODE}>{hook.command}</code>
        <p className="m-0 text-[12px] text-ink-2">The command is the same. When it runs, or for how long, is what changed.</p>
      </div>
    );
  const parts = compared(hook.was, hook.command);
  const line = (label: string, middle: string, tone: string) => (
    <>
      <dt className="pt-px text-[12px] text-ink-2">{label}</dt>
      <dd className="m-0 min-w-0">
        <code className={CODE}>
          {parts.start}
          {middle && <mark className={cn("rounded-xs text-ink", tone)}>{middle}</mark>}
          {parts.end}
        </code>
      </dd>
    </>
  );
  return (
    <dl className="m-0 grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1">
      {line("Was", parts.was, "bg-bad-soft")}
      {line("Now", parts.now, "bg-ok-soft")}
    </dl>
  );
}

/** Asks whether hooks may run before the message above goes. Once answered it is a line. */
export function TrustHooks({ item, agentName, onTrust }: { item: ItemOf<"trust">; agentName: string; onTrust: (itemId: string, trust: boolean) => Promise<unknown> }) {
  const [going, setGoing] = useState<boolean | null>(null);
  const many = item.hooks.length > 1;
  const count = many ? `${item.hooks.length} hooks` : "a hook";
  if (item.state !== "waiting") {
    const Icon = item.state === "trusted" ? Check : ShieldQuestion;
    return (
      <div className="flex items-start gap-2 py-1 text-[12.5px] leading-[1.45] text-ink-2">
        <Icon size={13} strokeWidth={1.75} className="mt-[2px] shrink-0 text-ink-3" />
        <p className="m-0">
          {item.state === "trusted"
            ? `You trusted ${count}.`
            : item.state === "skipped"
              ? `Sent without ${count}. FlowADE asks again when ${many ? "one changes" : "it changes"}.`
              : "This message wasn't sent. Send it again to go on."}
        </p>
      </div>
    );
  }
  const answer = (trust: boolean) => {
    setGoing(trust);
    void onTrust(item.id, trust).catch(() => {}).finally(() => setGoing(null));
  };
  return (
    <section aria-label="Hooks to trust" className="@container flex flex-col rounded-card border border-line-strong bg-lifted p-4 shadow-panel">
      <h3 className="m-0 text-[15px] font-semibold text-ink">{many ? "Trust these hooks?" : "Trust this hook?"}</h3>
      <p className="m-0 mt-1 leading-[1.5] text-ink-2">
        {agentName} leaves {many ? "them" : "it"} out until you do. Your message waits for your answer.
      </p>
      <ul className="m-0 mt-3 flex list-none flex-col p-0">
        {item.hooks.map((hook) => (
          <li key={hook.place ?? hook.id} className="grid gap-x-4 gap-y-1.5 border-t border-line py-3 @min-[440px]:grid-cols-[160px_minmax(0,1fr)]">
            <div className="min-w-0 leading-[1.5]">
              <b className="font-semibold text-ink">{momentOf(hook.event).name}</b> <span className="wrap-anywhere text-ink-2">{limitOf(hook)}</span>
              <p className={cn("m-0 text-[12px]", hook.trust === "changed" ? "text-warn" : "text-ink-2")} title={hook.path ?? undefined}>
                {hook.trust === "changed" ? "Changed" : "New"}, {hook.source.kind === "plugin" && hook.source.name ? `from ${hook.source.name}` : SOURCE_NAMES[hook.source.kind].toLowerCase()}
              </p>
            </div>
            <HookCommand hook={hook} />
          </li>
        ))}
      </ul>
      {item.hooks.some((hook) => hook.trustsProject) && (
        <p className="m-0 mb-3 border-t border-line pt-3 leading-[1.5] text-ink-2">
          {agentName} doesn't trust this project yet. Trusting {many ? "these hooks" : "the hook"} trusts the project too, so {agentName} also uses the settings the project has for it.
        </p>
      )}
      <div className="mt-1 flex flex-wrap justify-end gap-2">
        <Button disabled={going !== null} aria-busy={going === false} onClick={() => answer(false)}>
          {going === false && <Spinner />}
          {many ? "Send without them" : "Send without it"}
        </Button>
        <Button variant="primary" disabled={going !== null} aria-busy={going === true} onClick={() => answer(true)}>
          {going === true && <Spinner />}
          Trust and send
        </Button>
      </div>
    </section>
  );
}

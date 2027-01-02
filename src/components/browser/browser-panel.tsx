// A browser tab: the address bar, back, forward and reload, find in page, and the page.
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ChevronDown, ChevronUp, Code, Copy, Eraser, ExternalLink, Globe, Link, MoreHorizontal, RotateCw, X, type LucideIcon } from "lucide-react";
import { AgentIcon } from "@/components/agent-icon";
import { Menu } from "@/components/menu";
import { askConfirm, toast } from "@/components/overlays";
import { Button } from "@/components/ui";
import { destination, shortAddress } from "@/lib/address";
import { pageCommands, usePages, type PageState } from "@/lib/browser";
import { invoke, listen, openUrl } from "@/lib/native";
import { usePanelKey, usePanels } from "@/lib/panels";
import { changeSettings, useSettings } from "@/lib/settings";
import { useThreads } from "@/lib/threads";
import { PageFrame } from "./page-frame";

const act = (id: string, action: string) => void invoke("browser_act", { id, action });

export function BrowserPanel({ id, url }: { id: string; url: string }) {
  const page = usePages((pages) => pages[id]);
  const key = usePanelKey();
  const [finding, setFinding] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const [again, setAgain] = useState(0);

  const go = (text: string) => {
    const to = destination(text);
    const { panels, replace } = usePanels.getState();
    const content = panels.find((p) => p.key === key)?.content;
    if (key && content?.kind === "browser") replace(key, { ...content, url: to });
    void invoke("browser_go", { id, url: to }).then(() => act(id, "focus"));
  };

  useEffect(() => {
    const onCommand = (event: Event) => {
      const name = (event as CustomEvent<string>).detail;
      if (name === "address") field.current?.focus();
      else {
        setFinding(true);
        setAgain((n) => n + 1);
      }
    };
    pageCommands.addEventListener(id, onCommand);
    return () => pageCommands.removeEventListener(id, onCommand);
  }, [id]);
  // A new tab starts in the address bar.
  useEffect(() => {
    if (!url) field.current?.focus();
    // Only when it opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const shown = page?.url || url;
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <header data-drag-region className="flex h-[44px] shrink-0 items-center gap-0.5 px-2">
        <Tool title="Back (⌘[)" icon={ArrowLeft} disabled={!page?.canGoBack} onClick={() => act(id, "back")} />
        <Tool title="Forward (⌘])" icon={ArrowRight} disabled={!page?.canGoForward} onClick={() => act(id, "forward")} />
        {page?.loading ? (
          <Tool title="Stop" icon={X} onClick={() => act(id, "stop")} />
        ) : (
          <Tool title="Reload (⌘R)" icon={RotateCw} disabled={!url} onClick={() => act(id, "reload")} />
        )}
        <Address field={field} url={shown} favicon={page?.favicon ?? null} loading={page?.loading ?? false} onGo={go} />
        <PageMenu id={id} url={shown} />
      </header>
      {page?.agent && <AgentBar id={id} agent={page.agent} />}
      {finding && <Find id={id} again={again} onClose={() => setFinding(false)} />}
      <PageFrame id={id} url={url} hidden={!url || Boolean(page?.error)}>
        {!url ? (
          <Empty title="Go to a page" detail="Type an address or a search above. Pages here keep their own sign-ins, apart from your other browsers." />
        ) : (
          page?.error && (
            <Empty title="This page didn't open" detail={explain(page.error)}>
              <Button onClick={() => go(url)}>Try again</Button>
            </Empty>
          )
        )}
      </PageFrame>
    </div>
  );
}

/** Says an agent is using the tab while its thread works, with a way to take over and hand back. */
function AgentBar({ id, agent }: { id: string; agent: NonNullable<PageState["agent"]> }) {
  const thread = useThreads().data?.find((t) => t.id === agent.thread);
  const working = thread?.status === "running" || thread?.status === "needsYou";
  if (!agent.held && !working) return null;
  const hold = (held: boolean) => void invoke("browser_hold", { id, held });
  return (
    <div className="mx-1.5 mb-1.5 flex h-8 shrink-0 items-center gap-2 rounded-[6px] bg-accent-soft pr-1 pl-2.5 text-[12.5px] text-ink">
      <AgentIcon size={14} strokeWidth={1.75} className="shrink-0 text-accent" />
      <span className="min-w-0 flex-1 truncate" title={thread?.title}>
        {agent.held ? `You took over. ${agent.name} can't use the browser until you hand it back.` : `${agent.name} is using this page`}
      </span>
      <Button size="small" onClick={() => hold(!agent.held)}>
        {agent.held ? "Hand back" : "Take over"}
      </Button>
    </div>
  );
}

/** Chromium's reason, in words where it's a common one. */
function explain(error: string): string {
  const known: Record<string, string> = {
    ERR_NAME_NOT_RESOLVED: "There's no site at that address. Check the spelling.",
    ERR_INTERNET_DISCONNECTED: "This Mac isn't connected to the internet.",
    ERR_CONNECTION_REFUSED: "Nothing answered there. If it's a development server, it may not be running.",
    ERR_CONNECTION_TIMED_OUT: "The site took too long to answer.",
  };
  return known[error] ?? (error.startsWith("ERR_CERT") ? `The site's certificate can't be trusted (${error}).` : error);
}

function Address({
  field,
  url,
  favicon,
  loading,
  onGo,
}: {
  field: React.RefObject<HTMLInputElement | null>;
  url: string;
  favicon: string | null;
  loading: boolean;
  onGo: (text: string) => void;
}) {
  /** What's typed so far, or null when the bar shows the page's address. */
  const [typed, setTyped] = useState<string | null>(null);
  const [broken, setBroken] = useState<string | null>(null);
  return (
    <div className="relative mx-1 flex h-control min-w-0 flex-1 items-center gap-2 overflow-hidden rounded-control border border-line-control bg-sunken px-2.5 focus-within:border-accent focus-within:ring-1 focus-within:ring-accent">
      {favicon && favicon !== broken ? (
        <img src={favicon} alt="" onError={() => setBroken(favicon)} className="size-3.5 shrink-0" />
      ) : (
        <Globe size={13} strokeWidth={1.75} className="shrink-0 text-ink-3" />
      )}
      <input
        ref={field}
        aria-label="Address"
        placeholder="Search or type an address"
        spellCheck={false}
        value={typed ?? shortAddress(url)}
        onFocus={(event) => {
          setTyped(url);
          const input = event.currentTarget;
          requestAnimationFrame(() => input.select());
        }}
        onBlur={() => setTyped(null)}
        onChange={(event) => setTyped(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && typed?.trim()) {
            onGo(typed);
            event.currentTarget.blur();
          } else if (event.key === "Escape") event.currentTarget.blur();
        }}
        className="min-w-0 flex-1 bg-transparent text-[12.5px] text-ink outline-none select-text placeholder:text-ink-3"
      />
      {loading && <span className="absolute inset-x-0 bottom-0 h-[2px] animate-pulse bg-accent" />}
    </div>
  );
}

function PageMenu({ id, url }: { id: string; url: string }) {
  const inApp = useSettings((s) => s.settings.links.openInFlowADE);
  return (
    <Menu
      align="right"
      width={250}
      entries={[
        { key: "copy", label: "Copy address", icon: Copy, disabled: !url, onSelect: () => void navigator.clipboard.writeText(url).then(() => toast("Copied")) },
        { key: "outside", label: "Open in your default browser", icon: ExternalLink, disabled: !/^https?:/.test(url), onSelect: () => void openUrl(url) },
        { key: "devtools", label: "Developer tools", hint: "⌥⌘I", icon: Code, disabled: !url, onSelect: () => act(id, "devtools") },
        { kind: "divider" },
        { key: "links", label: "Open links in FlowADE", icon: Link, checked: inApp, onSelect: () => void changeSettings({ links: { openInFlowADE: !inApp } }) },
        {
          key: "clear",
          label: "Clear browsing data…",
          icon: Eraser,
          onSelect: () =>
            askConfirm({
              title: "Clear browsing data?",
              detail: "You'll be signed out of every site in FlowADE's browser. Your other browsers aren't affected.",
              confirmLabel: "Clear",
              run: () => invoke("browser_clear"),
            }),
        },
      ]}
      trigger={({ toggle }) => <Tool title="More" icon={MoreHorizontal} onClick={toggle} />}
    />
  );
}

/** Find in page. ⌘F comes back to it, Return goes to the next match and ⇧Return to the one before. */
function Find({ id, again, onClose }: { id: string; again: number; onClose: () => void }) {
  const [text, setText] = useState("");
  const [found, setFound] = useState<{ at: number; of: number } | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const find = (value: string, next = false, forward = true) => void invoke("browser_find", { id, text: value, next, forward });

  useEffect(() => {
    field.current?.focus();
    field.current?.select();
  }, [again]);
  useEffect(() => listen<{ id: string; at: number; of: number }>("browser:found", (event) => event.id === id && setFound(event)), [id]);
  useEffect(() => () => void invoke("browser_find", { id, text: "" }), [id]);

  const close = () => {
    onClose();
    act(id, "focus");
  };
  return (
    <div className="flex h-9 shrink-0 items-center gap-1 px-2 pb-1.5">
      <input
        ref={field}
        aria-label="Find in page"
        placeholder="Find in page"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setFound(null);
          find(event.target.value);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && text) find(text, true, !event.shiftKey);
          else if (event.key === "Escape") close();
        }}
        className="h-control w-[220px] rounded-control border border-line-control bg-sunken px-2.5 text-[12.5px] text-ink outline-none select-text placeholder:text-ink-3 focus:border-accent focus:ring-1 focus:ring-accent"
      />
      <span className="min-w-[52px] px-1 text-[12px] text-ink-3 tabular-nums">{text && found ? `${found.at} of ${found.of}` : ""}</span>
      <Tool title="Previous (⇧↵)" icon={ChevronUp} disabled={!text} onClick={() => find(text, true, false)} />
      <Tool title="Next (↵)" icon={ChevronDown} disabled={!text} onClick={() => find(text, true)} />
      <Tool title="Close (esc)" icon={X} onClick={close} />
    </div>
  );
}

function Empty({ title, detail, children }: { title: string; detail: string; children?: React.ReactNode }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 px-8 text-center">
      <Globe size={20} strokeWidth={1.5} className="text-ink-3" />
      <p className="m-0 font-medium text-ink">{title}</p>
      <p className="m-0 max-w-[360px] text-[12.5px] leading-[1.5] text-ink-3">{detail}</p>
      {children && <div className="pt-2">{children}</div>}
    </div>
  );
}

function Tool({ title, icon: Icon, disabled, onClick }: { title: string; icon: LucideIcon; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={onClick}
      className="flex size-[26px] shrink-0 items-center justify-center rounded-control text-ink-3 enabled:hover:bg-fill enabled:hover:text-ink-2 disabled:opacity-40"
    >
      <Icon size={14} strokeWidth={1.75} />
    </button>
  );
}

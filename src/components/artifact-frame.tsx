// Runs an artifact in a sandboxed frame. One written for the kit gets the kit, its own
// code and CSS, and the theme as CSS variables; an HTML one is shown as it is. Either
// way it has no network and can't reach the app.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Code2, X } from "lucide-react";
import type { Artifact } from "@shared/protocol";
import { themeCss, type ArtifactTheme } from "@shared/themes";
import { Button, Spinner } from "@/components/ui";
import { openLink } from "@/lib/links";

/** No network, inline code only: an artifact can't load anything or reach the app. */
const POLICY =
  "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:\">";
/**
 * Reports the height of the page's content, so the frame fits it with no inner
 * scrolling. It measures the body, not the document, which is never shorter than
 * the frame and so could only grow.
 */
const SIZER =
  "<script>(()=>{const h=()=>{const b=document.body;if(!b)return 0;const s=getComputedStyle(b);return Math.ceil(b.getBoundingClientRect().height+parseFloat(s.marginTop)+parseFloat(s.marginBottom))};const post=()=>parent.postMessage({flowadeArtifactHeight:h()},'*');addEventListener('load',()=>{new ResizeObserver(post).observe(document.body);post()});if(document.body)post();})()</script>";
/** Reports errors the artifact doesn't catch. ResizeObserver's notice isn't one. */
const ERRORS =
  "<script>(()=>{const say=e=>{const m=String(e&&e.message||e);if(!/ResizeObserver loop/.test(m))parent.postMessage({flowadeArtifactError:m},'*')};addEventListener('error',e=>say(e.error||e.message));addEventListener('unhandledrejection',e=>say(e.reason))})()</script>";
/** A link opens in FlowADE, as the frame itself goes nowhere. */
const LINKS =
  "<script>addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]');if(!a||!/^(https?|mailto):/i.test(a.href))return;e.preventDefault();parent.postMessage({flowadeArtifactLink:a.href},'*')})</script>";
/** Puts the theme on, and changes it when the app sends another. */
const THEMER =
  "<script>(()=>{const dark=matchMedia('(prefers-color-scheme: dark)');let look='auto';const put=()=>document.documentElement.classList.toggle('dark',look==='dark'||look==='auto'&&dark.matches);window.__theme=t=>{look=t.appearance;document.getElementById('theme').textContent=t.css;put()};dark.addEventListener('change',put);addEventListener('message',e=>{if(e.source===parent&&e.data&&e.data.flowadeTheme)window.__theme(e.data.flowadeTheme)})})()</script>";

/** Text that goes inside a <script> or <style>, with nothing in it that could end one. */
const inScript = (js: string) => js.replace(/<\/(script)/gi, "<\\/$1").replace(/<!--/g, "\\x3C!--");
const inStyle = (css: string) => css.replace(/<\/(style)/gi, "<\\/$1");

export function htmlDocument(html: string): string {
  const head = /<head[^>]*>/i.exec(html);
  const out = head
    ? html.slice(0, head.index + head[0].length) + POLICY + ERRORS + LINKS + html.slice(head.index + head[0].length)
    : POLICY + ERRORS + LINKS + html;
  return /<\/body>/i.test(out) ? out.replace(/<\/body>/i, () => `${SIZER}</body>`) : out + SIZER;
}

type Kit = { js: string; css: string; font: string };

const message = (theme: ArtifactTheme) => ({ css: themeCss(theme), appearance: theme.appearance });

export function kitDocument(kit: Kit, built: { js: string; css: string }, theme: ArtifactTheme): string {
  const first = JSON.stringify(message(theme)).replace(/</g, "\\u003c");
  return [
    `<!doctype html><html lang="en"><head><meta charset="utf-8">${POLICY}`,
    `<style>@font-face{font-family:"Geist Variable";font-weight:100 900;src:url(${kit.font}) format("woff2")}</style>`,
    `<style>${inStyle(built.css)}</style><style id="theme"></style>${ERRORS}${THEMER}<script>window.__theme(${first})</script></head>`,
    `<body><div id="root"></div><script>${inScript(kit.js)}</script><script>${inScript(built.js)}</script>${SIZER}</body></html>`,
  ].join("");
}

let loading: Promise<Kit> | null = null;

/** The kit, loaded when the first artifact needs it and kept. */
function loadKit(): Promise<Kit> {
  loading ??= Promise.all([
    import("../../kit/dist/kit.js?raw"),
    import("../../kit/dist/kit.css?raw"),
    import("@fontsource-variable/geist/files/geist-latin-wght-normal.woff2?inline"),
  ]).then(([js, css, font]) => ({ js: js.default, css: css.default, font: font.default }));
  loading.catch(() => (loading = null));
  return loading;
}

function useKit(needed: boolean) {
  const [kit, setKit] = useState<Kit | null>(null);
  useEffect(() => {
    if (needed) void loadKit().then(setKit);
  }, [needed]);
  return kit;
}

/** What Settings shows a theme on. It's part of the kit. */
export const SAMPLE = "sample";

export function ArtifactFrame({
  artifact,
  theme,
  title,
  fill = false,
  onFix,
}: {
  artifact: Pick<Artifact, "html" | "js" | "css"> | typeof SAMPLE;
  theme: ArtifactTheme | undefined;
  title: string;
  /** Takes the room it's given and scrolls, rather than growing to fit its content. */
  fill?: boolean;
  /** Asks the agent to fix an error the artifact hit. */
  onFix?: (error: string) => void;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(240);
  // Nothing drawn: an artifact that failed before it showed anything.
  const [blank, setBlank] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sample = artifact === SAMPLE;
  const html = sample ? null : artifact.html;
  const js = sample ? "__kit.mount(__kit.Sample)" : artifact.js;
  const css = sample ? null : artifact.css;
  const kit = useKit(html === null);
  const latest = useRef(theme);
  latest.current = theme;
  const themed = Boolean(theme);

  // A new theme is sent to the running frame, so the artifact keeps its state.
  const doc = useMemo(() => {
    if (html !== null) return htmlDocument(html);
    if (!kit || js === null || !themed) return null;
    return kitDocument(kit, { js, css: css ?? kit.css }, latest.current!);
  }, [html, kit, js, css, themed]);
  const sendTheme = () => {
    if (html === null && latest.current)
      frame.current?.contentWindow?.postMessage({ flowadeTheme: message(latest.current) }, "*");
  };
  useEffect(sendTheme, [theme]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => setError(null), [doc]);
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow) return;
      const data = event.data as { flowadeArtifactHeight?: unknown; flowadeArtifactError?: unknown; flowadeArtifactLink?: unknown } | null;
      const tall = data?.flowadeArtifactHeight;
      if (typeof tall === "number") setBlank(tall <= 0);
      if (typeof tall === "number" && tall > 0) setHeight(Math.min(Math.max(tall, 60), 900));
      const link = data?.flowadeArtifactLink;
      // Only when the person clicked, and not when a script in it says so.
      if (typeof link === "string" && /^(https?|mailto):/i.test(link) && navigator.userActivation.isActive) void openLink(link, null);
      if (typeof data?.flowadeArtifactError === "string") setError(data.flowadeArtifactError.slice(0, 500));
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return (
    <div className={`flex min-h-0 flex-col ${fill ? "flex-1" : ""}`}>
      {error && (
        <div className="flex items-center gap-3 border-b border-line bg-bad-soft px-3.5 py-2 text-[12.5px] text-bad">
          <span className="min-w-0 flex-1 truncate select-text" title={error}>
            It hit an error: {error}
          </span>
          {onFix && <Button onClick={() => onFix(error)}>Ask to fix</Button>}
        </div>
      )}
      {doc === null ? (
        <div className="flex h-24 items-center justify-center text-ink-3">
          <Spinner />
        </div>
      ) : (
        <iframe
          ref={frame}
          title={title}
          sandbox="allow-scripts"
          srcDoc={doc}
          onLoad={sendTheme}
          style={fill ? undefined : { height: error && blank ? 0 : height }}
          className={`block w-full border-0 bg-surface ${fill ? "min-h-0 flex-1" : ""}`}
        />
      )}
    </div>
  );
}

/** The line over an artifact: what it is, and its buttons. */
export function ArtifactHeader({
  icon,
  title,
  byline,
  children,
}: {
  icon: ReactNode;
  title: string;
  byline?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex h-10 items-center gap-2 border-b border-line pr-2 pl-3.5">
      <span className="flex shrink-0">{icon}</span>
      <span className="min-w-0 shrink truncate font-medium text-ink">{title}</span>
      {byline && <span className="min-w-0 shrink-[2] truncate text-[11.5px] whitespace-nowrap text-ink-3">{byline}</span>}
      <span className="flex-1" />
      {children}
    </div>
  );
}

/** An artifact over the whole window. Esc or a click beside it closes it. */
export function FullView({ artifact, theme, onClose }: { artifact: Artifact; theme: ArtifactTheme | undefined; onClose: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  // On the page itself: a panel that moves would hold what is fixed in it.
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-scrim p-8" onMouseDown={onClose}>
      <div
        onMouseDown={(event) => event.stopPropagation()}
        className="flex h-full w-full max-w-[1200px] flex-col overflow-hidden rounded-sheet border border-line bg-lifted shadow-sheet"
      >
        <div className="flex h-11 shrink-0 items-center gap-2 border-b border-line pr-2 pl-4">
          <Code2 size={14} strokeWidth={1.75} className="text-accent" />
          <span className="flex-1 font-medium">{artifact.title}</span>
          <button type="button" title="Close" onClick={onClose} className="flex size-7 items-center justify-center rounded-control text-ink-3 hover:bg-fill">
            <X size={14} strokeWidth={1.75} />
          </button>
        </div>
        <ArtifactFrame fill artifact={artifact} theme={theme} title={artifact.title} />
      </div>
    </div>,
    document.body,
  );
}

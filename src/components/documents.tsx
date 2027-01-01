// The documents of the project, beside the mode that is on the screen (design/components/Documents.html): one that
// an agent wrote, or the list of them. Reading is all there is to do here. A change is asked for in the chat.
import { lazy, Suspense, useEffect, useState } from "react";
import { ArrowLeft, ChevronDown, FileText, Globe, History, MoreHorizontal, X, type LucideIcon } from "lucide-react";
import type { Document } from "@shared/protocol";
import { ArtifactFrame } from "@/components/artifact-frame";
import { MoreButton } from "@/components/item-menu";
import { useDocumentMenu } from "@/components/menus";
import { toast } from "@/components/overlays";
import { Button, EmptyState, Spinner } from "@/components/ui";
import { NARROWEST, useDocuments, useDocumentsPanel, useDocumentText, useRestoreDocument, useShownDocument, WIDTH, type Shown } from "@/lib/documents";
import { authorName } from "@/lib/notes";
import { ProjectContext, usePanels } from "@/lib/panels";
import { ago, longAgo } from "@/lib/threads";

const Prose = lazy(() => import("./agents/prose"));

export const documentIcon = (format: Document["format"]): LucideIcon => (format === "html" ? Globe : FileText);

const ICON = "flex size-7 shrink-0 items-center justify-center rounded-control text-ink-3 outline-none hover:bg-fill hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/40";

export function DocumentsPanel() {
  const project = usePanels((s) => s.project);
  const shown = useShownDocument();
  const documents = useDocuments();
  if (project === null || !shown) return null;
  const mine = documents.data?.filter((one) => one.projectId === project) ?? [];
  const document = shown.id ? mine.find((one) => one.id === shown.id) : undefined;
  return (
    <aside className="documents" aria-label="Documents">
      <Edge />
      <ProjectContext.Provider value={project}>
        {document ? <Reader key={document.id} document={document} shown={shown} /> : <List project={project} documents={mine} state={documents.isError ? "failed" : documents.data ? "ready" : "loading"} retry={() => void documents.refetch()} />}
      </ProjectContext.Provider>
    </aside>
  );
}

/** Its left edge. Drag it to resize; double-click puts it back. */
function Edge() {
  const setWidth = useDocumentsPanel((s) => s.setWidth);
  const by = (event: React.KeyboardEvent<HTMLElement>) => {
    const step = event.key === "ArrowLeft" ? 24 : event.key === "ArrowRight" ? -24 : 0;
    if (!step) return;
    event.preventDefault();
    setWidth(event.currentTarget.parentElement!.offsetWidth + step);
  };
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize Documents"
      aria-valuemin={NARROWEST}
      tabIndex={0}
      className="documents-edge"
      onKeyDown={by}
      onMouseDown={(event) => event.preventDefault()}
      onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) setWidth(event.currentTarget.parentElement!.getBoundingClientRect().right - event.clientX);
      }}
      onDoubleClick={() => setWidth(WIDTH)}
    />
  );
}

function CloseButton() {
  const project = usePanels((s) => s.project);
  return (
    <button type="button" title="Close" aria-label="Close Documents" onClick={() => project !== null && useDocumentsPanel.getState().close(project)} className={ICON}>
      <X size={15} strokeWidth={1.75} />
    </button>
  );
}

function List({ project, documents, state, retry }: { project: string; documents: Document[]; state: "ready" | "loading" | "failed"; retry: () => void }) {
  const show = useDocumentsPanel((s) => s.show);
  const menu = useDocumentMenu();
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(timer);
  }, []);
  return (
    <>
      <header>
        <strong className="pl-2">Documents</strong>
        <CloseButton />
      </header>
      {state === "failed" ? (
        <Middle>
          <p className="m-0 text-ink-2">The documents couldn't be loaded.</p>
          <Button onClick={retry}>Try again</Button>
        </Middle>
      ) : state === "loading" ? null : documents.length === 0 ? (
        <Middle>
          <EmptyState icon={FileText} headline="No documents yet" detail="Ask an agent for a plan, a report or a page, and it is kept here." />
        </Middle>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto p-1.5">
          {documents.map((one) => {
            const Icon = documentIcon(one.format);
            return (
              <div key={one.id} className="group flex h-9 items-center rounded-control pr-1 focus-within:bg-fill hover:bg-fill">
                <button type="button" onClick={() => show(project, { id: one.id, version: null })} className="flex h-full min-w-0 flex-1 items-center gap-2.5 pl-2.5 text-left outline-none">
                  <Icon size={14} strokeWidth={1.75} className="shrink-0 text-ink-3" />
                  <span className="min-w-0 flex-1 truncate font-medium text-ink">{one.title}</span>
                  <span className="shrink-0 text-[11.5px] text-ink-3 tabular-nums">{ago(one.updatedAt)}</span>
                </button>
                <MoreButton title={`More for ${one.title}`} className="size-6 rounded-xs" entries={() => menu(one)} />
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

const Middle = ({ children }: { children: React.ReactNode }) => <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 p-6">{children}</div>;

function Reader({ document, shown }: { document: Document; shown: Shown }) {
  const show = useDocumentsPanel((s) => s.show);
  const menu = useDocumentMenu();
  const restore = useRestoreDocument();
  const at = shown.version !== null && shown.version < document.version ? shown.version : document.version;
  const newest = useDocumentText(document.id, document.version);
  const text = useDocumentText(document.id, at, true);
  const old = at !== document.version;
  const go = (version: number | null) => show(document.projectId, { id: document.id, version });
  const versions = newest.data?.versions ?? [];
  const title = versions.find((one) => one.version === at)?.title ?? document.title;
  return (
    <>
      <header>
        <button type="button" title="All documents" aria-label="All documents" onClick={() => show(document.projectId)} className={ICON}>
          <ArrowLeft size={15} strokeWidth={1.75} />
        </button>
        <strong title={title}>{title}</strong>
        {document.version > 1 && (
          <MoreButton
            entries={() =>
              versions.map(({ version, author, createdAt }) => ({
                key: String(version),
                label: `Version ${version}`,
                icon: History,
                shortcut: `${authorName(author)}, ${longAgo(createdAt)}`,
                checked: version === at,
                onSelect: () => go(version === document.version ? null : version),
              }))
            }
            trigger={
              <button type="button" title="Its versions" className="flex h-[26px] shrink-0 items-center gap-1 rounded-control px-2 text-[12px] text-ink-3 outline-none hover:bg-fill hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/40 data-[state=open]:bg-fill">
                Version {at}
                <ChevronDown size={11} strokeWidth={1.75} />
              </button>
            }
          />
        )}
        <MoreButton
          entries={() => menu(document, at)}
          trigger={
            <button type="button" title="More" aria-label="More" className={ICON}>
              <MoreHorizontal size={15} strokeWidth={1.75} />
            </button>
          }
        />
        <CloseButton />
      </header>
      {old && (
        <div className="flex shrink-0 items-center gap-2 border-b border-line bg-sunken py-1.5 pr-2 pl-4 text-[12.5px] text-ink-2">
          <span className="min-w-0 flex-1 truncate">An earlier version</span>
          <Button variant="ghost" onClick={() => go(null)}>Show the newest</Button>
          <Button disabled={restore.isPending} onClick={() => restore.mutate({ id: document.id, version: at }, { onSuccess: () => go(null), onError: (failure) => toast(failure.message) })}>
            Restore
          </Button>
        </div>
      )}
      {text.isError ? (
        <Middle>
          <p className="m-0 text-ink-2">This document couldn't be loaded.</p>
          <Button onClick={() => void text.refetch()}>Try again</Button>
        </Middle>
      ) : !text.data ? (
        <Middle>{text.isPending ? <Spinner /> : <p className="m-0 text-ink-3">This version isn't there any more.</p>}</Middle>
      ) : document.format === "html" ? (
        <ArtifactFrame fill artifact={{ html: text.data.body, js: null, css: null }} theme={undefined} title={title} />
      ) : (
        <Page key={at === document.version ? "newest" : at} body={text.data.body} />
      )}
    </>
  );
}

function Page({ body }: { body: string }) {
  return (
    // It can have the keyboard, to scroll.
    <div tabIndex={0} className="min-h-0 flex-1 overflow-y-auto outline-none">
      <div className="thread-prose document-prose select-text">
        <Suspense fallback={<p className="whitespace-pre-wrap">{body}</p>}>
          <Prose text={body} />
        </Suspense>
      </div>
    </div>
  );
}

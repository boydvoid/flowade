// What agents wrote for the project, which the person knows as Artifacts (design/components/Documents.html): the mode that has the list of them and the one that
// is open, and one beside another mode. Reading is all there is to do here. A change is asked for in the chat.
import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { ChevronDown, History, Maximize2, MoreHorizontal, ScrollText, X } from "lucide-react";
import type { Document } from "@shared/protocol";
import { ArtifactFrame } from "@/components/artifact-frame";
import { MoreButton } from "@/components/item-menu";
import { useDocumentMenu } from "@/components/menus";
import { toast } from "@/components/overlays";
import { Button, EmptyState, Spinner } from "@/components/ui";
import { documentIcon, NARROWEST, useDocumentBeside, useDocuments, useDocumentsPanel, useDocumentText, useRestoreDocument, WIDTH } from "@/lib/documents";
import { authorName } from "@/lib/notes";
import { ProjectContext, usePanels } from "@/lib/panels";
import { ago, longAgo } from "@/lib/threads";

const Prose = lazy(() => import("./agents/prose"));

const ICON = "flex size-7 shrink-0 items-center justify-center rounded-control text-ink-3 outline-none hover:bg-fill hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/40";

const HEADER = "flex h-[44px] shrink-0 items-center gap-1 border-b border-line px-2";

/** One beside the screen, such as the one the thread there just wrote. */
export function DocumentsPanel() {
  const project = usePanels((s) => s.project);
  const shown = useDocumentBeside();
  const document = useDocuments().data?.find((one) => one.id === shown?.id);
  if (project === null || !shown) return null;
  const { show, close } = useDocumentsPanel.getState();
  const shut = () => close(project);
  return (
    <aside className="documents" aria-label="Artifact">
      <Edge />
      <ProjectContext.Provider value={project}>
        {document && (
          <Reader key={document.id} document={document} version={shown.version} go={(version) => show(project, { id: document.id, version })}>
            <button
              type="button"
              title="Open in Artifacts"
              aria-label="Open in Artifacts"
              onClick={() => {
                shut();
                usePanels.getState().open({ kind: "document", id: document.id, ...(shown.version !== null && { version: shown.version }) });
              }}
              className={ICON}
            >
              <Maximize2 size={14} strokeWidth={1.75} />
            </button>
            <button type="button" title="Close" aria-label="Close the artifact" onClick={shut} className={ICON}>
              <X size={15} strokeWidth={1.75} />
            </button>
          </Reader>
        )}
      </ProjectContext.Provider>
    </aside>
  );
}

/** The one that is open in the mode. Its name is the menu over the start of its header (Name in modes/stage.tsx). */
export function DocumentPanel({ id, version, panelKey }: { id: string; version: number | null; panelKey: string }) {
  const documents = useDocuments();
  const document = documents.data?.find((one) => one.id === id);
  return (
    <section className="flex min-w-0 flex-1 flex-col">
      {document ? (
        <Reader document={document} version={version} go={(to) => usePanels.getState().replace(panelKey, { kind: "document", id, ...(to !== null && { version: to }) })} />
      ) : (
        <>
          <header className={HEADER} />
          {documents.isError ? <Failed retry={() => void documents.refetch()} /> : <Middle>{documents.data && <p className="m-0 text-ink-3">This artifact was deleted.</p>}</Middle>}
        </>
      )}
    </section>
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
      aria-label="Resize the artifact"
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

const Failed = ({ retry }: { retry: () => void }) => (
  <Middle>
    <p className="m-0 text-ink-2">The artifacts couldn't be loaded.</p>
    <Button onClick={retry}>Try again</Button>
  </Middle>
);

/** All of the project's, newest first. */
export function DocumentList({ projectId }: { projectId: string }) {
  const { data, isError, refetch } = useDocuments();
  const documents = data?.filter((one) => one.projectId === projectId);
  const menu = useDocumentMenu();
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(timer);
  }, []);
  return (
    <section className="flex min-w-0 flex-1 flex-col">
      <header className={HEADER} />
      {!documents ? (
        isError && <Failed retry={() => void refetch()} />
      ) : documents.length === 0 ? (
        <Middle>
          <EmptyState icon={ScrollText} headline="No artifacts yet" detail="Ask an agent for a plan, a report or a page, and it is kept here." />
        </Middle>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto p-2 pb-[max(8px,var(--over-box,0px))]">
          {documents.map((one) => {
            const Icon = documentIcon(one.format);
            return (
              <div key={one.id} className="group flex h-9 items-center rounded-control pr-1 focus-within:bg-fill hover:bg-fill">
                <button type="button" onClick={() => usePanels.getState().open({ kind: "document", id: one.id })} className="flex h-full min-w-0 flex-1 items-center gap-2.5 pl-2.5 text-left outline-none">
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
    </section>
  );
}

const Middle = ({ children }: { children: ReactNode }) => <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 p-6">{children}</div>;

/** One document, under its name, its versions and what can be done with it. `go` changes the version, where null is the newest. */
function Reader({ document, version, go, children }: { document: Document; version: number | null; go: (version: number | null) => void; children?: ReactNode }) {
  const menu = useDocumentMenu();
  const restore = useRestoreDocument();
  const at = version !== null && version < document.version ? version : document.version;
  const newest = useDocumentText(document.id, document.version);
  const text = useDocumentText(document.id, at, true);
  const old = at !== document.version;
  const versions = newest.data?.versions ?? [];
  const title = versions.find((one) => one.version === at)?.title ?? document.title;
  return (
    <>
      <header className={HEADER}>
        <strong data-own-name title={title} className="min-w-0 flex-1 truncate pl-2 font-semibold">{title}</strong>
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
        {children}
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
          <p className="m-0 text-ink-2">This artifact couldn't be loaded.</p>
          <Button onClick={() => void text.refetch()}>Try again</Button>
        </Middle>
      ) : !text.data ? (
        <Middle>{text.isPending ? <Spinner /> : <p className="m-0 text-ink-3">This version isn't there any more.</p>}</Middle>
      ) : document.format === "html" ? (
        // A page can't go on under the box, as only it knows where it ends.
        <div className="flex min-h-0 flex-1 flex-col pb-(--over-box)">
          <ArtifactFrame fill artifact={{ html: text.data.body, js: null, css: null }} theme={undefined} title={title} />
        </div>
      ) : (
        <Page key={at === document.version ? "newest" : at} body={text.data.body} />
      )}
    </>
  );
}

function Page({ body }: { body: string }) {
  return (
    // It can have the keyboard, to scroll.
    <div tabIndex={0} className="min-h-0 flex-1 overflow-y-auto pb-(--over-box) outline-none">
      <div className="thread-prose document-prose select-text">
        <Suspense fallback={<p className="whitespace-pre-wrap">{body}</p>}>
          <Prose text={body} />
        </Suspense>
      </div>
    </div>
  );
}

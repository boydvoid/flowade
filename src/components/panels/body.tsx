// What a panel shows, by what it is of.
import { lazy, Suspense, type ReactNode } from "react";
import { viewKey } from "@/lib/designs";
import { ProjectContext, usePanelKey, useProjectId, type PanelContent } from "@/lib/panels";
import { BrowserPanel } from "@/components/browser/browser-panel";
import { ImportPage } from "@/components/agents/import";
import { DocumentList, DocumentPanel } from "@/components/documents";
import { Inbox } from "@/components/inbox";
import { Projects } from "@/components/projects";
import { Settings } from "@/components/settings/settings";
import { CanvasPanel } from "@/components/design/canvas";
import { DesignIndex } from "@/components/design/design-index";
import { StylesPanel } from "@/components/design/styles";
import { CodeIndex } from "@/components/code/code-index";

// The editor and its Tiptap and Yjs code load when a note first opens.
const BoardPanel = lazy(() => import("@/components/board/board").then((m) => ({ default: m.BoardPanel })));
const ChangesPanel = lazy(() => import("@/components/changes/changes-panel").then((m) => ({ default: m.ChangesPanel })));
const NoteList = lazy(() => import("@/components/notes/notes").then((m) => ({ default: m.NoteList })));
const NotePanel = lazy(() => import("@/components/notes/notes").then((m) => ({ default: m.NotePanel })));

// So does Monaco, when a file first opens.
const CodePanel = lazy(() => import("@/components/code/code-panel").then((m) => ({ default: m.CodePanel })));

/** What makes a panel's content a different thing, so it fades in when it changes. */
export function contentKey(content: PanelContent) {
  switch (content.kind) {
    case "thread":
    case "note":
    case "document":
    case "browser":
      return `${content.kind}:${content.id}`;
    case "canvas":
      return `canvas:${viewKey(content.id, content.component)}`;
    case "styles":
      return `styles:${content.root}`;
    case "file":
      return `file:${content.root}/${content.path}`;
    case "changes":
      return `changes:${content.threadId}:${content.root ?? ""}:${content.all ? "all" : (content.pull ?? "")}`;
    default:
      return content.kind;
  }
}

/** What a panel shows. Everything in it is about the project that is from, if it is from one. */
export function PanelBody({ content, projectId }: { content: PanelContent; projectId: string | null }) {
  return (
    <ProjectContext.Provider value={projectId}>
      <Body content={content} />
    </ProjectContext.Provider>
  );
}

function Body({ content }: { content: PanelContent }): ReactNode {
  const key = usePanelKey()!;
  const projectId = useProjectId();
  switch (content.kind) {
    case "board":
      return (
        <Suspense fallback={null}>
          {projectId && <BoardPanel key={projectId} projectId={projectId} />}
        </Suspense>
      );
    case "thread":
      // Threads are in the chat.
      return null;
    case "changes":
      return (
        <Suspense fallback={null}>
          <ChangesPanel content={content} />
        </Suspense>
      );
    case "notes":
      return (
        <Suspense fallback={null}>
          <NoteList />
        </Suspense>
      );
    case "note":
      return (
        <Suspense fallback={null}>
          <NotePanel key={content.id} id={content.id} />
        </Suspense>
      );
    case "documents":
      return projectId && <DocumentList projectId={projectId} />;
    case "document":
      return <DocumentPanel id={content.id} version={content.version ?? null} panelKey={key} />;
    case "inbox":
      return <Inbox />;
    case "projects":
      return <Projects />;
    case "import":
      return <ImportPage />;
    case "settings":
      return <Settings tab={content.tab} />;
    case "design":
      return <DesignIndex />;
    case "canvas":
      return <CanvasPanel key={viewKey(content.id, content.component)} id={content.id} component={content.component} />;
    case "code":
      return <CodeIndex />;
    case "file":
      return (
        <Suspense fallback={null}>
          <CodePanel key={`${content.root}/${content.path}`} root={content.root} path={content.path} panelKey={key} />
        </Suspense>
      );
    case "browser":
      return <BrowserPanel key={content.id} id={content.id} url={content.url} />;
    case "styles":
      return <StylesPanel key={content.root} root={content.root} />;
  }
}

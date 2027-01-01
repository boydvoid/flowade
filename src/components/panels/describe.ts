// What a panel is, in words: its tab label and icon, and the line the chat sends the
// agent about it.
import { Code, FileCode, FileText, Folder, Frame, GitBranch, Globe, Hash, Inbox, MessageSquare, Palette, ScrollText, Settings, SquareKanban, type LucideIcon } from "lucide-react";
import type { Canvas, Document, Note, Project, Thread } from "@shared/protocol";
import { canvasText, designIcon, stylesText, viewKey, useCanvases, useSelections, type Selection } from "@/lib/designs";
import { useBoardView } from "@/lib/board-view";
import { documentIcon, useDocuments } from "@/lib/documents";
import { siteOf } from "@/lib/address";
import { useCodeSelections, useUnsaved, type CodeSelection } from "@/lib/files";
import { useNotes } from "@/lib/notes";
import { usePanels, type Panel, type PanelContent } from "@/lib/panels";
import { useProjects, useThreads } from "@/lib/threads";
import { fileKey, nameOf } from "@/lib/tree";

/** What a panel is, in words for the chip and for the agent. */
export type Described = { icon: LucideIcon; label: string; text: string | null; projectId: string | null; unsaved?: boolean; preview?: boolean };

/** Describes panels from what is loaded now. */
export function useDescribe(): (panel: Panel) => Described {
  const threads = useThreads().data ?? [];
  const projects = useProjects().data ?? [];
  const notes = useNotes().data ?? [];
  const documents = useDocuments().data ?? [];
  const canvases = useCanvases().data ?? [];
  const selections = useSelections((s) => s.byCanvas);
  const lines = useCodeSelections((s) => s.byFile);
  const unsaved = useUnsaved((s) => s.keys);
  const card = useBoardView(usePanels((s) => s.project)).open;
  return (panel) =>
    panel.content.kind === "file" ? describeFile(panel.content, lines, unsaved, projectAt(panel.content.root, projects, threads)) : describe({ content: panel.content }, threads, notes, documents, canvases, selections, card);
}

/** More of a selection than this is left for the agent to read in the file. */
const MAX_SELECTED = 4000;

/** Which project a folder is of: one of its own, or where one of its threads works. */
const projectAt = (root: string, projects: Project[], threads: Thread[]) =>
  projects.find((p) => p.folders.includes(root))?.id ?? threads.find((t) => t.cwd === root)?.projectId ?? null;

type File = Extract<PanelContent, { kind: "file" }>;
function describeFile({ root, path, preview }: File, lines: Record<string, CodeSelection | null>, keys: Record<string, true>, projectId: string | null): Described {
  const key = fileKey(root, path);
  const unsaved = Boolean(keys[key]);
  const at = lines[key];
  const where = at && (at.from === at.to ? `Line ${at.from} is` : `Lines ${at.from} to ${at.to} are`);
  return {
    icon: FileCode,
    label: nameOf(path),
    projectId,
    unsaved,
    preview,
    text: [
      `the file ${root}/${path}, open in FlowADE's code editor. Changes made to it on disk show there.`,
      unsaved && "The person has changed it and not saved yet, so the file on disk is older than what they see.",
      at && (at.text.length <= MAX_SELECTED ? `${where} selected:\n${at.text}` : `${where} selected.`),
    ]
      .filter(Boolean)
      .join(" "),
  };
}

function describe(
  panel: { content: Exclude<PanelContent, File> },
  threads: Thread[],
  notes: Note[],
  documents: Document[],
  canvases: Canvas[],
  selections: Record<string, Selection | null>,
  /** The key of the card that is open on the board. */
  card: string | null,
): Described {
  const content = panel.content;
  switch (content.kind) {
    case "note": {
      const note = notes.find((n) => n.id === content.id);
      const title = note?.title || "Untitled";
      return {
        icon: FileText,
        label: title,
        projectId: note?.projectId ?? null,
        text: `the note “${title}” (note id ${content.id}). Read it with the FlowADE read_note tool and change it with edit_note, so the change shows in the open panel.`,
      };
    }
    case "thread": {
      if (!content.id) return { icon: MessageSquare, label: "New thread", projectId: null, text: null };
      const thread = threads.find((t) => t.id === content.id);
      const title = thread?.title ?? "a thread";
      return {
        icon: MessageSquare,
        label: title,
        projectId: thread?.projectId ?? null,
        text: `the agent thread “${title}” (thread id ${content.id})${thread ? `, which works in ${thread.cwd}` : ""}.`,
      };
    }
    case "changes": {
      const thread = threads.find((t) => t.id === content.threadId);
      const where = thread?.cwd ?? content.root;
      if (content.all) return { icon: GitBranch, label: "Pull requests", projectId: null, text: "the open pull requests of every project. Use gh in a project's folder to see its own, such as gh pr list." };
      const what = content.pull ? `pull request ${content.pull}` : thread ? `the changes of the thread “${thread.title}”` : "what changed since the last commit";
      return {
        icon: GitBranch,
        label: content.pull ? `Pull request ${content.pull}` : "Changes",
        projectId: thread?.projectId ?? null,
        text: `${what}${where ? ` in ${where}` : ""}. Use git${content.pull ? " and gh" : ""} in that folder to see them.`,
      };
    }
    case "board":
      return {
        icon: SquareKanban,
        label: card ?? "Board",
        projectId: null,
        text: card
          ? `the card ${card}, open on the project's board. Read it with the FlowADE read_card tool and change it with edit_card.`
          : "the project's board. The FlowADE list_cards tool lists its cards.",
      };
    case "notes":
      return { icon: FileText, label: "Notes", projectId: null, text: "the list of notes. The FlowADE list_notes tool lists them." };
    case "document": {
      const document = documents.find((one) => one.id === content.id);
      const title = document?.title ?? "Document";
      return {
        icon: documentIcon(document?.format ?? "markdown"),
        label: title,
        projectId: document?.projectId ?? null,
        text: document
          ? `the document “${title}” (document id ${content.id})${content.version ? `, in its earlier version ${content.version}` : ""}. Read it with the FlowADE read_document tool and change it with edit_document, so the change shows in the open panel.`
          : null,
      };
    }
    case "documents":
      return { icon: ScrollText, label: "Documents", projectId: null, text: "the list of the project's documents. The FlowADE list_documents tool lists them." };
    case "inbox":
      return { icon: Inbox, label: "Inbox", projectId: null, text: "the Inbox." };
    case "projects":
      return { icon: Folder, label: "Projects", projectId: null, text: "the list of projects." };
    case "design":
      return { icon: Hash, label: "Design", projectId: null, text: null };
    case "code":
      return { icon: Code, label: "Code", projectId: null, text: null };
    case "canvas": {
      const canvas = canvases.find((c) => c.id === content.id);
      return {
        icon: canvas ? designIcon(canvas) : Frame,
        label: canvas?.frames.find((f) => f.id === content.component)?.name ?? canvas?.name ?? "Design",
        projectId: canvas?.projectId ?? null,
        text: canvas ? canvasText(canvas, selections[viewKey(canvas.id, content.component)], content.component) : null,
      };
    }
    case "styles":
      return { icon: Palette, label: "Styles", projectId: canvases.find((c) => c.root === content.root)?.projectId ?? null, text: stylesText(content.root) };
    case "browser":
      return {
        icon: Globe,
        label: content.title || siteOf(content.url) || "New page",
        projectId: null,
        text: content.url ? `the web page “${content.title || content.url}” at ${content.url}, open in FlowADE's browser (tab ${content.id}). Read and use it with the FlowADE browser tools, such as browser_read, passing that tab.` : null,
      };
    case "import":
      return { icon: Folder, label: "Import", projectId: null, text: null };
    case "settings":
      return { icon: Settings, label: "Settings", projectId: null, text: null };
  }
}


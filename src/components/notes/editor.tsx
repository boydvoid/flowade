// The note editor, from design/screens/notes-editor.elyx. It types like Markdown (#, -,
// [ ], ``` and > turn into blocks as you type, and the syntax goes away once they do),
// and it edits the note's Yjs document, which it keeps in step with the host: its own
// changes go up in small batches, and changes from agents come down as they land.
import { useEffect, useMemo, useRef, useState } from "react";
import { Code2, FileText, Heading2, List, ListChecks, MessageSquare, Quote, SquareCode } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import Collaboration from "@tiptap/extension-collaboration";
import { Placeholder } from "@tiptap/extensions";
import { EditorContent, ReactNodeViewRenderer, useEditor } from "@tiptap/react";
import * as Y from "yjs";
import { Artifact as ArtifactNode, noteExtensions, NOTE_FIELD, Ref } from "@shared/note-schema";
import type { Note, Thread } from "@shared/protocol";
import { StatusMark } from "@/components/agents/parts";
import { hostCall } from "@/lib/host";
import { notesKey, onNoteUpdate } from "@/lib/notes";
import { threadsKey } from "@/lib/threads";
import { ArtifactBlock, NoteContext } from "./artifact";
import { RefChip } from "./ref-chip";
import { suggestExtension, SuggestMenu, type SuggestItem } from "./suggest";

/** How long the editor gathers keystrokes before sending them. */
const SEND_MS = 250;

const toBytes = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
const toText = (bytes: Uint8Array) => {
  let out = "";
  for (let i = 0; i < bytes.length; i += 0x8000) out += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(out);
};

export type SaveState = "saved" | "saving" | "offline";

/** Loads the note's document, then shows the editor bound to it. */
export function NoteEditor({
  note,
  onSaveState,
  focusStart,
}: {
  note: Note;
  onSaveState: (state: SaveState) => void;
  focusStart: number;
}) {
  const [doc] = useState(() => new Y.Doc());
  const [ready, setReady] = useState<"loading" | "ready" | "failed">("loading");
  const clientId = useMemo(() => crypto.randomUUID(), []);

  useEffect(() => {
    // Listen first: an update that lands while the document loads still applies.
    const stop = onNoteUpdate(note.id, (update, origin) => {
      if (origin !== clientId) Y.applyUpdate(doc, toBytes(update), "host");
    });
    hostCall("notes.open", { id: note.id })
      .then(({ state }) => {
        Y.applyUpdate(doc, toBytes(state), "host");
        setReady("ready");
      })
      .catch(() => setReady("failed"));
    return stop;
  }, [doc, note.id, clientId]);

  // Sends the editor's own changes. A failed send is kept and tried again.
  useEffect(() => {
    let pending: Uint8Array[] = [];
    let timer: ReturnType<typeof setTimeout> | null = null;
    let sending = false;
    const flush = async () => {
      timer = null;
      if (sending || !pending.length) return;
      const batch = Y.mergeUpdates(pending);
      pending = [];
      sending = true;
      try {
        await hostCall("notes.edit", { id: note.id, update: toText(batch), clientId });
        if (!pending.length) onSaveState("saved");
      } catch {
        pending.unshift(batch);
        onSaveState("offline");
        timer ??= setTimeout(() => void flush(), 2000);
      } finally {
        sending = false;
        if (pending.length) timer ??= setTimeout(() => void flush(), SEND_MS);
      }
    };
    const onUpdate = (update: Uint8Array, origin: unknown) => {
      if (origin === "host") return;
      pending.push(update);
      onSaveState("saving");
      timer ??= setTimeout(() => void flush(), SEND_MS);
    };
    doc.on("update", onUpdate);
    return () => {
      doc.off("update", onUpdate);
      if (timer) clearTimeout(timer);
      void flush();
    };
  }, [doc, note.id, clientId, onSaveState]);

  useEffect(() => () => doc.destroy(), [doc]);

  if (ready === "loading") return <div className="min-h-[200px]" />;
  if (ready === "failed") return <p className="text-ink-3">This note couldn't be opened.</p>;
  return (
    <NoteContext.Provider value={note}>
      <Bound doc={doc} noteId={note.id} focusStart={focusStart} />
    </NoteContext.Provider>
  );
}

function Bound({ doc, noteId, focusStart }: { doc: Y.Doc; noteId: string; focusStart: number }) {
  const client = useQueryClient();
  // Menus read the latest threads and notes when they open, not when the editor was made.
  const source = useRef({ client, noteId });
  source.current = { client, noteId };

  const editor = useEditor({
    extensions: [
      ...noteExtensions().map((extension) =>
        extension.name === "ref"
          ? Ref.extend({ addNodeView: () => ReactNodeViewRenderer(RefChip, { as: "span" }) })
          : extension.name === "artifact"
            ? ArtifactNode.extend({ addNodeView: () => ReactNodeViewRenderer(ArtifactBlock) })
            : extension,
      ),
      Collaboration.configure({ document: doc, field: NOTE_FIELD }),
      Placeholder.configure({
        placeholder: ({ node }) => (node.type.name === "paragraph" ? "Type / for blocks, @ to link a thread or note" : ""),
        showOnlyCurrent: true,
      }),
      suggestExtension("slash", "/", (query) => slashItems(query), "No matching blocks"),
      suggestExtension(
        "mention",
        "@",
        (query) => mentionItems(query, source.current.client.getQueryData<Thread[]>(threadsKey) ?? [], source.current.client.getQueryData<Note[]>(notesKey) ?? [], source.current.noteId),
        "No threads or notes match",
      ),
    ],
    editorProps: { attributes: { class: "note-prose", spellcheck: "true" } },
  });

  useEffect(() => {
    if (focusStart && editor) editor.commands.focus("start");
  }, [focusStart, editor]);

  return (
    <>
      <EditorContent editor={editor} />
      <SuggestMenu />
    </>
  );
}

function slashItems(query: string): SuggestItem[] {
  const all: SuggestItem[] = [
    {
      key: "heading",
      group: "Blocks",
      label: "Heading",
      hint: "##",
      icon: Heading2,
      apply: (e, r) => e.chain().focus().deleteRange(r).setNode("heading", { level: 2 }).run(),
    },
    {
      key: "list",
      group: "Blocks",
      label: "List",
      hint: "-",
      icon: List,
      apply: (e, r) => e.chain().focus().deleteRange(r).toggleBulletList().run(),
    },
    {
      key: "task",
      group: "Blocks",
      label: "Task",
      hint: "[ ]",
      icon: ListChecks,
      apply: (e, r) => e.chain().focus().deleteRange(r).toggleTaskList().run(),
    },
    {
      key: "code",
      group: "Blocks",
      label: "Code",
      hint: "```",
      icon: SquareCode,
      apply: (e, r) => e.chain().focus().deleteRange(r).toggleCodeBlock().run(),
    },
    {
      key: "quote",
      group: "Blocks",
      label: "Quote",
      hint: ">",
      icon: Quote,
      apply: (e, r) => e.chain().focus().deleteRange(r).toggleBlockquote().run(),
    },
    {
      key: "artifact",
      group: "Ask an agent",
      label: "Artifact",
      hint: "A live view, chart or tool",
      icon: Code2,
      apply: (e, r) =>
        e
          .chain()
          .focus()
          .deleteRange(r)
          .insertContent({ type: "artifact", attrs: { id: crypto.randomUUID() } })
          .run(),
    },
    {
      key: "thread",
      group: "Link",
      label: "Thread",
      hint: "@",
      icon: MessageSquare,
      apply: (e, r) => e.chain().focus().deleteRange(r).insertContent("@").run(),
    },
    {
      key: "note",
      group: "Link",
      label: "Note",
      icon: FileText,
      apply: (e, r) => e.chain().focus().deleteRange(r).insertContent("@").run(),
    },
  ];
  const q = query.trim().toLowerCase();
  return q ? all.filter((item) => item.label.toLowerCase().startsWith(q) || item.key.startsWith(q)) : all;
}

function mentionItems(query: string, threads: Thread[], notes: Note[], noteId: string): SuggestItem[] {
  const q = query.trim().toLowerCase();
  const match = (title: string) => !q || title.toLowerCase().includes(q);
  const link = (kind: "thread" | "note", id: string, label: string) => (e: Parameters<SuggestItem["apply"]>[0], r: Parameters<SuggestItem["apply"]>[1]) =>
    e
      .chain()
      .focus()
      .deleteRange(r)
      .insertContent([{ type: "ref", attrs: { kind, id, label } }, { type: "text", text: " " }])
      .run();
  return [
    ...threads
      .filter((t) => match(t.title))
      .slice(0, 6)
      .map<SuggestItem>((t) => ({
        key: `thread:${t.id}`,
        group: "Threads",
        label: t.title,
        icon: MessageSquare,
        mark: <StatusMark status={t.status} />,
        apply: link("thread", t.id, t.title),
      })),
    ...notes
      .filter((n) => n.id !== noteId && match(n.title))
      .slice(0, 6)
      .map<SuggestItem>((n) => ({
        key: `note:${n.id}`,
        group: "Notes",
        label: n.title,
        icon: FileText,
        apply: link("note", n.id, n.title),
      })),
  ];
}

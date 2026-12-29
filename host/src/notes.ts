// Notes: each body is a Yjs document, the one source of truth for its text. The editor
// sends its Yjs updates here; agents write Markdown, which is merged into the document
// as the smallest change that turns it into that Markdown, so an edit an agent makes
// while the note is open lands in place instead of replacing what the person is typing.
// The Markdown made from the document is kept on the row for search, agents and history.
import { Node as PMNode } from "@tiptap/pm/model";
import { prosemirrorJSONToYXmlFragment, updateYFragment, yXmlFragmentToProsemirrorJSON } from "@tiptap/y-tiptap";
import * as Y from "yjs";
import { fromMarkdown, NOTE_FIELD, noteSchema, toMarkdown } from "../../shared/note-schema";
import type { Artifact, Note, NoteFolder } from "../../shared/protocol";
import type { Store } from "./store";

/** A person's edits after this long without a version start a new one. */
export const VERSION_PAUSE_MS = 10 * 60_000;
export type NotesDeps = {
  store: Store;
  /** A note's row changed, or it was deleted. */
  changed: (note: Note, deleted: boolean) => void;
  /** Folders were made, renamed, moved or deleted. */
  folders?: (folders: NoteFolder[]) => void;
  /** A Yjs update for open editors; `origin` is the editor that made it, or "host". */
  update: (id: string, update: string, origin: string) => void;
  /** An artifact was saved or deleted. */
  artifact: (artifact: Artifact, deleted: boolean) => void;
  now?: () => number;
};

export const toBase64 = (bytes: Uint8Array) => Buffer.from(bytes).toString("base64");
export const fromBase64 = (text: string) => new Uint8Array(Buffer.from(text, "base64"));

export class Notes {
  private docs = new Map<string, Y.Doc>();
  private schema = noteSchema();

  constructor(private deps: NotesDeps) {}

  private now() {
    return this.deps.now?.() ?? Date.now();
  }

  private require(id: string): Note {
    const note = this.deps.store.note(id);
    if (!note) throw new Error("That note doesn't exist");
    return note;
  }

  /** The note's live document. A note saved before notes moved to Yjs is built from its Markdown. */
  private doc(id: string): Y.Doc {
    const cached = this.docs.get(id);
    if (cached) return cached;
    const note = this.require(id);
    const doc = new Y.Doc();
    const state = this.deps.store.noteState(id);
    if (state) Y.applyUpdate(doc, state);
    else {
      prosemirrorJSONToYXmlFragment(this.schema, fromMarkdown(note.body), doc.getXmlFragment(NOTE_FIELD));
      this.deps.store.saveNoteBody(id, { state: Y.encodeStateAsUpdate(doc), markdown: this.markdown(doc) }, note.updatedBy, false);
    }
    this.docs.set(id, doc);
    return doc;
  }

  private markdown(doc: Y.Doc): string {
    return toMarkdown(yXmlFragmentToProsemirrorJSON(doc.getXmlFragment(NOTE_FIELD)));
  }

  create(fields: { title: string; markdown: string; projectId: string | null }, author: string): Note {
    const doc = new Y.Doc();
    prosemirrorJSONToYXmlFragment(this.schema, fromMarkdown(fields.markdown), doc.getXmlFragment(NOTE_FIELD));
    const note = this.deps.store.createNote(
      { title: fields.title, body: this.markdown(doc), projectId: fields.projectId, state: Y.encodeStateAsUpdate(doc) },
      author,
    );
    this.docs.set(note.id, doc);
    this.deps.changed(note, false);
    return note;
  }

  open(id: string): { note: Note; state: string } {
    const doc = this.doc(id);
    return { note: this.require(id), state: toBase64(Y.encodeStateAsUpdate(doc)) };
  }

  /**
   * Whether this change starts a new version: someone else made the note as it is
   * now, or this author's last version is older than the pause.
   */
  private startsVersion(note: Note, author: string): boolean {
    if (note.updatedBy !== author) return true;
    const last = this.deps.store.lastVersionAt(note.id) ?? note.createdAt;
    return this.now() - new Date(last).getTime() > VERSION_PAUSE_MS;
  }

  /** Applies an editor's Yjs update. */
  edit(id: string, update: string, origin: string, author = this.deps.store.person): Note {
    const note = this.require(id);
    const doc = this.doc(id);
    Y.applyUpdate(doc, fromBase64(update), origin);
    const saved = this.deps.store.saveNoteBody(
      id,
      { state: Y.encodeStateAsUpdate(doc), markdown: this.markdown(doc) },
      author,
      this.startsVersion(note, author),
    );
    this.deps.update(id, update, origin);
    if (saved.updatedAt !== note.updatedAt) this.deps.changed(saved, false);
    return saved;
  }

  /**
   * Makes the body read as `markdown`, changing only what differs. Every such change
   * (an agent's edit, a restore) keeps the state before it as a version.
   */
  setMarkdown(id: string, markdown: string, author: string): Note {
    this.require(id);
    const doc = this.doc(id);
    const updates: Uint8Array[] = [];
    const collect = (update: Uint8Array, origin: unknown) => origin === "host" && updates.push(update);
    doc.on("update", collect);
    try {
      const next = PMNode.fromJSON(this.schema, fromMarkdown(markdown));
      doc.transact(() => {
        updateYFragment(doc, doc.getXmlFragment(NOTE_FIELD), next, { mapping: new Map(), isOMark: new Map() });
      }, "host");
    } finally {
      doc.off("update", collect);
    }
    const saved = this.deps.store.saveNoteBody(
      id,
      { state: Y.encodeStateAsUpdate(doc), markdown: this.markdown(doc) },
      author,
      true,
    );
    if (updates.length) this.deps.update(id, toBase64(Y.mergeUpdates(updates)), "host");
    this.deps.changed(saved, false);
    return saved;
  }

  createFolder(fields: { projectId: string; name: string; parentId?: string | null }, author = this.deps.store.person) {
    const folder = this.deps.store.createFolder({ ...fields, parentId: fields.parentId ?? null }, author);
    this.deps.folders?.(this.deps.store.folders());
    return folder;
  }

  setFolder(id: string, patch: { name?: string; parentId?: string | null }, author = this.deps.store.person) {
    const folder = this.deps.store.updateFolder(id, patch, author);
    this.deps.folders?.(this.deps.store.folders());
    return folder;
  }

  deleteFolder(id: string) {
    const inside = this.deps.store.notes().filter((note) => note.folderId === id);
    this.deps.store.deleteFolder(id);
    for (const note of inside) this.deps.changed(this.require(note.id), false);
    this.deps.folders?.(this.deps.store.folders());
  }

  /** Files a note under a path like "Specs/Old", making the folders it names. "" is the top of the project. */
  file(id: string, path: string, author: string): Note {
    const before = this.deps.store.folders().length;
    const folderId = this.deps.store.folderAt(this.require(id).projectId!, path, author);
    const folders = this.deps.store.folders();
    if (folders.length !== before) this.deps.folders?.(folders);
    return this.set(id, { folderId }, author);
  }

  /** Changes the title, project, folder or pin. A new title keeps the old one as a version. */
  set(id: string, patch: { title?: string; projectId?: string | null; folderId?: string | null; pinned?: boolean }, author = this.deps.store.person): Note {
    let note = this.require(id);
    if (patch.title !== undefined || patch.projectId !== undefined) {
      note = this.deps.store.updateNote(
        id,
        {
          ...(patch.title !== undefined ? { title: patch.title } : {}),
          ...(patch.projectId !== undefined ? { projectId: patch.projectId } : {}),
        },
        author,
      );
    }
    if (patch.folderId !== undefined) note = this.deps.store.setNoteFolder(id, patch.folderId);
    if (patch.pinned !== undefined) note = this.deps.store.setNotePinned(id, patch.pinned);
    this.deps.changed(note, false);
    return note;
  }

  delete(id: string, author = this.deps.store.person) {
    const note = this.require(id);
    this.deps.store.deleteNote(id, author);
    this.docs.delete(id);
    this.deps.changed(note, true);
  }

  /** Brings back a deleted note as it was when deleted. */
  undelete(id: string): Note {
    this.deps.store.undeleteNote(id);
    const note = this.require(id);
    this.deps.changed(note, false);
    return note;
  }

  /** Puts a note back the way a version had it. A deleted note comes back too. */
  restore(id: string, versionId: string, author = this.deps.store.person): Note {
    const version = this.deps.store.noteHistory(id).find((v) => v.id === versionId);
    if (!version) throw new Error("That version doesn't exist");
    this.deps.store.undeleteNote(id);
    let note = this.require(id);
    if (version.title !== note.title) note = this.deps.store.updateNote(id, { title: version.title }, author);
    if (version.body !== note.body) note = this.setMarkdown(id, version.body, author);
    else this.deps.changed(note, false);
    return note;
  }

  /** Forgets cached documents, so the next read comes from the database. */
  close() {
    for (const doc of this.docs.values()) doc.destroy();
    this.docs.clear();
  }
}

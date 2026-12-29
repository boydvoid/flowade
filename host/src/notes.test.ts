import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Node as PMNode } from "@tiptap/pm/model";
import { updateYFragment, yXmlFragmentToProsemirrorJSON } from "@tiptap/y-tiptap";
import * as Y from "yjs";
import { fromMarkdown, NOTE_FIELD, noteSchema, toMarkdown } from "../../shared/note-schema";
import type { Artifact, Note, Thread } from "../../shared/protocol";
import { Artifacts, buildPrompt, type ArtifactsDeps } from "./artifacts";
import { External, type Caller } from "./external";
import { fromBase64, Notes, toBase64, VERSION_PAUSE_MS } from "./notes";
import { BUILT_IN_THEMES } from "../../shared/themes";
import { PERSONAL_PROJECT, Store } from "./store";

let dir: string;
let store: Store;
let clock: number;
let events: { changed: { note: Note; deleted: boolean }[]; updates: { id: string; origin: string }[]; artifacts: Artifact[] };
let notes: Notes;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "flowade-notes-"));
  store = new Store(dir);
  clock = Date.now();
  events = { changed: [], updates: [], artifacts: [] };
  notes = new Notes({
    store,
    now: () => clock,
    changed: (note, deleted) => events.changed.push({ note, deleted }),
    update: (id, _update, origin) => events.updates.push({ id, origin }),
    artifact: (artifact) => events.artifacts.push(artifact),
  });
});
afterEach(() => {
  notes.close();
  store.close();
  rmSync(dir, { recursive: true, force: true });
});

const schema = noteSchema();

/** An editor: its own Yjs document, kept in step with the host the way the webview is. */
function editor(id: string) {
  const doc = new Y.Doc();
  Y.applyUpdate(doc, fromBase64(notes.open(id).state), "host");
  const pending: Uint8Array[] = [];
  doc.on("update", (update: Uint8Array, origin: unknown) => origin !== "host" && pending.push(update));
  return {
    doc,
    markdown: () => toMarkdown(yXmlFragmentToProsemirrorJSON(doc.getXmlFragment(NOTE_FIELD))),
    /** Types: makes the document read as `markdown`, as the editor's own transactions would. */
    type(markdown: string) {
      doc.transact(() => {
        updateYFragment(doc, doc.getXmlFragment(NOTE_FIELD), PMNode.fromJSON(schema, fromMarkdown(markdown)), {
          mapping: new Map(),
          isOMark: new Map(),
        });
      }, "local");
    },
    /** Sends what was typed since the last flush. */
    flush() {
      if (!pending.length) return null;
      const note = notes.edit(id, toBase64(Y.mergeUpdates(pending.splice(0))), "editor-1");
      return note;
    },
    receive(update: Uint8Array) {
      Y.applyUpdate(doc, update, "host");
    },
  };
}

describe("note bodies", () => {
  test("a new note's Markdown comes from its Yjs document", () => {
    const note = notes.create({ title: "Plan", markdown: "# Plan\n\n- [ ] Ship it", projectId: null }, store.person);
    expect(note.body).toBe("# Plan\n\n- [ ] Ship it");
    expect(store.noteState(note.id)).not.toBeNull();
    expect(editor(note.id).markdown()).toBe(note.body);
  });

  test("an editor's update changes the Markdown and reaches other editors, not the one that sent it", () => {
    const note = notes.create({ title: "Plan", markdown: "First line.", projectId: null }, store.person);
    const one = editor(note.id);
    one.type("First line, longer.");
    expect(one.flush()!.body).toBe("First line, longer.");
    expect(events.updates.at(-1)).toEqual({ id: note.id, origin: "editor-1" });
  });

  test("a change the text doesn't show, such as the editor's trailing empty line, isn't an edit", () => {
    const note = notes.create({ title: "Plan", markdown: "```ts\nconst a = 1\n```", projectId: null }, store.person);
    const one = editor(note.id);
    clock += 60_000;
    one.doc.getXmlFragment(NOTE_FIELD).push([new Y.XmlElement("paragraph")]);
    const before = events.changed.length;
    expect(one.flush()!.updatedAt).toBe(note.updatedAt);
    expect(events.changed.length).toBe(before);
    expect(store.noteHistory(note.id)).toHaveLength(0);
  });

  test("typing keeps one version per pause, and someone else's change starts a new one", () => {
    const note = notes.create({ title: "Plan", markdown: "One.", projectId: null }, store.person);
    const one = editor(note.id);
    one.type("One. Two.");
    one.flush();
    one.type("One. Two. Three.");
    one.flush();
    // The note was made a moment ago, so typing right after doesn't keep a version yet.
    expect(store.noteHistory(note.id)).toHaveLength(0);

    clock += VERSION_PAUSE_MS + 1000;
    one.type("One. Two. Three. Four.");
    one.flush();
    expect(store.noteHistory(note.id).map((v) => v.body)).toEqual(["One. Two. Three."]);

    notes.setMarkdown(note.id, "One. Two. Three. Four. Five.", "agent:Codex:t1");
    expect(store.noteHistory(note.id)[0]!.body).toBe("One. Two. Three. Four.");
  });

  test("an agent's edit lands in place while the person types elsewhere in the note", () => {
    const note = notes.create(
      { title: "Plan", markdown: "Intro paragraph.\n\n## Open\n\n- [ ] One clock per field", projectId: null },
      store.person,
    );
    const one = editor(note.id);
    // The person types in the intro; the agent changes the list before that reaches the host.
    one.type("Intro paragraph, rewritten by hand.\n\n## Open\n\n- [ ] One clock per field");
    const before = events.updates.length;
    notes.setMarkdown(
      note.id,
      "Intro paragraph.\n\n## Open\n\n- [ ] One clock per field\n- [ ] When a tombstone can be dropped",
      "agent:Codex:t1",
    );
    expect(events.updates.slice(before)).toEqual([{ id: note.id, origin: "host" }]);
    // The editor receives the agent's update, and the host receives the typing.
    const host = notes.open(note.id).state;
    one.receive(fromBase64(host));
    const saved = one.flush()!;
    const expected =
      "Intro paragraph, rewritten by hand.\n\n## Open\n\n- [ ] One clock per field\n- [ ] When a tombstone can be dropped";
    expect(saved.body).toBe(expected);
    expect(one.markdown()).toBe(expected);
  });

  test("a note saved before Yjs is built from its Markdown the first time it opens", () => {
    const old = store.createNote({ title: "Old", body: "Written by an agent in Phase 5.", projectId: null }, "agent:Codex:t1");
    expect(store.noteState(old.id)).toBeNull();
    expect(editor(old.id).markdown()).toBe("Written by an agent in Phase 5.");
    expect(store.noteState(old.id)).not.toBeNull();
    expect(store.noteHistory(old.id)).toHaveLength(0);
  });

  test("restoring a version changes the open document too, and brings back a deleted note", () => {
    const note = notes.create({ title: "Plan", markdown: "Keep this.", projectId: null }, store.person);
    const one = editor(note.id);
    notes.setMarkdown(note.id, "Replaced by an agent.", "agent:Claude Code:t1");
    one.receive(fromBase64(notes.open(note.id).state));
    expect(one.markdown()).toBe("Replaced by an agent.");

    notes.delete(note.id);
    expect(store.note(note.id)).toBeNull();
    const version = store.noteHistory(note.id).find((v) => v.body === "Keep this.")!;
    expect(notes.restore(note.id, version.id).body).toBe("Keep this.");
    one.receive(fromBase64(notes.open(note.id).state));
    expect(one.markdown()).toBe("Keep this.");
  });

  test("undeleting brings a note back as it was and tells the UI", () => {
    const note = notes.create({ title: "Scratch", markdown: "Keep me.", projectId: null }, store.person);
    notes.delete(note.id);
    expect(store.note(note.id)).toBeNull();
    expect(notes.undelete(note.id)).toMatchObject({ title: "Scratch", body: "Keep me." });
    expect(events.changed.at(-1)).toMatchObject({ deleted: false, note: { id: note.id } });
  });

  test("title, project and pin change the row and tell the UI", () => {
    const project = store.createProject({ name: "app", color: "blue", folders: [dir] });
    const note = notes.create({ title: "Untitled", markdown: "", projectId: null }, store.person);
    const updated = notes.set(note.id, { title: "Sync notes", projectId: project.id, pinned: true });
    expect(updated).toMatchObject({ title: "Sync notes", projectId: project.id });
    expect(updated.pinnedAt).not.toBeNull();
    expect(notes.set(note.id, { pinned: false }).pinnedAt).toBeNull();
    expect(events.changed.at(-1)!.note.id).toBe(note.id);
  });
});

describe("artifacts", () => {
  const caller: Caller = { client: "Claude Code", threadId: "t1" };

  function setup(write = true) {
    const project =
      store.projects()[0] ?? store.createProject({ name: "app", color: "blue", folders: [dir] });
    const note = notes.create({ title: "Ledger import", markdown: "Edge cases.", projectId: project.id }, store.person);
    const created: Parameters<ArtifactsDeps["engine"]["create"]>[0][] = [];
    const sent: { id: string; text: string }[] = [];
    const changed: Artifact[] = [];
    const artifacts = new Artifacts({
      store,
      engine: {
        create: async (params) => {
          created.push(params);
          return store.insertThread({
            id: `thread-${created.length}`,
            projectId: params.projectId,
            title: params.title ?? "",
            providerId: params.providerId,
            model: params.model,
            mode: params.mode,
            cwd: dir,
            branch: null,
            worktree: false,
            status: "running",
            sessionId: null,
          }) as Thread;
        },
        send: async (id, text) => void sent.push({ id, text }),
      },
      external: () => ({ enabled: true, read: true, write, link: true, deleteFreely: false, browser: true, sites: [] }),
      defaultProvider: async () => "claude",
      changed: (artifact) => changed.push(artifact),
    });
    return { project, note, artifacts, created, sent, changed };
  }

  test("asking starts a thread linked to the note, and the agent saves the app with save_artifact", async () => {
    const { note, artifacts, created } = setup();
    const { artifact, thread } = await artifacts.ask({ id: "a1", noteId: note.id, prompt: "A table of every edge case" });
    expect(artifact).toMatchObject({ id: "a1", noteId: note.id, threadId: thread.id, html: null });
    expect(created[0]).toMatchObject({ providerId: "claude", mode: "canEdit", title: "Artifact: A table of every edge case" });
    expect(created[0]!.prompt).toContain('id "a1"');
    expect(created[0]!.prompt).toContain("Edge cases.");
    expect(store.links({ target: { kind: "note", id: note.id } }).map((l) => l.threadId)).toEqual([thread.id]);

    const ext = new External({
      store,
      notes,
      artifactSaved: (saved) => events.artifacts.push(saved),
      askInThread: () => null,
      liveThreads: () => [],
    });
    const result = await ext.call("save_artifact", { id: "a1", title: "Edge cases", html: "<p>hi</p>" }, caller);
    expect(result.isError).toBeUndefined();
    expect(store.artifact("a1")).toMatchObject({ title: "Edge cases", html: "<p>hi</p>" });
    expect(events.artifacts.at(-1)!.id).toBe("a1");
    expect((await ext.call("save_artifact", { id: "nope", title: "x", html: "<p/>" }, caller)).isError).toBe(true);
  });

  test("asking for a change goes to the same thread", async () => {
    const { note, artifacts, created, sent } = setup();
    const { thread } = await artifacts.ask({ id: "a1", noteId: note.id, prompt: "A chart" });
    await artifacts.ask({ id: "a1", noteId: note.id, prompt: "Make the bars green" });
    expect(created).toHaveLength(1);
    expect(sent).toEqual([{ id: thread.id, text: expect.stringContaining("Make the bars green") }]);
  });

  test("a thread that's gone gets a new one that starts from the current version", async () => {
    const { note, artifacts, created } = setup();
    const { thread } = await artifacts.ask({ id: "a1", noteId: note.id, prompt: "A chart" });
    store.saveArtifact("a1", { title: "A chart", html: "<p>v1</p>" });
    store.deleteThread(thread.id);
    await artifacts.ask({ id: "a1", noteId: note.id, prompt: "Make the bars green" });
    expect(created).toHaveLength(2);
    expect(created[1]!.prompt).toContain("<p>v1</p>");
  });

  test("artifacts need External access with Write, and a project to work in", async () => {
    const off = setup(false);
    await expect(off.artifacts.ask({ id: "a1", noteId: off.note.id, prompt: "x" })).rejects.toThrow(/External access/);
    const on = setup();
    // A note made without a project lands in Personal, so it always has one to work in.
    const loose = notes.create({ title: "Loose", markdown: "", projectId: null }, store.person);
    expect(loose.projectId).toBe(PERSONAL_PROJECT);
    const ok = await on.artifacts.ask({ id: "a3", noteId: loose.id, prompt: "x", projectId: on.project.id });
    expect(ok.artifact.noteId).toBe(loose.id);
  });

  test("the build prompt carries the request, the note and how to save", () => {
    const note = notes.create({ title: "Sync", markdown: "Clocks.", projectId: null }, store.person);
    const prompt = buildPrompt(note, { id: "a9", html: null } as Artifact, "A merge simulator", BUILT_IN_THEMES[0]!);
    expect(prompt).toContain("A merge simulator");
    expect(prompt).toContain("Clocks.");
    expect(prompt).toContain("save_artifact");
    expect(prompt).not.toContain("current version");
  });
});

describe("folders", () => {
  test("nest, refuse loops, and hand what they held to their parent when deleted", () => {
    const project = store.createProject({ name: "App", color: "blue", folders: [] });
    const specs = notes.createFolder({ projectId: project.id, name: "Specs" });
    const old = notes.createFolder({ projectId: project.id, name: "Old", parentId: specs.id });
    const older = notes.createFolder({ projectId: project.id, name: "a / b", parentId: old.id });
    expect(older.name).toBe("a-b");
    expect(() => notes.setFolder(specs.id, { parentId: older.id })).toThrow(/inside itself/);
    const note = notes.create({ title: "One", markdown: "", projectId: project.id }, store.person);
    const filed = notes.set(note.id, { folderId: old.id });
    expect(filed.folderId).toBe(old.id);
    // Filing a note isn't an edit.
    expect(filed.updatedAt).toBe(note.updatedAt);
    notes.deleteFolder(old.id);
    expect(store.note(note.id)!.folderId).toBe(specs.id);
    expect(store.folder(older.id)!.parentId).toBe(specs.id);
    expect(events.changed.at(-1)!.note.folderId).toBe(specs.id);
  });

  test("a new project takes a note out of its folder, and a deleted project's folders move to Personal", () => {
    const project = store.createProject({ name: "App", color: "blue", folders: [] });
    const folder = notes.createFolder({ projectId: project.id, name: "Specs" });
    const moved = notes.create({ title: "Moved", markdown: "", projectId: project.id }, store.person);
    const kept = notes.create({ title: "Kept", markdown: "", projectId: project.id }, store.person);
    notes.set(moved.id, { folderId: folder.id });
    notes.set(kept.id, { folderId: folder.id });
    expect(notes.set(moved.id, { projectId: PERSONAL_PROJECT }).folderId).toBeNull();
    store.deleteProject(project.id);
    expect(store.folder(folder.id)!.projectId).toBe(PERSONAL_PROJECT);
    expect(store.note(kept.id)).toMatchObject({ projectId: PERSONAL_PROJECT, folderId: folder.id });
  });

  test("a path finds folders whatever their case and makes the missing ones", () => {
    const note = notes.create({ title: "One", markdown: "", projectId: PERSONAL_PROJECT }, store.person);
    const specs = notes.createFolder({ projectId: PERSONAL_PROJECT, name: "Specs" });
    const filed = notes.file(note.id, "specs/New", "agent:codex:t1");
    expect(store.folderPath(filed.folderId)).toBe("Specs/New");
    expect(store.folder(filed.folderId!)!.parentId).toBe(specs.id);
    expect(notes.file(note.id, "", "agent:codex:t1").folderId).toBeNull();
  });
});

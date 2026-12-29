import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Canvas } from "../../shared/protocol";
import { Designs } from "./design/designs";
import { clip, ftsMatch, mark, parseGrep, Search, terms } from "./search";
import { MARK_END, MARK_START, Store } from "./store";

let dir: string;
let repo: string;
let store: Store;
let search: Search;
let projectId: string;

const bold = (text: string) => text.replaceAll(MARK_START, "[").replaceAll(MARK_END, "]");

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "flowade-search-"));
  repo = join(dir, "repo");
  mkdirSync(join(repo, "src"), { recursive: true });
  writeFileSync(join(repo, "src", "pair.ts"), "// Pairing\nexport const QR_EXPIRY_MS = 5 * 60_000;\nexport const other = 1;\n");
  Bun.spawnSync(["git", "init", "-q"], { cwd: repo });
  store = new Store(join(dir, "data"));
  search = new Search(store);
  projectId = store.createProject({ name: "relay", color: "purple", folders: [repo] }).id;
});
afterEach(() => {
  store.close();
  rmSync(dir, { recursive: true, force: true });
});

function thread(id: string, title: string, status: "idle" | "running" | "done" = "idle", providerId = "claude") {
  return store.insertThread({
    id,
    projectId,
    title,
    providerId,
    model: null,
    mode: "canEdit",
    cwd: repo,
    branch: "main",
    worktree: false,
    status,
    sessionId: null,
  });
}

describe("query words", () => {
  test("quoted text stays one phrase, and each word matches as a prefix", () => {
    expect(terms('QR "fresh code"  expiry')).toEqual(["qr", "fresh code", "expiry"]);
    expect(ftsMatch(["qr", "fresh code"])).toBe('"qr"* AND "fresh code"');
    expect(ftsMatch(["qr", "expiry"])).toBe('"qr"* AND ("expiry"* OR "expir"*)');
    // A small word is only itself, until it is the last one, which may not be all typed.
    expect(ftsMatch(["a", "plan"])).toBe('"a" AND "plan"*');
    expect(ftsMatch(["plan", "a"])).toBe('"plan"* AND "a"*');
    expect(ftsMatch(['say "hi"'])).toBe('"say ""hi"""');
  });

  test("marks every place a word appears", () => {
    expect(bold(mark("QR expiry and the qr", ["qr", "expiry"]))).toBe("[QR] [expiry] and the [qr]");
    expect(bold(mark("Animate a thread as it is finished", ["a", "thread"]))).toBe("Animate [a] [thread] as it is finished");
    expect(bold(mark("Finishing", ["finish", "shing"]))).toBe("[Finishing]");
  });

  test("reads git grep rows and clips long lines around the match", () => {
    expect(parseGrep("src/a.ts:12:const x = 1\nbad\n")).toEqual([{ path: "src/a.ts", line: 12, text: "const x = 1" }]);
    const long = `${"x".repeat(200)} needle ${"y".repeat(200)}`;
    const clipped = clip(long, ["needle"]);
    expect(clipped).toContain("needle");
    expect(clipped.startsWith("…")).toBe(true);
  });
});

describe("designs", () => {
  const page = (text: string) => `<!doctype html><title>Hidden title</title><style>.hidden { color: red; }</style><main>${text}</main>`;
  let designs: Designs;
  let canvas: Canvas;
  beforeEach(() => {
    designs = new Designs({ projects: () => store.projects(), dataDir: join(dir, "data") });
    search = new Search(store, () => designs.list());
    canvas = designs.create({ projectId, root: repo, name: "Finishing a thread" });
    mkdirSync(join(canvas.folder, "pages"), { recursive: true });
    mkdirSync(join(repo, "design/components"), { recursive: true });
    writeFileSync(join(canvas.folder, "pages/Glide.html"), page('A row <b>gli</b>des &amp; lands <Button label="Put away" />'));
    writeFileSync(join(canvas.folder, "pages/Hop.html"), page("Finishing a thread makes it hop"));
    writeFileSync(join(repo, "design/components/Button.html"), "<style>.button {}</style><button>{label}</button>");
  });
  const find = async (text: string, more = {}) =>
    (await search.query({ text, projectId, kind: "design", filters: {}, ...more })).hits.map((hit) => (hit.kind === "design" ? `${hit.of} ${bold(hit.name)}` : hit.kind));

  test("are found by name, by a page's name and by what a page says", async () => {
    expect(await find("finishing a thread")).toEqual(["design [Finishing] [a] [thread]", "page Hop"]);
    expect(await find("finishing glide")).toEqual(["page [Glide]"]);
    expect(await find("button")).toEqual(["component [Button]"]);
    expect(await find("glides & lands put away")).toEqual(["page Glide"]);
    expect(await find("hidden")).toEqual([]);
    expect(await find("doctype")).toEqual([]);
  });

  test("come before files, and thread filters leave them out", async () => {
    const all = await search.query({ text: "finishing a thread", projectId, filters: {} });
    expect(all.hits[0]).toMatchObject({ kind: "design", of: "design", canvasId: canvas.id, frameId: null });
    expect(all.counts.design).toBe(2);
    expect((await search.query({ text: "finishing", projectId, filters: { by: "me" } })).counts.design).toBe(0);
    expect(await find("hop", { filters: { after: "2999-01-01T00:00:00.000Z" } })).toEqual([]);
  });

  test("a page that changed is read again", async () => {
    expect(await find("somersault")).toEqual([]);
    writeFileSync(join(canvas.folder, "pages/Hop.html"), page("Now it does a somersault"));
    expect(await find("somersault")).toEqual(["page Hop"]);
  });
});

describe("search", () => {
  test("a small word matches only by itself, in messages and files too", async () => {
    thread("t1", "One");
    store.appendItem("t1", { type: "user", id: "u1", text: "finishing the last threads as planned", at: "2026-12-20T10:00:00.000Z" });
    store.appendItem("t1", { type: "user", id: "u2", text: "finishing a thread", at: "2026-12-20T10:01:00.000Z" });
    writeFileSync(join(repo, "src", "a.ts"), "// finishing last thread\n// finishing a thread\n");
    const { hits } = await search.query({ text: "finishing a thread", projectId, filters: {} });
    expect(hits.map((hit) => (hit.kind === "message" ? hit.itemId : hit.kind === "file" ? hit.line : hit.kind))).toEqual([2, "u2"]);
  });

  test("asking for threads finds what was said in them too", async () => {
    thread("t1", "Pairing");
    store.appendItem("t1", { type: "user", id: "u1", text: "pairing by account", at: "2026-12-20T10:00:00.000Z" });
    store.createNote({ title: "Pairing", body: "", projectId });
    expect((await search.query({ text: "pairing", projectId, kind: "thread", filters: {} })).hits.map((hit) => hit.kind)).toEqual(["thread", "message"]);
  });

  test("finds thread titles, messages, notes and files at once", async () => {
    thread("t1", "Pair code expiry and QR refresh");
    store.appendItem("t1", { type: "user", id: "u1", text: "Make the QR expiry 5 minutes", at: "2026-12-20T10:00:00.000Z" });
    store.appendItem("t1", { type: "text", id: "a1", text: "Done. The QR now expires after five minutes." });
    store.createNote({ title: "Remote pairing", body: "Codes expire after 5 minutes. The QR is the secret.", projectId });

    const result = await search.query({ text: "qr", projectId, filters: {} });
    expect(result.counts).toEqual({ thread: 1, design: 0, file: 1, note: 1, message: 2 });
    store.createNote({ title: "Second", body: "qr qr qr qr", projectId });
    const kinds = (await search.query({ text: "qr", projectId, filters: {} })).hits.map((hit) => hit.kind);
    // Each kind stays together, however the index ranked them.
    expect(kinds).toEqual(["thread", "file", "note", "note", "message", "message"]);
    const file = result.hits.find((hit) => hit.kind === "file")!;
    expect(file).toMatchObject({ path: "src/pair.ts", line: 2 });
    const message = result.hits.find((hit) => hit.kind === "message" && hit.itemId === "u1")!;
    expect(message.kind === "message" && bold(message.snippet)).toContain("[QR]");
  });

  test("every word must match, and a word matches longer words it starts", async () => {
    thread("t1", "Notes");
    store.appendItem("t1", { type: "user", id: "u1", text: "pairing over the network", at: "2026-12-20T10:00:00.000Z" });
    store.appendItem("t1", { type: "user", id: "u2", text: "pairing by account", at: "2026-12-20T10:01:00.000Z" });
    const result = await search.query({ text: "pair netw", projectId, kind: "message", filters: {} });
    expect(result.hits.map((hit) => hit.kind === "message" && hit.itemId)).toEqual(["u1"]);
  });

  test("an item written again replaces what it said", async () => {
    thread("t1", "Streaming");
    store.appendItem("t1", { type: "text", id: "a1", text: "first draft" });
    store.appendItem("t1", { type: "text", id: "a1", text: "final answer" });
    expect((await search.query({ text: "draft", projectId, filters: {} })).counts.message).toBe(0);
    expect((await search.query({ text: "final", projectId, filters: {} })).counts.message).toBe(1);
  });

  test("a word also finds other forms of it", async () => {
    store.createNote({ title: "Pairing", body: "Codes expire after five minutes.", projectId });
    expect((await search.query({ text: "expiry", projectId, kind: "note", filters: {} })).counts.note).toBe(1);
    expect((await search.query({ text: "codes expiry", projectId, kind: "note", filters: {} })).counts.note).toBe(1);
  });

  test("thread filters leave notes and files out", async () => {
    thread("t1", "Running one", "running");
    thread("t2", "Finished one", "done", "codex");
    store.appendItem("t1", { type: "user", id: "u1", text: "qr in the running thread", at: "2026-12-20T10:00:00.000Z" });
    store.appendItem("t2", { type: "user", id: "u2", text: "qr in the finished thread", at: "2026-12-20T10:00:00.000Z" });
    store.appendItem("t2", { type: "text", id: "a2", text: "qr answered by the agent" });
    store.createNote({ title: "QR", body: "a note", projectId });

    const running = await search.query({ text: "qr", projectId, filters: { status: ["running"] } });
    expect(running.counts).toEqual({ thread: 0, design: 0, file: 0, note: 0, message: 1 });

    const byAgent = await search.query({ text: "qr", projectId, filters: { by: "agent" } });
    expect(byAgent.hits.map((hit) => hit.kind === "message" && hit.itemId)).toEqual(["a2"]);

    const codex = await search.query({ text: "qr", projectId, filters: { provider: "codex" } });
    expect(codex.counts.message).toBe(2);
  });

  test("a date filter keeps newer messages and notes, and leaves files out", async () => {
    thread("t1", "Old and new");
    store.appendItem("t1", { type: "user", id: "old", text: "qr long ago", at: "2026-01-01T00:00:00.000Z" });
    store.appendItem("t1", { type: "user", id: "new", text: "qr this week", at: "2026-12-20T00:00:00.000Z" });
    const result = await search.query({ text: "qr", projectId, filters: { after: "2026-12-01T00:00:00.000Z" } });
    expect(result.hits.filter((hit) => hit.kind === "message").map((hit) => hit.kind === "message" && hit.itemId)).toEqual(["new"]);
    expect(result.counts.file).toBe(0);
  });

  test("notes follow edits and deletion", async () => {
    const note = store.createNote({ title: "Plan", body: "alpha", projectId });
    expect((await search.query({ text: "alpha", projectId, filters: {} })).counts.note).toBe(1);
    store.updateNote(note.id, { title: "Plan beta" });
    expect((await search.query({ text: "beta", projectId, filters: {} })).counts.note).toBe(1);
    store.deleteNote(note.id);
    expect((await search.query({ text: "alpha", projectId, filters: {} })).counts.note).toBe(0);
    store.undeleteNote(note.id);
    expect((await search.query({ text: "alpha", projectId, filters: {} })).counts.note).toBe(1);
  });

  test("deleting a thread takes its messages out", async () => {
    thread("t1", "Gone soon");
    store.appendItem("t1", { type: "user", id: "u1", text: "unique words", at: "2026-12-20T10:00:00.000Z" });
    store.deleteThread("t1");
    expect((await search.query({ text: "unique", projectId, filters: {} })).counts.message).toBe(0);
  });

  test("another project's things only show when searching every project", async () => {
    const other = store.createProject({ name: "other", color: "green", folders: [join(dir, "nowhere")] });
    store.createNote({ title: "Elsewhere", body: "zebra", projectId: other.id });
    expect((await search.query({ text: "zebra", projectId, filters: {} })).counts.note).toBe(0);
    expect((await search.query({ text: "zebra", projectId: null, filters: {} })).counts.note).toBe(1);
  });

  test("older transcripts are indexed by the backlog", async () => {
    thread("t1", "Before search");
    store.appendItem("t1", { type: "user", id: "u1", text: "backlog words", at: "2026-12-20T10:00:00.000Z" });
    // Forget it was indexed, as for a thread from before the index existed.
    (store as unknown as { db: { exec(sql: string): void } }).db.exec(
      "DELETE FROM search_fts; DELETE FROM search_docs; UPDATE threads SET indexed_at = NULL",
    );
    expect((await search.query({ text: "backlog", projectId, filters: {} })).indexing).toBe(1);
    expect(store.indexBacklog()).toBe(0);
    expect((await search.query({ text: "backlog", projectId, filters: {} })).counts.message).toBe(1);
  });

  test("file lines come only from a project's folders", () => {
    expect(search.lines({ root: repo, path: "src/pair.ts", line: 2, around: 1 }).lines).toEqual([
      { n: 1, text: "// Pairing" },
      { n: 2, text: "export const QR_EXPIRY_MS = 5 * 60_000;" },
      { n: 3, text: "export const other = 1;" },
    ]);
    expect(() => search.lines({ root: repo, path: "../data/flowade.db", line: 1, around: 1 })).toThrow();
    expect(() => search.lines({ root: dir, path: "repo/src/pair.ts", line: 1, around: 1 })).toThrow();
  });
});

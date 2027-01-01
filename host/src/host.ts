// The agent host. The Rust core starts it as a sidecar and talks to it over stdio.
import { tmpdir } from "node:os";
import pkg from "../../package.json";
import { promptOf } from "../../shared/board";
import { switchesFor, switchesKey } from "../../shared/extensions";
import { Designs } from "./design/designs";
import { Meaning } from "./design/meaning";
import { DesignText } from "./design/text";
import type { Document, Themes } from "../../shared/protocol";
import { adapters } from "./adapters";
import { Artifacts } from "./artifacts";
import { Attachments } from "./attachments";
import { Continuity } from "./continuity";
import { loginEnv } from "./env";
import type { AgentReply } from "../../shared/browser";
import { Desktop } from "./desktop";
import { External } from "./external";
import { Files } from "./files";
import { branches, clone, startRepo } from "./git";
import { listProviders, signInCommand } from "./providers/detect";
import { canUpdate, isNewer, latestVersion, updateCli } from "./providers/updates";
import { forgetClaudeModels } from "./adapters/claude";
import { notify, serve, type Handlers } from "./rpc";
import { Importer } from "./importer";
import { Inbox } from "./inbox";
import { Boards } from "./board";
import { startedFrom } from "./board-tools";
import { Notes } from "./notes";
import { Search } from "./search";
import { Store } from "./store";
import { shipHandlers } from "./ship";
import { openIn } from "./system";
import { Engine } from "./threads";
import { letIn, withBefore } from "./trusted-hooks";

const VERSION = pkg.version;

const store = new Store();
const attachments = new Attachments(store.dir);
const inbox = new Inbox(store, (item) => notify("inbox.changed", { item }));
const notes = new Notes({
  store,
  changed: (note, deleted) => notify("note.changed", { note, deleted }),
  folders: (folders) => notify("folders.changed", { folders }),
  update: (id, update, origin) => notify("note.update", { id, update, origin }),
  artifact: (artifact, deleted) => notify("artifact.changed", { artifact, deleted }),
});
const boards = new Boards({ store, changed: (projectId, by) => notify("board.changed", { projectId, by }) });
const provider = async (id: string) =>
  (await listProviders()).providers.find((candidate) => candidate.id === id) ?? null;
const engine: Engine = new Engine({
  store,
  adapters,
  provider,
  env: loginEnv,
  notify: (threadId, event) => notify("thread.event", { threadId, event }),
  inbox,
  mcp: (thread, found) => external.launch({ client: found.name, threadId: thread.id }),
  switches: (thread) => switchesFor(store.settings.get(), store.project(thread.projectId), thread.providerId),
});
/**
 * Where an agent looks for the skills and hooks of a project. With none, that is a folder
 * outside every project: in the home folder, the person's own would pass for a project's.
 */
const folderOf = (projectId?: string | null) => (projectId ? store.project(projectId)?.folders[0] : undefined) ?? tmpdir();
const runnable = async (id: string) => {
  const found = await provider(id);
  return found?.path && found.adapter !== "acp" ? { found, adapter: adapters[found.adapter] } : null;
};
const desktop = new Desktop((call) => notify("desktop.call", call));
const external: External = new External({
  store,
  notes,
  boards,
  showCard: (threadId, card) => engine.showCard(threadId, card),
  artifactSaved: (artifact) => notify("artifact.changed", { artifact, deleted: false }),
  show: (threadId, artifact) => engine.showArtifact(threadId, artifact),
  wrote: (threadId, document, fresh) => {
    notify("document.changed", { document, deleted: false, fresh, byAgent: true });
    engine.showDocument(threadId, document);
  },
  inbox,
  askInThread: (threadId, request) => engine.requestApproval(threadId, request),
  liveThreads: () => engine.liveThreads(),
  compact: (threadId, request) => engine.compactAfterTurn(threadId, request),
  browse: (call) => desktop.call(call) as Promise<AgentReply>,
  threads: engine,
});
const artifacts = new Artifacts({
  store,
  engine,
  external: () => external.settings(),
  defaultProvider: async () => {
    const { providers } = await listProviders();
    const ready = providers.filter((p) => p.state === "connected" && p.adapter !== "acp");
    return (ready.find((p) => p.id === "claude") ?? ready[0])?.id ?? null;
  },
  changed: (artifact, deleted) => notify("artifact.changed", { artifact, deleted }),
});
const importer = new Importer({
  store,
  adapters,
  providers: async () => (await listProviders()).providers,
  env: loginEnv,
  inbox,
});
const designs = new Designs({ projects: () => store.projects(), dataDir: store.dir });
const continuity = new Continuity({ store, engine, importer });
const designText = new DesignText();
const search = new Search(store, () => designs.list(), designText);
/** Asks a small model of the first agent that has one. Null when none is signed in. */
const smallModel = async () => {
  const { providers } = await listProviders();
  const found = providers.find((p) => p.state === "connected" && p.path && p.adapter !== "acp" && adapters[p.adapter].ask);
  const ask = found && found.adapter !== "acp" ? adapters[found.adapter].ask : undefined;
  if (!found || !ask) return null;
  const env = await loginEnv();
  return (system: string, text: string, within: number, signal?: AbortSignal) => ask(found, env, system, text, within, signal);
};
const meaning = new Meaning(() => designs.list(), designText, async () => {
  const ask = await smallModel();
  return ask && ((system, text, signal) => ask(system, text, 30_000, signal));
});
const files = new Files(() => store.projects().flatMap((p) => p.folders), (change) => notify("files.changed", change));
engine.recover();
for (const thread of store.threads()) inbox.adoptThread(thread);
for (const project of store.projects()) inbox.checkProject(project);

const ok = {};
const namesBut = (id: string) => store.projects().flatMap((p) => (p.id === id ? [] : [p.name]));
store.settings.follow((state) => notify("settings.changed", state));
const documentChanged = (document: Document, deleted = false) => (notify("document.changed", { document, deleted, fresh: false, byAgent: false }), document);
const themesChanged = (themes: Themes) => (notify("themes.changed", themes), themes);
const handlers: Handlers = {
  "host.ping": async () => ({ version: VERSION, pid: process.pid }),
  "providers.list": async ({ force }) => listProviders(force ?? false),
  "providers.signIn": async ({ id }) => signInCommand(id),
  "providers.latest": async ({ id }) => {
    const found = await provider(id);
    if (!found) return { installed: null, latest: null, canUpdate: false };
    const latest = await latestVersion(id);
    return { installed: found.version, latest, canUpdate: canUpdate(found) && Boolean(latest && found.version && isNewer(latest, found.version)) };
  },
  "providers.update": async ({ id }) => {
    const found = await provider(id);
    if (!found) throw new Error(`${id} isn't installed`);
    await updateCli(found, await loginEnv());
    forgetClaudeModels();
    const fresh = (await listProviders(true)).providers.find((p) => p.id === id);
    return { version: fresh?.version ?? null };
  },
  "models.list": async ({ providerId }) => {
    const found = await provider(providerId);
    const adapter = found && found.adapter !== "acp" ? adapters[found.adapter] : null;
    if (!found || !adapter || found.state !== "connected") return { models: [] };
    return { models: await adapter.models(found, await loginEnv()) };
  },
  "extensions.list": async ({ providerId, threadId, projectId }) => {
    const agent = await runnable(providerId);
    const cwd = (threadId ? store.thread(threadId)?.cwd : undefined) ?? folderOf(projectId);
    const extensions = await agent?.adapter.extensions?.(agent.found, await loginEnv(), cwd);
    return { extensions: extensions ? { ...extensions, hooks: withBefore(store, providerId, extensions.hooks) } : null };
  },
  "extensions.trust": async ({ providerId, projectId, hooks }) => {
    const agent = await runnable(providerId);
    if (!agent?.adapter.trustHooks) throw new Error("This agent doesn't ask which hooks may run");
    await agent.adapter.trustHooks(agent.found, await loginEnv(), folderOf(projectId), hooks);
    letIn(store, providerId, hooks.map(({ id }) => id));
    engine.hooksTrusted(providerId);
    return ok;
  },
  "projects.list": async () => {
    const projects = store.projects();
    for (const project of projects) inbox.checkProject(project);
    return { projects };
  },
  "inbox.list": async () => ({ items: inbox.list() }),
  "inbox.read": async ({ ids }) => (inbox.read(ids ? { ids } : {}), ok),
  "inbox.respond": async ({ id, decision }) => {
    const item = inbox.list().find((candidate) => candidate.id === id);
    const approvalId = item?.data.approvalId;
    if (!item || item.resolvedAt || !approvalId) throw new Error("That approval is no longer waiting");
    if (item.source.kind === "thread" && item.source.id) engine.respond(item.source.id, approvalId, decision);
    else if (!external.respond(approvalId, decision)) throw new Error("That approval is no longer waiting");
    return ok;
  },
  "settings.get": async () => store.settings.state(),
  "settings.set": async (patch) => store.settings.set(patch),
  "settings.write": async ({ text }) => store.settings.write(text),
  "settings.repair": async () => store.settings.repair(),
  "external.get": async () => ({ settings: external.settings(), command: external.command(), clients: external.clients() }),
  "desktop.reply": async ({ id, result, error }) => (desktop.reply(id, result, error), ok),
  "external.set": async (patch) => external.setSettings(patch),
  "board.get": async ({ projectId }) => boards.get(projectId),
  "cards.create": async ({ projectId, ...fields }) => boards.create(projectId, fields),
  "cards.update": async ({ id, ...patch }) => boards.update(id, patch),
  "cards.delete": async ({ id }) => (boards.delete(id), ok),
  "cards.undelete": async ({ id }) => boards.undelete(id),
  "cards.start": async ({ id }) => boards.start(id, (threadId, card) => engine.send(threadId, promptOf(card), startedFrom(card, false))),
  "cards.history": async ({ id }) => ({ events: boards.history(id) }),
  "tags.create": async ({ projectId, ...fields }) => boards.createTag(projectId, fields),
  "tags.update": async ({ id, ...patch }) => boards.updateTag(id, patch),
  "tags.delete": async ({ id }) => (boards.deleteTag(id), ok),
  "tagTypes.create": async ({ projectId, ...fields }) => boards.createType(projectId, fields),
  "tagTypes.delete": async ({ id }) => (boards.deleteType(id), ok),
  "notes.list": async ({ projectId, query }) => ({ notes: store.notes({ projectId, query }) }),
  "notes.history": async ({ id }) => ({ versions: store.noteHistory(id) }),
  "notes.restore": async ({ id, versionId }) => notes.restore(id, versionId),
  "notes.create": async ({ projectId, title, folderId }) => {
    const note = notes.create(
      { title: title?.trim() || "Untitled", markdown: "", projectId: projectId ?? null },
      store.person,
    );
    return folderId ? notes.set(note.id, { folderId }) : note;
  },
  "folders.list": async () => ({ folders: store.folders() }),
  "folders.create": async (params) => notes.createFolder(params),
  "folders.set": async ({ id, ...patch }) => notes.setFolder(id, patch),
  "folders.delete": async ({ id }) => (notes.deleteFolder(id), ok),
  "notes.open": async ({ id }) => notes.open(id),
  "notes.edit": async ({ id, update, clientId }) => notes.edit(id, update, clientId),
  "notes.set": async ({ id, ...patch }) => notes.set(id, patch),
  "notes.delete": async ({ id }) => (notes.delete(id), ok),
  "notes.undelete": async ({ id }) => notes.undelete(id),
  "system.open": async ({ path, in: where }) => (await openIn(path, where), ok),
  "links.forNote": async ({ noteId }) => ({ links: store.links({ target: { kind: "note", id: noteId } }) }),
  "artifacts.list": async ({ noteId }) => ({ artifacts: await artifacts.list(noteId) }),
  "artifacts.get": async ({ id }) => ({ artifact: await artifacts.get(id) }),
  "artifacts.setTheme": async ({ id, themeId }) => artifacts.setTheme(id, themeId),
  "documents.list": async () => ({ documents: store.documents() }),
  "documents.get": async ({ id, version }) => {
    const text = store.document(id) && store.documentText(id, version);
    return text ? { body: text.body, versions: store.documentVersions(id) } : null;
  },
  "documents.restore": async ({ id, version }) => documentChanged(store.restoreDocument(id, version)),
  "documents.delete": async ({ id }) => {
    const document = store.document(id);
    if (document) {
      store.deleteDocument(id);
      documentChanged(document, true);
    }
    return ok;
  },
  "documents.undelete": async ({ id }) => documentChanged(store.undeleteDocument(id)),
  "design.list": async () => ({ canvases: designs.list() }),
  "design.create": async (params) => designs.create(params),
  "design.folders": async () => ({ folders: designs.folders() }),
  "design.createFolder": async (params) => designs.createFolder(params),
  "design.setFolder": async ({ id, ...patch }) => designs.setFolder(id, patch),
  "design.deleteFolder": async ({ id }) => (designs.deleteFolder(id), ok),
  "design.move": async ({ id, folderId }) => designs.move(id, folderId),
  "design.arrange": async (params) => designs.arrange(params),
  "design.sort": async ({ id }) => {
    const ask = await smallModel();
    if (!ask) throw new Error("Sorting needs Claude Code to be signed in. You can still make folders yourself.");
    // Every component is in the answer, so a few hundred take a while.
    return designs.sort(id, (system, text) => ask(system, text, 180_000));
  },
  "design.find": async (params) => meaning.find(params),
  "design.styles": async ({ projectId, root }) => designs.styles(projectId, root),
  "design.saveStyles": async (params) => designs.saveStyles(params),
  "design.renameToken": async (params) => designs.renameToken(params),
  "design.edit": async (params) => designs.edit(params),
  "design.putBack": async (params) => (designs.putBack(params), ok),
  "design.rename": async ({ id, name }) => designs.rename(id, name),
  "design.saveFrame": async ({ id, frame }) => designs.saveFrame(id, frame),
  "design.removeFrame": async ({ id, frameId }) => designs.removeFrame(id, frameId),
  "design.delete": async ({ id }) => (designs.delete(id), ok),
  "design.restore": async ({ id }) => (designs.restore(id), ok),
  "comments.list": async ({ canvasId }) => ({ comments: store.comments(canvasId) }),
  "comments.create": async ({ pin, text }) => store.addComment(pin, text),
  "comments.reply": async ({ id, text }) => store.replyToComment(id, text),
  "comments.resolve": async ({ id, resolved }) => store.resolveComment(id, resolved),
  "comments.delete": async ({ id }) => (store.deleteComment(id), ok),
  "design.file": async ({ address }) => ({ file: designs.file(address) }),
  "themes.list": async () => store.themes(),
  "themes.save": async (theme) => themesChanged(store.saveTheme(theme)),
  "themes.delete": async ({ id }) => themesChanged(store.deleteTheme(id)),
  "themes.setDefault": async ({ id }) => themesChanged(store.setDefaultTheme(id)),
  "artifacts.ask": async (params) => artifacts.ask(params),
  "artifacts.delete": async ({ id }) => (artifacts.delete(id), ok),
  "links.forThread": async ({ threadId }) => ({
    links: store
      .links({ threadId })
      .map((link) => ({ ...link, title: store.note(link.targetId)?.title ?? "A deleted note" })),
  }),
  "projects.open": async ({ path }) => store.openFolder(path),
  "projects.clone": async ({ url, into }) => store.openFolder(await clone(url, into)),
  "projects.start": async ({ name, into }) => store.openFolder(await startRepo(name, into)),
  "projects.create": async (fields) => store.createProject(fields),
  "projects.update": async ({ id, ...patch }) => {
    const was = store.project(id);
    const project = store.updateProject(id, patch);
    if (was) {
      store.settings.renameProject(was.name, project.name, namesBut(id));
      // Where its skills and hooks are switched.
      if (was.folders[0] && project.folders[0]) store.settings.renameProject(switchesKey(was), switchesKey(project), []);
    }
    inbox.checkProject(project);
    return project;
  },
  "projects.delete": async ({ id }) => {
    const was = store.project(id);
    engine.deleteProject(id);
    if (was) {
      store.settings.forgetProject(was.name, namesBut(id));
      store.settings.forgetProject(switchesKey(was), namesBut(id));
    }
    return ok;
  },
  "threads.delete": async ({ id }) => {
    const was = store.thread(id);
    engine.delete(id);
    if (was) boards.threadGone(was.projectId);
    return ok;
  },
  ...shipHandlers(engine),
  "files.list": async (params) => files.list(params),
  "files.marks": async (params) => files.marks(params),
  "files.find": async (params) => files.find(params),
  "files.read": async (params) => files.read(params),
  "files.committed": async (params) => files.committed(params),
  "files.write": async (params) => files.write(params),
  "files.create": async (params) => (files.create(params), ok),
  "files.move": async (params) => (files.move(params), ok),
  "files.locate": async (params) => files.locate(params),
  "files.watch": async (params) => (files.watch(params), ok),
  "git.branches": async ({ path }) => branches(path),
  "threads.list": async () => ({ threads: engine.list() }),
  "threads.runs": async ({ projectId, since }) => engine.runs(projectId, since),
  "search.query": async (params) => search.query(params),
  "search.lines": async (params) => search.lines(params),
  "import.scan": async () => importer.scan(),
  "import.run": async ({ sessions, into }) => ({ threads: await importer.run(sessions, into) }),
  "import.seen": async () => (importer.seen(), ok),
  "threads.get": async ({ id }) => {
    // An imported thread's earlier conversation is there when it first shows. After that,
    // work done in the session's own app comes in behind it, as thread events.
    if (engine.needsHistory(id)) await engine.pull(id);
    else void engine.pull(id, { within: 15_000 }).catch((error) => console.error("[continue]", error));
    return engine.get(id);
  },
  "threads.catchUp": async ({ force }) => (void continuity.catchUp(force ?? false), ok),
  "threads.dismissOrigin": async ({ id }) => (continuity.dismissOrigin(id), ok),
  "threads.importOriginal": async ({ id }) => ({ thread: await continuity.importOriginal(id) }),
  "threads.create": async ({ cardId, ...params }) => {
    if (!cardId) return engine.create(params);
    const { card } = boards.find(cardId);
    const thread = await engine.create({ ...params, context: [params.context, startedFrom(card)].filter(Boolean).join("\n\n") });
    boards.hand(cardId, thread.id);
    return thread;
  },
  "threads.brief": async ({ id }) => ({ brief: await engine.briefOf(id) }),
  "threads.send": async ({ id, text, context, images, effort, about }) => (await engine.send(id, text, context, images, effort, about), ok),
  "attachments.save": async ({ data, mime }) => attachments.save(data, mime),
  "attachments.import": async ({ path }) => attachments.import(path),
  "attachments.remove": async ({ path }) => (attachments.remove(path), ok),
  "attachments.read": async ({ path }) => attachments.read(path),
  "threads.answer": async ({ id, itemId, answers }) => (engine.answer(id, itemId, answers), ok),
  "threads.respond": async ({ id, approvalId, decision }) => (engine.respond(id, approvalId, decision), ok),
  "threads.trust": async ({ id, itemId, trust }) => (await engine.trust(id, itemId, trust), ok),
  "threads.seen": async ({ id }) => (engine.seen(id), ok),
  "threads.compact": async ({ id, keep }) => engine.compact(id, keep),
  "threads.stop": async ({ id }) => (await engine.stop(id), ok),
  "threads.suggestName": async ({ id }) => engine.suggestName(id),
  "threads.update": async ({ id, ...patch }) => engine.update(id, patch),
};

function exit() {
  external.close();
  notes.close();
  engine.shutdown();
  store.close();
  process.exit(0);
}
process.on("SIGTERM", exit);
process.on("SIGINT", exit);

// Warm the login PATH and the first scan so the Providers screen opens ready.
// Then look for sessions to import, so the Inbox can point at them.
void loginEnv()
  .then(() => listProviders())
  .then(() => importer.scan())
  .catch((error) => console.error("[import] first scan failed:", error))
  // Then bring in work done on threads' sessions in their own apps while FlowADE was closed.
  .then(() => continuity.catchUp(true));
// And keep doing so while it runs. The window also asks whenever it comes to the front.
setInterval(() => void continuity.catchUp(), 3 * 60_000);

// Index transcripts written before search existed, a few threads at a time so requests
// keep flowing. Then bring in imported threads' earlier conversations, which otherwise
// arrive only when a thread is first opened, so their messages can be found too.
async function indexInBackground() {
  while (store.indexBacklog(5) > 0) await Bun.sleep(50);
  for (const thread of store.threads()) {
    if (!engine.needsHistory(thread.id)) continue;
    await engine.pull(thread.id).catch((error) => console.error("[search] history", thread.id, error));
    await Bun.sleep(500);
  }
}
setTimeout(() => void indexInBackground(), 5_000);

try {
  external.listen();
} catch (error) {
  console.error("[external] couldn't open the MCP socket:", error);
}

console.error(`flowade-host ${VERSION} ready (pid ${process.pid}, data ${store.dir})`);
await serve(handlers);
// stdin closed: the app is gone.
exit();

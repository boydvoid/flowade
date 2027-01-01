// What the host keeps on disk. Projects and threads go in SQLite, the rows that will
// sync later. Transcripts are append-only JSONL files beside it: they stay on the
// device that ran the thread and are never synced.
import { Database } from "bun:sqlite";
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { homedir, hostname } from "node:os";
import { basename, join, resolve } from "node:path";
import {
  Attention,
  DesignPin,
  Effort,
  Item,
  type Artifact,
  type Document,
  type DocumentVersion,
  type DesignComment,
  type InboxItem,
  type Link,
  type Note,
  type NoteFolder,
  type Themes,
  type NoteVersion,
  type Project,
  Thread,
  ThreadContext,
  type ThreadRun,
  PERSONAL_PROJECT,
} from "../../shared/protocol";
import { threadTagId } from "../../shared/board";
import { ExternalSettings, type SettingsPatch } from "../../shared/settings";
import { ArtifactTheme, BUILT_IN_THEMES } from "../../shared/themes";
import { SettingsFile } from "./settings";

/** The free Personal space every install has. Workspace rows get their own space id. */
export const PERSONAL = "personal";

export const COLORS = ["purple", "green", "orange", "blue", "pink", "teal", "grey"] as const;

export { PERSONAL_PROJECT };

/** Where the Personal project's threads work, since it has no repo folder. */
export function personalFolder(): string {
  return process.env.FLOWADE_PERSONAL_DIR ?? join(homedir(), "FlowADE", "Personal");
}

/** Where the app keeps its data. The desktop app passes the platform's app data folder. */
export function dataDir(): string {
  if (process.env.FLOWADE_DATA_DIR) return process.env.FLOWADE_DATA_DIR;
  const home = homedir();
  if (process.platform === "darwin") return join(home, "Library", "Application Support", "app.flowade");
  if (process.platform === "win32") return join(process.env.APPDATA ?? home, "app.flowade");
  return join(process.env.XDG_DATA_HOME ?? join(home, ".local", "share"), "app.flowade");
}

export function deviceName(): string {
  return hostname().replace(/\.local$/, "");
}

const MIGRATIONS = [
  `
  CREATE TABLE projects (
    id TEXT PRIMARY KEY,
    space_id TEXT NOT NULL,
    name TEXT NOT NULL,
    color TEXT NOT NULL,
    folders TEXT NOT NULL,
    created_by TEXT NOT NULL,
    updated_by TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE threads (
    id TEXT PRIMARY KEY,
    space_id TEXT NOT NULL,
    project_id TEXT NOT NULL REFERENCES projects(id),
    title TEXT NOT NULL,
    provider_id TEXT NOT NULL,
    model TEXT,
    mode TEXT NOT NULL,
    cwd TEXT NOT NULL,
    branch TEXT,
    worktree INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL,
    session_id TEXT,
    device TEXT NOT NULL,
    handoff_pending INTEGER NOT NULL DEFAULT 0,
    created_by TEXT NOT NULL,
    updated_by TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX threads_project ON threads(project_id);
  `,
  `
  ALTER TABLE threads ADD COLUMN attention TEXT;
  ALTER TABLE threads ADD COLUMN outcome TEXT;
  ALTER TABLE threads ADD COLUMN seen_at TEXT;
  `,
  `
  CREATE TABLE inbox (
    id TEXT PRIMARY KEY,
    -- One row per thing to review: a source updates its row rather than adding another.
    key TEXT NOT NULL UNIQUE,
    space_id TEXT NOT NULL,
    source_kind TEXT NOT NULL,
    source_id TEXT,
    source_label TEXT NOT NULL,
    project_id TEXT,
    kind TEXT NOT NULL,
    title TEXT NOT NULL,
    detail TEXT NOT NULL,
    mono INTEGER NOT NULL DEFAULT 0,
    data TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    read_at TEXT,
    resolved_at TEXT
  );
  CREATE INDEX inbox_source ON inbox(source_kind, source_id);
  `,
  `
  ALTER TABLE threads ADD COLUMN imported_at TEXT;
  -- Small per-device values, such as when the person last looked at Import.
  CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  `,
  `
  -- Notes are personal; a project is an optional tag. The body is Markdown until the
  -- editor (Phase 8) moves it to Yjs. Deleted notes keep their row and history.
  CREATE TABLE notes (
    id TEXT PRIMARY KEY,
    space_id TEXT NOT NULL,
    project_id TEXT,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    created_by TEXT NOT NULL,
    updated_by TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    deleted_at TEXT
  );
  -- Every state a note was in before a change, so any edit can be undone.
  CREATE TABLE note_versions (
    id TEXT PRIMARY KEY,
    note_id TEXT NOT NULL,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    author TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX note_versions_note ON note_versions(note_id, created_at);
  -- A thread linked to a note or design, shown on both.
  CREATE TABLE links (
    id TEXT PRIMARY KEY,
    thread_id TEXT NOT NULL,
    target_kind TEXT NOT NULL,
    target_id TEXT NOT NULL,
    created_by TEXT NOT NULL,
    created_at TEXT NOT NULL,
    UNIQUE (thread_id, target_kind, target_id)
  );
  `,
  `
  -- The session an import copied, when the thread resumes a copy in another folder.
  ALTER TABLE threads ADD COLUMN imported_from TEXT;
  `,
  `
  -- A note's body as a Yjs document (its full state). body stays as its Markdown.
  ALTER TABLE notes ADD COLUMN ydoc BLOB;
  ALTER TABLE notes ADD COLUMN pinned_at TEXT;
  -- Small apps agents write for notes. The note holds only the id.
  CREATE TABLE artifacts (
    id TEXT PRIMARY KEY,
    space_id TEXT NOT NULL,
    note_id TEXT NOT NULL,
    title TEXT NOT NULL,
    prompt TEXT NOT NULL,
    html TEXT,
    thread_id TEXT,
    created_by TEXT NOT NULL,
    updated_by TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX artifacts_note ON artifacts(note_id);
  `,
  // 7: the built-in Personal project, and every note without a project moves into it.
  `
  INSERT OR IGNORE INTO projects (id, space_id, name, color, folders, created_by, updated_by, created_at, updated_at)
  VALUES ('project-personal', 'personal', 'Personal', 'grey', '[]', 'system', 'system',
          '2000-01-01T00:00:00.000Z', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));
  UPDATE notes SET project_id = 'project-personal' WHERE project_id IS NULL;
  `,
  // 8: how far FlowADE has read each thread's provider session, so work done on it in
  // its own app can be brought in, and whether a copied session's original moved on.
  `
  -- The id of the last session item the transcript accounts for, and when it was read.
  ALTER TABLE threads ADD COLUMN history_last TEXT;
  ALTER TABLE threads ADD COLUMN history_at TEXT;
  -- When work from the session's own app was last brought in.
  ALTER TABLE threads ADD COLUMN continued_at TEXT;
  -- The original's last use the person has seen or dismissed, and what it is now (JSON).
  ALTER TABLE threads ADD COLUMN origin_seen_at TEXT;
  ALTER TABLE threads ADD COLUMN origin TEXT;
  `,
  // 9: full-text search over messages and notes. search_docs says what each row is;
  // search_fts holds its words under the same rowid. Notes are indexed here; messages
  // are indexed as they are written, and older transcripts in the background.
  `
  CREATE TABLE search_docs (
    rowid INTEGER PRIMARY KEY,
    key TEXT NOT NULL UNIQUE,
    kind TEXT NOT NULL,
    ref TEXT NOT NULL,
    thread_id TEXT,
    role TEXT,
    at TEXT NOT NULL
  );
  CREATE INDEX search_docs_thread ON search_docs(thread_id);
  CREATE VIRTUAL TABLE search_fts USING fts5(body, tokenize = 'porter unicode61');
  INSERT INTO search_docs (key, kind, ref, at)
    SELECT 'note:' || id, 'note', id, updated_at FROM notes WHERE deleted_at IS NULL;
  INSERT INTO search_fts (rowid, body)
    SELECT d.rowid, n.title || char(10) || n.body FROM search_docs d JOIN notes n ON n.id = d.ref WHERE d.kind = 'note';
  -- When the thread's transcript was last indexed. Null means it still needs it.
  ALTER TABLE threads ADD COLUMN indexed_at TEXT;
  `,
  // 10: the effort a thread's next message goes at.
  `
  ALTER TABLE threads ADD COLUMN effort TEXT;
  `,
  // 11: folders for notes, which can sit inside each other.
  `
  CREATE TABLE note_folders (
    id TEXT PRIMARY KEY,
    space_id TEXT NOT NULL,
    project_id TEXT NOT NULL,
    parent_id TEXT,
    name TEXT NOT NULL,
    created_by TEXT NOT NULL,
    updated_by TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX note_folders_project ON note_folders(project_id);
  ALTER TABLE notes ADD COLUMN folder_id TEXT;
  `,
  // 12: artifacts written for the kit, and the person's artifact themes.
  `
  -- The TSX, what it compiled to, and the kit it was compiled for.
  ALTER TABLE artifacts ADD COLUMN code TEXT;
  ALTER TABLE artifacts ADD COLUMN js TEXT;
  ALTER TABLE artifacts ADD COLUMN css TEXT;
  ALTER TABLE artifacts ADD COLUMN kit TEXT;
  ALTER TABLE artifacts ADD COLUMN theme_id TEXT;
  CREATE TABLE artifact_themes (
    id TEXT PRIMARY KEY,
    space_id TEXT NOT NULL,
    name TEXT NOT NULL,
    -- Everything else about it, as JSON (shared/themes.ts).
    data TEXT NOT NULL,
    created_by TEXT NOT NULL,
    updated_by TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  `,
  // 13: chats and comments on designs. A pin is the elements one is about, as JSON (DesignPin).
  `
  ALTER TABLE threads ADD COLUMN pin TEXT;
  CREATE TABLE design_comments (
    id TEXT PRIMARY KEY,
    space_id TEXT NOT NULL,
    canvas_id TEXT NOT NULL,
    pin TEXT NOT NULL,
    created_by TEXT NOT NULL,
    updated_by TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX design_comments_canvas ON design_comments(canvas_id);
  -- The comment itself and its replies, a row each, so two people's replies never overwrite one another.
  CREATE TABLE design_comment_messages (
    id TEXT PRIMARY KEY,
    comment_id TEXT NOT NULL REFERENCES design_comments(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    created_by TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX design_comment_messages_comment ON design_comment_messages(comment_id);
  `,
  // 14: threads the person has put away as finished.
  `
  ALTER TABLE threads ADD COLUMN finished_at TEXT;
  `,
  // 15: how full each thread's context window is.
  `
  ALTER TABLE threads ADD COLUMN context TEXT;
  `,
  // 16: when threads worked and waited, for the threads over the window.
  `
  CREATE TABLE thread_runs (
    id INTEGER PRIMARY KEY,
    thread_id TEXT NOT NULL REFERENCES threads(id) ON DELETE CASCADE,
    -- "run" while its agent works, "wait" while it waits on the person.
    kind TEXT NOT NULL,
    started_at TEXT NOT NULL,
    ended_at TEXT
  );
  CREATE INDEX thread_runs_thread ON thread_runs(thread_id, started_at);
  `,
  // 17: artifacts shown in a thread, which have no note. SQLite can only drop a NOT NULL by making the table again.
  `
  CREATE TABLE artifacts_next (
    id TEXT PRIMARY KEY,
    space_id TEXT NOT NULL,
    note_id TEXT,
    title TEXT NOT NULL,
    prompt TEXT NOT NULL,
    html TEXT,
    thread_id TEXT,
    created_by TEXT NOT NULL,
    updated_by TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    code TEXT,
    js TEXT,
    css TEXT,
    kit TEXT,
    theme_id TEXT
  );
  INSERT INTO artifacts_next (id, space_id, note_id, title, prompt, html, thread_id, created_by, updated_by, created_at, updated_at, code, js, css, kit, theme_id)
    SELECT id, space_id, note_id, title, prompt, html, thread_id, created_by, updated_by, created_at, updated_at, code, js, css, kit, theme_id FROM artifacts;
  DROP TABLE artifacts;
  ALTER TABLE artifacts_next RENAME TO artifacts;
  CREATE INDEX artifacts_note ON artifacts(note_id);
  CREATE INDEX artifacts_thread ON artifacts(thread_id);
  `,
  // 18: sub threads, and threads that another thread's agent started. The ones from before are neither.
  `
  ALTER TABLE threads ADD COLUMN parent_id TEXT;
  ALTER TABLE threads ADD COLUMN started_by TEXT;
  ALTER TABLE threads ADD COLUMN brief TEXT;
  CREATE INDEX threads_parent ON threads(parent_id);
  `,
  // 19: a thread's agents take turns. The one at work is in the thread's own row, and this has
  // where each of the others left off.
  `
  ALTER TABLE threads ADD COLUMN next_agent TEXT;
  ALTER TABLE threads ADD COLUMN handoff_from TEXT;
  CREATE TABLE thread_agents (
    thread_id TEXT NOT NULL,
    provider_id TEXT NOT NULL,
    session_id TEXT NOT NULL,
    model TEXT,
    effort TEXT,
    context TEXT,
    -- The last item of the transcript it knows of.
    knows TEXT,
    history_last TEXT,
    history_at TEXT,
    PRIMARY KEY (thread_id, provider_id)
  );
  `,
  // 20: the board of each project (./board.ts). A thread's tag has no row of its own: it is "thread:" and the thread's id.
  `
  CREATE TABLE boards (
    project_id TEXT PRIMARY KEY,
    -- What its cards' keys begin with, and the number of the last one.
    prefix TEXT NOT NULL UNIQUE,
    last_number INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE card_tag_types (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    kind TEXT NOT NULL,
    name TEXT NOT NULL,
    position INTEGER NOT NULL
  );
  CREATE INDEX card_tag_types_project ON card_tag_types(project_id);
  CREATE TABLE card_tags (
    id TEXT PRIMARY KEY,
    type_id TEXT NOT NULL,
    name TEXT NOT NULL,
    color TEXT NOT NULL,
    value TEXT,
    position INTEGER NOT NULL
  );
  CREATE INDEX card_tags_type ON card_tags(type_id);
  CREATE TABLE cards (
    id TEXT PRIMARY KEY,
    space_id TEXT NOT NULL,
    project_id TEXT NOT NULL,
    key TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    position REAL NOT NULL,
    created_by TEXT NOT NULL,
    updated_by TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    deleted_at TEXT
  );
  CREATE INDEX cards_project ON cards(project_id, position);
  CREATE TABLE cards_tagged (
    card_id TEXT NOT NULL,
    tag_id TEXT NOT NULL,
    PRIMARY KEY (card_id, tag_id)
  );
  CREATE INDEX cards_tagged_tag ON cards_tagged(tag_id);
  CREATE TABLE card_events (
    id TEXT PRIMARY KEY,
    card_id TEXT NOT NULL,
    author TEXT NOT NULL,
    change TEXT NOT NULL,
    at TEXT NOT NULL
  );
  CREATE INDEX card_events_card ON card_events(card_id);
  `,
  // 21: documents agents write for the person. What one says is in its versions, which are all kept.
  `
  CREATE TABLE documents (
    id TEXT PRIMARY KEY,
    space_id TEXT NOT NULL,
    project_id TEXT NOT NULL,
    thread_id TEXT,
    title TEXT NOT NULL,
    format TEXT NOT NULL,
    version INTEGER NOT NULL,
    created_by TEXT NOT NULL,
    updated_by TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    deleted_at TEXT
  );
  CREATE INDEX documents_project ON documents(project_id);
  CREATE TABLE document_versions (
    document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    version INTEGER NOT NULL,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    author TEXT NOT NULL,
    created_at TEXT NOT NULL,
    PRIMARY KEY (document_id, version)
  );
  `,
];

/** The last settings.json without a mistake in it. */
const GOOD_KEY = "settings.good";

/** A folder's name. "/" separates folders in the paths agents use, so a name can't hold one. */
const folderName = (name: string) => name.replace(/\s*\/\s*/g, "-").trim() || "New folder";

/** Marks a match inside a snippet: START before it, END after. */
export const MARK_START = "\u0002";
export const MARK_END = "\u0003";

/** What the store's text search looks for and where. */
export type TextQuery = {
  /** An FTS5 match expression. */
  match: string;
  projectId: string | null;
  kinds: ("message" | "note")[];
  status?: string[];
  role?: "user" | "agent";
  provider?: string;
  branch?: string;
  after?: string;
  limit: number;
};

export type TextHit = {
  kind: "message" | "note";
  ref: string;
  threadId: string | null;
  projectId: string;
  role: "user" | "agent" | null;
  at: string;
  snippet: string;
  title: string | null;
};

type ThreadRow = {
  id: string;
  space_id: string;
  project_id: string;
  title: string;
  provider_id: string;
  model: string | null;
  effort: string | null;
  mode: Thread["mode"];
  cwd: string;
  branch: string | null;
  worktree: number;
  status: Thread["status"];
  session_id: string | null;
  device: string;
  handoff_pending: number;
  handoff_from: string | null;
  next_agent: string | null;
  attention: string | null;
  outcome: string | null;
  seen_at: string | null;
  imported_at: string | null;
  imported_from: string | null;
  history_last: string | null;
  history_at: string | null;
  continued_at: string | null;
  origin_seen_at: string | null;
  origin: string | null;
  pin: string | null;
  finished_at: string | null;
  context: string | null;
  parent_id: string | null;
  started_by: string | null;
  brief: string | null;
  created_at: string;
  updated_at: string;
};

type ProjectRow = {
  id: string;
  space_id: string;
  name: string;
  color: string;
  folders: string;
  created_at: string;
  updated_at: string;
};

const toThread = (row: ThreadRow): Thread => ({
  id: row.id,
  spaceId: row.space_id,
  projectId: row.project_id,
  title: row.title,
  providerId: row.provider_id,
  model: row.model,
  effort: Effort.safeParse(row.effort).success ? (row.effort as Effort) : null,
  mode: row.mode,
  cwd: row.cwd,
  branch: row.branch,
  worktree: row.worktree === 1,
  status: row.status,
  sessionId: row.session_id,
  device: row.device,
  attention: parsed(Attention, row.attention),
  outcome: row.outcome,
  seenAt: row.seen_at,
  importedAt: row.imported_at,
  continuedAt: row.continued_at,
  origin: parsed(Thread.shape.origin, row.origin),
  pin: parsed(DesignPin, row.pin),
  finishedAt: row.finished_at,
  context: parsed(ThreadContext, row.context),
  parentId: row.parent_id,
  startedBy: row.started_by,
  brief: row.brief,
  next: parsed(Thread.shape.next, row.next_agent),
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

/** What a JSON column holds. Null when it is empty or can't be read. */
function parsed<T>(schema: { safeParse: (value: unknown) => { success: boolean; data?: T } }, raw: string | null): T | null {
  if (!raw) return null;
  try {
    return schema.safeParse(JSON.parse(raw)).data ?? null;
  } catch {
    return null;
  }
}

/** How far FlowADE has read a thread's provider session. */
export type SessionCursor = {
  /** The last session item the transcript accounts for. Null before the first read. */
  last: string | null;
  /** When the session was last read. */
  at: string | null;
};

/** Where an agent of a thread left off when another one took over. */
export type ParkedAgent = Pick<Thread, "model" | "effort" | "context"> & {
  providerId: string;
  sessionId: string;
  /** The last item of the transcript it knows of. Null when there was none. */
  knows: string | null;
  cursor: SessionCursor;
};

/** What the store knows about a copied session's original. */
export type OriginState = { from: string; seenAt: string | null; importedAt: string | null };

const toProject = (row: ProjectRow): Project => ({
  id: row.id,
  spaceId: row.space_id,
  name: row.name,
  color: row.color,
  folders: JSON.parse(row.folders) as string[],
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const COLUMNS: Record<string, string> = {
  title: "title",
  providerId: "provider_id",
  model: "model",
  effort: "effort",
  mode: "mode",
  cwd: "cwd",
  branch: "branch",
  worktree: "worktree",
  status: "status",
  sessionId: "session_id",
  handoffPending: "handoff_pending",
  handoffFrom: "handoff_from",
  next: "next_agent",
  attention: "attention",
  outcome: "outcome",
  pin: "pin",
  finishedAt: "finished_at",
  context: "context",
};

export type ThreadPatch = Partial<
  Omit<Thread, "id" | "spaceId" | "projectId" | "device" | "seenAt" | "createdAt" | "updatedAt" | "parentId" | "startedBy" | "brief">
> & {
  handoffPending?: boolean;
  handoffFrom?: string | null;
};

export class Store {
  readonly dir: string;
  readonly settings: SettingsFile;
  /** For ./board.ts too, which keeps its own tables. */
  readonly db: Database;
  /** Who made a change. A Workspace member id later; this device for now. */
  private author = `device:${deviceName()}`;

  /** How the person on this device is named as an author. */
  get person() {
    return this.author;
  }

  constructor(dir = dataDir()) {
    this.dir = dir;
    mkdirSync(join(dir, "transcripts"), { recursive: true });
    this.db = new Database(join(dir, "flowade.db"), { create: true });
    this.db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
    this.migrate();
    this.settings = new SettingsFile({
      dir,
      good: { get: () => this.setting(GOOD_KEY), set: (text) => this.setSetting(GOOD_KEY, text) },
      before: () => this.oldSettings(),
    });
  }

  /** The settings that were in the database before there was a settings.json. */
  private oldSettings(): SettingsPatch {
    const theme = this.setting("artifacts.theme");
    let externalAccess: SettingsPatch["externalAccess"];
    try {
      externalAccess = ExternalSettings.partial().parse(JSON.parse(this.setting("external.settings") ?? "{}"));
    } catch {
      // Then they are as FlowADE comes.
    }
    return { ...(theme && { artifacts: { theme } }), externalAccess };
  }

  private migrate() {
    const { user_version } = this.db.query("PRAGMA user_version").get() as { user_version: number };
    for (let version = user_version; version < MIGRATIONS.length; version++) {
      this.db.transaction(() => {
        this.db.exec(MIGRATIONS[version]!);
        this.db.exec(`PRAGMA user_version = ${version + 1}`);
      })();
    }
  }

  /** Nothing can be read or saved any more. What was still waiting to checks this first. */
  closed = false;

  close() {
    this.closed = true;
    this.settings.close();
    this.db.close();
  }

  // ── Projects ──

  projects(): Project[] {
    return (this.db.query("SELECT * FROM projects ORDER BY created_at").all() as ProjectRow[]).map(toProject);
  }

  project(id: string): Project | null {
    const row = this.db.query("SELECT * FROM projects WHERE id = ?").get(id) as ProjectRow | null;
    return row ? toProject(row) : null;
  }

  /** The project that has this folder, or a new one named after it. */
  openFolder(raw: string): Project {
    const path = resolve(raw);
    const found = this.projects().find((project) => project.folders.includes(path));
    if (found) return found;
    return this.createProject({ name: basename(path), color: this.nextColor(), folders: [path] });
  }

  nextColor(): string {
    const count = (this.db.query("SELECT COUNT(*) AS n FROM projects").get() as { n: number }).n;
    return COLORS[count % COLORS.length]!;
  }

  createProject(fields: { name: string; color: string; folders: string[] }): Project {
    fields = { ...fields, folders: fields.folders.map((f) => resolve(f)) };
    const taken = this.projects().find((project) => project.folders.some((f) => fields.folders.includes(f)));
    if (taken) throw new Error(`That folder already belongs to ${taken.name}`);
    const now = new Date().toISOString();
    const project: Project = {
      id: Bun.randomUUIDv7(),
      spaceId: PERSONAL,
      name: fields.name.trim(),
      color: fields.color,
      folders: fields.folders,
      createdAt: now,
      updatedAt: now,
    };
    this.db
      .query(
        `INSERT INTO projects (id, space_id, name, color, folders, created_by, updated_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        project.id,
        project.spaceId,
        project.name,
        project.color,
        JSON.stringify(project.folders),
        this.author,
        this.author,
        now,
        now,
      );
    return project;
  }

  updateProject(id: string, patch: { name?: string; color?: string; folders?: string[] }): Project {
    const current = this.project(id);
    if (!current) throw new Error("That project no longer exists");
    if (patch.folders) {
      const taken = this.projects().find(
        (project) => project.id !== id && project.folders.some((f) => patch.folders!.includes(f)),
      );
      if (taken) throw new Error(`That folder already belongs to ${taken.name}`);
    }
    const next = { ...current, ...patch, name: (patch.name ?? current.name).trim() };
    this.db
      .query("UPDATE projects SET name = ?, color = ?, folders = ?, updated_by = ?, updated_at = ? WHERE id = ?")
      .run(next.name, next.color, JSON.stringify(next.folders), this.author, new Date().toISOString(), id);
    return this.project(id)!;
  }

  // ── Threads ──

  threads(): Thread[] {
    return (this.db.query("SELECT * FROM threads ORDER BY updated_at DESC").all() as ThreadRow[]).map(toThread);
  }

  thread(id: string): Thread | null {
    const row = this.db.query("SELECT * FROM threads WHERE id = ?").get(id) as ThreadRow | null;
    return row ? toThread(row) : null;
  }

  handoffPending(id: string): boolean {
    const row = this.db.query("SELECT handoff_pending FROM threads WHERE id = ?").get(id) as
      | { handoff_pending: number }
      | null;
    return row?.handoff_pending === 1;
  }

  /** The agent that had the thread before the one that is still to be told of it. */
  handoffFrom(id: string): string | null {
    const row = this.db.query("SELECT handoff_from FROM threads WHERE id = ?").get(id) as { handoff_from: string | null } | null;
    return row?.handoff_from ?? null;
  }

  // ── The other agents of a thread ──

  parkAgent(id: string, agent: ParkedAgent) {
    this.db
      .query(
        `INSERT OR REPLACE INTO thread_agents (thread_id, provider_id, session_id, model, effort, context, knows, history_last, history_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(id, agent.providerId, agent.sessionId, agent.model, agent.effort, agent.context && JSON.stringify(agent.context), agent.knows, agent.cursor.last, agent.cursor.at);
  }

  parkedAgent(id: string, providerId: string): ParkedAgent | null {
    const row = this.db.query("SELECT * FROM thread_agents WHERE thread_id = ? AND provider_id = ?").get(id, providerId) as {
      session_id: string;
      model: string | null;
      effort: string | null;
      context: string | null;
      knows: string | null;
      history_last: string | null;
      history_at: string | null;
    } | null;
    if (!row) return null;
    return {
      providerId,
      sessionId: row.session_id,
      model: row.model,
      effort: Effort.safeParse(row.effort).data ?? null,
      context: parsed(ThreadContext, row.context),
      knows: row.knows,
      cursor: { last: row.history_last, at: row.history_at },
    };
  }

  forgetAgent(id: string, providerId: string) {
    this.db.query("DELETE FROM thread_agents WHERE thread_id = ? AND provider_id = ?").run(id, providerId);
  }

  /** Records that the person opened the thread. Not activity, so updated_at stays. */
  markSeen(id: string) {
    this.db.query("UPDATE threads SET seen_at = ? WHERE id = ?").run(new Date().toISOString(), id);
  }

  /**
   * Adds a thread. An imported one keeps its session's dates and is marked seen, so it
   * doesn't arrive as unread activity.
   */
  insertThread(
    thread: Omit<
      Thread,
      | "spaceId"
      | "device"
      | "attention"
      | "outcome"
      | "seenAt"
      | "importedAt"
      | "continuedAt"
      | "origin"
      | "createdAt"
      | "updatedAt"
      | "effort"
      | "pin"
      | "finishedAt"
      | "context"
      | "parentId"
      | "startedBy"
      | "brief"
      | "next"
    > & Partial<Pick<Thread, "effort" | "pin" | "parentId" | "startedBy" | "brief">> & { imported?: { createdAt: string; updatedAt: string; from?: string } },
  ): Thread {
    const now = new Date().toISOString();
    const importedAt = thread.imported ? now : null;
    this.db
      .query(
        `INSERT INTO threads (id, space_id, project_id, title, provider_id, model, mode, cwd, branch, worktree,
           status, session_id, device, created_by, updated_by, created_at, updated_at, imported_at, seen_at,
           imported_from)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        thread.id,
        PERSONAL,
        thread.projectId,
        thread.title,
        thread.providerId,
        thread.model,
        thread.mode,
        thread.cwd,
        thread.branch,
        thread.worktree ? 1 : 0,
        thread.status,
        thread.sessionId,
        deviceName(),
        this.author,
        this.author,
        thread.imported?.createdAt ?? now,
        thread.imported?.updatedAt ?? now,
        importedAt,
        importedAt,
        thread.imported?.from ?? null,
      );
    // Its messages are indexed as they are written, so it has no backlog.
    this.db
      .query("UPDATE threads SET indexed_at = ?, effort = ?, pin = ?, parent_id = ?, started_by = ?, brief = ? WHERE id = ?")
      .run(now, thread.effort ?? null, thread.pin ? JSON.stringify(thread.pin) : null, thread.parentId ?? null, thread.startedBy ?? null, thread.brief ?? null, thread.id);
    return this.thread(thread.id)!;
  }

  /** Provider session ids that already have a thread, started here, imported, or copied by an import. */
  sessionIds(): Set<string> {
    const rows = this.db
      .query(
        `SELECT session_id AS id FROM threads WHERE session_id IS NOT NULL
         UNION SELECT session_id FROM thread_agents
         UNION SELECT imported_from FROM threads WHERE imported_from IS NOT NULL`,
      )
      .all() as { id: string }[];
    return new Set(rows.map((row) => row.id));
  }

  /** How far FlowADE has read the thread's provider session. */
  sessionCursor(id: string): SessionCursor {
    const row = this.db.query("SELECT history_last, history_at FROM threads WHERE id = ?").get(id) as
      | { history_last: string | null; history_at: string | null }
      | null;
    return { last: row?.history_last ?? null, at: row?.history_at ?? null };
  }

  /** Bookkeeping, not activity: updated_at stays. */
  setSessionCursor(id: string, cursor: SessionCursor) {
    this.db.query("UPDATE threads SET history_last = ?, history_at = ? WHERE id = ?").run(cursor.last, cursor.at, id);
  }

  /** Marks that work from the session's own app was just brought in, so it isn't finished after all. Not activity on its own. */
  setContinued(id: string, at: string) {
    this.db.query("UPDATE threads SET continued_at = ?, finished_at = NULL WHERE id = ?").run(at, id);
  }

  /** The original a thread's session was copied from, or null when it runs on the original. */
  originOf(id: string): OriginState | null {
    const row = this.db.query("SELECT imported_from, origin_seen_at, imported_at FROM threads WHERE id = ?").get(id) as
      | { imported_from: string | null; origin_seen_at: string | null; imported_at: string | null }
      | null;
    return row?.imported_from ? { from: row.imported_from, seenAt: row.origin_seen_at, importedAt: row.imported_at } : null;
  }

  /** Says the original moved on, or clears it (null). Not activity: updated_at stays. */
  setOrigin(id: string, origin: Thread["origin"]) {
    this.db.query("UPDATE threads SET origin = ? WHERE id = ?").run(origin ? JSON.stringify(origin) : null, id);
  }

  /** The person dismissed the notice: only later use of the original shows it again. */
  dismissOrigin(id: string, seenAt: string) {
    this.db.query("UPDATE threads SET origin = NULL, origin_seen_at = ? WHERE id = ?").run(seenAt, id);
  }

  // ── Settings ──

  setting(key: string): string | null {
    const row = this.db.query("SELECT value FROM settings WHERE key = ?").get(key) as { value: string } | null;
    return row?.value ?? null;
  }

  setSetting(key: string, value: string) {
    this.db
      .query("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value")
      .run(key, value);
  }

  /** `touch`: counts as activity, so lists sorted by it move the thread. A rename doesn't. */
  updateThread(id: string, patch: ThreadPatch, touch = true): Thread {
    const sets: string[] = [];
    const values: (string | number | null)[] = [];
    for (const [key, value] of Object.entries(patch)) {
      const column = COLUMNS[key];
      if (!column || value === undefined) continue;
      sets.push(`${column} = ?`);
      values.push(
        typeof value === "boolean"
          ? value
            ? 1
            : 0
          : value !== null && typeof value === "object"
            ? JSON.stringify(value)
            : (value as string | null),
      );
    }
    sets.push("updated_by = ?");
    values.push(this.author);
    if (touch) {
      sets.push("updated_at = ?");
      values.push(new Date().toISOString());
    }
    values.push(id);
    this.db.query(`UPDATE threads SET ${sets.join(", ")} WHERE id = ?`).run(...values);
    const thread = this.thread(id);
    if (!thread) throw new Error(`No thread ${id}`);
    if (patch.status) this.trackRun(id, patch.status);
    return thread;
  }

  // ── When threads worked ──

  /** Ends the stretch a thread is in when its status says it is in another, and starts that one. */
  private trackRun(id: string, status: Thread["status"]) {
    const kind = status === "running" ? "run" : status === "needsYou" ? "wait" : null;
    const open = this.db.query("SELECT id, kind FROM thread_runs WHERE thread_id = ? AND ended_at IS NULL").get(id) as
      | { id: number; kind: string }
      | null;
    if ((open?.kind ?? null) === kind) return;
    const now = new Date().toISOString();
    if (open) this.db.query("UPDATE thread_runs SET ended_at = ? WHERE id = ?").run(now, open.id);
    if (kind) this.db.query("INSERT INTO thread_runs (thread_id, kind, started_at) VALUES (?, ?, ?)").run(id, kind, now);
  }

  /**
   * After a restart: work that was going on ended when the transcript was last written, as
   * nothing says when the host stopped. Also forgets what is too old to show.
   */
  recoverRuns() {
    const open = this.db.query("SELECT id, thread_id, started_at FROM thread_runs WHERE ended_at IS NULL AND kind = 'run'").all() as {
      id: number;
      thread_id: string;
      started_at: string;
    }[];
    for (const run of open) {
      const written = statSync(this.transcript(run.thread_id), { throwIfNoEntry: false })?.mtime.toISOString() ?? run.started_at;
      this.db.query("UPDATE thread_runs SET ended_at = ? WHERE id = ?").run(written > run.started_at ? written : run.started_at, run.id);
    }
    const old = new Date(Date.now() - 30 * 86_400_000).toISOString();
    this.db.query("DELETE FROM thread_runs WHERE ended_at < ?").run(old);
  }

  /** The stretches of a project's threads that were still going at `since` or came after, oldest first. */
  runs(projectId: string, since: string): ThreadRun[] {
    return this.db
      .query(
        `SELECT r.thread_id AS threadId, r.kind, r.started_at AS startedAt, r.ended_at AS endedAt
         FROM thread_runs r JOIN threads t ON t.id = r.thread_id
         WHERE t.project_id = ? AND (r.ended_at IS NULL OR r.ended_at >= ?) ORDER BY r.started_at, r.id`,
      )
      .all(projectId, since) as ThreadRun[];
  }

  // ── Comments on designs ──

  private toComment(row: { id: string; space_id: string; pin: string; created_at: string; updated_at: string }): DesignComment[] {
    const pin = parsed(DesignPin, row.pin);
    const messages = this.db
      .query("SELECT id, text, created_by AS author, created_at AS createdAt FROM design_comment_messages WHERE comment_id = ? ORDER BY rowid")
      .all(row.id) as DesignComment["messages"];
    return pin && messages.length ? [{ id: row.id, spaceId: row.space_id, pin, messages, createdAt: row.created_at, updatedAt: row.updated_at }] : [];
  }

  /** The ones that aren't resolved, oldest first. */
  comments(canvasId: string): DesignComment[] {
    const rows = this.db.query("SELECT * FROM design_comments WHERE canvas_id = ? ORDER BY created_at, rowid").all(canvasId);
    return (rows as Parameters<Store["toComment"]>[0][]).flatMap((row) => this.toComment(row)).filter((c) => !c.pin.resolvedAt);
  }

  private comment(id: string): DesignComment {
    const row = this.db.query("SELECT * FROM design_comments WHERE id = ?").get(id) as Parameters<Store["toComment"]>[0] | null;
    const [comment] = row ? this.toComment(row) : [];
    if (!comment) throw new Error("That comment doesn't exist anymore");
    return comment;
  }

  private addMessage(commentId: string, text: string, at: string) {
    this.db
      .query("INSERT INTO design_comment_messages (id, comment_id, text, created_by, created_at) VALUES (?, ?, ?, ?, ?)")
      .run(Bun.randomUUIDv7(), commentId, text, this.author, at);
  }

  addComment(pin: DesignPin, text: string): DesignComment {
    const id = Bun.randomUUIDv7();
    const now = new Date().toISOString();
    this.db.transaction(() => {
      this.db
        .query("INSERT INTO design_comments (id, space_id, canvas_id, pin, created_by, updated_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
        .run(id, PERSONAL, pin.canvasId, JSON.stringify(pin), this.author, this.author, now, now);
      this.addMessage(id, text, now);
    })();
    return this.comment(id);
  }

  replyToComment(id: string, text: string): DesignComment {
    this.comment(id);
    const now = new Date().toISOString();
    this.db.transaction(() => {
      this.addMessage(id, text, now);
      this.db.query("UPDATE design_comments SET updated_by = ?, updated_at = ? WHERE id = ?").run(this.author, now, id);
    })();
    return this.comment(id);
  }

  resolveComment(id: string, resolved: boolean): DesignComment {
    const now = new Date().toISOString();
    const pin = { ...this.comment(id).pin, resolvedAt: resolved ? now : null };
    this.db.query("UPDATE design_comments SET pin = ?, updated_by = ?, updated_at = ? WHERE id = ?").run(JSON.stringify(pin), this.author, now, id);
    return this.comment(id);
  }

  deleteComment(id: string) {
    this.db.query("DELETE FROM design_comments WHERE id = ?").run(id);
  }

  // ── Inbox ──

  private toInbox(row: Record<string, unknown>): InboxItem {
    return {
      id: row.id as string,
      spaceId: row.space_id as string,
      source: {
        kind: row.source_kind as InboxItem["source"]["kind"],
        id: (row.source_id as string | null) ?? null,
        label: row.source_label as string,
      },
      projectId: (row.project_id as string | null) ?? null,
      kind: row.kind as InboxItem["kind"],
      title: row.title as string,
      detail: row.detail as string,
      mono: row.mono === 1,
      data: JSON.parse(row.data as string) as Record<string, string>,
      createdAt: row.created_at as string,
      updatedAt: row.updated_at as string,
      readAt: (row.read_at as string | null) ?? null,
      resolvedAt: (row.resolved_at as string | null) ?? null,
    };
  }

  inboxItems(since: string): InboxItem[] {
    const rows = this.db
      .query(
        `SELECT * FROM inbox WHERE (resolved_at IS NULL AND read_at IS NULL)
           OR (resolved_at IS NULL AND kind IN ('approval', 'question', 'problem'))
           OR updated_at >= ? ORDER BY updated_at DESC`,
      )
      .all(since) as Record<string, unknown>[];
    return rows.map((row) => this.toInbox(row));
  }

  inboxItem(key: string): InboxItem | null {
    const row = this.db.query("SELECT * FROM inbox WHERE key = ?").get(key) as Record<string, unknown> | null;
    return row ? this.toInbox(row) : null;
  }

  /** Adds or replaces the item with this key. A replaced item is unread and open again. */
  postInbox(
    key: string,
    fields: Pick<InboxItem, "source" | "projectId" | "kind" | "title" | "detail" | "mono" | "data">,
  ): InboxItem {
    const now = new Date().toISOString();
    this.db
      .query(
        `INSERT INTO inbox (id, key, space_id, source_kind, source_id, source_label, project_id, kind, title, detail,
           mono, data, created_at, updated_at, read_at, resolved_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL)
         ON CONFLICT(key) DO UPDATE SET source_kind = excluded.source_kind, source_id = excluded.source_id,
           source_label = excluded.source_label, project_id = excluded.project_id, kind = excluded.kind,
           title = excluded.title, detail = excluded.detail, mono = excluded.mono, data = excluded.data,
           updated_at = excluded.updated_at, read_at = NULL, resolved_at = NULL`,
      )
      .run(
        Bun.randomUUIDv7(),
        key,
        PERSONAL,
        fields.source.kind,
        fields.source.id,
        fields.source.label,
        fields.projectId,
        fields.kind,
        fields.title,
        fields.detail,
        fields.mono ? 1 : 0,
        JSON.stringify(fields.data),
        now,
        now,
      );
    return this.inboxItem(key)!;
  }

  /** Keys of open items that start with `prefix`. */
  openInboxKeys(prefix: string): string[] {
    return (
      this.db.query("SELECT key FROM inbox WHERE resolved_at IS NULL AND substr(key, 1, ?) = ?").all(prefix.length, prefix) as {
        key: string;
      }[]
    ).map((row) => row.key);
  }

  /** Closes the item with this key, if it is open. Returns it when it changed. */
  resolveInbox(key: string): InboxItem | null {
    const now = new Date().toISOString();
    const changed = this.db
      .query("UPDATE inbox SET resolved_at = ?, read_at = COALESCE(read_at, ?) WHERE key = ? AND resolved_at IS NULL")
      .run(now, now, key);
    return changed.changes ? this.inboxItem(key) : null;
  }

  /** Marks items read: by id, everything about one source, or everything. */
  readInbox(filter: { ids?: string[]; source?: { kind: string; id: string } }): number {
    const now = new Date().toISOString();
    if (filter.ids) {
      if (!filter.ids.length) return 0;
      const marks = filter.ids.map(() => "?").join(", ");
      return this.db.query(`UPDATE inbox SET read_at = ? WHERE read_at IS NULL AND id IN (${marks})`).run(now, ...filter.ids)
        .changes;
    }
    if (filter.source) {
      return this.db
        .query("UPDATE inbox SET read_at = ? WHERE read_at IS NULL AND source_kind = ? AND source_id = ?")
        .run(now, filter.source.kind, filter.source.id).changes;
    }
    return this.db.query("UPDATE inbox SET read_at = ? WHERE read_at IS NULL").run(now).changes;
  }

  // ── Notes ──

  private toNote(row: Record<string, unknown>): Note {
    return {
      id: row.id as string,
      spaceId: row.space_id as string,
      projectId: (row.project_id as string | null) ?? null,
      title: row.title as string,
      body: row.body as string,
      createdBy: row.created_by as string,
      updatedBy: row.updated_by as string,
      createdAt: row.created_at as string,
      updatedAt: row.updated_at as string,
      pinnedAt: (row.pinned_at as string | null) ?? null,
      folderId: (row.folder_id as string | null) ?? null,
    };
  }

  notes(filter: { projectId?: string | null; query?: string } = {}): Note[] {
    const where = ["deleted_at IS NULL"];
    const values: string[] = [];
    if (filter.projectId) {
      where.push("project_id = ?");
      values.push(filter.projectId);
    }
    if (filter.query?.trim()) {
      where.push("(title LIKE ? ESCAPE '\\' OR body LIKE ? ESCAPE '\\')");
      const like = `%${filter.query.trim().replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
      values.push(like, like);
    }
    const rows = this.db
      .query(`SELECT * FROM notes WHERE ${where.join(" AND ")} ORDER BY updated_at DESC`)
      .all(...values) as Record<string, unknown>[];
    return rows.map((row) => this.toNote(row));
  }

  /** A note, or null when there is none or it was deleted. */
  note(id: string): Note | null {
    const row = this.db.query("SELECT * FROM notes WHERE id = ? AND deleted_at IS NULL").get(id) as Record<
      string,
      unknown
    > | null;
    return row ? this.toNote(row) : null;
  }

  createNote(
    fields: { title: string; body: string; projectId: string | null; state?: Uint8Array },
    author = this.author,
  ): Note {
    const now = new Date().toISOString();
    const id = Bun.randomUUIDv7();
    this.db
      .query(
        `INSERT INTO notes (id, space_id, project_id, title, body, ydoc, created_by, updated_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(id, PERSONAL, fields.projectId ?? PERSONAL_PROJECT, fields.title, fields.body, fields.state ?? null, author, author, now, now);
    this.reindexNote(id);
    return this.note(id)!;
  }

  /** A note's Yjs state. Null for a note written before notes moved to Yjs. */
  noteState(id: string): Uint8Array | null {
    const row = this.db.query("SELECT ydoc FROM notes WHERE id = ?").get(id) as { ydoc: Uint8Array | null } | null;
    return row?.ydoc ?? null;
  }

  /**
   * Saves a note's body: its Yjs state and the Markdown made from it. With `keep`,
   * the state before becomes a version, so the change can be undone.
   */
  saveNoteBody(id: string, body: { state: Uint8Array; markdown: string }, author: string, keep: boolean): Note {
    const current = this.note(id);
    if (!current) throw new Error("That note doesn't exist");
    // A change the text doesn't show (an empty line the editor adds at the end) isn't an edit.
    if (body.markdown === current.body) {
      this.db.query("UPDATE notes SET ydoc = ? WHERE id = ?").run(body.state, id);
      return current;
    }
    const now = new Date().toISOString();
    this.db.transaction(() => {
      if (keep) this.keepVersion(current, now);
      this.db
        .query("UPDATE notes SET ydoc = ?, body = ?, updated_by = ?, updated_at = ? WHERE id = ?")
        .run(body.state, body.markdown, author, now, id);
    })();
    this.reindexNote(id);
    return this.note(id)!;
  }

  /** When the newest version was kept, or null when there is none. */
  lastVersionAt(id: string): string | null {
    const row = this.db.query("SELECT max(created_at) AS at FROM note_versions WHERE note_id = ?").get(id) as {
      at: string | null;
    };
    return row.at;
  }

  setNotePinned(id: string, pinned: boolean): Note {
    this.db.query("UPDATE notes SET pinned_at = ? WHERE id = ?").run(pinned ? new Date().toISOString() : null, id);
    const note = this.note(id);
    if (!note) throw new Error("That note doesn't exist");
    return note;
  }

  /** Puts a note in a folder, or at the top of its project. It takes the folder's project. */
  setNoteFolder(id: string, folderId: string | null): Note {
    const note = this.note(id);
    if (!note) throw new Error("That note doesn't exist");
    const projectId = folderId ? this.requireFolder(folderId).projectId : note.projectId;
    this.db.query("UPDATE notes SET folder_id = ?, project_id = ? WHERE id = ?").run(folderId, projectId, id);
    return this.note(id)!;
  }

  // ── Note folders ──

  private toFolder(row: Record<string, string | null>): NoteFolder {
    return {
      id: row.id!,
      spaceId: row.space_id!,
      projectId: row.project_id!,
      parentId: row.parent_id ?? null,
      name: row.name!,
      createdBy: row.created_by!,
      updatedBy: row.updated_by!,
      createdAt: row.created_at!,
      updatedAt: row.updated_at!,
    };
  }

  folders(): NoteFolder[] {
    const rows = this.db.query("SELECT * FROM note_folders ORDER BY name COLLATE NOCASE, id").all();
    return (rows as Record<string, string | null>[]).map((row) => this.toFolder(row));
  }

  folder(id: string): NoteFolder | null {
    const row = this.db.query("SELECT * FROM note_folders WHERE id = ?").get(id) as Record<string, string | null> | null;
    return row ? this.toFolder(row) : null;
  }

  private requireFolder(id: string): NoteFolder {
    const folder = this.folder(id);
    if (!folder) throw new Error("That folder doesn't exist");
    return folder;
  }

  createFolder(fields: { projectId: string; name: string; parentId: string | null }, author = this.author): NoteFolder {
    if (!this.project(fields.projectId)) throw new Error("That project doesn't exist");
    if (fields.parentId && this.requireFolder(fields.parentId).projectId !== fields.projectId)
      throw new Error("That folder is in another project");
    const id = Bun.randomUUIDv7();
    const now = new Date().toISOString();
    this.db
      .query(
        `INSERT INTO note_folders (id, space_id, project_id, parent_id, name, created_by, updated_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(id, PERSONAL, fields.projectId, fields.parentId, folderName(fields.name), author, author, now, now);
    return this.requireFolder(id);
  }

  updateFolder(id: string, patch: { name?: string; parentId?: string | null }, author = this.author): NoteFolder {
    const folder = this.requireFolder(id);
    const parentId = patch.parentId === undefined ? folder.parentId : patch.parentId;
    if (parentId && this.requireFolder(parentId).projectId !== folder.projectId)
      throw new Error("That folder is in another project");
    for (let at = parentId; at; at = this.folder(at)?.parentId ?? null)
      if (at === id) throw new Error("A folder can't go inside itself");
    this.db
      .query("UPDATE note_folders SET name = ?, parent_id = ?, updated_by = ?, updated_at = ? WHERE id = ?")
      .run(patch.name === undefined ? folder.name : folderName(patch.name), parentId, author, new Date().toISOString(), id);
    return this.requireFolder(id);
  }

  /** Deletes a folder. Its notes and folders move up to where it was. */
  deleteFolder(id: string) {
    const { parentId } = this.requireFolder(id);
    this.db.transaction(() => {
      this.db.query("UPDATE notes SET folder_id = ? WHERE folder_id = ?").run(parentId, id);
      this.db.query("UPDATE note_folders SET parent_id = ? WHERE parent_id = ?").run(parentId, id);
      this.db.query("DELETE FROM note_folders WHERE id = ?").run(id);
    })();
  }

  /** "Specs/Old" for a folder, or null at the top. */
  folderPath(id: string | null): string | null {
    const names: string[] = [];
    for (let at = id ? this.folder(id) : null; at; at = at.parentId ? this.folder(at.parentId) : null) names.unshift(at.name);
    return names.length ? names.join("/") : null;
  }

  /** The folder at a path like "Specs/Old", making what's missing. Null for an empty path. */
  folderAt(projectId: string, path: string, author = this.author): string | null {
    let parentId: string | null = null;
    for (const name of path.split("/").map((part) => part.trim()).filter(Boolean)) {
      const found: NoteFolder | undefined = this.folders().find(
        (f) => f.projectId === projectId && f.parentId === parentId && f.name.toLowerCase() === name.toLowerCase(),
      );
      parentId = (found ?? this.createFolder({ projectId, name, parentId }, author)).id;
    }
    return parentId;
  }

  /** Changes a note's title or project, keeping what it was before as a version. The body goes through saveNoteBody. */
  updateNote(
    id: string,
    patch: { title?: string; projectId?: string | null },
    author = this.author,
  ): Note {
    const current = this.note(id);
    if (!current) throw new Error("That note doesn't exist");
    const next = { ...current, ...patch };
    const projectId = next.projectId ?? PERSONAL_PROJECT;
    const now = new Date().toISOString();
    this.db.transaction(() => {
      if (next.title !== current.title || next.body !== current.body) this.keepVersion(current, now);
      this.db
        .query("UPDATE notes SET title = ?, body = ?, project_id = ?, folder_id = ?, updated_by = ?, updated_at = ? WHERE id = ?")
        .run(next.title, next.body, projectId, projectId === current.projectId ? current.folderId : null, author, now, id);
    })();
    this.reindexNote(id);
    return this.note(id)!;
  }

  private keepVersion(note: Note, at: string) {
    this.db
      .query("INSERT INTO note_versions (id, note_id, title, body, author, created_at) VALUES (?, ?, ?, ?, ?, ?)")
      .run(Bun.randomUUIDv7(), note.id, note.title, note.body, note.updatedBy, at);
  }

  /** Deletes a note. Its row and history stay, so it can be brought back. */
  deleteNote(id: string, author = this.author) {
    const current = this.note(id);
    if (!current) return;
    const now = new Date().toISOString();
    this.db.transaction(() => {
      // The state it was deleted in, so restoring brings back exactly that.
      this.keepVersion(current, now);
      this.db
        .query("UPDATE notes SET deleted_at = ?, updated_by = ?, updated_at = ? WHERE id = ?")
        .run(now, author, now, id);
    })();
    this.reindexNote(id);
  }

  /** The states a note was in before each change, newest first. `author` made the state, not the change. */
  noteHistory(id: string): NoteVersion[] {
    const rows = this.db
      .query("SELECT * FROM note_versions WHERE note_id = ? ORDER BY created_at DESC, id DESC")
      .all(id) as Record<string, string>[];
    return rows.map((row) => ({
      id: row.id!,
      noteId: row.note_id!,
      title: row.title!,
      body: row.body!,
      author: row.author!,
      createdAt: row.created_at!,
    }));
  }

  /** Brings back a deleted note as it was. Restoring a version goes through Notes, which owns the body. */
  undeleteNote(id: string) {
    this.db.query("UPDATE notes SET deleted_at = NULL WHERE id = ?").run(id);
    this.reindexNote(id);
  }

  // ── Artifacts ──

  private toArtifact(row: Record<string, unknown>): Artifact {
    return {
      id: row.id as string,
      spaceId: row.space_id as string,
      noteId: (row.note_id as string | null) ?? null,
      title: row.title as string,
      prompt: row.prompt as string,
      html: (row.html as string | null) ?? null,
      code: (row.code as string | null) ?? null,
      js: (row.js as string | null) ?? null,
      css: (row.css as string | null) ?? null,
      themeId: (row.theme_id as string | null) ?? null,
      threadId: (row.thread_id as string | null) ?? null,
      createdBy: row.created_by as string,
      updatedBy: row.updated_by as string,
      createdAt: row.created_at as string,
      updatedAt: row.updated_at as string,
    };
  }

  artifact(id: string): Artifact | null {
    const row = this.db.query("SELECT * FROM artifacts WHERE id = ?").get(id) as Record<string, unknown> | null;
    return row ? this.toArtifact(row) : null;
  }

  artifacts(noteId: string): Artifact[] {
    const rows = this.db
      .query("SELECT * FROM artifacts WHERE note_id = ? ORDER BY created_at")
      .all(noteId) as Record<string, unknown>[];
    return rows.map((row) => this.toArtifact(row));
  }

  createArtifact(fields: { id?: string; noteId: string | null; threadId?: string; title: string; prompt: string }, author = this.author): Artifact {
    const now = new Date().toISOString();
    const id = fields.id ?? Bun.randomUUIDv7();
    this.db
      .query(
        `INSERT INTO artifacts (id, space_id, note_id, thread_id, title, prompt, created_by, updated_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(id, PERSONAL, fields.noteId, fields.threadId ?? null, fields.title, fields.prompt, author, author, now, now);
    return this.artifact(id)!;
  }

  /** Saves a new version: the kit's TSX with what it compiled to, or an HTML document. The other kind is cleared. */
  saveArtifact(
    id: string,
    version: { title: string } & ({ html: string } | { code: string; js: string; css: string; kit: string }),
    author = this.author,
  ): Artifact {
    const v = { html: null, code: null, js: null, css: null, kit: null, ...version };
    this.db
      .query(
        "UPDATE artifacts SET title = ?, html = ?, code = ?, js = ?, css = ?, kit = ?, updated_by = ?, updated_at = ? WHERE id = ?",
      )
      .run(v.title, v.html, v.code, v.js, v.css, v.kit, author, new Date().toISOString(), id);
    return this.artifact(id)!;
  }

  /** A note's artifacts compiled for another version of the kit. */
  staleArtifacts(noteId: string, kit: string): { id: string; code: string }[] {
    return this.db
      .query("SELECT id, code FROM artifacts WHERE note_id = ? AND code IS NOT NULL AND kit IS NOT ?")
      .all(noteId, kit) as { id: string; code: string }[];
  }

  /** The same for one artifact: its code when it has to be compiled again. */
  staleArtifact(id: string, kit: string): string | null {
    const row = this.db.query("SELECT code FROM artifacts WHERE id = ? AND code IS NOT NULL AND kit IS NOT ?").get(id, kit) as { code: string } | null;
    return row?.code ?? null;
  }

  /** Puts freshly compiled output on an artifact. The artifact itself hasn't changed. */
  recompiled(id: string, built: { js: string; css: string; kit: string }) {
    this.db.query("UPDATE artifacts SET js = ?, css = ?, kit = ? WHERE id = ?").run(built.js, built.css, built.kit, id);
  }

  setArtifactTheme(id: string, themeId: string | null): Artifact {
    this.db.query("UPDATE artifacts SET theme_id = ? WHERE id = ?").run(themeId, id);
    const artifact = this.artifact(id);
    if (!artifact) throw new Error("That artifact doesn't exist");
    return artifact;
  }

  // ── Documents ──

  private toDocument(row: Record<string, unknown>): Document {
    return {
      id: row.id as string,
      spaceId: row.space_id as string,
      projectId: row.project_id as string,
      threadId: (row.thread_id as string | null) ?? null,
      title: row.title as string,
      format: row.format as Document["format"],
      version: row.version as number,
      createdBy: row.created_by as string,
      updatedBy: row.updated_by as string,
      createdAt: row.created_at as string,
      updatedAt: row.updated_at as string,
    };
  }

  /** The documents that aren't deleted, newest first. */
  documents(projectId?: string): Document[] {
    const rows = this.db
      .query("SELECT * FROM documents WHERE deleted_at IS NULL AND (?1 IS NULL OR project_id = ?1) ORDER BY updated_at DESC, id DESC")
      .all(projectId ?? null) as Record<string, unknown>[];
    return rows.map((row) => this.toDocument(row));
  }

  document(id: string): Document | null {
    const row = this.db.query("SELECT * FROM documents WHERE id = ? AND deleted_at IS NULL").get(id) as Record<string, unknown> | null;
    return row ? this.toDocument(row) : null;
  }

  private requireDocument(id: string): Document {
    const document = this.document(id);
    if (!document) throw new Error("That document doesn't exist");
    return document;
  }

  /** What a document says, in its newest version unless another is asked for. */
  documentText(id: string, version?: number): { title: string; body: string } | null {
    const at = version ?? this.document(id)?.version;
    if (at === undefined) return null;
    return this.db.query("SELECT title, body FROM document_versions WHERE document_id = ? AND version = ?").get(id, at) as { title: string; body: string } | null;
  }

  documentVersions(id: string): DocumentVersion[] {
    return this.db
      .query("SELECT version, title, author, created_at AS createdAt FROM document_versions WHERE document_id = ? ORDER BY version DESC")
      .all(id) as DocumentVersion[];
  }

  createDocument(fields: { projectId: string; threadId: string | null; title: string; format: Document["format"]; body: string }, author = this.author): Document {
    const now = new Date().toISOString();
    const id = Bun.randomUUIDv7();
    this.db.transaction(() => {
      this.db
        .query(
          `INSERT INTO documents (id, space_id, project_id, thread_id, title, format, version, created_by, updated_by, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)`,
        )
        .run(id, PERSONAL, fields.projectId, fields.threadId, fields.title, fields.format, author, author, now, now);
      this.addDocumentVersion(id, 1, fields.title, fields.body, author, now);
    })();
    return this.requireDocument(id);
  }

  private addDocumentVersion(id: string, version: number, title: string, body: string, author: string, at: string) {
    this.db.query("INSERT INTO document_versions (document_id, version, title, body, author, created_at) VALUES (?, ?, ?, ?, ?, ?)").run(id, version, title, body, author, at);
  }

  /** Saves a new version. */
  saveDocument(id: string, { title, body }: { title: string; body: string }, author = this.author): Document {
    const now = new Date().toISOString();
    this.db.transaction(() => {
      const version = this.requireDocument(id).version + 1;
      this.addDocumentVersion(id, version, title, body, author, now);
      this.db.query("UPDATE documents SET title = ?, version = ?, updated_by = ?, updated_at = ? WHERE id = ?").run(title, version, author, now, id);
    })();
    return this.requireDocument(id);
  }

  /** Makes an earlier version the newest one again. */
  restoreDocument(id: string, version: number): Document {
    const earlier = this.documentText(id, version);
    if (!earlier) throw new Error("That version doesn't exist");
    return this.saveDocument(id, earlier);
  }

  deleteDocument(id: string) {
    this.db.query("UPDATE documents SET deleted_at = ? WHERE id = ?").run(new Date().toISOString(), id);
  }

  undeleteDocument(id: string): Document {
    this.db.query("UPDATE documents SET deleted_at = NULL WHERE id = ?").run(id);
    return this.requireDocument(id);
  }

  // ── Artifact themes ──

  /** The built-in themes, then the person's own by name. */
  themes(): Themes {
    const rows = this.db.query("SELECT id, name, data FROM artifact_themes ORDER BY name COLLATE NOCASE").all() as {
      id: string;
      name: string;
      data: string;
    }[];
    const own = rows.flatMap((row) => {
      const theme = ArtifactTheme.safeParse({ ...JSON.parse(row.data), id: row.id, name: row.name, builtIn: false });
      return theme.success ? [theme.data] : [];
    });
    const themes = [...BUILT_IN_THEMES, ...own];
    const chosen = this.settings.get().artifacts.theme;
    return { themes, defaultId: themes.some((t) => t.id === chosen) ? chosen : BUILT_IN_THEMES[0]!.id };
  }

  /** The theme an artifact shows in. */
  themeFor(themeId: string | null): ArtifactTheme {
    const { themes, defaultId } = this.themes();
    return themes.find((t) => t.id === themeId) ?? themes.find((t) => t.id === defaultId)!;
  }

  saveTheme(theme: Omit<ArtifactTheme, "builtIn">, author = this.author): Themes {
    if (BUILT_IN_THEMES.some((t) => t.id === theme.id)) throw new Error("A built-in theme can't be changed. Duplicate it first.");
    const { id, name, ...data } = theme;
    const now = new Date().toISOString();
    this.db
      .query(
        `INSERT INTO artifact_themes (id, space_id, name, data, created_by, updated_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET name = excluded.name, data = excluded.data,
           updated_by = excluded.updated_by, updated_at = excluded.updated_at`,
      )
      .run(id, PERSONAL, name.trim() || "Untitled theme", JSON.stringify(data), author, author, now, now);
    return this.themes();
  }

  deleteTheme(id: string): Themes {
    this.db.transaction(() => {
      this.db.query("DELETE FROM artifact_themes WHERE id = ?").run(id);
      this.db.query("UPDATE artifacts SET theme_id = NULL WHERE theme_id = ?").run(id);
    })();
    return this.themes();
  }

  setDefaultTheme(id: string): Themes {
    if (!this.themes().themes.some((t) => t.id === id)) throw new Error("That theme doesn't exist");
    this.settings.set({ artifacts: { theme: id } });
    return this.themes();
  }

  updateArtifact(
    id: string,
    patch: { title?: string; prompt?: string; threadId?: string | null },
    author = this.author,
  ): Artifact {
    const current = this.artifact(id);
    if (!current) throw new Error("That artifact doesn't exist");
    const next = { ...current, ...patch };
    this.db
      .query(
        "UPDATE artifacts SET title = ?, prompt = ?, thread_id = ?, updated_by = ?, updated_at = ? WHERE id = ?",
      )
      .run(next.title, next.prompt, next.threadId, author, new Date().toISOString(), id);
    return this.artifact(id)!;
  }

  deleteArtifact(id: string) {
    this.db.query("DELETE FROM artifacts WHERE id = ?").run(id);
  }

  // ── Links ──

  addLink(threadId: string, target: { kind: Link["kind"]; id: string }, author = this.author): Link {
    this.db
      .query(
        `INSERT INTO links (id, thread_id, target_kind, target_id, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(thread_id, target_kind, target_id) DO NOTHING`,
      )
      .run(Bun.randomUUIDv7(), threadId, target.kind, target.id, author, new Date().toISOString());
    return this.links({ threadId }).find((link) => link.kind === target.kind && link.targetId === target.id)!;
  }

  links(filter: { threadId?: string; target?: { kind: Link["kind"]; id: string } }): Link[] {
    const rows = (
      filter.threadId
        ? this.db.query("SELECT * FROM links WHERE thread_id = ? ORDER BY created_at").all(filter.threadId)
        : this.db
            .query("SELECT * FROM links WHERE target_kind = ? AND target_id = ? ORDER BY created_at")
            .all(filter.target!.kind, filter.target!.id)
    ) as Record<string, string>[];
    return rows.map((row) => ({
      id: row.id!,
      threadId: row.thread_id!,
      kind: row.target_kind as Link["kind"],
      targetId: row.target_id!,
      createdAt: row.created_at!,
    }));
  }

  // ── Deleting ──

  /** Removes a thread, its transcript, the artifacts shown in it, its links and its Inbox rows. Its sub threads stay, as threads of their own. */
  deleteThread(id: string) {
    this.db.transaction(() => {
      this.db.query("UPDATE threads SET parent_id = NULL WHERE parent_id = ?").run(id);
      this.db.query("DELETE FROM links WHERE thread_id = ?").run(id);
      this.db.query("DELETE FROM artifacts WHERE thread_id = ? AND note_id IS NULL").run(id);
      this.db.query("UPDATE artifacts SET thread_id = NULL WHERE thread_id = ?").run(id);
      // Documents are the project's, so they stay.
      this.db.query("UPDATE documents SET thread_id = NULL WHERE thread_id = ?").run(id);
      this.db.query("DELETE FROM inbox WHERE source_kind = 'thread' AND source_id = ?").run(id);
      this.db.query("DELETE FROM thread_agents WHERE thread_id = ?").run(id);
      this.db.query("DELETE FROM cards_tagged WHERE tag_id = ?").run(threadTagId(id));
      this.db.query("DELETE FROM threads WHERE id = ?").run(id);
    })();
    this.dropDocs("thread_id = ?", id);
    this.lastAsked.delete(id);
    rmSync(this.transcript(id), { force: true });
  }

  /** Removes a project with its threads and everything the Inbox had about it. */
  deleteProject(id: string) {
    if (id === PERSONAL_PROJECT) throw new Error("The Personal project can't be deleted");
    const threads = this.db.query("SELECT id FROM threads WHERE project_id = ?").all(id) as { id: string }[];
    for (const thread of threads) this.deleteThread(thread.id);
    this.db.transaction(() => {
      this.db.query("DELETE FROM inbox WHERE project_id = ? OR (source_kind = 'project' AND source_id = ?)").run(id, id);
      // Notes and documents outlive their project: they move to the Personal project, the notes in their folders.
      this.db.query("UPDATE documents SET project_id = ? WHERE project_id = ?").run(PERSONAL_PROJECT, id);
      this.db.query("UPDATE note_folders SET project_id = ? WHERE project_id = ?").run(PERSONAL_PROJECT, id);
      this.db.query("UPDATE notes SET project_id = ? WHERE project_id = ?").run(PERSONAL_PROJECT, id);
      // The board goes with it.
      this.db.query("DELETE FROM card_events WHERE card_id IN (SELECT id FROM cards WHERE project_id = ?)").run(id);
      this.db.query("DELETE FROM cards_tagged WHERE card_id IN (SELECT id FROM cards WHERE project_id = ?)").run(id);
      this.db.query("DELETE FROM card_tags WHERE type_id IN (SELECT id FROM card_tag_types WHERE project_id = ?)").run(id);
      for (const table of ["cards", "card_tag_types", "boards"]) this.db.query(`DELETE FROM ${table} WHERE project_id = ?`).run(id);
      this.db.query("DELETE FROM projects WHERE id = ?").run(id);
    })();
  }

  // ── Transcripts ──

  private transcript(threadId: string) {
    return join(this.dir, "transcripts", `${threadId}.jsonl`);
  }

  appendItem(threadId: string, item: Item) {
    appendFileSync(this.transcript(threadId), `${JSON.stringify(item)}\n`);
    this.indexItem(threadId, item);
  }

  // ── Search ──

  /** When each thread's latest message from the person was sent, to date the agent's replies. */
  private lastAsked = new Map<string, string>();

  /** Adds a message to the search index, or replaces what an earlier version of it said. */
  private indexItem(threadId: string, item: Item, fallbackAt?: string) {
    if (item.type === "user") this.lastAsked.set(threadId, item.at);
    if (item.type !== "user" && item.type !== "text") return;
    if (!item.text.trim()) return;
    const at = item.type === "user" ? item.at : (this.lastAsked.get(threadId) ?? fallbackAt ?? new Date().toISOString());
    this.upsertDoc(
      { key: `message:${threadId}:${item.id}`, kind: "message", ref: item.id, threadId, role: item.type === "user" ? "user" : "agent", at },
      item.text,
    );
  }

  private upsertDoc(
    doc: { key: string; kind: string; ref: string; threadId: string | null; role: string | null; at: string },
    body: string,
  ) {
    this.db.transaction(() => {
      const existing = this.db.query("SELECT rowid FROM search_docs WHERE key = ?").get(doc.key) as { rowid: number } | null;
      if (existing) {
        this.db.query("UPDATE search_docs SET at = ? WHERE rowid = ?").run(doc.at, existing.rowid);
        this.db.query("UPDATE search_fts SET body = ? WHERE rowid = ?").run(body, existing.rowid);
        return;
      }
      const { rowid } = this.db
        .query("INSERT INTO search_docs (key, kind, ref, thread_id, role, at) VALUES (?, ?, ?, ?, ?, ?) RETURNING rowid")
        .get(doc.key, doc.kind, doc.ref, doc.threadId, doc.role, doc.at) as { rowid: number };
      this.db.query("INSERT INTO search_fts (rowid, body) VALUES (?, ?)").run(rowid, body);
    })();
  }

  private dropDocs(where: string, value: string) {
    this.db.transaction(() => {
      this.db.query(`DELETE FROM search_fts WHERE rowid IN (SELECT rowid FROM search_docs WHERE ${where})`).run(value);
      this.db.query(`DELETE FROM search_docs WHERE ${where}`).run(value);
    })();
  }

  /** Puts a note's current title and body in the index, or takes it out once deleted. */
  private reindexNote(id: string) {
    const note = this.note(id);
    if (!note) return this.dropDocs("key = ?", `note:${id}`);
    this.upsertDoc({ key: `note:${id}`, kind: "note", ref: id, threadId: null, role: null, at: note.updatedAt }, `${note.title}\n${note.body}`);
  }

  /**
   * Indexes transcripts written before search existed, a few threads at a time.
   * Returns how many threads still need it.
   */
  indexBacklog(batch = 10): number {
    const rows = this.db
      .query("SELECT id, created_at FROM threads WHERE indexed_at IS NULL LIMIT ?")
      .all(batch) as { id: string; created_at: string }[];
    for (const row of rows) {
      this.lastAsked.delete(row.id);
      for (const item of this.items(row.id)) this.indexItem(row.id, item, row.created_at);
      this.db.query("UPDATE threads SET indexed_at = ? WHERE id = ?").run(new Date().toISOString(), row.id);
    }
    return (this.db.query("SELECT count(*) AS n FROM threads WHERE indexed_at IS NULL").get() as { n: number }).n;
  }

  /** Messages and notes matching a query, best first, and how many of each kind match. */
  searchText(query: TextQuery): { hits: TextHit[]; counts: { message: number; note: number } } {
    const where = ["search_fts MATCH ?"];
    const values: (string | number)[] = [query.match];
    // A note has no thread, so filters about threads leave notes out.
    const threadOnly = Boolean(query.status?.length || query.role || query.provider || query.branch);
    const kinds = query.kinds.filter((kind) => kind === "message" || !threadOnly);
    if (!kinds.length) return { hits: [], counts: { message: 0, note: 0 } };
    where.push(`d.kind IN (${kinds.map(() => "?").join(", ")})`);
    values.push(...kinds);
    where.push("(d.kind = 'note' OR t.id IS NOT NULL)", "(d.kind = 'message' OR n.deleted_at IS NULL)");
    if (query.projectId) {
      where.push("coalesce(t.project_id, n.project_id) = ?");
      values.push(query.projectId);
    }
    if (query.status?.length) {
      where.push(`t.status IN (${query.status.map(() => "?").join(", ")})`);
      values.push(...query.status);
    }
    if (query.role) {
      where.push("d.role = ?");
      values.push(query.role);
    }
    if (query.provider) {
      where.push("t.provider_id = ?");
      values.push(query.provider);
    }
    if (query.branch) {
      where.push("t.branch = ?");
      values.push(query.branch);
    }
    if (query.after) {
      where.push("d.at >= ?");
      values.push(query.after);
    }
    const from = `search_fts JOIN search_docs d ON d.rowid = search_fts.rowid
      LEFT JOIN threads t ON t.id = d.thread_id
      LEFT JOIN notes n ON d.kind = 'note' AND n.id = d.ref
      WHERE ${where.join(" AND ")}`;
    const counts = { message: 0, note: 0 };
    for (const row of this.db.query(`SELECT d.kind AS kind, count(*) AS n FROM ${from} GROUP BY d.kind`).all(...values) as {
      kind: "message" | "note";
      n: number;
    }[])
      counts[row.kind] = row.n;
    const rows = this.db
      .query(
        `SELECT d.kind, d.ref, d.thread_id, d.role, d.at, coalesce(t.project_id, n.project_id) AS project_id, n.title AS title,
           snippet(search_fts, 0, '${MARK_START}', '${MARK_END}', '…', 18) AS snippet
         FROM ${from} ORDER BY bm25(search_fts), d.at DESC LIMIT ?`,
      )
      .all(...values, query.limit) as Record<string, string | null>[];
    const hits = rows.map((row) => ({
      kind: row.kind as TextHit["kind"],
      ref: row.ref!,
      threadId: row.thread_id,
      projectId: row.project_id!,
      role: row.role as TextHit["role"],
      at: row.at!,
      // A note's snippet can start with its title, which the row already shows.
      snippet: row.kind === "note" && row.title ? stripTitle(row.snippet ?? "", row.title) : (row.snippet ?? ""),
      title: row.title,
    }));
    return { hits, counts };
  }

  /** The transcript as it stands: each item at its first position, with its latest content. */
  items(threadId: string): Item[] {
    const file = this.transcript(threadId);
    if (!existsSync(file)) return [];
    const byId = new Map<string, Item>();
    for (const line of readFileSync(file, "utf8").split("\n")) {
      if (!line) continue;
      // A line cut short by a crash is skipped rather than losing the rest.
      let value: unknown;
      try {
        value = JSON.parse(line);
      } catch {
        continue;
      }
      const parsed = Item.safeParse(value);
      if (parsed.success) byId.set(parsed.data.id, parsed.data);
    }
    return [...byId.values()];
  }
}

/** Drops a note's title from the front of its snippet, since the result shows the title already. */
function stripTitle(snippet: string, title: string): string {
  const plain = snippet.replaceAll(MARK_START, "").replaceAll(MARK_END, "");
  if (!title || !plain.startsWith(title)) return snippet;
  // Walk the marked snippet until the title's characters are used up.
  let seen = 0;
  let index = 0;
  while (index < snippet.length && seen < title.length) {
    const char = snippet[index]!;
    if (char !== MARK_START && char !== MARK_END) seen++;
    index++;
  }
  const rest = snippet.slice(index).replace(/^\s+/, "");
  return rest || snippet;
}

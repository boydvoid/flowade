// The messages the agent host answers. Both the host and the UI import this file,
// so a change here is checked on both sides of the stdio boundary.
import { z } from "zod";
import { Board, Card, CardEvent, CardTag, TagColor, TagType } from "./board";
import { Extensions, Hook } from "./extensions";
import { ExternalSettings, Settings, SettingsPatch } from "./settings";
import { ArtifactTheme } from "./themes";

/** Where a provider stands on this machine, in the order the Providers screen explains it. */
export const ProviderState = z.enum([
  // Installed, supported and signed in.
  "connected",
  // Installed and supported, but its own sign-in is missing or expired.
  "signedOut",
  // Installed, but this version can't connect. A newer one can.
  "updateNeeded",
  // Installed, but FlowADE has no way to drive it yet.
  "unsupported",
  // Not found on PATH.
  "notInstalled",
  // Installed and supported, but its sign-in state can't be read without starting a login.
  "unknown",
]);
export type ProviderState = z.infer<typeof ProviderState>;

export const Provider = z.object({
  id: z.string(),
  name: z.string(),
  /** Two letters for the lettered tile. Never the provider's logo. */
  mark: z.string(),
  /** How FlowADE talks to it once a thread starts. */
  adapter: z.enum(["claude", "codex", "antigravity", "acp"]),
  state: ProviderState,
  version: z.string().nullable(),
  path: z.string().nullable(),
  /** The plan or sign-in method, when the CLI reports one. */
  plan: z.string().nullable(),
  /** One line under the name, already written for the person. */
  detail: z.string(),
  canSignIn: z.boolean(),
  /** Where to install or update it. */
  helpUrl: z.string().nullable(),
});
export type Provider = z.infer<typeof Provider>;

export const ProviderList = z.object({
  providers: z.array(Provider),
  scannedAt: z.string(),
});
export type ProviderList = z.infer<typeof ProviderList>;

/** The command a sign-in sheet runs. The Rust core asks for it and runs it in a terminal; the UI never chooses it. */
export const SignInCommand = z.object({
  title: z.string(),
  command: z.string(),
  args: z.array(z.string()),
  env: z.record(z.string(), z.string()),
});
export type SignInCommand = z.infer<typeof SignInCommand>;

// ── Projects and threads ────────────────────────────────────────────────────

/** Every synced row carries these, so a Personal row can move into a Workspace later. */
const Row = {
  id: z.string(),
  spaceId: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
};

export const Project = z.object({
  ...Row,
  name: z.string(),
  color: z.string(),
  folders: z.array(z.string()),
});
export type Project = z.infer<typeof Project>;

/** The built-in Personal project: notes with no other home, and threads that need no repo. */
export const PERSONAL_PROJECT = "project-personal";

/** The four permission levels in the composer, from most to least careful. */
export const Mode = z.enum(["readOnly", "askEdits", "canEdit", "fullAccess"]);
export type Mode = z.infer<typeof Mode>;

/** What a thread the person starts may do, until they pick something else. */
export const DEFAULT_MODE: Mode = "fullAccess";

export const ThreadStatus = z.enum([
  // A turn is running.
  "running",
  // An approval is waiting, or the thread stopped on something only the person can fix.
  "needsYou",
  // The last turn finished.
  "done",
  // Nothing has run yet.
  "idle",
]);
export type ThreadStatus = z.infer<typeof ThreadStatus>;

/** How hard the model thinks. Each model offers some of these. */
export const Effort = z.enum(["low", "medium", "high", "xhigh", "max"]);
export type Effort = z.infer<typeof Effort>;

/** One multiple-choice question an agent asks. */
export const Question = z.object({
  id: z.string(),
  /** A word or two naming what it is about, such as "Sync storage". */
  header: z.string(),
  question: z.string(),
  options: z.array(
    z.object({
      label: z.string(),
      description: z.string(),
      /** A mockup or snippet that shows what the option means, as plain text. */
      preview: z.string().nullable().default(null),
    }),
  ),
  /** More than one option can be picked. */
  multiple: z.boolean(),
  /** The answer is hidden while typed, and never kept in the transcript. */
  secret: z.boolean().default(false),
});
export type Question = z.infer<typeof Question>;

/** Each question's answers by its id: option labels, and anything the person typed. */
export const Answers = z.record(z.string(), z.array(z.string().trim().min(1)).min(1));
export type Answers = z.infer<typeof Answers>;

export const Attention = z.discriminatedUnion("kind", [
  // An approval card is waiting. `text` is the command or file it is about.
  z.object({ kind: z.literal("approval"), approvalId: z.string(), title: z.string(), text: z.string() }),
  // The agent stopped to ask multiple-choice questions. `text` is the first one.
  z.object({ kind: z.literal("choice"), itemId: z.string(), questions: z.array(Question), text: z.string() }),
  // The last turn ended on a question to the person.
  z.object({ kind: z.literal("question"), text: z.string() }),
  // A message waits because the agent would leave out hooks the person hasn't trusted.
  z.object({ kind: z.literal("trust"), itemId: z.string(), text: z.string() }),
  // The thread stopped on something only the person can fix.
  z.object({ kind: z.literal("problem"), text: z.string() }),
]);
export type Attention = z.infer<typeof Attention>;

/** How to find an element of a design's page again, after the page was edited or loaded again. */
export const DesignAnchor = z.object({
  /** The way to it from the body, such as "main:0/button:2". */
  path: z.string(),
  tag: z.string(),
  classes: z.array(z.string()),
  text: z.string(),
});
export type DesignAnchor = z.infer<typeof DesignAnchor>;

/** What a comment, or a chat started on a canvas, is about. It shows as a pin on the first element. */
export const DesignPin = z.object({
  canvasId: z.string(),
  elements: z
    .array(
      z.object({
        frameId: z.string(),
        name: z.string(),
        /** Null for the whole frame. */
        anchor: DesignAnchor.nullable(),
        /** Where it was in the frame, for when it can't be found. */
        box: z.object({ x: z.number(), y: z.number(), width: z.number(), height: z.number() }),
      }),
    )
    .min(1),
  /** When the person took the pin off the canvas. A chat stays in the list of threads. */
  resolvedAt: z.string().nullable(),
});
export type DesignPin = z.infer<typeof DesignPin>;

/** An element of a design's file: how many start before it, and its line and tag to be sure it is still that one. */
export const DesignPlace = z.object({ n: z.number().int().min(0), line: z.number().int().min(1), tag: z.string() });
export type DesignPlace = z.infer<typeof DesignPlace>;

const StyleSet = z.record(z.string(), z.string().max(4000).nullable());
const Where = z.enum(["before", "after", "inside"]);
/** A new element's class, "row" or "row-2" when that is taken, and what its rule says. */
const Made = { name: z.string().regex(/^[a-z][\w-]*$/), css: z.record(z.string(), z.string()) };
/** One change made by hand on the canvas (host/src/design/edit.ts). */
export const DesignEdit = z.discriminatedUnion("kind", [
  /** `rule` is the selector it goes under in the file's own styles. Null puts it on the element itself. */
  z.object({ kind: z.literal("style"), at: DesignPlace, rule: z.string().max(500).nullable(), set: StyleSet }),
  z.object({ kind: z.literal("attr"), at: DesignPlace, set: z.record(z.string(), z.string().max(200_000).nullable()) }),
  z.object({ kind: z.literal("text"), at: DesignPlace, text: z.string().max(20_000) }),
  z.object({ kind: z.literal("remove"), at: DesignPlace }),
  z.object({ kind: z.literal("duplicate"), at: DesignPlace }),
  /** `{class}` in the markup is where its class goes. */
  z.object({ kind: z.literal("insert"), at: DesignPlace, where: Where, html: z.string().max(200_000), ...Made }),
  /** Puts a new element around it. */
  z.object({ kind: z.literal("wrap"), at: DesignPlace, ...Made }),
  z.object({ kind: z.literal("move"), at: DesignPlace, to: DesignPlace, where: Where }),
]);
export type DesignEdit = z.infer<typeof DesignEdit>;

/** A comment on a design, with its replies. People write these to each other or themselves; no agent sees them by itself. */
export const DesignComment = z.object({
  ...Row,
  pin: DesignPin,
  /** The comment, then the replies. */
  messages: z.array(z.object({ id: z.string(), text: z.string(), author: z.string(), createdAt: z.string() })).min(1),
});
export type DesignComment = z.infer<typeof DesignComment>;

/** How full a thread's context window is, as its provider last said. */
export const ThreadContext = z.object({
  /** Tokens in the window now. */
  used: z.number(),
  /** Tokens it holds. Null until the model has answered, which is when it is known. */
  window: z.number().nullable(),
  /** Where the provider compacts by itself. Null when it doesn't, or doesn't say. */
  compactAt: z.number().nullable(),
  /** What fills it, when the provider says. */
  parts: z.array(z.object({ name: z.string(), tokens: z.number() })),
});
export type ThreadContext = z.infer<typeof ThreadContext>;

export const Thread = z.object({
  ...Row,
  projectId: z.string(),
  title: z.string(),
  providerId: z.string(),
  model: z.string().nullable(),
  /** The effort the next message goes at. Null leaves it to the provider's default. */
  effort: Effort.nullable().default(null),
  mode: Mode,
  /** The folder the agent works in: the project folder, or a worktree of it. */
  cwd: z.string(),
  branch: z.string().nullable(),
  worktree: z.boolean(),
  status: ThreadStatus,
  /** The provider's own session or thread id, used to resume. */
  sessionId: z.string().nullable(),
  /** The device that runs it. Transcripts stay there. */
  device: z.string(),
  /** What the thread is waiting on, for the Inbox. Null when nothing is. */
  attention: Attention.nullable(),
  /** One line on how the last turn ended, such as "2 files changed" or "committed to main". */
  outcome: z.string().nullable(),
  /** When the person last opened it. Newer activity counts as unseen. */
  seenAt: z.string().nullable(),
  /** When it was imported from a session the CLI ran outside FlowADE. Null for threads started here. */
  importedAt: z.string().nullable(),
  /**
   * When work done on the session in its own app (Claude Code, Codex) was last brought
   * into the transcript. Lists mark the thread until it is opened after this.
   */
  continuedAt: z.string().nullable(),
  /**
   * For a thread that runs on a copy of a session (see Adapter.rehome): the original kept
   * going in its own app since the copy was made. The two can't merge. Null when it
   * didn't, or once the person dismissed it.
   */
  origin: z
    .object({
      /** When the original was last used. */
      at: z.string(),
      /** The folder the original runs in. */
      cwd: z.string(),
      /** Messages added to it since the copy was made, when known. */
      count: z.number().nullable(),
    })
    .nullable(),
  /** Set for a chat started from elements of a design. */
  pin: DesignPin.nullable().default(null),
  /** When the person put it away under Finished. New work in it brings it back. */
  finishedAt: z.string().nullable().default(null),
  /** Null until the provider has said, and after a handoff. */
  context: ThreadContext.nullable().default(null),
  /** The thread it is a sub thread of. Those have no sub threads of their own. */
  parentId: z.string().nullable().default(null),
  /** The thread whose agent started it, which can be deleted since. Null when the person did. */
  startedBy: z.string().nullable().default(null),
  /** What a sub thread the person started was told of its parent. */
  brief: z.string().nullable().default(null),
  /** The agent that takes over once the one at work is done, and gets what is written until then. */
  next: z.object({ providerId: z.string(), name: z.string(), model: z.string().nullable(), effort: Effort.nullable() }).nullable().default(null),
});
export type Thread = z.infer<typeof Thread>;
export type NextAgent = NonNullable<Thread["next"]>;

/** A stretch of a thread's time: its agent working, or it waiting on the person. `endedAt` is null while it lasts. */
export const ThreadRun = z.object({
  threadId: z.string(),
  kind: z.enum(["run", "wait"]),
  startedAt: z.string(),
  endedAt: z.string().nullable(),
});
export type ThreadRun = z.infer<typeof ThreadRun>;

/** The most threads one thread's agent can have at work at once. */
export const MAX_AT_WORK = 4;

/** Whether a thread can be put away: nothing is running in it or stopped on an answer. */
export const canFinish = ({ status, attention }: Pick<Thread, "status" | "attention">) =>
  status !== "running" && attention?.kind !== "approval" && attention?.kind !== "choice" && attention?.kind !== "trust";

/** Whether a thread has anything its provider could compact. */
export const canCompact = ({ sessionId }: Pick<Thread, "sessionId">) => sessionId !== null;
/** Whether the provider takes a word on what a summary must keep. */
export const compactTakesNote = (providerId: string) => providerId.startsWith("claude");
/** Whether the provider can think of a name for a thread. */
export const canName = (providerId: string) => providerId.startsWith("claude");

/** The agents a thread can run on, by provider id. */
export const THREAD_AGENTS = ["claude", "codex", "antigravity"] as const;

/** 950, 31k or 1.2M. */
export function tokenCount(tokens: number): string {
  if (tokens < 1000) return String(tokens);
  if (tokens < 999_500) return `${Math.round(tokens / 1000)}k`;
  return `${(tokens / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
}

/** The app a provider's sessions are also used in, outside FlowADE. */
export function elsewhereApp(providerId: string): string {
  if (providerId.startsWith("claude")) return "Claude Code";
  if (providerId.startsWith("codex")) return "Codex";
  if (providerId === "antigravity") return "Antigravity";
  return providerId;
}

/**
 * A note. Its body is a Yjs document (see shared/note-schema.ts); `body` is that
 * document as Markdown, kept current for search, agents and history.
 */
export const Note = z.object({
  ...Row,
  /** The project it belongs to. Notes with no other home are in the Personal project. */
  projectId: z.string().nullable(),
  title: z.string(),
  body: z.string(),
  /** The folder it is in, or null at the top of its project. */
  folderId: z.string().nullable(),
  /** Pinned notes sit at the top of the list. */
  pinnedAt: z.string().nullable(),
  /** "device:<name>" for the person, "agent:<provider>:<thread id or client>" for an agent. */
  createdBy: z.string(),
  updatedBy: z.string(),
});
export type Note = z.infer<typeof Note>;

/** A folder of notes in a project. Folders can sit inside folders. */
export const NoteFolder = z.object({
  id: z.string(),
  spaceId: z.string(),
  projectId: z.string(),
  parentId: z.string().nullable(),
  name: z.string(),
  createdBy: z.string(),
  updatedBy: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type NoteFolder = z.infer<typeof NoteFolder>;

/** What a note was before a change, so the change can be undone. */
export const NoteVersion = z.object({
  id: z.string(),
  noteId: z.string(),
  title: z.string(),
  body: z.string(),
  author: z.string(),
  createdAt: z.string(),
});
export type NoteVersion = z.infer<typeof NoteVersion>;

/** A small app an agent wrote for a note, or to show in its thread, run in a sandboxed frame. */
export const Artifact = z.object({
  ...Row,
  /** Null when it is shown in its thread, which it then belongs to. */
  noteId: z.string().nullable(),
  title: z.string(),
  /** What the person asked for, most recent request last. */
  prompt: z.string(),
  /** One self-contained HTML document, for an artifact made without the kit. */
  html: z.string().nullable(),
  /**
   * The artifact's TSX, and what the host compiled it to for the kit. All null when it
   * is HTML, and html and these are null until the agent saves its first version.
   */
  code: z.string().nullable(),
  js: z.string().nullable(),
  css: z.string().nullable(),
  /** The theme picked for it, or null for the default one. */
  themeId: z.string().nullable(),
  /** The thread building it. */
  threadId: z.string().nullable(),
  createdBy: z.string(),
  updatedBy: z.string(),
});
export type Artifact = z.infer<typeof Artifact>;

/** Whether an artifact has something to show. */
export const isBuilt = (artifact: Artifact) => Boolean(artifact.html ?? artifact.js);

/** Something an agent wrote for the person to read, which the person knows as an artifact. It is kept in the project and shown beside the thread. What it says is in its versions. */
export const Document = z.object({
  ...Row,
  projectId: z.string(),
  /** The thread it was written in. Null once that is deleted. */
  threadId: z.string().nullable(),
  title: z.string(),
  format: z.enum(["markdown", "html"]),
  /** The number of its newest version, from 1. */
  version: z.number(),
  createdBy: z.string(),
  updatedBy: z.string(),
});
export type Document = z.infer<typeof Document>;

/** One version of a document, without what it says. */
export const DocumentVersion = z.object({ version: z.number(), title: z.string(), author: z.string(), createdAt: z.string() });
export type DocumentVersion = z.infer<typeof DocumentVersion>;

/** Every artifact theme, built in and the person's own, and the one used by default. */
export const Themes = z.object({ themes: z.array(ArtifactTheme), defaultId: z.string() });
export type Themes = z.infer<typeof Themes>;

// ── Design ──

/** Something running on a canvas, where it sits, and the size it runs at. */
export const CanvasFrame = z.looseObject({
  id: z.string(),
  name: z.string(),
  x: z.number(),
  y: z.number(),
  width: z.number().min(100).max(6000),
  height: z.number().min(100).max(6000),
  /** A page of the design, pages/Accounts.html, or a component, Button.html. Also the frame's id. */
  file: z.string().regex(/^(pages\/)?[\w-]+\.html$/),
  /** The CanvasFolder it is listed in. */
  folderId: z.string().nullish().catch(null),
});
export type CanvasFrame = z.infer<typeof CanvasFrame>;

/** A folder that a design's pages, or the components, are listed in. */
export const CanvasFolder = z.looseObject({ id: z.string().min(1), name: z.string(), parentId: z.string().nullish() });
export type CanvasFolder = z.infer<typeof CanvasFolder>;

/** What a design's canvas.json holds. Fields it doesn't know are kept. */
export const CanvasFile = z.looseObject({
  version: z.literal(1),
  /** Never changes, so what points at a design still finds it after a rename. */
  id: z.string(),
  name: z.string(),
  frames: z.array(CanvasFrame),
  /** Pages taken off the canvas without deleting them, by frame id. */
  hidden: z.array(z.string()).optional(),
  /** The folder it is listed in, from design/folders.json. */
  folderId: z.string().nullish().catch(null),
  /** Folders for its frames, which only change how they are listed. */
  folders: z.array(CanvasFolder).optional(),
});
export type CanvasFile = z.infer<typeof CanvasFile>;

/** What design/folders.json holds: folders to list designs in. The designs' own files stay where they are. */
export const DesignFoldersFile = z.looseObject({
  version: z.literal(1),
  folders: z.array(z.looseObject({ id: z.string().min(1), name: z.string(), parentId: z.string().nullish() })),
});
export type DesignFoldersFile = z.infer<typeof DesignFoldersFile>;

/** A folder for designs. It holds only designs from the same project folder, `root`. */
export const DesignFolder = z.object({
  /** The root's key and its id in folders.json, since two checkouts of a repo have the same ones. */
  id: z.string(),
  projectId: z.string(),
  root: z.string(),
  parentId: z.string().nullable(),
  name: z.string(),
});
export type DesignFolder = z.infer<typeof DesignFolder>;

export const Canvas = z.object({
  id: z.string(),
  /** A design's pages, or the components every design in the folder shares. */
  kind: z.enum(["pages", "components"]),
  projectId: z.string(),
  name: z.string(),
  /** The project folder it is in, and its own folder in there, design/<slug>. */
  root: z.string(),
  folder: z.string(),
  slug: z.string(),
  /** The DesignFolder it is listed in. */
  folderId: z.string().nullable(),
  /** Every page or component in the folder is here, placed by the host until someone moves it. */
  frames: z.array(CanvasFrame),
  /** The folders its frames are listed in. A frame whose folder isn't here is in none. */
  folders: z.array(z.object({ id: z.string(), name: z.string(), parentId: z.string().nullable() })),
  /** Taken off the canvas, with the file still there. */
  hidden: z.array(CanvasFrame),
  /** Where its folder is served to frames from, such as "/3f…/checkout/". */
  address: z.string(),
  /** Per frame, changes when its page, or a style or component it may use, does. */
  versions: z.record(z.string(), z.string()),
  /** Per frame, when its own file last changed. */
  changed: z.record(z.string(), z.string()),
  /** For components: the files that use each one directly, by its name. */
  usedIn: z.record(z.string(), z.array(z.string())),
  /** Whether a page of it shows an animation that plays through, rather than only looping ones such as a spinner. */
  animated: z.boolean(),
  updatedAt: z.string(),
});
export type Canvas = z.infer<typeof Canvas>;

export const DesignStyles = z.object({
  file: z.string(),
  /** Empty when there is no file yet. */
  css: z.string(),
  uses: z.record(z.string(), z.number()),
});
export type DesignStyles = z.infer<typeof DesignStyles>;

export const Link = z.object({
  id: z.string(),
  threadId: z.string(),
  kind: z.enum(["note", "design"]),
  targetId: z.string(),
  createdAt: z.string(),
});
export type Link = z.infer<typeof Link>;

/** settings.json as the host last read it. */
export const SettingsState = z.object({
  settings: Settings,
  /** The file as it is on disk, which can have a mistake that `settings` doesn't. */
  text: z.string(),
  path: z.string(),
  /** What is wrong with the file. The last settings that worked are kept until it is right. */
  error: z.string().nullable(),
  /** There was no file yet, so the window says what it had. */
  isNew: z.boolean(),
});
export type SettingsState = z.infer<typeof SettingsState>;

export { ExternalSettings };

export const ExternalClient = z.object({
  /** "Claude Code", "Codex", or the name an outside client gave. */
  name: z.string(),
  /** Threads started in FlowADE that have the server, or null for a CLI run outside it. */
  threads: z.number().nullable(),
  active: z.boolean(),
});
export type ExternalClient = z.infer<typeof ExternalClient>;

export const ToolKind = z.enum(["read", "write", "edit", "run", "search", "fetch", "task", "other"]);
export type ToolKind = z.infer<typeof ToolKind>;

/** One file's change as a unified diff (the hunks only, no ---/+++ header). */
export const FileDiff = z.object({
  path: z.string(),
  added: z.number(),
  removed: z.number(),
  patch: z.string(),
});
export type FileDiff = z.infer<typeof FileDiff>;

export const NoticeKind = z.enum([
  // Git work the person did from the Changes pane.
  "committed",
  "pullRequest",
  "signedOut",
  "usageLimit",
  "crashed",
  "modelNotOnPlan",
  "interrupted",
  "handoff",
  // The history above came from a session the CLI ran outside FlowADE.
  "imported",
  // What follows was done in the session's own app and read in afterwards.
  "continued",
  // The conversation so far was swapped for a summary, to free up context.
  "compacting",
  "compacted",
  "compactFailed",
  // A turn of a sub thread ended. `body` is the last thing its agent said.
  "subThread",
  "error",
]);
export type NoticeKind = z.infer<typeof NoticeKind>;

export const Decision = z.enum(["allowOnce", "always", "deny"]);
export type Decision = z.infer<typeof Decision>;

/** What an agent gets of a video, as it only takes images: some of its frames, and when in it they are. */
export const VideoStills = z.object({
  /** The name the file had. */
  name: z.string(),
  seconds: z.number(),
  stills: z.array(z.object({ path: z.string(), mime: z.string(), at: z.number() })),
});
export type VideoStills = z.infer<typeof VideoStills>;

/** An image or a video sent with a message, kept in FlowADE's data folder. */
export const Attachment = z.object({
  id: z.string(),
  /** Absolute path of FlowADE's copy. */
  path: z.string(),
  mime: z.string(),
  width: z.number().nullable(),
  height: z.number().nullable(),
  /** Only a video has it. */
  video: VideoStills.optional(),
});
export type Attachment = z.infer<typeof Attachment>;

/** One entry in a transcript. Items are replaced whole by id as they progress. */
export const Item = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("user"),
    id: z.string(),
    text: z.string(),
    at: z.string(),
    images: z.array(Attachment).optional(),
    /** The names of what the person sent along from a design. */
    about: z.array(z.string()).optional(),
    /** The thread whose agent wrote it. Without it the person did. */
    from: z.object({ threadId: z.string(), title: z.string() }).optional(),
    /** The name of the agent it is for, when it was written while another one was at work. */
    to: z.string().optional(),
  }),
  /**
   * What the agent thought before a step: Claude's thinking or Codex's reasoning summary.
   * Streamed like text. `endedAt` is null while it's still thinking; both times are null
   * for thinking read from a session's history.
   */
  z.object({
    type: z.literal("thinking"),
    id: z.string(),
    text: z.string(),
    startedAt: z.string().nullable(),
    endedAt: z.string().nullable(),
  }),
  z.object({ type: z.literal("text"), id: z.string(), text: z.string() }),
  /** An artifact the agent shows in the thread. What it is comes from `artifacts.get`. */
  z.object({ type: z.literal("artifact"), id: z.string(), artifactId: z.string(), title: z.string() }),
  /** Cards the agent put on the board. What they are and how far comes from `board.get`. */
  z.object({ type: z.literal("cards"), id: z.string(), cardIds: z.array(z.string()) }),
  /** A document the agent wrote or changed here. It opens beside the thread, and is read with `documents.get`. */
  z.object({ type: z.literal("document"), id: z.string(), documentId: z.string(), title: z.string(), format: Document.shape.format, version: z.number() }),
  z.object({
    type: z.literal("tool"),
    id: z.string(),
    kind: ToolKind,
    /** A short verb phrase, such as "Read" or "Ran". */
    title: z.string(),
    /** The path, command or query the tool acted on. */
    target: z.string().nullable(),
    status: z.enum(["running", "done", "failed"]),
    diff: FileDiff.nullable(),
    /** The end of the tool's output, trimmed for display. */
    output: z.string().nullable(),
    /** For a command, whole paths: the design files it names while it runs, and then the files it changed. */
    files: z.array(z.string()).optional(),
  }),
  z.object({
    type: z.literal("approval"),
    id: z.string(),
    kind: z.enum(["command", "edit", "tool", "plan"]),
    /** Written for the person, such as "Claude wants to run a command". */
    title: z.string(),
    command: z.string().nullable(),
    cwd: z.string().nullable(),
    diff: FileDiff.nullable(),
    detail: z.string().nullable(),
    /** Why it asks although the thread's mode wouldn't, such as a delete that could take the project with it. */
    reason: z.string().optional(),
    /** It can only be allowed this once. */
    onceOnly: z.boolean().optional(),
    decision: Decision.nullable(),
  }),
  /** Multiple-choice questions the agent is waiting on, asked together. */
  z.object({
    type: z.literal("question"),
    id: z.string(),
    questions: z.array(Question).min(1),
    state: z.enum([
      "waiting",
      // Picked or typed in the card; see `answers`.
      "answered",
      // The person wrote a message instead, which went back as the answer.
      "replied",
      // Skipped by the person, or the turn ended first.
      "skipped",
    ]),
    answers: Answers.nullable(),
  }),
  /** One of the agent's hooks, when it blocked something, failed or has a message. */
  z.object({
    type: z.literal("hook"),
    id: z.string(),
    outcome: z.enum(["blocked", "failed", "message"]),
    /** Written for the person, such as "A hook stopped this message". */
    title: z.string(),
    /** The agent's own name for when it ran, such as "PreToolUse". */
    event: z.string(),
    /** What ran, when the agent says. */
    command: z.string().nullable(),
    /** What the hook said. */
    text: z.string(),
  }),
  /** The message above it waits: the agent would leave these hooks out, as the person hasn't trusted them. */
  z.object({
    type: z.literal("trust"),
    id: z.string(),
    hooks: z.array(Hook).min(1),
    state: z.enum([
      "waiting",
      "trusted",
      // Sent without them.
      "skipped",
      // The person pressed Stop, or FlowADE closed: the message wasn't sent.
      "dropped",
    ]),
  }),
  z.object({
    type: z.literal("notice"),
    id: z.string(),
    kind: NoticeKind,
    title: z.string(),
    detail: z.string(),
    /** For usage limits: when the limit resets, as an ISO time. */
    resetsAt: z.string().nullable(),
    /** A link the notice points at, such as a pull request. */
    url: z.string().nullable().optional(),
    /** When what the notice reports happened, if not when it was added. */
    at: z.string().nullable().optional(),
    /** More to read, such as the summary a compaction left. */
    body: z.string().optional(),
    /** For a sub thread: which one, and whether this thread's agent has heard of it. */
    threadId: z.string().optional(),
    told: z.boolean().optional(),
    /** For a handoff: the names of the agents before and after it. */
    handoff: z.object({ from: z.string(), to: z.string() }).optional(),
  }),
]);
export type Item = z.infer<typeof Item>;
export type ItemOf<T extends Item["type"]> = Extract<Item, { type: T }>;

/** What the host sends as `thread.event` while a thread changes. */
export const ThreadEvent = z.discriminatedUnion("type", [
  z.object({ type: z.literal("item"), item: Item }),
  z.object({ type: z.literal("delta"), id: z.string(), text: z.string() }),
  z.object({ type: z.literal("thread"), thread: Thread }),
  /** A step the agent is still writing, such as an edit. Its item comes once it is written. `files` are the design files a command names so far. */
  z.object({ type: z.literal("step"), kind: ToolKind, target: z.string().nullable(), files: z.array(z.string()).optional() }),
]);
export type ThreadEvent = z.infer<typeof ThreadEvent>;

export const ThreadEventMessage = z.object({ threadId: z.string(), event: ThreadEvent });

/** `note.changed`: a note's row changed, or it was deleted. */
export const NoteChangedMessage = z.object({ note: Note, deleted: z.boolean() });
/** `folders.changed`: folders were made, renamed, moved or deleted. Carries every folder. */
export const FoldersChangedMessage = z.object({ folders: z.array(NoteFolder) });
/** `note.update`: a Yjs update for open editors. `origin` is the editor that made it, or "host". */
export const NoteUpdateMessage = z.object({ id: z.string(), update: z.string(), origin: z.string() });
/** `themes.changed`: an artifact theme was saved or deleted, or another became the default. */
export const ThemesChangedMessage = Themes;
/** `artifact.changed`: an artifact was saved, changed or deleted. */
export const ArtifactChangedMessage = z.object({ artifact: Artifact, deleted: z.boolean() });
/** `document.changed`: a document was written, changed or deleted. `fresh` is one an agent just wrote, and `byAgent` has its changes too. */
export const DocumentChangedMessage = z.object({ document: Document, deleted: z.boolean(), fresh: z.boolean(), byAgent: z.boolean() });

/** A session a provider's CLI ran on this device, outside FlowADE. */
export const FoundSession = z.object({
  providerId: z.string(),
  /** The provider's own session or thread id. An imported thread resumes it. */
  id: z.string(),
  title: z.string(),
  cwd: z.string(),
  branch: z.string().nullable(),
  model: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  /** The size of the session's log on disk, as a hint of how long it ran. */
  bytes: z.number().nullable(),
});
export type FoundSession = z.infer<typeof FoundSession>;

/** Found sessions that ran in one folder, and the project they would join. */
export const ImportFolder = z.object({
  path: z.string(),
  /**
   * The project that has this folder (or one above it). Null when none does: its
   * sessions can still join a project the person picks, and resume in that project's folder.
   */
  projectId: z.string().nullable(),
  /** The folder belongs to another app that runs agents, such as Raycast. */
  elsewhere: z.boolean().default(false),
  sessions: z.array(FoundSession),
});
export type ImportFolder = z.infer<typeof ImportFolder>;

export const ImportScan = z.object({
  folders: z.array(ImportFolder),
  /** Sessions found per provider, imported or not. */
  found: z.array(z.object({ providerId: z.string(), count: z.number() })),
  /** Already threads in FlowADE, started here or imported before. */
  alreadyIn: z.number(),
  /** Left out because their folder no longer exists. */
  gone: z.number(),
});
export type ImportScan = z.infer<typeof ImportScan>;

export const Model = z.object({
  id: z.string(),
  name: z.string(),
  /** False when the signed-in plan doesn't include it. */
  available: z.boolean(),
  isDefault: z.boolean(),
  /** One short line on what it's for, from the provider. */
  hint: z.string().default(""),
  /** A pinned earlier version, listed under Older models rather than at the top. */
  older: z.boolean().default(false),
  /** The effort levels it takes, lowest first. Empty when it has no effort setting. */
  efforts: z.array(Effort).default([]),
  /** The level it uses when none is chosen, when the provider says. */
  defaultEffort: Effort.nullable().default(null),
});
export type Model = z.infer<typeof Model>;

export const BranchChoice = z.discriminatedUnion("kind", [
  // Work in the project folder as it is checked out.
  z.object({ kind: z.literal("current") }),
  // A new worktree with its own branch, made from `base`.
  z.object({ kind: z.literal("worktree"), base: z.string().nullable() }),
  // A worktree of an existing branch.
  z.object({ kind: z.literal("existing"), name: z.string() }),
]);
export type BranchChoice = z.infer<typeof BranchChoice>;

export const ChangedFile = z.object({
  path: z.string(),
  /** What it was called before, when it was renamed. */
  from: z.string().nullable(),
  status: z.enum(["added", "modified", "deleted", "renamed", "untracked"]),
  added: z.number(),
  removed: z.number(),
  /** Hunks only, with Git's marks for a missing new line at the end. Empty for binary files and ones too long to show. */
  patch: z.string(),
  binary: z.boolean(),
  tooLong: z.boolean(),
  /** True when this thread's transcript shows it changed the file. */
  byThread: z.boolean(),
  /** For what is in the project's design folder: its path in there, such as "checkout/pages/Cart.html". Null for code. */
  design: z.string().nullable(),
});
export type ChangedFile = z.infer<typeof ChangedFile>;

export const More = z.object({ code: z.number(), design: z.number() });
export type More = z.infer<typeof More>;

/** Something in a folder, for the Code section's list. */
export const FileEntry = z.object({
  name: z.string(),
  folder: z.boolean(),
  /** Git is told to leave it out. */
  ignored: z.boolean(),
});
export type FileEntry = z.infer<typeof FileEntry>;

/** What Git says happened to a file since the last commit. */
export const FileMark = ChangedFile.pick({ path: true, status: true });
export type FileMark = z.infer<typeof FileMark>;

export const FileContent = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("text"), text: z.string(), version: z.string() }),
  z.object({ kind: z.literal("image"), type: z.string(), base64: z.string() }),
  /** Not text, or not in UTF-8. Editing it here would spoil it. */
  z.object({ kind: z.literal("binary"), bytes: z.number() }),
  z.object({ kind: z.literal("large"), bytes: z.number() }),
  z.object({ kind: z.literal("gone") }),
]);
export type FileContent = z.infer<typeof FileContent>;

/** `files.changed`: something in a watched folder changed. No paths means anything may have. `git` is for a commit or checkout. */
export const FilesChangedMessage = z.object({ root: z.string(), paths: z.array(z.string()).nullable(), git: z.boolean() });
export type FilesChanged = z.infer<typeof FilesChangedMessage>;

/** Whose changes: a thread's, where it works, or those in a project's folder. */
export const ChangesAt = z.object({ threadId: z.string().nullable(), root: z.string().nullable() });
export type ChangesAt = z.infer<typeof ChangesAt>;

/** Which changes to show the designs of. For a pull request, `first` is its oldest commit, and `from` leaves out what came before it. */
export const ShotsOf = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("work") }),
  z.object({ kind: z.literal("commit"), sha: z.string() }),
  z.object({ kind: z.literal("branch") }),
  z.object({ kind: z.literal("pull"), number: z.number().int(), base: z.string(), sha: z.string(), first: z.string().nullable(), from: z.string().nullable() }),
]);
export type ShotsOf = z.infer<typeof ShotsOf>;

export const Commit = z.object({ sha: z.string(), short: z.string(), title: z.string(), by: z.string(), at: z.string() });
export type Commit = z.infer<typeof Commit>;

/** A file that main changed too. `places` are the lines both changed, with those before and after for a look around. */
export const Clash = z.object({
  path: z.string(),
  /** One side deleted it, so it is kept or not as a whole. */
  gone: z.enum(["main", "yours"]).nullable(),
  places: z.array(z.object({ line: z.number(), before: z.string(), main: z.string(), yours: z.string(), after: z.string() })),
});
export type Clash = z.infer<typeof Clash>;

export const Changes = z.object({
  isRepo: z.boolean(),
  /** The folder isn't there any more, such as a worktree that was tidied up. */
  gone: z.boolean(),
  /** The top of the repository. The files' paths are from there. */
  top: z.string(),
  branch: z.string().nullable(),
  /** The branch pull requests target, such as main. */
  baseBranch: z.string().nullable(),
  hasRemote: z.boolean(),
  files: z.array(ChangedFile),
  /** How many more files changed than are listed, of the code and of the designs. */
  more: More,
  /** What this branch adds to the base, newest first. On the base itself, what isn't pushed. */
  commits: z.array(Commit),
  /** Commits on this branch that the remote doesn't have yet; -1 when it has never been pushed. */
  unpushed: z.number(),
  /** Commits that others pushed to this branch, and to the base, as of the last time they were fetched. */
  behind: z.number(),
  behindBase: z.number(),
  /** While the branch is being updated: what is left to put together. */
  clashes: z.array(Clash).nullable(),
});
export type Changes = z.infer<typeof Changes>;

/** What goes in a commit: whole files, or with `keep` some of a file's changes, as they were in `patch`. */
export const CommitPick = z.object({ path: z.string(), from: z.string().nullable(), patch: z.string().optional(), keep: z.array(z.number()).optional() });
export type CommitPick = z.infer<typeof CommitPick>;

export const Remark = z.object({ id: z.string(), by: z.string(), at: z.string(), text: z.string() });
export const PullTalk = z.object({
  id: z.string(),
  path: z.string(),
  /** Null when the line isn't there any more. */
  line: z.number().nullable(),
  side: z.enum(["was", "now"]),
  settledBy: z.string().nullable(),
  settled: z.boolean(),
  remarks: z.array(Remark),
});
export type PullTalk = z.infer<typeof PullTalk>;

export const PullRequest = z.object({
  id: z.string(),
  number: z.number(),
  url: z.string(),
  title: z.string(),
  body: z.string(),
  state: z.enum(["draft", "open", "merged", "closed"]),
  by: z.string(),
  mine: z.boolean(),
  /** GitHub waits for the person's review. */
  wantsYou: z.boolean(),
  head: z.string(),
  base: z.string(),
  sha: z.string(),
  createdAt: z.string(),
  merged: z.object({ by: z.string(), at: z.string(), sha: z.string() }).nullable(),
  checks: z.array(z.object({ name: z.string(), is: z.enum(["ok", "bad", "wait"]), says: z.string(), url: z.string().nullable(), run: z.string().nullable(), job: z.string().nullable() })),
  reviews: z.array(z.object({ by: z.string(), is: z.enum(["approved", "changes", "waiting", "commented"]), text: z.string() })),
  talks: z.array(PullTalk),
  commits: z.array(Commit),
  files: z.number(),
  /** GitHub would let it be merged now, by the person. */
  canMerge: z.boolean(),
  clashes: z.boolean(),
  /** The person's own name on GitHub, to tell their review from the others. */
  me: z.string(),
  /** What was said about all of it, oldest first. */
  said: z.array(Remark),
  /** The person's last review, to take back. */
  myReview: z.string().nullable(),
  labels: z.array(z.string()),
  /** It merges by itself once it is ready. */
  auto: z.boolean(),
  /** What the person's account lets them do with it. */
  can: z.object({ write: z.boolean(), edit: z.boolean(), auto: z.boolean(), update: z.boolean(), close: z.boolean(), reopen: z.boolean() }),
  ways: z.array(z.enum(["squash", "merge", "rebase"])),
});
export type PullRequest = z.infer<typeof PullRequest>;

/** Whether GitHub can be used from a folder, through its own command, gh. */
export const GitHubState = z.enum(["ok", "missing", "signedOut", "elsewhere"]);

export const PullListed = z.object({
  number: z.number(),
  url: z.string(),
  title: z.string(),
  by: z.string(),
  head: z.string(),
  updatedAt: z.string(),
  mine: z.boolean(),
  wantsYou: z.boolean(),
  draft: z.boolean(),
  checks: z.enum(["ok", "bad", "wait"]).nullable(),
  clashes: z.boolean(),
  canMerge: z.boolean(),
  /** Who asked for changes, and whose review it still waits for. */
  changes: z.array(z.string()),
  asked: z.array(z.string()),
  /** Comments on lines that aren't settled. */
  talks: z.number(),
});
export type PullListed = z.infer<typeof PullListed>;

/** Something the person does with a pull request, from its menu or the bottom of it. */
export const PullAct = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("comment"), text: z.string().trim().min(1) }),
  z.object({ kind: z.literal("close") }),
  z.object({ kind: z.literal("reopen") }),
  z.object({ kind: z.literal("draft") }),
  /** Merges by itself once it is ready, or not any more. */
  z.object({ kind: z.literal("auto"), way: z.enum(["squash", "merge", "rebase"]), sha: z.string() }),
  z.object({ kind: z.literal("stopAuto") }),
  z.object({ kind: z.literal("update"), sha: z.string() }),
  z.object({ kind: z.literal("label"), name: z.string().min(1), on: z.boolean() }),
  z.object({ kind: z.literal("base"), name: z.string().min(1) }),
  z.object({ kind: z.literal("takeBack"), review: z.string() }),
]);
export type PullAct = z.infer<typeof PullAct>;

/** A comment on lines of someone's pull request, waiting to be sent with the review. */
export const ReviewComment = z.object({ path: z.string(), line: z.number(), start: z.number().nullable(), side: z.enum(["was", "now"]), text: z.string().min(1) });
export type ReviewComment = z.infer<typeof ReviewComment>;

// ── Inbox ───────────────────────────────────────────────────────────────────

/** Where an Inbox item comes from. Every part of the app posts to the same Inbox. */
export const InboxSource = z.object({
  kind: z.enum(["thread", "project", "note", "design", "import", "device", "sync"]),
  /** The thread, project, note or design it is about, when there is one. */
  id: z.string().nullable(),
  /** Its name as the row shows it. */
  label: z.string(),
});
export type InboxSource = z.infer<typeof InboxSource>;

export const InboxKind = z.enum([
  // Something waits on a yes or no, answered in the row.
  "approval",
  // Something asked the person a question, answered with Reply or by picking a choice.
  "question",
  // Something stopped or broke and needs a look.
  "problem",
  // Work finished: a thread's turn, an import, a frame that updated.
  "finished",
  // Anything else worth knowing about.
  "update",
]);
export type InboxKind = z.infer<typeof InboxKind>;

export const InboxItem = z.object({
  id: z.string(),
  spaceId: z.string(),
  source: InboxSource,
  projectId: z.string().nullable(),
  kind: InboxKind,
  title: z.string(),
  detail: z.string(),
  /** Detail is code, such as a command, and shows in mono. */
  mono: z.boolean(),
  /** What the row's actions need, such as an approval id. Questions with choices are JSON in `questions`. */
  data: z.record(z.string(), z.string()),
  createdAt: z.string(),
  updatedAt: z.string(),
  readAt: z.string().nullable(),
  /** Set once an approval or question is answered, or the problem went away. */
  resolvedAt: z.string().nullable(),
});
export type InboxItem = z.infer<typeof InboxItem>;

// ── Search ──────────────────────────────────────────────────────────────────

/** The kinds of thing ⌘K finds. Asking for threads also finds the messages in them. */
export const SearchKind = z.enum(["thread", "design", "file", "note", "message"]);
export type SearchKind = z.infer<typeof SearchKind>;

/**
 * What narrows a search. A filter a kind has no answer for leaves that kind out:
 * status, author, provider and branch are about threads, so designs, notes and files drop out.
 */
export const SearchFilters = z.object({
  status: z.array(z.enum(["needsYou", "running", "idle", "done"])).optional(),
  by: z.enum(["me", "agent"]).optional(),
  provider: z.string().optional(),
  branch: z.string().optional(),
  /** ISO time. Only things from then on. */
  after: z.string().optional(),
});
export type SearchFilters = z.infer<typeof SearchFilters>;

/**
 * One result. Text that matched is wrapped in \u0002 and \u0003, so the UI can bold it.
 */
export const SearchHit = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("thread"), threadId: z.string(), projectId: z.string(), title: z.string(), at: z.string() }),
  z.object({
    kind: z.literal("message"),
    threadId: z.string(),
    projectId: z.string(),
    itemId: z.string(),
    role: z.enum(["user", "agent"]),
    snippet: z.string(),
    at: z.string(),
  }),
  z.object({
    kind: z.literal("note"),
    noteId: z.string(),
    projectId: z.string(),
    title: z.string(),
    snippet: z.string(),
    at: z.string(),
  }),
  z.object({
    kind: z.literal("design"),
    projectId: z.string(),
    canvasId: z.string(),
    of: z.enum(["design", "page", "component"]),
    /** The page or component. Null for a whole design. */
    frameId: z.string().nullable(),
    name: z.string(),
    /** The design it is in. */
    design: z.string(),
    /** What it says around the words. Empty when only its name matched. */
    snippet: z.string(),
    at: z.string(),
  }),
  z.object({
    kind: z.literal("file"),
    projectId: z.string(),
    /** The repo folder the path is relative to. */
    root: z.string(),
    path: z.string(),
    /** Null when only the file's name matched. */
    line: z.number().nullable(),
    text: z.string(),
  }),
]);
export type SearchHit = z.infer<typeof SearchHit>;

export const methods = {
  "host.ping": {
    params: z.object({}),
    result: z.object({ version: z.string(), pid: z.number() }),
  },
  "providers.list": {
    params: z.object({ force: z.boolean().optional() }),
    result: ProviderList,
  },
  "providers.signIn": {
    params: z.object({ id: z.string() }),
    result: SignInCommand,
  },
  /** The newest version of a provider's CLI, when FlowADE can tell. Null when it can't. */
  "providers.latest": {
    params: z.object({ id: z.string() }),
    result: z.object({ installed: z.string().nullable(), latest: z.string().nullable(), canUpdate: z.boolean() }),
  },
  /** Updates a provider's CLI with its own updater, then rescans it. */
  "providers.update": {
    params: z.object({ id: z.string() }),
    result: z.object({ version: z.string().nullable() }),
  },
  "models.list": {
    params: z.object({ providerId: z.string() }),
    result: z.object({ models: z.array(Model) }),
  },
  /** An agent's skills and hooks, as it has them in a thread's folder, a project's, or neither. Null when FlowADE can't list them for this agent. */
  "extensions.list": {
    params: z.object({ providerId: z.string(), threadId: z.string().nullable().optional(), projectId: z.string().nullable().optional() }),
    result: z.object({ extensions: Extensions.nullable() }),
  },
  /** Lets hooks run, in the agent's own settings. Only for the version the person saw. */
  "extensions.trust": {
    params: z.object({ providerId: z.string(), projectId: z.string().nullable(), hooks: z.array(z.object({ id: z.string(), version: z.string() })).min(1) }),
    result: z.object({}),
  },
  "projects.list": {
    params: z.object({}),
    result: z.object({ projects: z.array(Project) }),
  },
  /** Opens a folder as a project, or returns the project that already has it. */
  "projects.open": {
    params: z.object({ path: z.string() }),
    result: Project,
  },
  /** Clones a repository into a new folder inside `into`, and opens that as a project. */
  "projects.clone": {
    params: z.object({ url: z.string().min(1), into: z.string().min(1) }),
    result: Project,
  },
  /** Makes an empty folder with a Git repository in it, inside `into`, and opens that as a project. */
  "projects.start": {
    params: z.object({ name: z.string().min(1), into: z.string().min(1) }),
    result: Project,
  },
  "projects.create": {
    params: z.object({ name: z.string().min(1), color: z.string(), folders: z.array(z.string()).min(1) }),
    result: Project,
  },
  "projects.update": {
    params: z.object({
      id: z.string(),
      name: z.string().min(1).optional(),
      color: z.string().optional(),
      folders: z.array(z.string()).min(1).optional(),
    }),
    result: Project,
  },
  /** Everything in settings.json (host/src/settings.ts). */
  "settings.get": { params: z.object({}), result: SettingsState },
  /** Changes some of them. Refused while the file has a mistake in it, so what the person wrote isn't lost. */
  "settings.set": { params: SettingsPatch, result: SettingsState },
  /** Saves the file as the person wrote it. Refused when it has a mistake. */
  "settings.write": { params: z.object({ text: z.string() }), result: SettingsState },
  /** Writes the last settings that worked over a file with a mistake. */
  "settings.repair": { params: z.object({}), result: SettingsState },
  "external.get": {
    params: z.object({}),
    result: z.object({
      settings: ExternalSettings,
      /** The command an outside CLI runs to reach the server. */
      command: z.string(),
      clients: z.array(ExternalClient),
    }),
  },
  "external.set": {
    params: ExternalSettings.partial(),
    result: ExternalSettings,
  },
  /** The desktop app's answer to a `desktop.call` notification (host/src/desktop.ts). */
  "desktop.reply": {
    params: z.object({ id: z.string(), result: z.unknown().optional(), error: z.string().optional() }),
    result: z.object({}),
  },
  /** Everything on a project's board, which is made when it is first asked for. */
  "board.get": {
    params: z.object({ projectId: z.string() }),
    result: Board,
  },
  "cards.create": {
    params: z.object({ projectId: z.string(), title: z.string(), body: z.string().optional(), tagIds: z.array(z.string()).optional() }),
    result: Card,
  },
  /** `give` and `take` are ids of tags. A tag of a type that a card has one of takes the place of the last. */
  "cards.update": {
    params: z.object({
      id: z.string(),
      title: z.string().optional(),
      body: z.string().optional(),
      give: z.array(z.string()).optional(),
      take: z.array(z.string()).optional(),
      /** Puts it before this card, or at the end with null. */
      before: z.string().nullable().optional(),
    }),
    result: Card,
  },
  "cards.delete": {
    params: z.object({ id: z.string() }),
    result: z.object({}),
  },
  "cards.undelete": {
    params: z.object({ id: z.string() }),
    result: Card,
  },
  /** Sends a card to the thread it has, to be worked on. For one without, `threads.create` takes a `cardId`. */
  "cards.start": {
    params: z.object({ id: z.string() }),
    result: Card,
  },
  /** What happened to a card, the last first. */
  "cards.history": {
    params: z.object({ id: z.string() }),
    result: z.object({ events: z.array(CardEvent) }),
  },
  "tags.create": {
    params: z.object({ projectId: z.string(), typeId: z.string(), name: z.string(), color: TagColor.optional() }),
    result: CardTag,
  },
  "tags.update": {
    params: z.object({ id: z.string(), name: z.string().optional(), color: TagColor.optional() }),
    result: CardTag,
  },
  "tags.delete": {
    params: z.object({ id: z.string() }),
    result: z.object({}),
  },
  /** `many`: a card can have any number of its tags. */
  "tagTypes.create": {
    params: z.object({ projectId: z.string(), name: z.string(), many: z.boolean().optional() }),
    result: TagType,
  },
  "tagTypes.delete": {
    params: z.object({ id: z.string() }),
    result: z.object({}),
  },
  "notes.list": {
    params: z.object({ projectId: z.string().nullable().optional(), query: z.string().optional() }),
    result: z.object({ notes: z.array(Note) }),
  },
  "notes.history": {
    params: z.object({ id: z.string() }),
    result: z.object({ versions: z.array(NoteVersion) }),
  },
  /** Puts a note back the way a version had it, which also undoes a deletion. */
  "notes.restore": {
    params: z.object({ id: z.string(), versionId: z.string() }),
    result: Note,
  },
  "notes.create": {
    params: z.object({
      projectId: z.string().nullable().optional(),
      title: z.string().optional(),
      folderId: z.string().nullable().optional(),
    }),
    result: Note,
  },
  "folders.list": {
    params: z.object({}),
    result: z.object({ folders: z.array(NoteFolder) }),
  },
  "folders.create": {
    params: z.object({ projectId: z.string(), name: z.string(), parentId: z.string().nullable().optional() }),
    result: NoteFolder,
  },
  /** Renames a folder, or moves it into another one (null: the top of the project). */
  "folders.set": {
    params: z.object({ id: z.string(), name: z.string().optional(), parentId: z.string().nullable().optional() }),
    result: NoteFolder,
  },
  /** Deletes a folder. What was in it moves up to where the folder was. */
  "folders.delete": {
    params: z.object({ id: z.string() }),
    result: z.object({}),
  },
  /** A note with its Yjs document, base64, for the editor to bind to. */
  "notes.open": {
    params: z.object({ id: z.string() }),
    result: z.object({ note: Note, state: z.string() }),
  },
  /**
   * A Yjs update from an editor, base64. `clientId` names the editor, so the update
   * isn't sent back to it as a `note.update` event.
   */
  "notes.edit": {
    params: z.object({ id: z.string(), update: z.string(), clientId: z.string() }),
    result: Note,
  },
  /** Changes a note's title, project, folder or pin. A new project takes it out of its folder. */
  "notes.set": {
    params: z.object({
      id: z.string(),
      title: z.string().optional(),
      projectId: z.string().nullable().optional(),
      folderId: z.string().nullable().optional(),
      pinned: z.boolean().optional(),
    }),
    result: Note,
  },
  /** Deletes a note. It can be brought back from its history. */
  "notes.delete": {
    params: z.object({ id: z.string() }),
    result: z.object({}),
  },
  /** Brings back a note deleted moments ago, as it was. */
  "notes.undelete": {
    params: z.object({ id: z.string() }),
    result: Note,
  },
  /** Shows a folder or file in Finder (or the platform's file manager), opens it in its app, or opens a terminal there. */
  "system.open": {
    params: z.object({ path: z.string(), in: z.enum(["finder", "terminal", "app"]) }),
    result: z.object({}),
  },
  /** The threads linked to a note. */
  "links.forNote": {
    params: z.object({ noteId: z.string() }),
    result: z.object({ links: z.array(Link) }),
  },
  "artifacts.list": {
    params: z.object({ noteId: z.string() }),
    result: z.object({ artifacts: z.array(Artifact) }),
  },
  /** One artifact, ready to run. Null when it is gone. */
  "artifacts.get": { params: z.object({ id: z.string() }), result: z.object({ artifact: Artifact.nullable() }) },
  /**
   * Asks an agent to build an artifact for a note, or to change one. `id` is the id
   * the editor gave the artifact's block. A new artifact starts a thread in the note's
   * project (or `projectId` when the note has none); a change goes to its thread.
   */
  "artifacts.ask": {
    params: z.object({
      id: z.string(),
      noteId: z.string(),
      prompt: z.string().min(1),
      providerId: z.string().optional(),
      model: z.string().nullable().optional(),
      projectId: z.string().optional(),
    }),
    result: z.object({ artifact: Artifact, thread: Thread }),
  },
  /** Picks an artifact's theme. Null uses the default one. */
  "artifacts.setTheme": {
    params: z.object({ id: z.string(), themeId: z.string().nullable() }),
    result: Artifact,
  },
  /** The documents of every project, newest first. */
  "documents.list": { params: z.object({}), result: z.object({ documents: z.array(Document) }) },
  /** What a document says, in its newest version or the one asked for, with a list of all of them, newest first. Null when it is gone. */
  "documents.get": {
    params: z.object({ id: z.string(), version: z.number().optional() }),
    result: z.object({ body: z.string(), versions: z.array(DocumentVersion) }).nullable(),
  },
  /** Makes an earlier version the newest one again. Those in between are kept. */
  "documents.restore": { params: z.object({ id: z.string(), version: z.number() }), result: Document },
  "documents.delete": { params: z.object({ id: z.string() }), result: z.object({}) },
  /** Brings back a document that was deleted. */
  "documents.undelete": { params: z.object({ id: z.string() }), result: Document },
  /** Every canvas in the projects' folders, read from their files. */
  "design.list": { params: z.object({}), result: z.object({ canvases: z.array(Canvas) }) },
  /** `root` is one of the project's folders. `template` is for its styles, when it has none yet (design-templates.ts). */
  "design.create": {
    params: z.object({ projectId: z.string(), root: z.string(), name: z.string().min(1), template: z.string().optional(), folderId: z.string().nullable().optional() }),
    result: Canvas,
  },
  "design.folders": { params: z.object({}), result: z.object({ folders: z.array(DesignFolder) }) },
  "design.createFolder": {
    params: z.object({ projectId: z.string(), root: z.string(), name: z.string(), parentId: z.string().nullable().optional() }),
    result: DesignFolder,
  },
  /** Renames a folder, or moves it into another one (null: the top). */
  "design.setFolder": {
    params: z.object({ id: z.string(), name: z.string().optional(), parentId: z.string().nullable().optional() }),
    result: DesignFolder,
  },
  /** Deletes a folder. What was in it moves up to where the folder was. */
  "design.deleteFolder": { params: z.object({ id: z.string() }), result: z.object({}) },
  /** Lists a design in a folder, or in none. */
  "design.move": { params: z.object({ id: z.string(), folderId: z.string().nullable() }), result: Canvas },
  /**
   * Changes the folders a design's pages, or the components, are listed in. No file moves. What is in a
   * folder that goes, and isn't put anywhere, moves up to where that folder was.
   */
  "design.arrange": {
    params: z.object({
      id: z.string(),
      add: z.array(z.object({ id: z.string().regex(/^[\w-]+$/), name: z.string(), parentId: z.string().nullable() })).optional(),
      set: z.array(z.object({ id: z.string(), name: z.string().optional(), parentId: z.string().nullable().optional() })).optional(),
      remove: z.array(z.string()).optional(),
      /** The folder each of these frames goes in. */
      put: z.record(z.string(), z.string().nullable()).optional(),
    }),
    result: Canvas,
  },
  /** Has a small model sort what is in no folder by what it is for. */
  "design.sort": { params: z.object({ id: z.string() }), result: Canvas },
  /**
   * Has a small model find designs, pages and components by what is meant. `from` is the search
   * that asks: something newer from it stops what it asked before. `asked` is false when no model answered.
   */
  "design.find": {
    params: z.object({ text: z.string().min(1).max(300), projectId: z.string().nullable(), from: z.enum(["list", "jump"]) }),
    result: z.object({ hits: z.array(SearchHit), asked: z.boolean() }),
  },
  /** The tokens a folder's designs share, design/styles.css, and how often each is used. */
  "design.styles": { params: z.object({ projectId: z.string(), root: z.string() }), result: DesignStyles },
  /** Writes them. Refused when the file isn't what `was` says, so an agent's edit isn't lost. */
  "design.saveStyles": {
    params: z.object({ projectId: z.string(), root: z.string(), css: z.string().max(500_000), was: z.string() }),
    result: DesignStyles,
  },
  /** Renames a token, and everywhere the folder's designs use it. */
  "design.renameToken": {
    params: z.object({ projectId: z.string(), root: z.string(), from: z.string(), to: z.string() }),
    result: DesignStyles,
  },
  /** Changes a page or component by hand. `file` is its path in the design folder. Says what the file was and is, to undo it, and the number of the last edit's element. */
  "design.edit": {
    params: z.object({ projectId: z.string(), root: z.string(), file: z.string(), edits: z.array(DesignEdit).min(1) }),
    result: z.object({ before: z.string(), after: z.string(), n: z.number().nullable() }),
  },
  /** Puts a file back to how it was. Refused when it isn't what `was` says anymore. */
  "design.putBack": {
    params: z.object({ projectId: z.string(), root: z.string(), file: z.string(), text: z.string(), was: z.string() }),
    result: z.object({}),
  },
  "design.rename": { params: z.object({ id: z.string(), name: z.string().min(1) }), result: Canvas },
  /** Places a frame, or puts one back that was taken off. */
  "design.saveFrame": { params: z.object({ id: z.string(), frame: CanvasFrame }), result: Canvas },
  /** Takes a frame off the canvas. Its file stays. */
  "design.removeFrame": { params: z.object({ id: z.string(), frameId: z.string() }), result: Canvas },
  /** Takes the design's folder out of the project. FlowADE keeps it, so it can come back. */
  "design.delete": { params: z.object({ id: z.string() }), result: z.object({}) },
  "design.restore": { params: z.object({ id: z.string() }), result: z.object({}) },
  /** The comments on a canvas that aren't resolved, oldest first. */
  "comments.list": { params: z.object({ canvasId: z.string() }), result: z.object({ comments: z.array(DesignComment) }) },
  "comments.create": { params: z.object({ pin: DesignPin, text: z.string().trim().min(1) }), result: DesignComment },
  "comments.reply": { params: z.object({ id: z.string(), text: z.string().trim().min(1) }), result: DesignComment },
  "comments.resolve": { params: z.object({ id: z.string(), resolved: z.boolean() }), result: DesignComment },
  "comments.delete": { params: z.object({ id: z.string() }), result: z.object({}) },
  /** A file of a design by its address, for the page that shows it. Null when there is none. */
  "design.file": {
    params: z.object({ address: z.string() }),
    result: z.object({ file: z.object({ type: z.string(), base64: z.string() }).nullable() }),
  },
  "themes.list": { params: z.object({}), result: Themes },
  /** Saves one of the person's themes, or makes one when the id is new. */
  "themes.save": { params: ArtifactTheme.omit({ builtIn: true }), result: Themes },
  /** Deletes one of the person's themes. Artifacts that used it go back to the default. */
  "themes.delete": { params: z.object({ id: z.string() }), result: Themes },
  "themes.setDefault": { params: z.object({ id: z.string() }), result: Themes },
  "artifacts.delete": {
    params: z.object({ id: z.string() }),
    result: z.object({}),
  },
  /** What a thread is linked to, with each note's title. */
  "links.forThread": {
    params: z.object({ threadId: z.string() }),
    result: z.object({ links: z.array(Link.extend({ title: z.string() })) }),
  },
  /** Answers an approval row from the Inbox, whether a thread or an outside agent asked. */
  "inbox.respond": {
    params: z.object({ id: z.string(), decision: Decision }),
    result: z.object({}),
  },
  /** Deletes a project and its threads. Its folders and the providers' sessions stay on disk. */
  "projects.delete": {
    params: z.object({ id: z.string() }),
    result: z.object({}),
  },
  /** Deletes a thread and its transcript. The provider's session and any worktree stay on disk. */
  "threads.delete": {
    params: z.object({ id: z.string() }),
    result: z.object({}),
  },
  /** The working changes in a thread's folder, with what the thread itself touched. */
  "files.list": {
    params: z.object({ root: z.string(), path: z.string() }),
    result: z.object({ entries: z.array(FileEntry) }),
  },
  "files.marks": {
    params: z.object({ root: z.string() }),
    result: z.object({ marks: z.array(FileMark) }),
  },
  "files.find": {
    params: z.object({ roots: z.array(z.string()), text: z.string() }),
    result: z.object({ files: z.array(z.object({ root: z.string(), path: z.string() })) }),
  },
  "files.read": {
    params: z.object({ root: z.string(), path: z.string() }),
    result: FileContent,
  },
  /** The file as the last commit has it, or null when it isn't in it. */
  "files.committed": {
    params: z.object({ root: z.string(), path: z.string() }),
    result: z.object({ text: z.string().nullable() }),
  },
  /** `version` is the one that was edited, or null for a file that isn't there. `saved` is null when the disk holds another. */
  "files.write": {
    params: z.object({ root: z.string(), path: z.string(), text: z.string(), version: z.string().nullable() }),
    result: z.object({ saved: z.string().nullable() }),
  },
  "files.create": {
    params: z.object({ root: z.string(), path: z.string().min(1), folder: z.boolean() }),
    result: z.object({}),
  },
  "files.move": {
    params: z.object({ root: z.string(), from: z.string().min(1), to: z.string().min(1) }),
    result: z.object({}),
  },
  /** Where something about to be deleted is, for the desktop app to put in the Trash. */
  "files.locate": {
    params: z.object({ root: z.string(), path: z.string().min(1) }),
    result: z.object({ file: z.string() }),
  },
  /** The project folders to watch from now on. `files.changed` says when something in one does. */
  "files.watch": {
    params: z.object({ roots: z.array(z.string()) }),
    result: z.object({}),
  },
  "git.changes": { params: z.object({ at: ChangesAt }), result: Changes },
  /** What a commit, or with "branch" all of them together, changed. */
  "git.diff": { params: z.object({ at: ChangesAt, of: z.string() }), result: z.object({ files: z.array(ChangedFile), more: More }) },
  /** The design folder as it was and as it is: where to show each from, such as "/3f…/", the sizes of the pages, and which pages each of `components` is on. */
  "git.designs": {
    params: z.object({ at: ChangesAt, of: ShotsOf, slugs: z.array(z.string().regex(/^[\w-][\w. -]*$/)).max(100), components: z.array(z.string()) }),
    result: z.object({ was: z.string().nullable(), now: z.string().nullable(), sizes: z.record(z.string(), z.object({ width: z.number(), height: z.number() })), on: z.record(z.string(), z.array(z.string())) }),
  },
  /** A changed file as it was and as it is, for the lines a diff leaves out. */
  "git.lines": {
    params: z.object({ at: ChangesAt, path: z.string(), from: z.number().int().min(1), to: z.number().int().min(1) }),
    result: z.object({ lines: z.array(z.string()), last: z.boolean() }),
  },
  "git.commit": {
    params: z.object({ at: ChangesAt, message: z.string().trim().min(1), picks: z.array(CommitPick).min(1), push: z.boolean() }),
    /** `unsent` says why it couldn't be pushed. The commit is there all the same. */
    result: z.object({ sha: z.string(), branch: z.string().nullable(), unsent: z.string().nullable() }),
  },
  /** Types over one line of a file, which has to still say `was`. */
  "git.editLine": { params: z.object({ at: ChangesAt, path: z.string(), line: z.number().int().min(1), was: z.string(), text: z.string() }), result: z.object({}) },
  /** Puts one change, or all of a file, back as it was in the last commit. `undo` brings it back with git.restore. */
  "git.putBack": {
    params: z.object({ at: ChangesAt, path: z.string(), patch: z.string(), change: z.number() }),
    result: z.object({ undo: z.object({ path: z.string(), was: z.string(), text: z.string() }) }),
  },
  "git.restore": { params: z.object({ at: ChangesAt, path: z.string(), was: z.string(), text: z.string() }), result: z.object({}) },
  /** A commit message, or a pull request's title and text, written by a small model from the changes. */
  "git.write": {
    params: z.object({ at: ChangesAt, what: z.enum(["commit", "pull"]), paths: z.array(z.string()).optional() }),
    result: z.object({ title: z.string(), body: z.string() }),
  },
  "git.start": { params: z.object({ at: ChangesAt }), result: z.object({}) },
  /** Makes a branch and goes to it, with what isn't committed. */
  "git.newBranch": { params: z.object({ at: ChangesAt, name: z.string().trim().min(1) }), result: z.object({}) },
  "git.push": { params: z.object({ at: ChangesAt }), result: z.object({}) },
  /** Asks the remotes what is new, and changes no files. */
  "git.fetch": { params: z.object({ at: ChangesAt }), result: Changes.pick({ branch: true, baseBranch: true, behind: true, behindBase: true }) },
  /** Gets what others pushed to this branch. `got` is how many commits, or null when the branch isn't on the remote. */
  "git.get": { params: z.object({ at: ChangesAt }), result: z.object({ branch: z.string(), got: z.number().nullable(), clashes: z.number() }) },
  /** Brings the base into this branch. `clashes` is how many files need putting together first. */
  "git.update": { params: z.object({ at: ChangesAt }), result: z.object({ clashes: z.number() }) },
  "git.stopUpdate": { params: z.object({ at: ChangesAt }), result: z.object({}) },
  /** `texts` is what each place of a file will say. `keep` is for a file one side deleted. */
  "git.finishUpdate": {
    params: z.object({ at: ChangesAt, files: z.array(z.object({ path: z.string(), texts: z.array(z.string()), places: z.array(z.string()), keep: z.boolean().nullable() })) }),
    result: z.object({ unsent: z.string().nullable() }),
  },
  /** The pull request of this branch, or the one with a number. */
  "pulls.get": { params: z.object({ at: ChangesAt, number: z.number().nullable() }), result: z.object({ github: GitHubState, pull: PullRequest.nullable() }) },
  "pulls.list": { params: z.object({ at: ChangesAt }), result: z.object({ github: GitHubState, pulls: z.array(PullListed) }) },
  /** With `since`, only what is new from that commit to `sha`. */
  "pulls.diff": { params: z.object({ at: ChangesAt, number: z.number(), since: z.object({ from: z.string(), to: z.string() }).nullable().default(null) }), result: z.object({ files: z.array(ChangedFile), more: More }) },
  /** What there is to choose from: who can be asked for a review, and the repository's labels and branches. */
  "pulls.choices": { params: z.object({ at: ChangesAt }), result: z.object({ people: z.array(z.string()), labels: z.array(z.string()), branches: z.array(z.string()) }) },
  "pulls.act": { params: z.object({ at: ChangesAt, number: z.number(), act: PullAct }), result: z.object({}) },
  /** Pushes the branch and opens a pull request with gh. */
  "pulls.open": {
    params: z.object({ at: ChangesAt, title: z.string().trim().min(1), body: z.string(), draft: z.boolean(), reviewers: z.array(z.string()) }),
    result: z.object({ number: z.number(), url: z.string() }),
  },
  "pulls.edit": { params: z.object({ at: ChangesAt, number: z.number(), title: z.string().trim().min(1), body: z.string() }), result: z.object({}) },
  "pulls.ready": { params: z.object({ at: ChangesAt, number: z.number() }), result: z.object({}) },
  "pulls.reply": { params: z.object({ at: ChangesAt, talk: z.string(), text: z.string().trim().min(1) }), result: z.object({}) },
  "pulls.settle": { params: z.object({ at: ChangesAt, talk: z.string(), settled: z.boolean() }), result: z.object({}) },
  "pulls.ask": { params: z.object({ at: ChangesAt, number: z.number(), people: z.array(z.string()).min(1) }), result: z.object({}) },
  /** The end of what a check that failed said. */
  "pulls.log": { params: z.object({ at: ChangesAt, job: z.string() }), result: z.object({ text: z.string() }) },
  "pulls.rerun": { params: z.object({ at: ChangesAt, run: z.string() }), result: z.object({}) },
  /** `sha` is the commit the person looked at. GitHub refuses when there is a newer one. */
  "pulls.merge": { params: z.object({ at: ChangesAt, number: z.number(), sha: z.string(), way: z.enum(["squash", "merge", "rebase"]) }), result: z.object({}) },
  "pulls.review": {
    params: z.object({ at: ChangesAt, number: z.number(), sha: z.string(), as: z.enum(["comment", "changes", "approve"]), text: z.string(), comments: z.array(ReviewComment) }),
    result: z.object({}),
  },
  /** Gets a pull request's commits, for a thread to start from in a worktree. */
  "pulls.fetch": { params: z.object({ at: ChangesAt, number: z.number() }), result: z.object({ ref: z.string() }) },
  /** After a merge: what is left over goes away. */
  "pulls.tidy": {
    params: z.object({ at: ChangesAt, number: z.number(), branch: z.boolean(), worktree: z.boolean(), finish: z.boolean() }),
    result: z.object({}),
  },
  "git.branches": {
    params: z.object({ path: z.string() }),
    result: z.object({ isRepo: z.boolean(), current: z.string().nullable(), branches: z.array(z.string()) }),
  },
  /** Sessions the provider CLIs ran on this device that aren't threads yet, grouped by folder. */
  "import.scan": {
    params: z.object({}),
    result: ImportScan,
  },
  /**
   * Turns found sessions into threads that resume them. `into` picks the project for a
   * session by id; otherwise its folder must belong to a project.
   */
  "import.run": {
    params: z.object({ sessions: z.array(FoundSession).min(1), into: z.record(z.string(), z.string()).optional() }),
    result: z.object({ threads: z.array(Thread) }),
  },
  /** The person looked at what can be imported; the Inbox stops pointing at it. */
  "import.seen": {
    params: z.object({}),
    result: z.object({}),
  },
  /**
   * Searches thread titles, every message, notes and the project's files. `kind`
   * narrows the hits to one kind; counts always cover every kind.
   */
  "search.query": {
    params: z.object({
      text: z.string(),
      projectId: z.string().nullable(),
      kind: SearchKind.optional(),
      filters: SearchFilters.default({}),
    }),
    result: z.object({
      hits: z.array(SearchHit),
      counts: z.record(SearchKind, z.number()),
      /** Threads whose older messages are still being indexed. */
      indexing: z.number(),
    }),
  },
  /** Lines around one in a project's file, for the search preview. */
  "search.lines": {
    params: z.object({ root: z.string(), path: z.string(), line: z.number(), around: z.number().default(6) }),
    result: z.object({ lines: z.array(z.object({ n: z.number(), text: z.string() })) }),
  },
  "threads.list": {
    params: z.object({}),
    result: z.object({ threads: z.array(Thread) }),
  },
  /** When a project's threads worked and waited on the person since `since`, oldest first, and what the running ones are on. */
  "threads.runs": {
    params: z.object({ projectId: z.string(), since: z.string() }),
    result: z.object({ runs: z.array(ThreadRun), doing: z.record(z.string(), z.string()) }),
  },
  "threads.get": {
    params: z.object({ id: z.string() }),
    result: z.object({ thread: Thread, items: z.array(Item) }),
  },
  "threads.create": {
    params: z.object({
      projectId: z.string(),
      prompt: z.string(),
      providerId: z.string(),
      model: z.string().nullable(),
      effort: Effort.nullable().optional(),
      mode: Mode,
      branch: BranchChoice,
      /** Sent to the agent ahead of the prompt but kept out of the transcript: what the person is looking at. */
      context: z.string().optional(),
      images: z.array(Attachment).optional(),
      /** The names of what was sent along from a design, which stay with the message. */
      about: z.array(z.string()).optional(),
      pin: DesignPin.optional(),
      /** Makes it a sub thread of this one. It works in the same folder, whatever `branch` says. */
      parentId: z.string().optional(),
      /** What a sub thread is told of its parent. */
      brief: z.string().optional(),
      /** The card it is to work on, which becomes the thread's. */
      cardId: z.string().optional(),
    }),
    result: Thread,
  },
  /** A brief for a sub thread, written by a small model from the parent's conversation. Empty when none can. */
  "threads.brief": {
    params: z.object({ id: z.string() }),
    result: z.object({ brief: z.string() }),
  },
  /** Keeps a pasted image, sent as base64, for a message about to be sent. */
  "attachments.save": {
    params: z.object({ data: z.string(), mime: z.string() }),
    result: Attachment,
  },
  /** Copies an image or video file that was dropped or picked. A very large image is made smaller. The app takes the stills of a video. */
  "attachments.import": {
    params: z.object({ path: z.string() }),
    result: Attachment,
  },
  /** Lets go of a copy that no message has, such as a video that can't be read. */
  "attachments.remove": {
    params: z.object({ path: z.string() }),
    result: z.object({}),
  },
  /** An attachment's bytes, to show it. Only FlowADE's own copies can be read. */
  "attachments.read": {
    params: z.object({ path: z.string() }),
    result: z.object({ data: z.string(), mime: z.string() }),
  },
  /** A follow-up. Starts a turn, or is queued behind the running one. */
  "threads.send": {
    params: z
      .object({
        id: z.string(),
        text: z.string(),
        context: z.string().optional(),
        images: z.array(Attachment).optional(),
        about: z.array(z.string()).optional(),
        /** The effort for this message and the ones after it. Left out keeps the thread's. */
        effort: Effort.nullable().optional(),
      })
      .refine((p) => p.text.trim() || p.images?.length, "A message needs text or an attachment"),
    result: z.object({}),
  },
  "threads.respond": {
    params: z.object({ id: z.string(), approvalId: z.string(), decision: Decision }),
    result: z.object({}),
  },
  /** Answers the questions an agent is waiting on. Null answers skips them. */
  "threads.answer": {
    params: z.object({ id: z.string(), itemId: z.string(), answers: Answers.nullable() }),
    result: z.object({}),
  },
  /** Lets a waiting message go, with the hooks it waits on trusted or left out. */
  "threads.trust": {
    params: z.object({ id: z.string(), itemId: z.string(), trust: z.boolean() }),
    result: z.object({}),
  },
  /** Open items, plus anything read or resolved in the last week. */
  "inbox.list": {
    params: z.object({}),
    result: z.object({ items: z.array(InboxItem) }),
  },
  /** Marks items read. No ids marks everything read. */
  "inbox.read": {
    params: z.object({ ids: z.array(z.string()).optional() }),
    result: z.object({}),
  },
  /** Marks a thread as seen now, so the Inbox stops counting it as unseen. */
  "threads.seen": {
    params: z.object({ id: z.string() }),
    result: z.object({}),
  },
  /**
   * Looks for work done on threads' sessions in their own apps and brings it in. Cheap
   * to call often: it runs at most every half minute unless forced.
   */
  "threads.catchUp": {
    params: z.object({ force: z.boolean().optional() }),
    result: z.object({}),
  },
  /** Hides the notice that a copied session's original continued elsewhere. */
  "threads.dismissOrigin": {
    params: z.object({ id: z.string() }),
    result: z.object({}),
  },
  /** Imports the original of a copied session again, as a new thread in the same project. */
  "threads.importOriginal": {
    params: z.object({ id: z.string() }),
    result: z.object({ thread: Thread }),
  },
  "threads.stop": {
    params: z.object({ id: z.string() }),
    result: z.object({}),
  },
  /**
   * Swaps the conversation so far for a summary, to free up context. During a turn it
   * waits for the turn to end. `keep` says what the summary must not lose.
   */
  "threads.compact": {
    params: z.object({ id: z.string(), keep: z.string().optional() }),
    result: z.object({ waits: z.boolean() }),
  },
  /** Gives the thread a name that fits the conversation so far, written by a small model. */
  "threads.suggestName": { params: z.object({ id: z.string() }), result: Thread },
  /** Changes model, mode or provider. A new provider is handed the conversation so far. */
  "threads.update": {
    params: z.object({
      id: z.string(),
      title: z.string().trim().min(1).optional(),
      model: z.string().nullable().optional(),
      effort: Effort.nullable().optional(),
      mode: Mode.optional(),
      providerId: z.string().optional(),
      /** Takes its pin off the canvas, or puts it back. */
      pinResolved: z.boolean().optional(),
      /** Puts it under Finished, or takes it back out. */
      finished: z.boolean().optional(),
    }),
    result: Thread,
  },
} as const;

export type Methods = typeof methods;
export type Method = keyof Methods;
export type Params<M extends Method> = z.infer<Methods[M]["params"]>;
export type Result<M extends Method> = z.infer<Methods[M]["result"]>;

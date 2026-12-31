// The part of the Codex app-server protocol (v2, Codex CLI 0.154) the adapter uses.
// Written by hand from `codex app-server generate-ts`; the generated files are the truth.
// The wire is JSON-RPC 2.0 over stdio, one object per line, without a "jsonrpc" field.

export type AskForApproval = "untrusted" | "on-request" | "never";
export type SandboxMode = "read-only" | "workspace-write" | "danger-full-access";
export type SandboxPolicy =
  | { type: "dangerFullAccess" }
  | { type: "readOnly"; networkAccess: boolean }
  | {
      type: "workspaceWrite";
      writableRoots: string[];
      networkAccess: boolean;
      excludeTmpdirEnvVar: boolean;
      excludeSlashTmp: boolean;
    };

export type UserInput =
  | { type: "text"; text: string; text_elements: unknown[] }
  | { type: "localImage"; path: string }
  | { type: "skill"; name: string; path: string };

export type CodexErrorInfo = string | Record<string, unknown>;

export type TurnError = {
  message: string;
  codexErrorInfo: CodexErrorInfo | null;
  additionalDetails: string | null;
};

export type TurnStatus = "completed" | "interrupted" | "failed" | "inProgress";
export type Turn = { id: string; status: TurnStatus; error: TurnError | null };

export type CommandAction =
  | { type: "read"; command: string; name: string; path: string }
  | { type: "listFiles"; command: string; path: string | null }
  | { type: "search"; command: string; query: string | null; path: string | null }
  | { type: "unknown"; command: string };

export type PatchChangeKind =
  | { type: "add" }
  | { type: "delete" }
  | { type: "update"; move_path: string | null };
export type FileUpdateChange = { path: string; kind: PatchChangeKind; diff: string };

type Progress = "inProgress" | "completed" | "failed" | "declined";

export type WebSearchAction =
  | { type: "search"; query: string | null; queries: string[] | null }
  | { type: "openPage"; url: string | null }
  | { type: "findInPage"; url: string | null; pattern: string | null }
  | { type: "other" };

export type ThreadItem =
  | { type: "userMessage"; id: string }
  | { type: "agentMessage"; id: string; text: string }
  | { type: "reasoning"; id: string; summary?: string[]; content?: string[] }
  | { type: "plan"; id: string; text: string }
  | {
      type: "commandExecution";
      id: string;
      command: string;
      cwd: string;
      status: Progress;
      commandActions: CommandAction[];
      aggregatedOutput: string | null;
      exitCode: number | null;
    }
  | { type: "fileChange"; id: string; changes: FileUpdateChange[]; status: Progress }
  | {
      type: "mcpToolCall";
      id: string;
      server: string;
      tool: string;
      arguments?: unknown;
      status: "inProgress" | "completed" | "failed";
      result: { content: unknown[] } | null;
      error: { message: string } | null;
    }
  | {
      type: "dynamicToolCall";
      id: string;
      tool: string;
      status: "inProgress" | "completed" | "failed";
      success: boolean | null;
    }
  | { type: "webSearch"; id: string; query: string; action: WebSearchAction | null }
  | { type: "imageView"; id: string; path: string }
  | { type: "contextCompaction"; id: string }
  // Everything else (hookPrompt, collabAgentToolCall, ...) is skipped.
  | { type: "other"; id: string };

export type ItemNotification = { item: ThreadItem; threadId: string; turnId: string };
export type DeltaNotification = { threadId: string; turnId: string; itemId: string; delta: string };
/** `last` is the latest request, which held the whole context; `total` adds up every one. */
export type TokenUsageNotification = {
  threadId: string;
  turnId: string;
  tokenUsage: { total: { totalTokens: number }; last: { totalTokens: number }; modelContextWindow: number | null };
};
export type TurnNotification = { threadId: string; turn: Turn };
export type ErrorNotification = { error: TurnError; willRetry: boolean; threadId: string; turnId: string };

export type RateLimitWindow = { usedPercent: number; windowDurationMins: number | null; resetsAt: number | null };
export type RateLimitSnapshot = { primary: RateLimitWindow | null; secondary: RateLimitWindow | null };

export type CommandApprovalParams = {
  threadId: string;
  turnId: string;
  itemId: string;
  approvalId?: string | null;
  reason?: string | null;
  command?: string | null;
  cwd?: string | null;
};
export type FileChangeApprovalParams = {
  threadId: string;
  turnId: string;
  itemId: string;
  reason?: string | null;
  grantRoot?: string | null;
};
export type PermissionsApprovalParams = {
  threadId: string;
  turnId: string;
  itemId: string;
  cwd: string;
  reason: string | null;
  permissions: {
    network: { enabled: boolean | null } | null;
    fileSystem: { read: string[] | null; write: string[] | null } | null;
  };
};

/** Codex's request_user_input tool, behind a feature flag FlowADE turns on for its threads. */
export type UserInputParams = {
  threadId: string;
  turnId: string;
  itemId: string;
  questions: {
    id: string;
    header: string;
    question: string;
    isOther: boolean;
    isSecret: boolean;
    options: { label: string; description: string }[] | null;
  }[];
};

/** Answers to command and file-change approvals. */
export type ApprovalDecision = "accept" | "acceptForSession" | "decline" | "cancel";

export type CodexModel = {
  id: string;
  model: string;
  displayName: string;
  hidden: boolean;
  isDefault: boolean;
  description?: string;
  supportedReasoningEfforts?: { reasoningEffort: string; description: string }[];
  defaultReasoningEffort?: string | null;
};
export type ModelListResponse = { data: CodexModel[]; nextCursor: string | null };
export type ThreadStartResponse = { thread: { id: string } };
export type TurnStartResponse = { turn: Turn };

// Skills and hooks, from Codex CLI 0.180. `data` has one entry for each folder asked about.
export type SkillMetadata = {
  name: string;
  description: string;
  /** The older place for a short description. `interface` goes first. */
  shortDescription?: string;
  interface?: { shortDescription?: string };
  path: string;
  scope: "user" | "repo" | "system" | "admin";
  enabled: boolean;
  pluginId: string | null;
};
export type SkillsListEntry = { skills: SkillMetadata[]; errors: { path: string; message: string }[] };

export type HookMetadata = {
  key: string;
  eventName: string;
  /** "prompt" and "agent" exist too, but Codex doesn't say what is in them. */
  handlerType: string;
  /** Only with "command". */
  command?: string;
  /** Both only with "mcpTool". */
  server?: string;
  tool?: string;
  matcher: string | null;
  sourcePath: string;
  source: string;
  pluginId: string | null;
  enabled: boolean;
  currentHash: string;
  trustStatus: "managed" | "untrusted" | "trusted" | "modified";
};
/** `config/read` with `includeLayers`. A project's layer says why Codex leaves it out, when it does. */
export type ConfigReadResponse = { layers?: { name?: { type?: string }; disabledReason?: string | null }[] | null };

export type HooksListEntry = { hooks: HookMetadata[]; warnings: string[]; errors: { path: string; message: string }[] };

export type PluginSummary = {
  id: string;
  name: string;
  installed: boolean;
  enabled: boolean;
  /** "remote" is one from the person's account. */
  source: { type: string };
  interface: { displayName: string | null } | null;
};
export type PluginInstalledResponse = { marketplaces: { plugins: PluginSummary[] }[] };

export type HookRunSummary = {
  id: string;
  eventName: string;
  status: "running" | "completed" | "failed" | "blocked" | "stopped";
  statusMessage: string | null;
  entries: { kind: "warning" | "stop" | "feedback" | "context" | "error"; text: string }[];
};
export type HookCompletedNotification = { threadId: string; turnId: string | null; run: HookRunSummary };

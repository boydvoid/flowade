// The part of the Codex app-server protocol (v2, Codex CLI 0.154) the adapter uses.
// Written by hand from `codex app-server generate-ts`; the generated files are the truth.
// The wire is JSON-RPC 2.0 over stdio, one object per line, without a "jsonrpc" field.

export type RequestId = string | number;

export type RpcMessage = {
  id?: RequestId;
  method?: string;
  params?: unknown;
  result?: unknown;
  error?: { code: number; message: string; data?: unknown };
};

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

export type UserInput = { type: "text"; text: string; text_elements: unknown[] };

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

// The part of the Agent Client Protocol (version 1) the Antigravity adapter uses, as
// `agy acp` (1.6.6) speaks it. Written by hand from the types of @agentclientprotocol/sdk;
// those are the truth. The wire is JSON-RPC 2.0 over stdio, one object per line.

export type ConfigOption = {
  /** "model", "thought_level" or "mode". */
  id: string;
  currentValue: string;
  options: { value: string; name: string }[];
};

/** What `session/new` and `session/resume` answer. */
export type SessionResponse = { sessionId?: string; configOptions?: ConfigOption[] };
export type ConfigResponse = { configOptions?: ConfigOption[] };

export type ContentBlock =
  | { type: "text"; text: string }
  | { type: "image"; data: string; mimeType: string }
  | { type: "audio" | "resource" | "resource_link" };

export type StopReason = "end_turn" | "max_tokens" | "max_turn_requests" | "refusal" | "cancelled";
export type PromptResponse = { stopReason: StopReason };

export type AcpToolKind = "read" | "edit" | "delete" | "move" | "search" | "execute" | "think" | "fetch" | "switch_mode" | "other";

export type ToolCallContent =
  | { type: "content"; content: ContentBlock }
  /** `oldText` is missing or null for a new file. */
  | { type: "diff"; path: string; oldText?: string | null; newText: string };

/** A tool call, or a change to one: a field left out or null is as it was. */
export type ToolCallUpdate = {
  toolCallId: string;
  title?: string | null;
  name?: string | null;
  kind?: AcpToolKind | null;
  status?: "pending" | "in_progress" | "completed" | "failed" | null;
  content?: ToolCallContent[] | null;
  locations?: { path: string; line?: number | null }[] | null;
  rawInput?: unknown;
  rawOutput?: unknown;
};

type Chunk = { content: ContentBlock; messageId?: string | null };

export type SessionUpdate =
  | (Chunk & { sessionUpdate: "agent_message_chunk" | "agent_thought_chunk" })
  | (ToolCallUpdate & { sessionUpdate: "tool_call" | "tool_call_update" })
  | { sessionUpdate: "usage_update"; used: number; size: number }
  /** What can follow a slash: Antigravity's own commands and every skill, with nothing to tell them apart. */
  | { sessionUpdate: "available_commands_update"; availableCommands: { name: string }[] };

export type SessionNotification = { sessionId: string; update: SessionUpdate };

export type PermissionOption = {
  optionId: string;
  name: string;
  kind: "allow_once" | "allow_always" | "reject_once" | "reject_always";
};
export type PermissionParams = { sessionId: string; toolCall: ToolCallUpdate; options: PermissionOption[] };
export type PermissionOutcome = { outcome: "cancelled" } | { outcome: "selected"; optionId: string };

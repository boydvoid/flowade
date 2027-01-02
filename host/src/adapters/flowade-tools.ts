// How a call to one of FlowADE's own MCP tools reads in a transcript, for any provider.
import { elsewhereApp, THREAD_AGENTS, type ItemOf } from "../../../shared/protocol";

/** What a read only thread may use: the tools that change nothing of the person's. */
export const READ_TOOLS = [
  "list_projects",
  "search",
  "list_notes",
  "read_note",
  "artifact_guide",
  "show_artifact",
  // Documents are FlowADE's own, and every version of one is kept.
  "create_document",
  "edit_document",
  "read_document",
  "list_documents",
  "context",
  "compact_context",
  // A thread started from a read only one is read only too.
  "start_sub_thread",
  "start_thread",
  "list_threads",
  "read_thread",
  "message_thread",
  "stop_thread",
  "list_cards",
  "read_card",
  "list_card_tags",
  "browser_tabs",
  "browser_open",
  "browser_read",
  "browser_screenshot",
  "browser_console",
  "browser_scroll",
  "browser_wait",
  "browser_go",
  "browser_close",
];

type Shape = Pick<ItemOf<"tool">, "kind" | "title" | "target">;

const text = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : null);

const firstLine = (value: unknown) => text(value)?.split("\n")[0]!.slice(0, 80) ?? null;

/** " with Codex", when the agent said who is to do it. */
const withAgent = (agent: unknown) => {
  const known = THREAD_AGENTS.find((one) => one === agent);
  return known ? ` with ${elsewhereApp(known)}` : "";
};

export function describeFlowadeTool(tool: string, input: Record<string, unknown>): Shape {
  switch (tool) {
    case "context":
      return { kind: "read", title: "Checked its context", target: null };
    case "compact_context":
      return { kind: "other", title: "Asked to compact its context", target: null };
    case "start_thread":
      return { kind: "task", title: `Started a thread${withAgent(input.agent)}`, target: text(input.name) ?? firstLine(input.prompt) };
    case "start_sub_thread":
      return { kind: "task", title: `Started a sub thread${withAgent(input.agent)}`, target: text(input.name) ?? firstLine(input.prompt) };
    case "list_threads":
      return { kind: "read", title: "Checked on its threads", target: null };
    case "read_thread":
      return { kind: "read", title: "Read a thread's answer", target: null };
    case "message_thread":
      return { kind: "other", title: "Wrote to a thread", target: firstLine(input.text) };
    case "stop_thread":
      return { kind: "other", title: "Stopped a thread", target: null };
    case "list_projects":
      return { kind: "read", title: "Listed FlowADE projects", target: null };
    case "list_notes":
      return { kind: "read", title: "Listed notes", target: null };
    case "search":
      return { kind: "search", title: "Searched notes for", target: text(input.query) };
    case "read_note":
      return { kind: "read", title: "Read a note", target: null };
    case "create_note":
      return { kind: "write", title: "Created a note", target: text(input.title) };
    case "edit_note":
      return { kind: "edit", title: "Edited a note", target: text(input.title) };
    case "delete_note":
      return { kind: "other", title: "Deleted a note", target: null };
    case "list_cards":
      return { kind: "read", title: "Looked at the board", target: null };
    case "read_card":
      return { kind: "read", title: "Read the card", target: text(input.id) };
    case "list_card_tags":
      return { kind: "read", title: "Looked at the board's tags", target: null };
    case "create_card":
      return { kind: "other", title: "Added a card", target: text(input.title) };
    case "edit_card":
      return { kind: "other", title: text(input.status) ? `Moved a card to ${text(input.status)}` : "Changed a card", target: text(input.id) };
    case "create_card_tag":
      return { kind: "other", title: "Made a tag", target: text(input.name) };
    case "link_thread":
      return { kind: "other", title: "Linked this thread to a note", target: null };
    case "save_artifact":
      return { kind: "write", title: "Saved the artifact", target: text(input.title) };
    case "artifact_guide":
      return { kind: "other", title: "Read how artifacts are made", target: null };
    case "show_artifact":
      return { kind: "other", title: "Made an artifact", target: text(input.title) };
    case "create_document":
      return { kind: "write", title: "Wrote an artifact", target: text(input.title) };
    case "edit_document":
      return { kind: "edit", title: "Changed an artifact", target: text(input.title) };
    case "read_document":
      return { kind: "read", title: "Read an artifact", target: null };
    case "list_documents":
      return { kind: "read", title: "Listed artifacts", target: null };
    case "browser_tabs":
      return { kind: "fetch", title: "Listed browser tabs", target: null };
    case "browser_open":
      return { kind: "fetch", title: "Opened", target: text(input.url) };
    case "browser_read":
      return { kind: "fetch", title: "Read the page", target: null };
    case "browser_screenshot":
      return { kind: "fetch", title: "Took a screenshot of the page", target: null };
    case "browser_console":
      return { kind: "fetch", title: "Read the page's console", target: null };
    case "browser_scroll":
      return { kind: "fetch", title: "Scrolled the page", target: null };
    case "browser_wait":
      return { kind: "fetch", title: text(input.text) ? "Waited for" : "Waited for the page", target: text(input.text) };
    case "browser_go":
      return { kind: "fetch", title: input.to === "reload" ? "Reloaded the page" : `Went ${text(input.to) ?? "back"} in the browser`, target: null };
    case "browser_close":
      return { kind: "fetch", title: "Closed a browser tab", target: null };
    case "browser_click":
      return { kind: "fetch", title: input.double === true ? "Double-clicked in the page" : "Clicked in the page", target: null };
    case "browser_type":
      return { kind: "fetch", title: "Typed in the page", target: text(input.text) };
    case "browser_press":
      return { kind: "fetch", title: "Pressed", target: text(input.key) };
    default:
      return { kind: "other", title: `Used FlowADE ${tool}`, target: null };
  }
}

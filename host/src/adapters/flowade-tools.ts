// How a call to one of FlowADE's own MCP tools reads in a transcript, for any provider.
import type { ItemOf } from "../../../shared/protocol";

/** What a read only thread may use: the tools that change nothing of the person's. */
export const READ_TOOLS = [
  "list_projects",
  "search",
  "list_notes",
  "read_note",
  "artifact_guide",
  "show_artifact",
  "context",
  "compact_context",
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

export function describeFlowadeTool(tool: string, input: Record<string, unknown>): Shape {
  switch (tool) {
    case "context":
      return { kind: "read", title: "Checked its context", target: null };
    case "compact_context":
      return { kind: "other", title: "Asked to compact its context", target: null };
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
    case "link_thread":
      return { kind: "other", title: "Linked this thread to a note", target: null };
    case "save_artifact":
      return { kind: "write", title: "Saved the artifact", target: text(input.title) };
    case "artifact_guide":
      return { kind: "other", title: "Read how artifacts are made", target: null };
    case "show_artifact":
      return { kind: "other", title: "Made an artifact", target: text(input.title) };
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

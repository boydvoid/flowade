// The browser tools agents get, which the desktop app carries out (desktop/agent.ts).
import type { ToolDef } from "./external";

const tab = { type: "string", description: "The tab's id. Left out, it is the tab you used last." };
const element = { type: "number", description: "An element's number from browser_read." };
const dialog = {
  type: "string",
  enum: ["accept", "dismiss"],
  description: "How to answer a yes or no question the page asks because of this. It is dismissed unless you say accept.",
};

const tool = (
  name: string,
  description: string,
  properties: Record<string, unknown> = {},
  required: string[] = [],
  looks = false,
): ToolDef => ({ name, description, inputSchema: { type: "object", properties, required }, right: "browser", looks });

/** `looks`: it only moves around and reads, so a read only thread has it too. */
const LOOKS = true;

export const BROWSER_TOOLS: ToolDef[] = [
  tool("browser_tabs", "List the open tabs in FlowADE's browser: ids, titles and addresses.", {}, [], LOOKS),
  tool(
    "browser_open",
    "Open a web page in FlowADE's browser, in a tab the person can watch. It has the person's sign-ins, so treat it as their account. It uses the tab you opened last, or makes one. The person is asked the first time you use a site. Read the page next with browser_read.",
    {
      url: { type: "string", description: "Such as https://example.com or localhost:3000." },
      new_tab: { type: "boolean", description: "Open it in another tab and keep the one you have." },
      tab: { type: "string", description: "Open it in this tab instead." },
    },
    ["url"],
    LOOKS,
  ),
  tool(
    "browser_read",
    "Read a page as text. Each thing that can be clicked or filled in has a number, such as `[12] button \"Save\"`, to use with the other browser tools. Read again after the page changes.",
    { tab, from: { type: "number", description: "Where to go on from in a long page, as the last read said." } },
    [],
    LOOKS,
  ),
  tool("browser_screenshot", "Take a picture of what a tab shows. Use it to check how a page looks, or when the text isn't enough.", { tab }, [], LOOKS),
  tool("browser_console", "Read what a page wrote to its console since it loaded, including errors.", { tab }, [], LOOKS),
  tool(
    "browser_scroll",
    "Scroll a page, or bring one element into view.",
    { tab, to: { type: "string", enum: ["down", "up", "top", "bottom"] }, element },
    [],
    LOOKS,
  ),
  tool(
    "browser_wait",
    "Wait for text to appear on a page, or for some seconds.",
    { tab, text: { type: "string" }, seconds: { type: "number", description: "25 at most." } },
    [],
    LOOKS,
  ),
  tool("browser_go", "Go back or forward in a tab, or reload it.", { tab, to: { type: "string", enum: ["back", "forward", "reload"] } }, ["to"], LOOKS),
  tool("browser_close", "Close a tab you opened, once it is no use to the person.", { tab }, [], LOOKS),
  tool(
    "browser_click",
    "Click an element by its number, or a position in the last screenshot. Ask the person before a click that buys, sends, posts or deletes something, unless they asked for exactly that.",
    {
      tab,
      element,
      x: { type: "number", description: "Pixels from the left of the last screenshot." },
      y: { type: "number", description: "Pixels from its top." },
      double: { type: "boolean", description: "Double-click." },
      dialog,
    },
  ),
  tool(
    "browser_type",
    "Type in a field, replacing what is there, or pick a choice in a menu by its name. Never make up a password or payment details: ask the person to fill those in themselves in the tab.",
    {
      tab,
      element: { ...element, description: "The field's number from browser_read. Left out, it types where the focus is." },
      text: { type: "string" },
      add: { type: "boolean", description: "Add to what is there instead of replacing it." },
      submit: { type: "boolean", description: "Press Enter afterwards." },
      dialog,
    },
    ["text"],
  ),
  tool("browser_press", "Press a key, such as Enter, Escape, Tab, ArrowDown or Shift+Tab.", { tab, key: { type: "string" }, dialog }, ["key"]),
];

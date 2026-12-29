// Browser tabs: what each page is doing, and opening links in them. The pages themselves
// are in the desktop app (desktop/browser.ts), which reports here.
import { useEffect } from "react";
import { create } from "zustand";
import type { PageKey, PageState } from "../../desktop/browser";
import { toast } from "@/components/overlays";
import { invoke, listen, openUrl } from "./native";
import { everyPanel, usePanels, type OpenMode, type PanelContent } from "./panels";
import { useSettings } from "./settings";

export type { PageState };

/** Each page as it is now, by its tab's id. */
export const usePages = create<Record<string, PageState>>(() => ({}));

export const newPage = (url = "", id: string = crypto.randomUUID()): PanelContent => ({ kind: "browser", id, url, title: "" });

/** Opens a link in a browser tab, or outside FlowADE when the person prefers that or it isn't a web page. */
export async function openWeb(url: string, mode: OpenMode = "tab") {
  if (!/^https?:/i.test(url) || !useSettings.getState().settings.links.openInFlowADE) return openUrl(url);
  usePanels.getState().open(newPage(url), { mode: mode === "split" ? "split" : "tab" });
}

type Command = "address" | "find" | "find-next";
/** What a page's keys ask of its own tab, such as going to the address bar. */
export const pageCommands = new EventTarget();
const command = (id: string, name: Command) => pageCommands.dispatchEvent(new CustomEvent(id, { detail: name }));

/** ⌘L, ⌘F and ⌘G, for the browser tab in focus. Returns whether it took the key. */
function browserKey(event: Pick<KeyboardEvent, "key" | "metaKey" | "ctrlKey" | "altKey" | "shiftKey">): boolean {
  if (!event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return false;
  const { panels, focused } = usePanels.getState();
  const content = panels.find((p) => p.key === focused)?.content;
  if (content?.kind !== "browser") return false;
  const name = ({ l: "address", f: "find", g: "find-next" } as Record<string, Command>)[event.key.toLowerCase()];
  if (name) command(content.id, name);
  else if (event.key.toLowerCase() === "r") void invoke("browser_act", { id: content.id, action: "reload" });
  else return false;
  return true;
}

/** Every browser tab's id. */
function openIds(state = usePanels.getState()): string[] {
  return everyPanel(state).flatMap(({ content }) => (content.kind === "browser" ? [content.id] : []));
}

const panelOf = (id: string) => everyPanel(usePanels.getState()).find((p) => p.content.kind === "browser" && p.content.id === id);

/** Follows the pages: their titles and addresses, new tabs, keys and downloads. Mounted once, at the root. */
export function useBrowserEvents() {
  useEffect(() => {
    let open = openIds().sort().join();
    const keep = () => void invoke("browser_keep", { ids: openIds() });
    keep();
    const stops = [
      // A closed tab closes its page.
      usePanels.subscribe((state) => {
        const now = openIds(state).sort().join();
        if (now === open) return;
        open = now;
        keep();
        const ids = openIds(state);
        usePages.setState((pages) => Object.fromEntries(Object.entries(pages).filter(([id]) => ids.includes(id))), true);
      }),
      listen<PageState>("browser:state", (page) => {
        usePages.setState({ [page.id]: page });
        const panel = panelOf(page.id);
        if (panel?.content.kind !== "browser" || !page.url) return;
        if (panel.content.url !== page.url || panel.content.title !== page.title)
          usePanels.getState().replace(panel.key, { ...panel.content, url: page.url, title: page.title });
      }),
      listen<{ from: string; id: string; url: string; background: boolean }>("browser:new", ({ from, id, url, background }) => {
        const source = panelOf(from);
        if (!source) return;
        usePanels.getState().open(newPage(url, id), { mode: "tab", from: source.key });
        if (background) usePanels.getState().focus(source.key);
      }),
      listen<{ id: string; url: string; thread: string }>("browser:agent-tab", ({ id, url, thread }) =>
        usePanels.getState().openForAgent(newPage(url, id), thread),
      ),
      listen<{ id: string }>("browser:close", ({ id }) => usePanels.getState().closePage(id)),
      listen<{ id: string }>("browser:focus", ({ id }) => {
        // The window doesn't see the click, so whatever had its keyboard lets go here.
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        window.dispatchEvent(new MouseEvent("mousedown"));
        const panel = panelOf(id);
        if (panel) usePanels.getState().focus(panel.key);
      }),
      listen<{ key: PageKey }>("browser:key", ({ key }) => {
        window.dispatchEvent(new KeyboardEvent("keydown", { ...key, bubbles: true, cancelable: true }));
      }),
      listen<{ path: string; name: string; done: boolean }>("browser:download", ({ path, name, done }) =>
        done
          ? toast(`Downloaded ${name}`, { label: "Show in Finder", run: () => void invoke("reveal", { path }) })
          : toast(`${name} didn't finish downloading`),
      ),
    ];
    const onKey = (event: KeyboardEvent) => {
      if (browserKey(event)) event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      for (const stop of stops) stop();
      window.removeEventListener("keydown", onKey);
    };
  }, []);
}

// The browser tabs' pages. Each is a Chromium view laid over the window where the tab's
// UI (src/components/browser) says, so it sits above everything FlowADE draws: when a
// menu or sheet needs that space, the UI swaps the page for a picture of it.
//
// Pages share one profile, kept apart from FlowADE's own window and from the person's
// other browsers. They get no preload and no way to call the app.
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { extname, join, parse } from "node:path";
import { app, dialog, session, shell, WebContentsView, type BrowserWindow, type Input, type Rectangle, type Session } from "electron";
import type { TabAgent } from "../shared/browser";

const PARTITION = "persist:browser";

export type PageState = {
  id: string;
  url: string;
  title: string;
  favicon: string | null;
  loading: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  /** Why the page couldn't be shown. */
  error: string | null;
  /** The agent that used it last. */
  agent: TabAgent | null;
};

/** A key pressed in a page that FlowADE takes, sent on to its own window. */
export type PageKey = Pick<KeyboardEvent, "key" | "code" | "metaKey" | "ctrlKey" | "altKey" | "shiftKey">;

export type Page = {
  view: WebContentsView;
  favicon: string | null;
  error: string | null;
  /** The address it's on its way to, or couldn't open. Chromium still gives the one before. */
  target: string | null;
  rect: Rectangle | null;
  full: boolean;
  /** The document has been parsed, so it can be read. */
  ready: boolean;
  /** What it wrote to its console since it loaded. */
  logs: string[];
  /** The thread whose agent opened it, and the one whose agent used it last. */
  owner: string | null;
  agent: TabAgent | null;
  /** Its tab is in the UI. A page an agent opens exists a moment before that. */
  listed: boolean;
  /** Set while an agent is doing something to it: whether to say yes to a dialog that causes. */
  acting: { accept: boolean } | null;
  /** It has been told it is in front, for an agent. While it is, the person can't put the keyboard in it. */
  posing: boolean;
  /** What else happened while it did, to tell the agent. */
  events: string[];
};

/** Kept for each page's console. */
const LOGS = 200;
/** The size of a page nobody has looked at yet. */
const UNSEEN = { x: 0, y: 0, width: 1280, height: 800 };

/** What a site may do without asking, and what the person is asked about. Everything else is refused. */
const ALLOWED = new Set(["fullscreen", "pointerLock", "clipboard-sanitized-write"]);
const ASKED: Record<string, string> = {
  "clipboard-read": "read what you copied",
  openExternal: "open another app",
};

const ABORTED = -3;

export class Browser {
  private pages = new Map<string, Page>();
  private profile: Session | null = null;
  private answers = new Map<string, boolean>();

  constructor(private options: { window: () => BrowserWindow | null; emit: (event: string, payload: unknown) => void }) {}

  /** Puts a page in its place, loading it the first time. */
  show(id: string, url: string, rect: Rectangle) {
    const window = this.options.window();
    if (!window) return;
    const page = this.pages.get(id) ?? this.create(id, url);
    page.rect = round(rect);
    if (page.full) return;
    page.view.setBounds(page.rect);
    if (!window.contentView.children.includes(page.view)) window.contentView.addChildView(page.view);
  }

  /** Takes a page off the window. It keeps running, as a tab in the background does. */
  hide(id: string) {
    const page = this.pages.get(id);
    if (page && !page.full) this.options.window()?.contentView.removeChildView(page.view);
  }

  /** A picture of a page as it is now, to stand in for it. */
  async still(id: string): Promise<string | null> {
    const image = await this.contents(id)?.capturePage();
    return image && !image.isEmpty() ? image.toDataURL() : null;
  }

  go(id: string, url: string) {
    const page = this.pages.get(id) ?? this.create(id, null);
    this.load(id, page, url);
  }

  act(id: string, action: "back" | "forward" | "reload" | "stop" | "devtools" | "focus") {
    const contents = this.contents(id);
    if (!contents) return;
    if (action === "back") contents.navigationHistory.goBack();
    else if (action === "forward") contents.navigationHistory.goForward();
    else if (action === "stop") contents.stop();
    else if (action === "focus") void this.giveKeyboard(this.pages.get(id)!);
    else if (action === "devtools") contents.toggleDevTools();
    else {
      const page = this.pages.get(id)!;
      // A page that never loaded has nothing to reload, so it is asked for again.
      if (page.error) this.load(id, page, page.target ?? contents.getURL());
      else contents.reload();
    }
  }

  /** Finds text in a page, or clears the search when there is none. */
  find(id: string, text: string, options: { forward?: boolean; next?: boolean } = {}) {
    const contents = this.contents(id);
    if (!contents) return;
    if (text) contents.findInPage(text, { forward: options.forward ?? true, findNext: !options.next });
    else contents.stopFindInPage("clearSelection");
  }

  /** Closes every page but these: the ones that still have a tab. */
  keep(ids: string[]) {
    for (const [id, page] of this.pages) {
      if (ids.includes(id)) page.listed = true;
      else if (page.listed) this.remove(id, page);
    }
  }

  private remove(id: string, page: Page) {
    this.pages.delete(id);
    const window = this.options.window();
    window?.contentView.removeChildView(page.view);
    if (page.full) window?.setFullScreen(false);
    page.view.webContents.close();
  }

  // ── For agents (desktop/agent.ts) ──

  all = () => this.pages.entries();
  page = (id: string) => this.pages.get(id) ?? null;

  /** Opens a tab for an agent, beside its thread. */
  openFor(id: string, url: string, { thread, project }: { thread: string; project: string | null }) {
    this.create(id, null).owner = thread;
    this.options.emit("browser:agent-tab", { id, url, thread, project });
  }

  /** Notes that an agent is using a tab, which the tab then shows. */
  uses(id: string, { thread, name }: { thread: string; name: string }) {
    const page = this.pages.get(id);
    if (!page || page.agent?.thread === thread) return;
    page.agent = { thread, name, held: false };
    this.report(id);
  }

  /** The person takes a tab over from its agent, which can't use the browser until they hand it back. */
  hold(id: string, held: boolean) {
    const thread = this.pages.get(id)?.agent?.thread;
    for (const [other, page] of this.pages) {
      if (!thread || page.agent?.thread !== thread) continue;
      page.agent = { ...page.agent, held };
      if (held && other === id) void this.giveKeyboard(page);
      this.report(other);
    }
  }

  heldFrom(thread: string): boolean {
    return [...this.pages.values()].some(({ agent }) => agent?.thread === thread && agent.held);
  }

  /** Closes a tab and its page. */
  drop(id: string) {
    const page = this.pages.get(id);
    if (page) this.remove(id, page);
    this.options.emit("browser:close", { id });
  }

  /** FlowADE's own page loaded afresh: nothing is in place until it says so. */
  hideAll() {
    for (const id of this.pages.keys()) this.hide(id);
  }

  /** Signs out of every site and forgets what they stored. */
  async clear() {
    const profile = this.open();
    await profile.clearStorageData();
    await profile.clearCache();
    await profile.clearAuthCache();
    this.answers.clear();
    for (const { view } of this.pages.values()) view.webContents.reload();
  }

  /** Puts the person's keyboard in a page. */
  private async giveKeyboard(page: Page) {
    const { webContents: contents } = page.view;
    if (page.posing) {
      page.posing = false;
      await contents.debugger.sendCommand("Emulation.setFocusEmulationEnabled", { enabled: false }).catch(() => {});
    }
    if (!contents.isDestroyed()) contents.focus();
  }

  private contents(id: string) {
    return this.pages.get(id)?.view.webContents ?? null;
  }

  private create(id: string, url: string | null): Page {
    const view = new WebContentsView({
      // A page that loads by itself, or for an agent, leaves the keyboard where it is.
      webPreferences: { session: this.open(), sandbox: true, contextIsolation: true, nodeIntegration: false, focusOnNavigation: false },
    });
    view.setBorderRadius(6);
    view.setBounds(UNSEEN);
    const page: Page = {
      view,
      favicon: null,
      error: null,
      target: null,
      rect: null,
      full: false,
      ready: false,
      logs: [],
      owner: null,
      agent: null,
      listed: false,
      acting: null,
      posing: false,
      events: [],
    };
    this.pages.set(id, page);
    const contents = view.webContents;
    const changed = () => this.report(id);

    contents.on("did-start-loading", changed);
    contents.on("did-stop-loading", () => {
      // A load that was stopped or became a download leaves the page where it was.
      if (!page.error) page.target = null;
      page.ready = true;
      changed();
    });
    contents.on("page-title-updated", changed);
    contents.on("did-navigate-in-page", changed);
    contents.on("dom-ready", () => (page.ready = true));
    contents.on("console-message", ({ level, message, sourceId, lineNumber }) => {
      page.logs.push(`${level}: ${message.slice(0, 2000)}${sourceId ? ` (${sourceId.slice(0, 200)}:${lineNumber})` : ""}`);
      if (page.logs.length > LOGS) page.logs.shift();
    });
    contents.on("did-navigate", () => {
      page.logs = [];
      page.favicon = null;
      page.target = null;
      changed();
    });
    contents.on("did-start-navigation", (event) => {
      if (!event.isMainFrame || event.isSameDocument) return;
      page.error = null;
      page.ready = false;
    });
    contents.on("page-favicon-updated", (_event, icons) => {
      page.favicon = icons[0] ?? null;
      changed();
    });
    contents.on("did-fail-load", (_event, code, description, url, isMainFrame) => {
      if (!isMainFrame || code === ABORTED) return;
      page.target = url;
      page.favicon = null;
      page.error = description || `Error ${code}`;
      changed();
    });
    contents.on("render-process-gone", (_event, { reason }) => {
      if (reason === "clean-exit") return;
      page.error = "The page crashed";
      changed();
    });
    contents.on("found-in-page", (_event, { activeMatchOrdinal, matches }) =>
      this.options.emit("browser:found", { id, at: activeMatchOrdinal, of: matches }),
    );
    contents.on("input-event", (_event, input) => {
      // An agent's own clicks arrive here too.
      if (input.type === "mouseDown" && page.posing && !page.acting) void this.giveKeyboard(page);
    });
    contents.on("focus", () => this.options.emit("browser:focus", { id }));

    // A video or slideshow that fills the screen covers the whole window until it's done.
    contents.on("enter-html-full-screen", () => {
      const window = this.options.window();
      if (!window) return;
      page.full = true;
      view.setBorderRadius(0);
      window.contentView.addChildView(view);
      const [width = 0, height = 0] = window.getContentSize();
      view.setBounds({ x: 0, y: 0, width, height });
      window.once("resize", () => {
        const [w = 0, h = 0] = window.getContentSize();
        if (page.full) view.setBounds({ x: 0, y: 0, width: w, height: h });
      });
    });
    contents.on("leave-html-full-screen", () => {
      page.full = false;
      view.setBorderRadius(6);
      if (page.rect) view.setBounds(page.rect);
    });

    contents.setWindowOpenHandler(({ url, disposition }) => {
      // A sign-in window talks to the page that opened it, so it has to be a real one.
      if (disposition === "new-window" && isWeb(url)) {
        if (page.acting) page.events.push("It opened a separate window, which only the person can use.");
        return {
          action: "allow",
          overrideBrowserWindowOptions: {
            parent: this.options.window() ?? undefined,
            autoHideMenuBar: true,
            webPreferences: { session: this.open(), sandbox: true, contextIsolation: true, nodeIntegration: false },
          },
        };
      }
      if (isWeb(url)) this.openFrom(id, url, disposition === "background-tab");
      return { action: "deny" };
    });
    contents.on("did-create-window", (popup) => {
      popup.webContents.setWindowOpenHandler(({ url }) => {
        if (isWeb(url)) this.openFrom(id, url, false);
        return { action: "deny" };
      });
    });

    // Electron's own dialog stops the whole app when the page isn't on screen.
    const own = contents as NodeJS.EventEmitter;
    own.removeAllListeners("-run-dialog");
    own.on("-run-dialog", (info: PageDialog, done: (yes: boolean, text: string) => void) => void this.dialog(page, info, done));
    contents.on("will-prevent-unload", () => {
      if (page.acting) page.events.push("The page has unsaved changes and wouldn't be left. Ask the person what to do.");
    });

    contents.on("before-input-event", (event, input) => {
      if (input.type !== "keyDown") return;
      const own = ownKey(input);
      if (own) this.act(id, own);
      else if (isAppKey(input)) {
        const key: PageKey = { key: input.key, code: input.code, metaKey: input.meta, ctrlKey: input.control, altKey: input.alt, shiftKey: input.shift };
        this.options.window()?.webContents.focus();
        this.options.emit("browser:key", { id, key });
      } else return;
      event.preventDefault();
    });

    if (url) this.load(id, page, url);
    return page;
  }

  /** A link in a page that asked for a tab of its own. */
  private openFrom(from: string, url: string, background: boolean) {
    const id = randomUUID();
    const page = this.pages.get(from);
    if (page?.acting && page.agent) {
      // The agent that followed it can go on there.
      const opened = this.create(id, url);
      opened.owner = page.agent.thread;
      page.events.push(`It opened a new tab, ${id}.`);
    }
    this.options.emit("browser:new", { from, id, url, background });
  }

  /** alert() and confirm(). An agent's own step answers what it caused; the person is asked about the rest. */
  private async dialog(page: Page, { dialogType, messageText }: PageDialog, done: (yes: boolean, text: string) => void) {
    const message = messageText.slice(0, 1000);
    if (page.acting) {
      const yes = dialogType === "alert" || (dialogType === "confirm" && page.acting.accept);
      const how = dialogType === "alert" ? "" : yes ? " and was told yes" : " and was told no; use dialog: \"accept\" to say yes";
      page.events.push(`The page showed ${dialogType === "alert" ? "a message" : "a question"}, ${JSON.stringify(message)}${how}.`);
      return done(yes, "");
    }
    const window = this.options.window();
    // Chromium's prompt() has no field in Electron, so it is answered as if cancelled.
    if (!window || dialogType === "prompt") return done(false, "");
    const { response } = await dialog.showMessageBox(window, {
      message: `${originOf(page.view.webContents.getURL())} says`,
      detail: message,
      buttons: dialogType === "confirm" ? ["OK", "Cancel"] : ["OK"],
      defaultId: 0,
      cancelId: dialogType === "confirm" ? 1 : 0,
    });
    done(response === 0, "");
  }

  private load(id: string, page: Page, url: string) {
    page.error = null;
    page.target = url;
    if (!isWeb(url) && !url.startsWith("file:")) {
      page.error = "FlowADE only opens web pages and files";
      return this.report(id);
    }
    // What goes wrong arrives as did-fail-load.
    page.view.webContents.loadURL(url).catch(() => {});
  }

  private report(id: string) {
    const page = this.pages.get(id);
    if (!page || page.view.webContents.isDestroyed()) return;
    const contents = page.view.webContents;
    const state: PageState = {
      id,
      url: page.target ?? contents.getURL(),
      title: page.target ? "" : contents.getTitle(),
      favicon: page.favicon,
      loading: contents.isLoadingMainFrame(),
      canGoBack: contents.navigationHistory.canGoBack(),
      canGoForward: contents.navigationHistory.canGoForward(),
      error: page.error,
      agent: page.agent,
    };
    this.options.emit("browser:state", state);
  }

  private open(): Session {
    if (this.profile) return this.profile;
    const profile = session.fromPartition(PARTITION);
    this.profile = profile;
    // Sites turn away browsers they don't know, so it says only what it is: Chrome.
    profile.setUserAgent(profile.getUserAgent().replace(/ (Electron|FlowADE|flowade)\/\S+/g, ""));

    profile.setPermissionCheckHandler((_contents, permission, origin) => ALLOWED.has(permission) || this.answers.get(`${origin} ${permission}`) === true);
    profile.setPermissionRequestHandler(async (contents, permission, done, details) => {
      if (ALLOWED.has(permission)) return done(true);
      const wish = ASKED[permission];
      const window = this.options.window();
      if (!wish || !window) return done(false);
      const origin = originOf(details.requestingUrl || contents.getURL());
      const key = `${origin} ${permission}`;
      const known = this.answers.get(key);
      if (known !== undefined) return done(known);
      const target = "externalURL" in details && details.externalURL ? `\n\n${String(details.externalURL).slice(0, 200)}` : "";
      const { response } = await dialog.showMessageBox(window, {
        message: `Let ${origin} ${wish}?`,
        detail: `FlowADE remembers this until you quit.${target}`,
        buttons: ["Allow", "Don't Allow"],
        defaultId: 1,
        cancelId: 1,
      });
      // Another app is asked about every time, since each link can do something else.
      if (permission !== "openExternal") this.answers.set(key, response === 0);
      done(response === 0);
    });

    profile.on("will-download", (_event, item, contents) => {
      const from = [...this.pages.values()].find((page) => page.view.webContents === contents);
      if (from?.acting) from.events.push(`It started downloading ${item.getFilename()} to the person's Downloads folder.`);
      const path = freePath(app.getPath("downloads"), item.getFilename());
      item.setSavePath(path);
      item.once("done", (_done, state) => this.options.emit("browser:download", { path, name: parse(path).base, done: state === "completed" }));
    });
    return profile;
  }
}

type PageDialog = { dialogType: "alert" | "confirm" | "prompt"; messageText: string };

/** Shows a finished download in Finder. */
export const reveal = (path: string) => shell.showItemInFolder(path);

const isWeb = (url: string) => /^https?:/i.test(url) || url === "about:blank";

const originOf = (url: string) => {
  try {
    return new URL(url).origin;
  } catch {
    return url;
  }
};

const round = ({ x, y, width, height }: Rectangle): Rectangle => ({
  x: Math.round(x),
  y: Math.round(y),
  width: Math.max(0, Math.round(width)),
  height: Math.max(0, Math.round(height)),
});

/** "report.pdf", or "report (1).pdf" when that is taken. */
export function freePath(folder: string, name: string): string {
  const { name: stem } = parse(name);
  const ext = extname(name);
  let path = join(folder, name);
  for (let n = 1; existsSync(path); n++) path = join(folder, `${stem} (${n})${ext}`);
  return path;
}

const COMMAND = process.platform === "darwin" ? "meta" : "control";

type Press = Pick<Input, "key" | "code" | "meta" | "control" | "alt" | "shift">;

/** The page's own browser keys: reload, back and forward. */
export function ownKey(input: Press): "reload" | "back" | "forward" | "devtools" | null {
  if (!input[COMMAND]) return null;
  const key = input.key.toLowerCase();
  if (input.alt) return input.code === "KeyI" ? "devtools" : null;
  if (key === "r") return "reload";
  if (input.shift) return null;
  if (key === "[") return "back";
  if (key === "]") return "forward";
  return null;
}

/** FlowADE's keys (usePanelKeys in src/App.tsx) and the address and find bars. The rest belong to the page. */
export function isAppKey(input: Press): boolean {
  if (input.control && (input.key === "Tab" || input.code === "Backquote")) return true;
  if (!input[COMMAND] || (COMMAND === "meta" && input.control)) return false;
  if (input.alt) return input.key.startsWith("Arrow");
  if (input.shift) return input.code === "BracketLeft" || input.code === "BracketRight";
  return /^[nkotwjlfg,\\1-9]$/i.test(input.key);
}

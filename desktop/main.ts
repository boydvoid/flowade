// The desktop app: it owns the window, runs the agent host and the terminals, and
// answers the UI's calls. The UI itself is in src/.
import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, dirname, extname, join, normalize, sep } from "node:path";
import { app, BrowserWindow, dialog, ipcMain, Menu, nativeTheme, protocol, shell as desktop, type IpcMainEvent, type IpcMainInvokeEvent } from "electron";
import { Agents } from "./agent";
import { attachedFile } from "./attached";
import { Browser, reveal } from "./browser";
import { Host } from "./host";
import type { Reply } from "./preload";
import { Speech } from "./speech";
import { takeTauriStorage } from "./tauri-storage";
import { shell, Terminals } from "./terminals";

const dev = !app.isPackaged;
const DEV_URL = "http://127.0.0.1:1460";
const APP_ORIGIN = dev ? DEV_URL : "app://flowade";
const WINDOWS = process.platform === "win32";

// ── Where things are ──

/** The same folders the host itself falls back to (host/src/store.ts). A development build keeps its own beside them. */
function dataDir(): string {
  if (process.env.FLOWADE_DATA_DIR) return process.env.FLOWADE_DATA_DIR;
  const base =
    process.platform === "linux" ? (process.env.XDG_DATA_HOME ?? join(homedir(), ".local", "share")) : app.getPath("appData");
  return join(base, dev ? "app.flowade.dev" : "app.flowade");
}
const data = dataDir();
app.setName("FlowADE");
// Chromium's own files: cookies, caches and the UI's saved state.
app.setPath("userData", join(data, "chromium"));

/** Beside the app's own executable once built, and where scripts/build-host.ts puts it before that. */
const hostCommand = () =>
  join(dev ? join(app.getAppPath(), "dist-desktop") : dirname(process.execPath), `flowade-host${WINDOWS ? ".exe" : ""}`);

// Every page on a design canvas can draw with WebGL. Past Chromium's own limit of 16 the first ones go blank.
app.commandLine.appendSwitch("max-active-webgl-contexts", "64");

// ── One window ──

let window: BrowserWindow | null = null;
const emit = (event: string, payload: unknown) => {
  if (window && !window.isDestroyed()) window.webContents.send("event", event, payload);
};
const terminals = new Terminals();
const browser = new Browser({ window: () => window, emit });
const agents = new Agents(browser);
const host = new Host({ command: hostCommand(), dataDir: data, emit, answer: (call) => agents.call(call) });
const speech = new Speech({
  worker: join(app.getAppPath(), "dist-desktop/speech-worker.cjs"),
  model: dev ? join(app.getAppPath(), "dist-desktop/speech") : join(process.resourcesPath, "speech"),
  emit,
});

function openWindow() {
  window = new BrowserWindow({
    title: "FlowADE",
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 600,
    show: false,
    // A click on the window behind others is for what is under it, and not only to bring the window forward.
    acceptFirstMouse: true,
    titleBarStyle: process.platform === "darwin" ? "hidden" : "default",
    trafficLightPosition: { x: 16, y: 15 },
    webPreferences: { preload: join(app.getAppPath(), "dist-desktop/preload.cjs"), contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  const { webContents } = window;
  window.once("ready-to-show", () => window?.show());
  window.on("closed", () => (window = null));
  // The window only ever shows FlowADE. A link that asks for a new window goes to the browser.
  webContents.setWindowOpenHandler(({ url }) => {
    void openUrl(url).catch(() => {});
    return { action: "deny" };
  });
  webContents.on("did-start-navigation", (event) => {
    if (event.isMainFrame && !event.isSameDocument) browser.hideAll();
  });
  webContents.on("will-navigate", (event) => {
    if (!isApp(event.url)) event.preventDefault();
  });
  // An artifact or an HTML document stays where it is, or it could load something and send it what it holds.
  webContents.on("will-frame-navigate", (event) => {
    if (!event.isMainFrame && event.frame?.url === "about:srcdoc" && !event.url.startsWith("about:srcdoc")) event.preventDefault();
  });
  if (dev)
    webContents.on("console-message", ({ level, message }) => {
      if (level === "warning" || level === "error") console.error(`[ui] ${message}`);
    });
  void window.loadURL(`${APP_ORIGIN}/`);
}

const isApp = (url: string) => url === APP_ORIGIN || url.startsWith(`${APP_ORIGIN}/`);

async function openUrl(url: string) {
  if (!/^(https?|mailto|tel):/i.test(url)) throw new Error("Only web, mail and phone links open outside FlowADE");
  await desktop.openExternal(url);
}

// ── What the UI can ask for ──

type Args = Record<string, any>;
type OpenOptions = { directory?: boolean; multiple?: boolean; title?: string; filters?: Electron.FileFilter[] };

const commands: Record<string, (args: Args) => unknown> = {
  host_call: ({ method, params }) => host.call(method, params),
  set_appearance: ({ appearance }) => {
    nativeTheme.themeSource = appearance === "light" || appearance === "dark" ? appearance : "system";
  },
  open_url: ({ url }) => openUrl(String(url)),
  open_dialog: async ({ directory, multiple, title, filters }: OpenOptions) => {
    const properties: ("openDirectory" | "createDirectory" | "openFile" | "multiSelections")[] = directory
      ? ["openDirectory", "createDirectory"]
      : ["openFile"];
    if (multiple) properties.push("multiSelections");
    const options = { title, message: title, filters, properties };
    const { canceled, filePaths } = await (window ? dialog.showOpenDialog(window, options) : dialog.showOpenDialog(options));
    if (canceled) return null;
    return multiple ? filePaths : (filePaths[0] ?? null);
  },
  terminal_start: async ({ cwd, cols, rows, onEvent }) =>
    terminals.open(await shell(cwd ?? null, app.getVersion()), cols, rows, true, (_id, event) =>
      emit(`channel:${onEvent}`, event),
    ),
  terminal_drawn: ({ id, bytes }) => terminals.drawn(id, bytes),
  terminal_info: ({ ids }) => Promise.all((ids as number[]).map((id) => terminals.info(id))),
  // The page loaded afresh, so nothing shows the terminals it had.
  terminal_reset: () => terminals.closeAll(),
  pty_write: ({ id, data }) => terminals.write(id, data),
  pty_resize: ({ id, cols, rows }) => terminals.resize(id, cols, rows),
  pty_kill: ({ id }) => terminals.close(id),
  browser_show: ({ id, url, rect }) => browser.show(id, url, rect),
  browser_hide: ({ id }) => browser.hide(id),
  browser_still: ({ id }) => browser.still(id),
  browser_go: ({ id, url }) => browser.go(id, url),
  browser_act: ({ id, action }) => browser.act(id, action),
  browser_find: ({ id, text, forward, next }) => browser.find(id, text, { forward, next }),
  browser_keep: ({ ids }) => browser.keep(ids),
  browser_hold: ({ id, held }) => browser.hold(id, held),
  browser_clear: () => browser.clear(),
  // The host says where it is, and only for something in a project.
  trash: async ({ root, path }) => {
    const { file } = (await host.call("files.locate", { root, path })) as { file: string };
    await desktop.trashItem(file);
  },
  reveal: ({ path }) => reveal(path),
  speech_start: () => speech.start(),
  speech_hear: ({ id, sound }) => speech.hear(id, sound),
  speech_finish: ({ id }) => speech.finish(id),
  speech_drop: ({ id }) => speech.drop(id),
  speech_settings: () => speech.openSettings(),
  signin_start: async ({ provider, cols, rows }) => {
    const spec = (await host.call("providers.signIn", { id: provider })) as {
      title?: string;
      command?: string;
      args?: string[];
      env?: Record<string, string>;
    };
    if (!spec.command) throw new Error("The host sent no command");
    const { command, args = [], title = "Sign in" } = spec;
    const program = { file: command, args, cwd: homedir(), env: { ...process.env, ...spec.env } };
    const id = terminals.open(program, cols, rows, false, (id, event) =>
      event.type === "data" ? emit("pty:data", { id, data: event.data }) : emit("pty:exit", { id, code: event.code }),
    );
    return { id, title, command: [basename(command), ...args].join(" ") };
  },
};

/** Only FlowADE's own page is answered, never a frame inside it or anything else. */
const isUi = (event: IpcMainInvokeEvent | IpcMainEvent) =>
  event.sender === window?.webContents && event.senderFrame === window.webContents.mainFrame && isApp(event.senderFrame.url);

ipcMain.handle("invoke", async (event, command: string, args: Args): Promise<Reply> => {
  try {
    if (!isUi(event) || !Object.hasOwn(commands, command)) throw new Error(`FlowADE has no ${command}`);
    return { ok: true, value: await commands[command]!(args ?? {}) };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
});
ipcMain.on("tauri-storage", (event) => {
  event.returnValue = !dev && event.sender === window?.webContents ? takeTauriStorage(app.getPath("userData")) : {};
});

// ── Pages ──

protocol.registerSchemesAsPrivileged([
  { scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true, codeCache: true } },
  { scheme: "design", privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } },
  { scheme: "attachment", privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
]);

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".wasm": "application/wasm",
};

/** The built UI, from the app itself. */
async function appFile(request: Request): Promise<Response> {
  const root = join(app.getAppPath(), "dist");
  const path = decodeURIComponent(new URL(request.url).pathname);
  const file = normalize(join(root, path === "/" ? "index.html" : path));
  if (!file.startsWith(root + sep)) return new Response("Not found", { status: 404 });
  try {
    return new Response(await readFile(file), { headers: { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream" } });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}

/**
 * Answers `design://localhost/<address>` with a file of a design, for the frames on a canvas.
 * The host decides what may be read (host/src/design/files.ts). Pages get no way out to the network.
 */
async function designFile(request: Request): Promise<Response> {
  const address = new URL(request.url).pathname;
  const reply = (await host.call("design.file", { address }).catch(() => null)) as {
    file?: { type: string; base64: string } | null;
  } | null;
  const headers = {
    "Cache-Control": "no-store",
    // A sandboxed page has no origin of its own, and fonts are only given to one that is allowed.
    "Access-Control-Allow-Origin": "*",
    "Content-Security-Policy": "default-src design: data: blob: 'unsafe-inline'",
  };
  if (!reply?.file)
    return new Response("This file isn't in the design folder.", { status: 404, headers: { ...headers, "Content-Type": "text/plain" } });
  return new Response(Buffer.from(reply.file.base64, "base64"), { headers: { ...headers, "Content-Type": reply.file.type } });
}

/** The app's own menu, without Close Window: ⌘W closes the focused panel instead. */
function menu() {
  return Menu.buildFromTemplate([
    {
      label: "FlowADE",
      submenu: [
        { role: "about" },
        { type: "separator" },
        { role: "services" },
        { type: "separator" },
        { role: "hide" },
        { role: "hideOthers" },
        { role: "unhide" },
        { type: "separator" },
        { role: "quit" },
      ],
    },
    {
      label: "Edit",
      submenu: [
        { role: "undo" },
        { role: "redo" },
        { type: "separator" },
        { role: "cut" },
        { role: "copy" },
        { role: "paste" },
        { role: "selectAll" },
      ],
    },
    {
      label: "Window",
      submenu: [
        { role: "minimize" },
        { role: "zoom" },
        { role: "togglefullscreen" },
        ...(dev ? [{ type: "separator" } as const, { role: "toggleDevTools" } as const] : []),
      ],
    },
  ]);
}

// ── Start and stop ──

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => {
    if (window?.isMinimized()) window.restore();
    window?.focus();
  });
  void app.whenReady().then(() => {
    protocol.handle("app", appFile);
    protocol.handle("design", designFile);
    protocol.handle("attachment", (request) => attachedFile(join(data, "attachments"), request, APP_ORIGIN));
    Menu.setApplicationMenu(menu());
    if (dev && process.platform === "darwin") app.dock?.setIcon(join(app.getAppPath(), "desktop/icons/dev/icon.png"));
    host.start();
    openWindow();
  });
  app.on("window-all-closed", () => app.quit());
  let quitting = false;
  app.on("will-quit", (event) => {
    if (quitting) return;
    // Terminals are hung up first, which takes a moment.
    quitting = true;
    event.preventDefault();
    host.stop();
    speech.stop();
    void Promise.race([terminals.closeAll(), new Promise((done) => setTimeout(done, 2000))]).then(() => app.exit());
  });
}

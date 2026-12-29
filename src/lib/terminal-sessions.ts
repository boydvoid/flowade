// The shells behind the terminal dock. Each has an xterm that outlives the component
// showing it, so hiding the dock or changing a split never loses
// output. The dock's actions are here too, since they work on both the layout and shells.
import { onColorsChange } from "./appearance";
import { openWeb } from "./browser";
import { Channel, invoke } from "./native";
import { FitAddon } from "@xterm/addon-fit";
import { WebLinksAddon } from "@xterm/addon-web-links";
import { Terminal, type ITheme } from "@xterm/xterm";
import "@xterm/xterm/css/xterm.css";
import { create } from "zustand";
import { askConfirm } from "@/components/overlays";
import { useBench } from "./bench";
import { usePanels } from "./panels";
import { shellBeside, type SplitDirection, type Step } from "./terminal-layout";
import { frontTab, useTerminals } from "./terminals";

type TerminalEvent = { type: "data"; data: string } | { type: "exit"; code: number | null };
export type ShellInfo = { cwd: string | null; running: string | null };

type Session = {
  term: Terminal;
  fit: FitAddon;
  /** Moved between the dock's panes, with the terminal inside. */
  element: HTMLDivElement;
  cwd: string | null;
  /** The running shell. Null before it starts and after it ends. */
  pty: number | null;
  state: "new" | "starting" | "running" | "ended";
  closed: boolean;
};

/** Menlo for text. Prompt themes draw icons it lacks, which come from a Nerd Font if one is installed. */
const FONTS = [
  "Menlo, 'SF Mono', Consolas, 'DejaVu Sans Mono'",
  "'Symbols Nerd Font Mono', 'MesloLGS NF', 'MesloLGS Nerd Font Mono', 'FiraCode Nerd Font Mono'",
  "'JetBrainsMono Nerd Font Mono', 'Hack Nerd Font Mono', monospace",
].join(", ");

const sessions = new Map<string, Session>();

/** Where each shell is and what it's running, by shell. */
export const useShellInfo = create<Record<string, ShellInfo>>(() => ({}));

/** Marks the dock, so keys know when a shell has the keyboard. */
export const DOCK_ATTR = "data-terminal-dock";

/** A page that just loaded shows none of the shells it had before, so they are closed first. */
const ready = invoke("terminal_reset").catch(() => {});

/** Where a new terminal opens. The dock sets it, since it knows the threads and projects. */
let folderNow: () => string | null = () => null;
export function setFolderSource(source: () => string | null) {
  folderNow = source;
}

function decode(base64: string): Uint8Array {
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}

function theme(): ITheme {
  const styles = getComputedStyle(document.documentElement);
  const color = (name: string) => styles.getPropertyValue(`--terminal${name}`).trim();
  const hues = {
    red: color("-red"),
    green: color("-green"),
    yellow: color("-yellow"),
    blue: color("-blue"),
    magenta: color("-magenta"),
    cyan: color("-cyan"),
  };
  return {
    background: color(""),
    foreground: color("-ink"),
    cursor: color("-ink"),
    cursorAccent: color(""),
    selectionBackground: `${color("-ink").replace(/^#(\w)(\w)(\w)$/, "#$1$1$2$2$3$3")}33`,
    black: color("-line"),
    white: color("-ink"),
    brightBlack: color("-dim"),
    brightWhite: "#ffffff",
    ...hues,
    brightRed: hues.red,
    brightGreen: hues.green,
    brightYellow: hues.yellow,
    brightBlue: hues.blue,
    brightMagenta: hues.magenta,
    brightCyan: hues.cyan,
  };
}

onColorsChange(() => {
  for (const { term } of sessions.values()) term.options.theme = theme();
});

/** What ⌘ and an editing key send, as in other Mac terminals: start of line, end of line, clear line. */
const LINE_KEYS: Record<string, string> = { ArrowLeft: "\x01", ArrowRight: "\x05", Backspace: "\x15" };

export const isToggleKey = (event: KeyboardEvent) =>
  event.ctrlKey && !event.metaKey && !event.altKey && (event.code === "Backquote" || event.key === "`");

function makeSession(id: string, cwd: string | null): Session {
  const term = new Terminal({
    fontFamily: FONTS,
    fontSize: 12,
    lineHeight: 1.3,
    cursorBlink: true,
    scrollback: 10_000,
    theme: theme(),
  });
  const fit = new FitAddon();
  term.loadAddon(fit);
  // A plain click is for selecting, so links open on ⌘ click.
  term.loadAddon(new WebLinksAddon((event, url) => void ((event.metaKey || event.ctrlKey) && openWeb(url))));
  const element = document.createElement("div");
  element.className = "h-full w-full";
  const session: Session = { term, fit, element, cwd, pty: null, state: "new", closed: false };

  const type = (data: string) => {
    if (session.pty !== null) void invoke("pty_write", { id: session.pty, data }).catch(() => {});
    else if (session.state === "ended" && data === "\r") void start(id, session);
  };
  term.onData(type);
  term.onBinary(type);
  term.onResize(({ cols, rows }) => {
    if (session.pty !== null) void invoke("pty_resize", { id: session.pty, cols, rows }).catch(() => {});
  });
  // The app's own keys go past the shell to the window.
  term.attachCustomKeyEventHandler((event) => {
    if (isToggleKey(event) || (event.ctrlKey && event.key === "Tab")) return false;
    if (!event.metaKey) return true;
    const line = LINE_KEYS[event.key];
    if (line && !event.altKey && !event.shiftKey) {
      if (event.type === "keydown") type(line);
      event.preventDefault();
    }
    return false;
  });
  return session;
}

async function start(id: string, session: Session) {
  const { term } = session;
  session.state = "starting";
  const began = Date.now();
  /** Leaves the reason on screen, and Return tries again. */
  const failed = (reason: string) => {
    session.state = "ended";
    session.pty = null;
    term.write(`\r\n\x1b[31m${reason}\x1b[0m\r\n\x1b[90mPress Return to try again.\x1b[0m\r\n`);
  };
  const channel = new Channel<TerminalEvent>((event) => {
    if (event.type === "exit") channel.close();
    if (session.closed) return;
    if (event.type === "data") {
      const bytes = decode(event.data);
      term.write(bytes, () => {
        if (session.pty !== null) void invoke("terminal_drawn", { id: session.pty, bytes: bytes.length }).catch(() => {});
      });
    } else if (event.code && Date.now() - began < 1000) {
      // It never got going, so keep whatever it said on screen.
      failed(`The shell ended with code ${event.code}.`);
    } else drop([id]);
  });
  try {
    await ready;
    const pty = await invoke<number>("terminal_start", {
      cwd: session.cwd,
      cols: term.cols,
      rows: term.rows,
      onEvent: channel,
    });
    if (session.closed) return void invoke("pty_kill", { id: pty });
    // It may already have ended while the reply was on its way.
    if (session.state !== "starting") return;
    session.pty = pty;
    session.state = "running";
    // The pane can have changed size since.
    void invoke("pty_resize", { id: pty, cols: term.cols, rows: term.rows }).catch(() => {});
  } catch (error) {
    channel.close();
    if (!session.closed) failed(`Couldn't open a shell: ${String(error)}.`);
  }
}

/** Shows a shell in a pane, starting it the first time. Returns what takes it out again. */
export function attach(id: string, pane: HTMLElement): () => void {
  let session = sessions.get(id);
  if (!session) {
    session = makeSession(id, folderNow());
    sessions.set(id, session);
  }
  const { term, fit, element } = session;
  pane.append(element);
  if (!term.element) term.open(element);
  const refit = () => {
    // A pane on its way in or out has no size to fit.
    if (pane.clientWidth > 40 && pane.clientHeight > 24) fit.fit();
  };
  refit();
  if (session.state === "new") void start(id, session);
  const resize = new ResizeObserver(refit);
  resize.observe(pane);
  return () => {
    resize.disconnect();
    if (element.parentElement === pane) element.remove();
  };
}

export function selectionOf(shell: string): string {
  return sessions.get(shell)?.term.getSelection() ?? "";
}

export function clearShell(shell: string) {
  sessions.get(shell)?.term.clear();
}

/** Looks up what the given shells are doing. */
export async function refreshInfo(shells: string[]): Promise<ShellInfo[]> {
  const live = shells.filter((id) => sessions.get(id)?.pty != null);
  if (!live.length) return [];
  const found = await invoke<(ShellInfo | null)[]>("terminal_info", { ids: live.map((id) => sessions.get(id)!.pty) });
  const known = useShellInfo.getState();
  const changed = live.flatMap((id, i) => {
    const info = found[i];
    if (!info || (known[id]?.cwd === info.cwd && known[id]?.running === info.running)) return [];
    return [[id, info] as const];
  });
  if (changed.length) useShellInfo.setState(Object.fromEntries(changed));
  return found.filter((info) => info !== null);
}

// ── The dock's actions ──

/** What had the keyboard before the dock took it. */
let before: HTMLElement | null = null;

export function dockHasFocus(): boolean {
  return Boolean(document.activeElement?.closest(`[${DOCK_ATTR}]`));
}

/** Gives the keyboard to the front terminal's active shell, once it's on screen. */
export function focusShell() {
  // On the bench it may be out of sight.
  if (usePanels.getState().bench && useTerminals.getState().open) useBench.getState().go("terminal");
  if (!dockHasFocus() && document.activeElement instanceof HTMLElement) before = document.activeElement;
  requestAnimationFrame(() => {
    const tab = frontTab(useTerminals.getState());
    if (tab && useTerminals.getState().open) sessions.get(tab.active)?.term.focus();
  });
}

function hide() {
  if (usePanels.getState().bench) useBench.getState().hide("terminal");
  else useTerminals.getState().setOpen(false);
  if (dockHasFocus()) (document.activeElement as HTMLElement).blur();
  if (before?.isConnected) before.focus();
}

/** Opens the dock, moves the keyboard to it, or closes it when it has the keyboard already. */
export function toggleDock({ focusFirst = true } = {}) {
  const state = useTerminals.getState();
  if (state.open && (!focusFirst || dockHasFocus())) return hide();
  if (!state.tabs.length) state.add();
  state.setOpen(true);
  focusShell();
}

export function newTerminal() {
  useTerminals.getState().add();
  useTerminals.getState().setOpen(true);
  focusShell();
}

export async function splitTerminal(direction: SplitDirection, shell?: string) {
  const from = shell ?? frontTab(useTerminals.getState())?.active;
  if (!from) return;
  // The new shell opens where the one it came from is now.
  const [info] = await refreshInfo([from]).catch(() => []);
  const cwd = info?.cwd ?? sessions.get(from)?.cwd ?? folderNow();
  const id = useTerminals.getState().split(direction, from);
  if (!id) return;
  // Made before the pane mounts, so it starts in that folder rather than the default.
  sessions.set(id, makeSession(id, cwd));
  focusShell();
}

/** Ends shells and takes them out of the dock, without asking. */
function drop(shells: string[], focused = dockHasFocus()) {
  for (const id of shells) {
    const session = sessions.get(id);
    if (!session) continue;
    session.closed = true;
    sessions.delete(id);
    if (session.pty !== null) void invoke("pty_kill", { id: session.pty }).catch(() => {});
    session.term.dispose();
    session.element.remove();
  }
  useShellInfo.setState((s) => Object.fromEntries(Object.entries(s).filter(([id]) => !shells.includes(id))), true);
  useTerminals.getState().remove(shells);
  if (!focused) return;
  // As a mode it stays, and the thread comes back.
  const { open, tabs } = useTerminals.getState();
  if (open && !tabs.length) useBench.getState().hide("terminal");
  else if (open) focusShell();
  else if (before?.isConnected) before.focus();
}

/** Closes shells, asking first when one is running something. */
export async function closeShells(shells: string[]) {
  const focused = dockHasFocus();
  const infos = await refreshInfo(shells).catch(() => []);
  const running = [...new Set(infos.flatMap((info) => (info.running ? [info.running] : [])))];
  if (!running.length) return drop(shells, focused);
  askConfirm({
    title: shells.length > 1 ? "Close these shells?" : "Close this shell?",
    detail: `${running.join(", ")} ${running.length > 1 ? "are" : "is"} still running and will be stopped.`,
    confirmLabel: "Close",
    run: async () => drop(shells, focused),
  });
}

const ARROWS: Record<string, Step> = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };

/**
 * The terminal's keys. ⌃` opens, focuses and hides the dock and ⌃⇧` adds a terminal, from
 * anywhere. The rest work while a shell has the keyboard: ⌘D and ⇧⌘D split, ⌥⌘ and an
 * arrow moves between shells, ⌘T adds a terminal, ⇧⌘[ and ⇧⌘] switch terminals, ⌘W closes
 * the shell and ⌘K clears it. Returns whether it took the key.
 */
export function terminalKey(event: KeyboardEvent): boolean {
  if (isToggleKey(event)) {
    if (event.repeat) return true;
    if (event.shiftKey) newTerminal();
    else toggleDock();
    return true;
  }
  if (!dockHasFocus()) return false;
  const state = useTerminals.getState();
  const tab = frontTab(state);
  if (!tab) return false;
  const step = (by: -1 | 1) => {
    state.step(by);
    focusShell();
    return true;
  };
  if (event.ctrlKey && event.key === "Tab") return step(event.shiftKey ? -1 : 1);
  if (!event.metaKey || event.ctrlKey) return false;
  const key = event.key.toLowerCase();
  const arrow = ARROWS[event.key];
  if (event.altKey) {
    if (!arrow || event.shiftKey) return false;
    // Past the last shell on that side the key is the bench's.
    if (usePanels.getState().bench && !shellBeside(tab.root, tab.active, arrow)) return false;
    state.move(arrow);
    focusShell();
    return true;
  }
  if (event.shiftKey) {
    if (key === "d") return void splitTerminal("column"), true;
    if (event.code === "BracketLeft") return step(-1);
    if (event.code === "BracketRight") return step(1);
    return false;
  }
  if (key === "d") return void splitTerminal("row"), true;
  if (key === "t") return newTerminal(), true;
  if (key === "w") return void closeShells([tab.active]), true;
  if (key === "k") return clearShell(tab.active), true;
  return false;
}

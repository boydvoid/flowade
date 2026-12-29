// Terminals: the shells in the terminal dock, and a provider's own sign-in sheet.
//
// The UI never names a program. A dock terminal is always the person's login shell, and
// a sign-in's command comes from the agent host. Keystrokes go straight to the program
// and its output straight back; FlowADE keeps neither.
import { execFile } from "node:child_process";
import { readlink, stat } from "node:fs/promises";
import { homedir, userInfo } from "node:os";
import { basename } from "node:path";
import { promisify } from "node:util";
import { spawn, type IPty } from "node-pty";

const run = promisify(execFile);

/** Output the UI hasn't drawn yet, past which reading pauses. The program then waits, as in any slow terminal. */
const MAX_UNDRAWN = 1024 * 1024;

export type TerminalEvent =
  /** Raw bytes, base64 encoded, so a character split across reads survives. */
  { type: "data"; data: string } | { type: "exit"; code: number | null };

/** What a terminal is doing, for its tab and for asking before it closes. */
type Info = {
  /** The folder the shell is in now. Null where the system can't say. */
  cwd: string | null;
  /** The program in front of the shell, when there is one. */
  running: string | null;
};

type Program = { file: string; args: string[]; cwd: string; env: Record<string, string | undefined> };
type Session = { pty: IPty; undrawn: number; paused: boolean };

export class Terminals {
  private sessions = new Map<number, Session>();
  private nextId = 0;

  /** Runs a program in a new terminal. `paced` waits for the UI to report what it drew. */
  open(program: Program, cols: number, rows: number, paced: boolean, output: (id: number, event: TerminalEvent) => void) {
    const id = ++this.nextId;
    const pty = spawn(program.file, program.args, {
      name: "xterm-256color",
      ...size(cols, rows),
      cwd: program.cwd,
      env: { ...program.env, TERM: "xterm-256color", COLORTERM: "truecolor" },
      encoding: null,
    });
    const session: Session = { pty, undrawn: 0, paused: false };
    this.sessions.set(id, session);
    // With no encoding set, node-pty hands over buffers, which its types don't say.
    pty.onData((data) => {
      const bytes = data as unknown as Buffer;
      output(id, { type: "data", data: Buffer.from(bytes).toString("base64") });
      if (!paced) return;
      session.undrawn += bytes.length;
      if (session.undrawn > MAX_UNDRAWN && !session.paused) {
        session.paused = true;
        pty.pause();
      }
    });
    pty.onExit(({ exitCode }) => {
      this.sessions.delete(id);
      output(id, { type: "exit", code: exitCode });
    });
    return id;
  }

  write(id: number, data: string) {
    this.require(id).pty.write(data);
  }

  resize(id: number, cols: number, rows: number) {
    const next = size(cols, rows);
    this.require(id).pty.resize(next.cols, next.rows);
  }

  /** The UI drew this much output. */
  drawn(id: number, bytes: number) {
    const session = this.sessions.get(id);
    if (!session) return;
    session.undrawn = Math.max(0, session.undrawn - bytes);
    if (session.paused && session.undrawn <= MAX_UNDRAWN) {
      session.paused = false;
      session.pty.resume();
    }
  }

  async info(id: number): Promise<Info | null> {
    const shell = this.sessions.get(id)?.pty.pid;
    if (!shell || process.platform === "win32") return null;
    const [cwd, front] = await Promise.all([folderOf(shell), inFront(shell)]);
    return { cwd, running: front !== null && front !== shell ? await nameOf(front) : null };
  }

  /** Takes a terminal out and hangs it up, as closing a terminal window does. */
  async close(id: number) {
    const session = this.sessions.get(id);
    if (!session) return;
    this.sessions.delete(id);
    const { pty } = session;
    // A paused program would never see the end of its output.
    if (session.paused) pty.resume();
    if (process.platform !== "win32") {
      // The program in front, which may not be the shell.
      const front = await inFront(pty.pid);
      try {
        if (front !== null && front !== pty.pid) process.kill(-front, "SIGHUP");
      } catch {
        // It ended by itself.
      }
    }
    try {
      pty.kill();
    } catch {
      // So did the shell.
    }
  }

  /** Ends every open terminal, when the app quits or its page reloads. */
  async closeAll() {
    await Promise.all([...this.sessions.keys()].map((id) => this.close(id)));
  }

  private require(id: number): Session {
    const session = this.sessions.get(id);
    if (!session) throw new Error("That terminal has closed");
    return session;
  }
}

/** The person's login shell, in a folder. */
export async function shell(cwd: string | null, version: string): Promise<Program> {
  if (cwd && !(await stat(cwd).then((s) => s.isDirectory(), () => false))) throw new Error(`${cwd} isn't there anymore`);
  const env: Program["env"] = { ...process.env, TERM_PROGRAM: "FlowADE", TERM_PROGRAM_VERSION: version };
  delete env.TERM_SESSION_ID;
  // An app opened from Finder has no locale, and shells then mangle anything but ASCII.
  if (process.platform === "darwin" && !env.LC_ALL && !env.LC_CTYPE && !env.LANG) env.LANG = "en_US.UTF-8";
  const windows = process.platform === "win32";
  return {
    file: windows ? (process.env.COMSPEC ?? "cmd.exe") : process.env.SHELL || userInfo().shell || "/bin/sh",
    args: windows ? [] : ["-l"],
    cwd: cwd ?? homedir(),
    env,
  };
}

const size = (cols: number, rows: number) => ({ cols: Math.max(10, cols), rows: Math.max(2, rows) });

/** The process group in front in a shell's terminal: the shell's own when it waits for input. */
async function inFront(shellPid: number): Promise<number | null> {
  const found = await ask("ps", ["-o", "tpgid=", "-p", String(shellPid)]);
  const group = Number(found);
  return found && group > 0 ? group : null;
}

async function nameOf(pid: number): Promise<string> {
  const path = await ask("ps", ["-o", "comm=", "-p", String(pid)]);
  return path ? basename(path).replace(/^-/, "") : "a program";
}

async function folderOf(pid: number): Promise<string | null> {
  if (process.platform === "linux") return readlink(`/proc/${pid}/cwd`).catch(() => null);
  const found = await ask("/usr/sbin/lsof", ["-a", "-p", String(pid), "-d", "cwd", "-Fn"]);
  return /^n(.+)$/m.exec(found)?.[1] ?? null;
}

const ask = (file: string, args: string[]) =>
  run(file, args, { timeout: 3000 }).then(({ stdout }) => stdout.trim(), () => "");

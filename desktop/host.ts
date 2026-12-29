// Runs the agent host and carries JSON-RPC between it and the UI.
//
// Requests go out as one JSON line on the host's stdin. Replies come back on its stdout
// and are matched to the waiting caller by id. Lines without an id are notifications
// and go to the UI as `host:event`, except `desktop.call`, which this app answers itself.
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";

const CALL_TIMEOUT = 60_000;
const MAX_RESTARTS = 5;

type Waiter = { resolve: (value: unknown) => void; reject: (error: Error) => void; timer: NodeJS.Timeout };
type Message = { id?: number; result?: unknown; error?: { message?: string }; method?: string; params?: { id: string; call: unknown } };

export class Host {
  private child: ChildProcessWithoutNullStreams | null = null;
  private pending = new Map<number, Waiter>();
  private nextId = 0;
  private restarts = 0;
  private stopped = false;

  constructor(
    private options: {
      command: string;
      dataDir: string;
      emit: (event: string, payload: unknown) => void;
      /** Answers what the host asks of the app. */
      answer: (params: any) => Promise<unknown>;
    },
  ) {}

  /** Starts the host and keeps it running: if it exits, waiting calls fail and it is started again, a few times at most. */
  start() {
    const child = spawn(this.options.command, [], {
      env: { ...process.env, FLOWADE_DATA_DIR: this.options.dataDir },
      stdio: "pipe",
    });
    this.child = child;
    let ended = false;
    const end = (reason: string) => {
      if (ended) return;
      ended = true;
      console.error(`[host] ${reason}`);
      this.child = null;
      this.failPending("The agent host stopped");
      if (this.stopped) return;
      this.restarts += 1;
      if (this.restarts > MAX_RESTARTS) return this.options.emit("host:down", "The agent host keeps stopping");
      setTimeout(() => !this.stopped && this.start(), 500 * this.restarts);
    };

    // Split on bytes rather than text, so a character cut in two by a read survives.
    let rest: Buffer[] = [];
    child.stdout.on("data", (chunk: Buffer) => {
      let from = 0;
      for (let at = chunk.indexOf(10); at !== -1; at = chunk.indexOf(10, from)) {
        this.receive(Buffer.concat([...rest, chunk.subarray(from, at)]).toString("utf8"));
        rest = [];
        from = at + 1;
      }
      if (from < chunk.length) rest.push(chunk.subarray(from));
    });
    child.stderr.on("data", (chunk: Buffer) => process.stderr.write(`[host] ${chunk.toString()}`));
    // A write to a host that just died fails here; its exit is handled below.
    child.stdin.on("error", () => {});
    child.on("error", (error) => end(`error: ${error.message}`));
    child.on("exit", (code, signal) => end(`exited with ${code ?? signal}`));
  }

  /** Sends one request and waits for its reply. The host itself checks the method's name. */
  call(method: string, params: unknown = {}): Promise<unknown> {
    const child = this.child;
    if (!child) return Promise.reject(new Error("The agent host is not running"));
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`The agent host took too long to answer ${method}`));
      }, CALL_TIMEOUT);
      this.pending.set(id, { resolve, reject, timer });
      child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`);
    });
  }

  /** Stops the host when the app quits, so no process is left behind. */
  stop() {
    this.stopped = true;
    this.child?.kill();
  }

  private receive(line: string) {
    let message: Message;
    try {
      message = JSON.parse(line) as Message;
    } catch {
      console.error(`[host] not JSON: ${line}`);
      return;
    }
    if (message.method === "desktop.call") return void this.answer(message.params!);
    if (typeof message.id !== "number") return this.options.emit("host:event", message);
    const waiter = this.pending.get(message.id);
    if (!waiter) return;
    this.pending.delete(message.id);
    clearTimeout(waiter.timer);
    if (message.error) waiter.reject(new Error(message.error.message ?? "The agent host returned an error"));
    else waiter.resolve(message.result ?? null);
  }

  /** The host asked something of the app. The answer goes back as a call of its own. */
  private async answer({ id, call }: { id: string; call: unknown }) {
    const reply = await this.options.answer(call).then(
      (result) => ({ id, result }),
      (error: unknown) => ({ id, error: error instanceof Error ? error.message : String(error) }),
    );
    // A host that stopped meanwhile no longer needs it.
    await this.call("desktop.reply", reply).catch(() => {});
  }

  private failPending(reason: string) {
    for (const { reject, timer } of this.pending.values()) {
      clearTimeout(timer);
      reject(new Error(reason));
    }
    this.pending.clear();
  }
}

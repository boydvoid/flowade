// JSON-RPC with a CLI over stdio, one object per line, for the adapters that drive one
// this way: `codex app-server` and `agy acp`.

export type RequestId = string | number;

export type RpcMessage = {
  /** Codex leaves it out; ACP needs it. */
  jsonrpc?: "2.0";
  id?: RequestId;
  method?: string;
  params?: unknown;
  result?: unknown;
  error?: { code: number; message: string; data?: unknown };
};

/** An error the CLI answered a request with. */
export class RpcError extends Error {
  constructor(
    readonly code: number,
    message: string,
  ) {
    super(message);
  }
}

export type Handlers = {
  notification(method: string, params: unknown): void;
  request(id: RequestId, method: string, params: unknown): void;
  exit(code: number | null): void;
};

export type RpcOptions = {
  /** The CLI and its arguments. */
  command: string[];
  /** What it is called in the log. */
  name: string;
  cwd: string;
  env: Record<string, string>;
  /** Sent with every message, such as the version ACP needs. */
  envelope?: Pick<RpcMessage, "jsonrpc">;
};

export class Rpc {
  private proc: ReturnType<typeof spawn>;
  private name: string;
  private envelope: Pick<RpcMessage, "jsonrpc">;
  private next = 1;
  private pending = new Map<RequestId, { resolve(v: unknown): void; reject(e: Error): void }>();
  exited = false;

  constructor(options: RpcOptions, private on: Handlers) {
    this.name = options.name;
    this.envelope = options.envelope ?? {};
    this.proc = spawn(options);
    void this.read(this.proc.stdout, (line) => this.dispatch(line));
    void this.read(this.proc.stderr, (line) => line.trim() && console.error(`[${this.name}] ${line}`));
    void this.proc.exited.then((code) => {
      this.exited = true;
      for (const p of this.pending.values()) p.reject(new Error(`${this.name} exited (${code})`));
      this.pending.clear();
      this.on.exit(code);
    });
  }

  private async read(stream: ReadableStream<Uint8Array>, line: (text: string) => void) {
    const decoder = new TextDecoder();
    let buffer = "";
    try {
      for await (const chunk of stream) {
        buffer += decoder.decode(chunk, { stream: true });
        let at: number;
        while ((at = buffer.indexOf("\n")) !== -1) {
          line(buffer.slice(0, at));
          buffer = buffer.slice(at + 1);
        }
      }
    } catch {
      // The process went away; exit handles it.
    }
    if (buffer) line(buffer);
  }

  private dispatch(line: string) {
    if (!line.trim()) return;
    let msg: RpcMessage;
    try {
      msg = JSON.parse(line);
    } catch {
      console.error(`[${this.name}] unparsed: ${line.slice(0, 200)}`);
      return;
    }
    try {
      if (msg.method !== undefined && msg.id !== undefined) this.on.request(msg.id, msg.method, msg.params);
      else if (msg.method !== undefined) this.on.notification(msg.method, msg.params);
      else if (msg.id !== undefined) {
        const waiter = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) waiter?.reject(new RpcError(msg.error.code, msg.error.message));
        else waiter?.resolve(msg.result);
      }
    } catch (error) {
      console.error(`[${this.name}] handler failed for ${msg.method ?? msg.id}:`, error);
    }
  }

  private write(msg: RpcMessage) {
    if (this.exited) return;
    try {
      this.proc.stdin.write(`${JSON.stringify({ ...this.envelope, ...msg })}\n`);
      void this.proc.stdin.flush();
    } catch (error) {
      console.error(`[${this.name}] write failed:`, error);
    }
  }

  request<T>(method: string, params: unknown, timeoutMs = 0): Promise<T> {
    if (this.exited) return Promise.reject(new Error(`${this.name} is not running`));
    const id = this.next++;
    return new Promise<T>((resolve, reject) => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      if (timeoutMs)
        timer = setTimeout(() => {
          this.pending.delete(id);
          reject(new Error(`${method} timed out`));
        }, timeoutMs);
      this.pending.set(id, {
        resolve: (v) => (clearTimeout(timer), resolve(v as T)),
        reject: (e) => (clearTimeout(timer), reject(e)),
      });
      this.write({ id, method, params });
    });
  }

  notify(method: string, params?: unknown) {
    this.write(params === undefined ? { method } : { method, params });
  }

  reply(id: RequestId, result: unknown) {
    this.write({ id, result });
  }

  fail(id: RequestId, code: number, message: string) {
    this.write({ id, error: { code, message } });
  }

  kill() {
    if (!this.exited) this.proc.kill();
  }
}

function spawn({ command, cwd, env }: RpcOptions) {
  return Bun.spawn(command, { cwd, env, stdin: "pipe", stdout: "pipe", stderr: "pipe" });
}

// One message per line over a socket. A read can end inside a character and a write can be
// taken only in part, so both ends keep what is left over. Screenshots make that common.
import type { Socket } from "bun";

export class LineReader {
  private rest: Buffer[] = [];

  /** The lines this read completed. */
  push(chunk: Buffer): string[] {
    const lines: string[] = [];
    let from = 0;
    for (let at = chunk.indexOf(10); at !== -1; at = chunk.indexOf(10, from)) {
      lines.push(Buffer.concat([...this.rest, chunk.subarray(from, at)]).toString("utf8"));
      this.rest = [];
      from = at + 1;
    }
    // Copied, since the socket may use its buffer again.
    if (from < chunk.length) this.rest.push(Buffer.from(chunk.subarray(from)));
    return lines;
  }
}

export class LineWriter {
  private queue: Uint8Array[] = [];

  constructor(private socket: Pick<Socket<any>, "write">) {}

  write(message: object) {
    this.queue.push(Buffer.from(`${JSON.stringify(message)}\n`));
    this.flush();
  }

  /** Sends what is waiting. Called again when the socket has room. */
  flush() {
    while (this.queue.length) {
      const next = this.queue[0]!;
      const taken = this.socket.write(next);
      if (taken < next.length) {
        if (taken > 0) this.queue[0] = next.subarray(taken);
        return;
      }
      this.queue.shift();
    }
  }
}

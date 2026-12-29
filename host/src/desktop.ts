// Asking the desktop app to do something, such as moving an agent's browser tab. The host
// only ever answers the app, so a question goes out as a `desktop.call` notification and
// the app answers it with the `desktop.reply` method.

type Waiter = { resolve: (result: unknown) => void; reject: (error: Error) => void; timer: Timer };

/** Longer than the slowest browser step, which gives up by itself first. */
const LIMIT_MS = 90_000;

export class Desktop {
  private waiting = new Map<string, Waiter>();

  constructor(private send: (call: { id: string; call: unknown }) => void) {}

  call(call: unknown): Promise<unknown> {
    const id = Bun.randomUUIDv7();
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.waiting.delete(id);
        reject(new Error("The FlowADE app didn't answer."));
      }, LIMIT_MS);
      this.waiting.set(id, { resolve, reject, timer });
      this.send({ id, call });
    });
  }

  reply(id: string, result: unknown, error?: string) {
    const waiter = this.waiting.get(id);
    if (!waiter) return;
    this.waiting.delete(id);
    clearTimeout(waiter.timer);
    if (error !== undefined) waiter.reject(new Error(error));
    else waiter.resolve(result);
  }
}

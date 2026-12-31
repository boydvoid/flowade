// Continuity: a thread's provider session can keep being used in its own app (Claude
// Code, Codex) after FlowADE imported or started it. This looks for sessions that were
// used since FlowADE last read them and has the engine bring the new work in. For a
// thread that runs on a copy of a session, it says when the original kept going, since
// the two can't merge.
import type { FoundSession, Thread } from "../../shared/protocol";
import type { Importer } from "./importer";
import type { Store } from "./store";
import { freshItems, usedSince, type Engine } from "./threads";

export type ContinuityDeps = {
  store: Store;
  engine: Engine;
  importer: Pick<Importer, "list" | "run">;
};

/** The least time between two looks, unless one is forced. */
const EVERY_MS = 30_000;

export class Continuity {
  private lastRun = 0;
  private running: Promise<void> | null = null;

  constructor(private deps: ContinuityDeps) {}

  /** Looks for sessions used elsewhere and brings their work in. Runs at most every half minute unless forced. */
  catchUp(force = false): Promise<void> {
    if (this.running) return this.running;
    if (!force && Date.now() - this.lastRun < EVERY_MS) return Promise.resolve();
    this.lastRun = Date.now();
    this.running = this.run()
      .catch((error) => console.error("[continue] catching up failed:", error))
      .finally(() => {
        this.running = null;
      });
    return this.running;
  }

  private async run() {
    const { store, engine } = this.deps;
    const sessions = new Map((await this.deps.importer.list()).map((session) => [session.id, session]));
    for (const thread of store.threads()) {
      if (!store.thread(thread.id)) continue;
      const session = thread.sessionId ? sessions.get(thread.sessionId) : undefined;
      if (session) {
        const { at } = store.sessionCursor(thread.id);
        // Never read: an imported thread reads its history when it first opens. Any other
        // thread is read once now, which brings in anything done elsewhere so far.
        const due = at ? usedSince(session.updatedAt, at) : !engine.needsHistory(thread.id);
        if (due) await engine.pull(thread.id, { usedAt: session.updatedAt });
      }
      await this.checkOrigin(thread, sessions);
    }
  }

  /** A copied session's original: notes when it was used after the copy was made, or last dismissed. */
  private async checkOrigin(thread: Thread, sessions: Map<string, FoundSession>) {
    const { store, engine } = this.deps;
    const origin = store.originOf(thread.id);
    const original = origin ? sessions.get(origin.from) : undefined;
    if (!origin || !original) return;
    if (!usedSince(original.updatedAt, origin.seenAt ?? origin.importedAt)) return;
    if (thread.origin?.at === original.updatedAt) return;
    let count: number | null = null;
    try {
      const items = await engine.sessionItems(original.providerId, { id: original.id, cwd: original.cwd });
      const fresh = items ? freshItems(items, store.items(thread.id), null) : null;
      count = fresh ? fresh.filter((item) => item.type === "user" || item.type === "text").length : null;
    } catch (error) {
      console.error(`[continue] reading the original of ${thread.id} failed:`, error);
    }
    // Used, but nothing was said: a resume that went nowhere.
    if (count === 0) return;
    store.setOrigin(thread.id, { at: original.updatedAt, cwd: original.cwd, count });
    engine.announce(thread.id);
  }

  dismissOrigin(id: string) {
    const thread = this.deps.store.thread(id);
    if (!thread) throw new Error("That thread no longer exists");
    this.deps.store.dismissOrigin(id, thread.origin?.at ?? new Date().toISOString());
    this.deps.engine.announce(id);
  }

  /** Imports the original of a thread's copied session as a new thread in the same project. */
  async importOriginal(id: string): Promise<Thread> {
    const { store } = this.deps;
    const thread = store.thread(id);
    const origin = store.originOf(id);
    if (!thread || !origin) throw new Error("This thread doesn't run on a copy of a session.");
    const original = (await this.deps.importer.list()).find((session) => session.id === origin.from);
    if (!original) throw new Error("The original session can't be found any more.");
    const [made] = await this.deps.importer.run([original], { [original.id]: thread.projectId }, true);
    if (!made) throw new Error("The original session couldn't be imported.");
    this.dismissOrigin(id);
    return made;
  }
}

// The Inbox: one feed of everything the person should review, from any part of the
// app. Sources post items by key, so a thread or project updates its own row instead
// of piling up new ones, and resolve them once nothing is waiting anymore.
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import type { InboxItem, Project, Thread } from "../../shared/protocol";
import type { Store } from "./store";

const WEEK = 7 * 24 * 60 * 60 * 1000;

export class Inbox {
  constructor(
    private store: Store,
    private notify: (item: InboxItem) => void,
  ) {}

  list() {
    return this.store.inboxItems(new Date(Date.now() - WEEK).toISOString());
  }

  post(key: string, fields: Parameters<Store["postInbox"]>[1]) {
    const current = this.store.inboxItem(key);
    // Posting the same thing again doesn't bring a read item back.
    if (
      current &&
      !current.resolvedAt &&
      current.kind === fields.kind &&
      current.title === fields.title &&
      current.detail === fields.detail &&
      JSON.stringify(current.data) === JSON.stringify(fields.data)
    ) {
      return current;
    }
    const item = this.store.postInbox(key, fields);
    this.notify(item);
    return item;
  }

  resolve(key: string) {
    const item = this.store.resolveInbox(key);
    if (item) this.notify(item);
  }

  read(filter: Parameters<Store["readInbox"]>[0]) {
    if (this.store.readInbox(filter)) {
      // Readers refetch the list; one notice is enough.
      const any = this.list()[0];
      if (any) this.notify(any);
    }
  }

  // ── Threads ──

  /**
   * Keeps a thread's two rows current: what it waits on (an approval or question),
   * and how its last turn ended (finished or stopped).
   */
  syncThread(thread: Thread, before: Thread | null) {
    const source = { kind: "thread" as const, id: thread.id, label: thread.title };
    const waitingKey = `thread:${thread.id}:waiting`;
    const endedKey = `thread:${thread.id}:ended`;
    const attention = thread.attention;

    if (attention?.kind === "approval") {
      this.post(waitingKey, {
        source,
        projectId: thread.projectId,
        kind: "approval",
        title: thread.title,
        detail: attention.text,
        mono: true,
        data: { approvalId: attention.approvalId, approvalTitle: attention.title },
      });
    } else if (attention?.kind === "choice") {
      this.post(waitingKey, {
        source,
        projectId: thread.projectId,
        kind: "question",
        title: thread.title,
        // The row's choices show each question as it comes up.
        detail: attention.questions.length > 1 ? `Asks ${attention.questions.length} questions` : attention.text,
        mono: false,
        data: { itemId: attention.itemId, questions: JSON.stringify(attention.questions) },
      });
    } else if (attention?.kind === "question" || attention?.kind === "trust") {
      this.post(waitingKey, {
        source,
        projectId: thread.projectId,
        kind: "question",
        title: thread.title,
        detail: attention.text,
        mono: false,
        data: attention.kind === "trust" ? { trustId: attention.itemId } : {},
      });
    } else {
      this.resolve(waitingKey);
    }

    if (attention?.kind === "problem") {
      this.post(endedKey, {
        source,
        projectId: thread.projectId,
        kind: "problem",
        title: thread.title,
        detail: `stopped: ${attention.text}`,
        mono: false,
        data: {},
      });
    } else if (thread.status === "running") {
      this.resolve(endedKey);
    } else if (thread.status === "done" && before && before.status !== "done") {
      this.post(endedKey, {
        source,
        projectId: thread.projectId,
        kind: "finished",
        title: thread.title,
        detail: thread.outcome ?? "finished",
        mono: false,
        data: {},
      });
    } else if (thread.status === "done" && thread.outcome !== before?.outcome && this.store.inboxItem(endedKey)) {
      // A commit or pull request changes how the finished row reads, without asking to be read again.
      const current = this.store.inboxItem(endedKey)!;
      if (current.kind === "finished" && current.readAt) return;
      this.post(endedKey, { ...current, detail: thread.outcome ?? current.detail });
    }
  }

  /** Gives a thread its rows if it has none yet, such as threads from before the Inbox kept them. */
  adoptThread(thread: Thread) {
    // An imported thread nobody has continued here has nothing to review.
    if (thread.importedAt && thread.updatedAt <= thread.importedAt) return;
    if (this.store.inboxItem(`thread:${thread.id}:waiting`) || this.store.inboxItem(`thread:${thread.id}:ended`)) return;
    this.syncThread(thread, { ...thread, status: "running" });
    // Already opened since it last changed: nothing new to read.
    if (thread.seenAt && thread.seenAt >= thread.updatedAt) {
      const ended = this.store.inboxItem(`thread:${thread.id}:ended`);
      if (ended) this.store.readInbox({ ids: [ended.id] });
    }
  }

  // ── Projects ──

  /** A project folder that moved or was deleted leaves its threads nowhere to work. */
  checkProject(project: Project) {
    const prefix = `project:${project.id}:missing:`;
    // A folder taken out of the project no longer needs fixing.
    for (const key of this.store.openInboxKeys(prefix)) {
      if (!project.folders.includes(key.slice(prefix.length))) this.resolve(key);
    }
    for (const folder of project.folders) {
      const key = `project:${project.id}:missing:${folder}`;
      if (existsSync(folder)) {
        this.resolve(key);
      } else {
        this.post(key, {
          source: { kind: "project", id: project.id, label: project.name },
          projectId: project.id,
          kind: "problem",
          title: `${project.name}: a folder is missing`,
          detail: `${folder.replace(homedir(), "~")} was moved or deleted`,
          mono: false,
          data: {},
        });
      }
    }
  }
}

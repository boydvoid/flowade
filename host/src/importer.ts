// Import: sessions the provider CLIs ran on this device outside FlowADE, offered as
// threads. An imported thread points at the original session and resumes it, so the
// session keeps working in its own app too. A session brought into a project from a
// folder outside it resumes there instead: Codex continues the same thread, Claude
// continues a copy (see Adapter.rehome). The CLIs' existing files are never changed.
import { realpathSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { DEFAULT_MODE, type FoundSession, type ImportFolder, type ImportScan, type Model, type Project, type Provider, type Thread } from "../../shared/protocol";
import type { Adapter } from "./adapters/types";
import type { Inbox } from "./inbox";
import type { Store } from "./store";

export type ImporterDeps = {
  store: Store;
  adapters: Partial<Record<Provider["adapter"], Adapter>>;
  providers: () => Promise<Provider[]>;
  env: () => Promise<Record<string, string>>;
  inbox?: Inbox;
};

const SEEN_KEY = "import.seenAt";
const INBOX_KEY = "import:found";

function real(path: string): string | null {
  try {
    return realpathSync(path);
  } catch {
    return null;
  }
}

/** True when `path` is `root` or inside it. */
export function within(path: string, root: string): boolean {
  return path === root || path.startsWith(root.endsWith("/") ? root : `${root}/`);
}

/** The project whose folder holds `path`, the deepest one when folders nest. */
export function projectFor(path: string, projects: Project[]): Project | null {
  let best: { project: Project; length: number } | null = null;
  for (const project of projects) {
    for (const folder of project.folders) {
      const root = real(folder) ?? folder;
      if (within(path, root) && (!best || root.length > best.length)) best = { project, length: root.length };
    }
  }
  return best?.project ?? null;
}

/** Folders whose sessions are never offered: FlowADE's data (its worktrees are already threads) and temp. */
function hiddenRoots(store: Store): string[] {
  const roots = [store.dir, tmpdir(), "/tmp", "/private/tmp", "/var/folders"];
  return roots.map((root) => real(root) ?? root);
}

/**
 * Folders where other apps run agents, such as Raycast or an editor's chat. Their
 * sessions are offered apart, to be brought into a project the person picks.
 */
function elsewhereRoots(): string[] {
  const root = join(homedir(), "Library");
  return [real(root) ?? root];
}

/** Groups found sessions by folder and works out which project each folder joins. */
export function group(
  sessions: FoundSession[],
  options: {
    known: Set<string>;
    projects: Project[];
    hidden: string[];
    elsewhere?: string[];
    resolve?: (path: string) => string | null;
  },
): Omit<ImportScan, "found"> {
  const elsewhere = options.elsewhere ?? [];
  const resolvePath = options.resolve ?? real;
  const byFolder = new Map<string, FoundSession[]>();
  let alreadyIn = 0;
  let gone = 0;
  for (const session of sessions) {
    if (options.known.has(session.id)) {
      alreadyIn++;
      continue;
    }
    if (session.cwd === "/" || options.hidden.some((root) => within(session.cwd, root))) continue;
    const path = resolvePath(session.cwd);
    if (!path) {
      gone++;
      continue;
    }
    if (path === "/" || options.hidden.some((root) => within(path, root))) continue;
    const list = byFolder.get(path) ?? [];
    list.push({ ...session, cwd: path });
    byFolder.set(path, list);
  }
  const folders: ImportFolder[] = [...byFolder].map(([path, list]) => {
    const other = elsewhere.some((root) => within(path, root));
    return {
      path,
      projectId: other ? null : (projectFor(path, options.projects)?.id ?? null),
      elsewhere: other,
      sessions: list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    };
  });
  // Folders that can import first, other apps' folders last, then the most recently used.
  const rank = (folder: ImportFolder) => (folder.elsewhere ? 2 : folder.projectId ? 0 : 1);
  folders.sort((a, b) => rank(a) - rank(b) || b.sessions[0]!.updatedAt.localeCompare(a.sessions[0]!.updatedAt));
  return { folders, alreadyIn, gone };
}

export class Importer {
  constructor(private deps: ImporterDeps) {}

  /** Every session the installed CLIs list, imported or not. */
  async list(): Promise<FoundSession[]> {
    return (await this.found()).sessions;
  }

  private async found(): Promise<{ sessions: FoundSession[]; found: ImportScan["found"] }> {
    const env = await this.deps.env();
    const providers = (await this.deps.providers()).filter(
      (provider) => provider.path && provider.adapter !== "acp" && this.deps.adapters[provider.adapter]?.sessions,
    );
    const lists = await Promise.all(
      providers.map(async (provider) => {
        try {
          const list = await this.deps.adapters[provider.adapter as "claude" | "codex"]!.sessions!(provider, env);
          return list.map((session) => ({ ...session, providerId: provider.id }));
        } catch (error) {
          console.error(`[import] ${provider.id} sessions failed:`, error);
          return [];
        }
      }),
    );
    return {
      sessions: lists.flat(),
      found: providers.map((provider, i) => ({ providerId: provider.id, count: lists[i]!.length })),
    };
  }

  async scan(): Promise<ImportScan> {
    const { store } = this.deps;
    const { sessions, found } = await this.found();
    const scan = {
      found,
      ...group(sessions, {
        known: store.sessionIds(),
        projects: store.projects(),
        hidden: hiddenRoots(store),
        elsewhere: elsewhereRoots(),
      }),
    };
    this.post(scan);
    return scan;
  }

  /**
   * The model an imported thread continues on: the session's own when this sign-in can
   * use it, otherwise the provider's default. A session can record a model the plan
   * doesn't include, and the CLI's config default can be one too.
   */
  private async modelPicker() {
    const env = await this.deps.env();
    const providers = await this.deps.providers();
    const cache = new Map<string, Promise<Model[]>>();
    const models = (providerId: string) => {
      if (!cache.has(providerId)) {
        const provider = providers.find((p) => p.id === providerId);
        const adapter = provider ? this.deps.adapters[provider.adapter] : undefined;
        cache.set(providerId, provider && adapter ? adapter.models(provider, env).catch(() => []) : Promise.resolve([]));
      }
      return cache.get(providerId)!;
    };
    return async (session: FoundSession): Promise<string | null> => {
      const list = await models(session.providerId);
      if (list.length === 0 || (session.model && list.some((m) => m.id === session.model && m.available))) {
        return session.model;
      }
      const fallback = list.find((m) => m.isDefault);
      // Claude's "default" is an alias the CLI resolves itself.
      return fallback && fallback.id !== "default" ? fallback.id : null;
    };
  }

  /**
   * Makes a thread for each session. Sessions that are already threads are skipped.
   * `into` names the project for a session (by id); without it, the session joins the
   * project that has its folder. A session from outside its project's folders resumes
   * in the project's first folder. `again` imports sessions that already have a thread,
   * for an original that kept going after a copy of it was imported.
   */
  async run(sessions: FoundSession[], into: Record<string, string> = {}, again = false): Promise<Thread[]> {
    const { store } = this.deps;
    const known = again ? new Set<string>() : store.sessionIds();
    const projects = store.projects();
    const modelFor = await this.modelPicker();
    const made: Thread[] = [];
    for (const session of sessions) {
      if (known.has(session.id)) continue;
      const from = real(session.cwd);
      if (!from) throw new Error(`${session.cwd} no longer exists`);
      const chosen = into[session.id];
      const project = chosen ? projects.find((p) => p.id === chosen) : projectFor(from, projects);
      if (chosen && !project) throw new Error("The project picked for this session no longer exists.");
      if (!project) throw new Error(`${from.replace(homedir(), "~")} has no project yet. Create one for it first.`);

      let cwd = from;
      let sessionId = session.id;
      let branch = session.branch;
      if (projectFor(from, [project])?.id !== project.id) {
        const folder = project.folders[0];
        if (!folder) throw new Error(`${project.name} has no folder to run the session in.`);
        cwd = real(folder) ?? folder;
        branch = null;
        const provider = (await this.deps.providers()).find((p) => p.id === session.providerId);
        const adapter = provider ? this.deps.adapters[provider.adapter] : undefined;
        if (!provider || !adapter?.rehome) {
          throw new Error(`${session.providerId} sessions can only join the project that has their folder.`);
        }
        sessionId = await adapter.rehome(provider, await this.deps.env(), { id: session.id, cwd: from }, cwd);
      }

      made.push(
        store.insertThread({
          id: Bun.randomUUIDv7(),
          projectId: project.id,
          title: session.title,
          providerId: session.providerId,
          model: await modelFor(session),
          mode: DEFAULT_MODE,
          cwd,
          branch,
          worktree: false,
          status: "done",
          sessionId,
          imported: {
            createdAt: session.createdAt,
            updatedAt: session.updatedAt,
            ...(sessionId === session.id ? {} : { from: session.id }),
          },
        }),
      );
      known.add(session.id);
    }
    return made;
  }

  /** The person looked at Import: only sessions newer than this count as new. */
  seen() {
    this.deps.store.setSetting(SEEN_KEY, new Date().toISOString());
    this.deps.inbox?.resolve(INBOX_KEY);
  }

  /** Points the Inbox at sessions that appeared since the person last looked at Import. */
  private post(scan: Omit<ImportScan, "found">) {
    const inbox = this.deps.inbox;
    if (!inbox) return;
    const since = this.deps.store.setting(SEEN_KEY);
    // Other apps' sessions don't count: those apps run agents all the time.
    const fresh = scan.folders
      .filter((folder) => !folder.elsewhere)
      .flatMap((folder) =>
        folder.sessions.filter((session) => !since || session.updatedAt > since).map(() => folder),
      );
    if (fresh.length === 0) {
      inbox.resolve(INBOX_KEY);
      return;
    }
    const blocked = new Set(fresh.filter((folder) => !folder.projectId).map((folder) => folder.path)).size;
    const where = process.platform === "darwin" ? "this Mac" : "this computer";
    const count = `${fresh.length} ${fresh.length === 1 ? "session" : "sessions"}`;
    inbox.post(INBOX_KEY, {
      source: { kind: "import", id: null, label: "Import" },
      projectId: null,
      kind: "update",
      title: since ? `${count} to import since you last looked` : `${count} found on ${where}`,
      detail:
        "Claude Code and Codex sessions you ran outside FlowADE can become threads." +
        (blocked ? ` ${blocked} ${blocked === 1 ? "folder needs" : "folders need"} a project first.` : ""),
      mono: false,
      data: {},
    });
  }
}

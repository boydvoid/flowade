// ⌘K search: threads and every message in them, designs, notes and the project's files at once.
// Messages and notes come from the store's full-text index; files from git grep in
// each of the project's folders (ripgrep for a folder that isn't a repo).
import { existsSync, readFileSync, statSync } from "node:fs";
import { isAbsolute, join, relative, resolve } from "node:path";
import type { Canvas, Params, Result, SearchHit, SearchKind } from "../../shared/protocol";
import { firstPlace, hasAll, isSmall, markPlaces } from "../../shared/words";
import { DesignText } from "./design/text";
import { loginEnv } from "./env";
import type { Store } from "./store";

/** How many of each kind "All" shows; one kind on its own shows up to MANY. */
const FEW = { thread: 5, design: 6, file: 6, note: 5, message: 8 } as const;
const MANY = 80;
/** Files beyond this many matching lines aren't counted, so a common word stays quick. */
const FILE_CAP = 200;

type Query = Params<"search.query">;

/** The words to look for, lower-cased. Quoted text stays one phrase. */
export function terms(text: string): string[] {
  const out: string[] = [];
  for (const match of text.matchAll(/"([^"]+)"|(\S+)/g)) {
    const term = (match[1] ?? match[2] ?? "").trim().toLowerCase();
    if (term) out.push(term);
  }
  return out;
}

/** A word without its ending, so "expiry" also finds "expire" and "expires". Null when nothing to drop. */
export function root(word: string): string | null {
  if (word.includes(" ") || word.length < 5) return null;
  const cut = word.replace(/(ies|ing|ed|es|s|y|e)$/, "");
  return cut.length >= 4 && cut !== word ? cut : null;
}

/** An FTS5 expression: every term must appear, each as a prefix so it matches while typing, except a small word that is done. */
export function ftsMatch(words: string[]): string {
  const quote = (text: string) => `"${text.replaceAll('"', '""')}"`;
  return words
    .map((word, i) => {
      if (isSmall(word) && i < words.length - 1) return quote(word);
      // A phrase must match as written; a single word also matches longer words it starts.
      if (word.includes(" ")) return quote(word);
      const base = root(word);
      return base ? `(${quote(word)}* OR ${quote(base)}*)` : `${quote(word)}*`;
    })
    // Spelled out: FTS5 won't read a space before a bracket as AND.
    .join(" AND ");
}

/** Wraps each place a term appears in the match markers. */
export const mark = markPlaces;

export class Search {
  constructor(
    private store: Store,
    private designs: () => Canvas[] = () => [],
    private said = new DesignText(),
  ) {}

  async query({ text, projectId, kind, filters }: Query): Promise<Result<"search.query">> {
    const words = terms(text);
    const counts: Record<SearchKind, number> = { thread: 0, design: 0, file: 0, note: 0, message: 0 };
    const indexing = this.store.indexBacklog(0);
    if (!words.length) return { hits: [], counts, indexing };
    const limit = (k: SearchKind) => (kind ? (kind === k || (kind === "thread" && k === "message") ? MANY : 0) : FEW[k]);
    const hits: SearchHit[] = [];

    // Thread titles, newest first.
    const threadOnly = Boolean(filters.status?.length || filters.by || filters.provider || filters.branch);
    const titled = filters.by
      ? []
      : this.store
          .threads()
          .filter((t) => !projectId || t.projectId === projectId)
          .filter((t) => !filters.status?.length || filters.status.includes(t.status))
          .filter((t) => !filters.provider || t.providerId === filters.provider)
          .filter((t) => !filters.branch || t.branch === filters.branch)
          .filter((t) => !filters.after || t.updatedAt >= filters.after)
          .filter((t) => hasAll(t.title, words))
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    counts.thread = titled.length;
    for (const t of titled.slice(0, limit("thread")))
      hits.push({ kind: "thread", threadId: t.id, projectId: t.projectId, title: mark(t.title, words), at: t.updatedAt });

    // What has no thread is left out by the filters that are about threads.
    if (!threadOnly) {
      const found = this.findDesigns(words, projectId, filters.after);
      counts.design = found.length;
      hits.push(...found.slice(0, limit("design")));
    }

    // Files have no date either.
    if (!threadOnly && !filters.after) {
      const projects = this.store.projects().filter((p) => (projectId ? p.id === projectId : true));
      const found: Extract<SearchHit, { kind: "file" }>[] = [];
      for (const project of projects)
        for (const root of project.folders) {
          if (found.length >= FILE_CAP) break;
          found.push(...(await grepFolder(root, words, FILE_CAP - found.length)).map((f) => ({ ...f, projectId: project.id })));
        }
      counts.file = found.length;
      // A design's files last, since the designs are listed by themselves.
      const own = (hit: { path: string }) => Number(hit.path.startsWith("design/"));
      hits.push(...found.toSorted((a, b) => own(a) - own(b)).slice(0, limit("file")));
    }

    // Messages and notes from the index.
    const textResult = this.store.searchText({
      match: ftsMatch(words),
      projectId,
      kinds: ["message", "note"],
      status: filters.status,
      role: filters.by === "me" ? "user" : filters.by === "agent" ? "agent" : undefined,
      provider: filters.provider,
      branch: filters.branch,
      after: filters.after,
      limit: kind ? MANY : FEW.message + FEW.note + 20,
    });
    counts.message = textResult.counts.message;
    counts.note = textResult.counts.note;
    // Notes first, then messages, of which there are the most, each in the index's best-first order.
    for (const want of ["note", "message"] as const) {
      let taken = 0;
      for (const hit of textResult.hits) {
        if (hit.kind !== want || taken >= limit(want)) continue;
        taken++;
        if (hit.kind === "message")
          hits.push({
            kind: "message",
            threadId: hit.threadId!,
            projectId: hit.projectId,
            itemId: hit.ref,
            role: hit.role ?? "agent",
            snippet: hit.snippet,
            at: hit.at,
          });
        else hits.push({ kind: "note", noteId: hit.ref, projectId: hit.projectId, title: hit.title ?? "", snippet: hit.snippet, at: hit.at });
      }
    }
    return { hits, counts, indexing };
  }

  /** Designs, their pages and the components: by name first, then by what a page says. */
  private findDesigns(words: string[], projectId: string | null, after: string | undefined): Extract<SearchHit, { kind: "design" }>[] {
    const named: Extract<SearchHit, { kind: "design" }>[] = [];
    const saying: typeof named = [];
    const asked = words.join(" ");
    for (const canvas of this.designs()) {
      if (projectId && canvas.projectId !== projectId) continue;
      const base = { kind: "design", projectId: canvas.projectId, canvasId: canvas.id, design: canvas.name } as const;
      if (hasAll(canvas.name, words) && (!after || canvas.updatedAt >= after))
        named.push({ ...base, of: "design", frameId: null, name: mark(canvas.name, words), snippet: "", at: canvas.updatedAt });
      for (const frame of canvas.frames) {
        const { text, at } = this.said.read(join(canvas.folder, frame.file));
        if (after && at < after) continue;
        // Its design's name helps to find it, but only along with some of its own.
        const own = words.some((word) => !isSmall(word) && hasAll(frame.name, [word]));
        const byName = hasAll(frame.name, words) || (own && hasAll(`${canvas.name} ${frame.name}`, words));
        const says = hasAll(text, words);
        if (!byName && !says) continue;
        (byName ? named : saying).push({
          ...base,
          of: canvas.kind === "components" ? "component" : "page",
          frameId: frame.id,
          name: mark(frame.name, words),
          snippet: says ? mark(clip(text, words), words) : "",
          at,
        });
      }
    }
    // The closest name first, and a design before its pages.
    const rank = (hit: (typeof named)[number]) => {
      const name = plain(hit.name).toLowerCase();
      return (name === asked ? 0 : name.startsWith(asked) ? 2 : 4) + (hit.of === "design" ? 0 : 1);
    };
    return [...named.sort((a, b) => rank(a) - rank(b)), ...saying];
  }

  /** Lines around `line` in a file inside one of a project's folders. */
  lines({ root, path, line, around }: Params<"search.lines">): Result<"search.lines"> {
    const folders = new Set(this.store.projects().flatMap((p) => p.folders.map((f) => resolve(f))));
    if (!folders.has(resolve(root))) throw new Error("That folder isn't part of a project");
    const file = resolve(root, path);
    const inside = relative(resolve(root), file);
    if (!inside || inside.startsWith("..") || isAbsolute(inside)) throw new Error("That file isn't in the project");
    if (!existsSync(file) || statSync(file).size > 4_000_000) return { lines: [] };
    const all = readFileSync(file, "utf8").split("\n");
    const from = Math.max(1, line - around);
    const to = Math.min(all.length, line + around);
    const lines = [];
    for (let n = from; n <= to; n++) lines.push({ n, text: all[n - 1] ?? "" });
    return { lines };
  }
}

// The markers are control characters on purpose.
// oxlint-disable-next-line no-control-regex
const plain = (text: string) => text.replace(/[\u0002\u0003]/g, "");

type FileHit = Omit<Extract<SearchHit, { kind: "file" }>, "projectId">;

/** Matching lines (every word on the line) and matching file names in one folder. */
export async function grepFolder(root: string, words: string[], cap: number): Promise<FileHit[]> {
  if (!existsSync(root) || cap <= 0) return [];
  const repo = existsSync(join(root, ".git")) || (await run(["git", "-C", root, "rev-parse", "--is-inside-work-tree"], 3000)).ok;
  const hits: FileHit[] = [];
  if (repo) {
    // Names first: a path holding every word is often what's wanted.
    const listed = await run(["git", "-C", root, "ls-files", "--cached", "--others", "--exclude-standard"], 5000);
    for (const path of listed.out.split("\n")) {
      if (path && hasAll(path, words)) hits.push({ kind: "file", root, path, line: null, text: mark(path, words) });
      if (hits.length >= Math.min(cap, 20)) break;
    }
    const args = ["git", "-C", root, "grep", "-n", "-I", "-i", "-F", "--untracked", "--full-name", "--max-count=5"];
    // git can't tell a small word from a piece of a longer one, so those are checked here.
    const telling = words.filter((word) => !isSmall(word));
    (telling.length ? telling : words).forEach((word, i) => args.push(...(i ? ["--and"] : []), "-e", word));
    const grep = await run(args, 8000);
    for (const row of parseGrep(grep.out)) {
      if (hits.length >= cap) break;
      if (!hasAll(row.text, words)) continue;
      hits.push({ kind: "file", root, path: row.path, line: row.line, text: mark(clip(row.text, words), words) });
    }
    return hits;
  }
  // A plain folder: ripgrep, when it's installed, for the longest word; the rest are checked here.
  const rg = Bun.which("rg");
  if (!rg) return hits;
  const grep = await run([rg, "-n", "-i", "-F", "--max-count=5", "--no-heading", "-e", words.toSorted((a, b) => b.length - a.length)[0]!, "."], 8000, root);
  for (const row of parseGrep(grep.out)) {
    if (hits.length >= cap) break;
    if (!hasAll(row.text, words)) continue;
    hits.push({ kind: "file", root, path: row.path.replace(/^\.\//, ""), line: row.line, text: mark(clip(row.text, words), words) });
  }
  return hits;
}

/** `path:line:text` rows. */
export function parseGrep(out: string): { path: string; line: number; text: string }[] {
  const rows = [];
  for (const raw of out.split("\n")) {
    const match = /^(.+?):(\d+):(.*)$/.exec(raw);
    if (match) rows.push({ path: match[1]!, line: Number(match[2]), text: match[3]! });
  }
  return rows;
}

/** A long line cut down around its first match, so the match is what shows. */
export function clip(text: string, words: string[], width = 140): string {
  const line = text.trim();
  if (line.length <= width) return line;
  const start = Math.max(0, Math.min(firstPlace(line, words) - 30, line.length - width));
  return `${start > 0 ? "…" : ""}${line.slice(start, start + width)}${start + width < line.length ? "…" : ""}`;
}

async function run(command: string[], timeoutMs: number, cwd?: string): Promise<{ ok: boolean; out: string }> {
  try {
    const child = Bun.spawn(command, { cwd, env: await loginEnv(), stdout: "pipe", stderr: "ignore" });
    const timer = setTimeout(() => child.kill(), timeoutMs);
    const out = await new Response(child.stdout).text();
    const code = await child.exited;
    clearTimeout(timer);
    // git grep exits 1 when nothing matched; that's an empty answer, not a failure.
    return { ok: code === 0, out };
  } catch {
    return { ok: false, out: "" };
  }
}

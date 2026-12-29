// The files of a project, for the Code section: listing folders, reading and saving
// files, and moving them about. Only what is inside a project's folders can be reached,
// and a save never writes over a change it hasn't seen.
import { createHash } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, statSync, watch, writeFileSync, type FSWatcher } from "node:fs";
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import type { FileMark, Params, Result } from "../../shared/protocol";
import { loginEnv } from "./env";
import { parseStatus } from "./git";

/** Never listed: Git's own folder, and what the Mac's Finder leaves behind. */
const HIDDEN = new Set([".git", ".DS_Store"]);
/** Bigger than this isn't opened. The editor, and the app around it, would stall. */
const MAX_BYTES = 10_000_000;
const IMAGES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".bmp": "image/bmp",
};
/** How long to gather changes before telling the app, as one save or checkout touches many files. */
const GATHER_MS = 150;
/** Past this many, the app is told that anything may have changed. */
const MANY = 200;

export const versionOf = (body: Uint8Array | string) => createHash("sha256").update(body).digest("hex").slice(0, 24);

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

export class Files {
  private watched = new Map<string, FSWatcher>();

  constructor(
    private folders: () => string[],
    private changed: (change: { root: string; paths: string[] | null; git: boolean }) => void = () => {},
  ) {}

  /** The project folder itself, as it is on disk. */
  private root(root: string): string {
    if (!this.folders().some((f) => resolve(f) === resolve(root))) throw new Error("That folder isn't part of a project");
    if (!existsSync(root)) throw new Error(`${root} doesn't exist`);
    return resolve(root);
  }

  /**
   * Where a path in a project folder is on disk. Links are followed before comparing, so
   * one can't lead out. `link` stops at a link itself, which is what gets moved or deleted.
   */
  private place(rootPath: string, path: string, { link = false } = {}): string {
    const root = this.root(rootPath);
    const file = resolve(root, path);
    const inside = relative(root, file);
    if (inside.startsWith("..") || isAbsolute(inside)) throw new Error("That file isn't in the project");
    if (inside.split(sep).some((part) => part.toLowerCase() === ".git")) throw new Error("Git's own files can't be opened here");
    if (!inside) return file;
    // What isn't there yet is judged by the folder it would be in.
    let known = link ? dirname(file) : file;
    while (!existsSync(known)) known = dirname(known);
    const real = realpathSync(known);
    const top = realpathSync(root);
    if (real !== top && !real.startsWith(top + sep)) throw new Error("That file is a link to somewhere outside the project");
    if (relative(top, real).split(sep).includes(".git")) throw new Error("Git's own files can't be opened here");
    return file;
  }

  /** What can be changed: anything but the project folder itself. */
  private own(root: string, path: string): string {
    const file = this.place(root, path, { link: true });
    if (file === resolve(root)) throw new Error("That is the project's own folder");
    return file;
  }

  async list({ root, path }: Params<"files.list">): Promise<Result<"files.list">> {
    const folder = this.place(root, path);
    if (!existsSync(folder)) return { entries: [] };
    const entries = readdirSync(folder, { withFileTypes: true })
      .filter((entry) => !HIDDEN.has(entry.name))
      .map((entry) => ({
        name: entry.name,
        folder: entry.isSymbolicLink() ? (statSync(join(folder, entry.name), { throwIfNoEntry: false })?.isDirectory() ?? false) : entry.isDirectory(),
      }));
    const ignored = await ignoredIn(folder, entries.map((e) => e.name));
    return {
      entries: entries
        .map((entry) => ({ ...entry, ignored: ignored.has(entry.name) }))
        .sort((a, b) => Number(b.folder) - Number(a.folder) || collator.compare(a.name, b.name)),
    };
  }

  /** What Git says has changed, by path from the project folder. */
  async marks({ root }: Params<"files.marks">): Promise<Result<"files.marks">> {
    const cwd = this.root(root);
    // Without its optional locks, looking doesn't touch the index, which would count as another change.
    const [status, prefix] = await Promise.all([
      git(cwd, ["status", "--porcelain=v1", "-z", "--untracked-files=all", "--", "."]),
      git(cwd, ["rev-parse", "--show-prefix"]),
    ]);
    if (!status.ok) return { marks: [] };
    const under = prefix.out.toString().trim();
    const marks: FileMark[] = [];
    for (const { path, status: mark } of parseStatus(status.out.toString())) if (path.startsWith(under)) marks.push({ path: path.slice(under.length), status: mark });
    return { marks };
  }

  /** Files whose path holds the letters typed, in order, the likeliest first. */
  async find({ roots, text }: Params<"files.find">): Promise<Result<"files.find">> {
    const found = [];
    for (const root of roots) {
      const cwd = this.root(root);
      for (const path of await this.names(cwd)) {
        const score = scoreOf(path, text);
        if (score !== null) found.push({ root, path, score });
      }
    }
    found.sort((a, b) => b.score - a.score || a.path.length - b.path.length || collator.compare(a.path, b.path));
    return { files: found.slice(0, 200).map(({ root, path }) => ({ root, path })) };
  }

  private async names(cwd: string): Promise<string[]> {
    const listed = await git(cwd, ["ls-files", "-z", "--cached", "--others", "--exclude-standard", "--deduplicate"]);
    if (listed.ok) return listed.out.toString().split("\0").filter(Boolean);
    // Not a repo. Installed packages would bury everything else.
    const out: string[] = [];
    const walk = (folder: string, under: string) => {
      for (const entry of readdirSync(folder, { withFileTypes: true })) {
        if (out.length >= 20_000) return;
        if (HIDDEN.has(entry.name) || entry.name === "node_modules") continue;
        if (entry.isDirectory()) {
          try {
            walk(join(folder, entry.name), `${under}${entry.name}/`);
          } catch {
            // A folder this person can't read.
          }
        } else out.push(under + entry.name);
      }
    };
    walk(cwd, "");
    return out;
  }

  read({ root, path }: Params<"files.read">): Result<"files.read"> {
    const file = this.place(root, path);
    const stat = statSync(file, { throwIfNoEntry: false });
    if (!stat) return { kind: "gone" };
    if (!stat.isFile()) throw new Error(`${path} is a folder`);
    if (stat.size > MAX_BYTES) return { kind: "large", bytes: stat.size };
    const body = readFileSync(file);
    const image = IMAGES[extname(file).toLowerCase()];
    if (image) return { kind: "image", type: image, base64: body.toString("base64") };
    const text = textOf(body);
    return text === null ? { kind: "binary", bytes: stat.size } : { kind: "text", text, version: versionOf(body) };
  }

  /** The file as it was in the last commit. Null when it wasn't in it. */
  async committed({ root, path }: Params<"files.committed">): Promise<Result<"files.committed">> {
    this.place(root, path);
    const { ok, out } = await git(this.root(root), ["show", `HEAD:./${path}`]);
    return { text: ok && out.length <= MAX_BYTES ? textOf(out) : null };
  }

  /**
   * Saves a file. `version` is what the person was editing, or null for a file that wasn't
   * there. When the disk holds something else, nothing is written and `saved` is null.
   */
  write({ root, path, text, version }: Params<"files.write">): Result<"files.write"> {
    const file = this.place(root, path);
    const now = existsSync(file) ? versionOf(readFileSync(file)) : null;
    if (now !== version) return { saved: null };
    mkdirSync(dirname(file), { recursive: true });
    // Written in place, so its permissions and any link to it stay as they are.
    writeFileSync(file, text);
    return { saved: versionOf(text) };
  }

  create({ root, path, folder }: Params<"files.create">) {
    const file = this.own(root, path);
    if (lstatSync(file, { throwIfNoEntry: false })) throw new Error(`There is already something named ${path}`);
    mkdirSync(folder ? file : dirname(file), { recursive: true });
    if (!folder) writeFileSync(file, "", { flag: "wx" });
  }

  move({ root, from, to }: Params<"files.move">) {
    const [source, target] = [this.own(root, from), this.own(root, to)];
    if (source === target) return;
    const stat = lstatSync(source, { throwIfNoEntry: false });
    if (!stat) throw new Error(`${from} isn't there any more`);
    if (target.startsWith(source + sep)) throw new Error("A folder can't go inside itself");
    const there = lstatSync(target, { throwIfNoEntry: false });
    // On most Macs "Button.ts" and "button.ts" are the same file, and changing only that is fine.
    if (there && !(there.ino === stat.ino && there.dev === stat.dev && source.toLowerCase() === target.toLowerCase()))
      throw new Error(`There is already something named ${to}`);
    mkdirSync(dirname(target), { recursive: true });
    renameSync(source, target);
  }

  /** Where something to be deleted is. The desktop app puts it in the Trash. */
  locate({ root, path }: Params<"files.locate">): Result<"files.locate"> {
    const file = this.own(root, path);
    if (!lstatSync(file, { throwIfNoEntry: false })) throw new Error(`${path} isn't there any more`);
    return { file };
  }

  /** Watches these project folders, and no others, for changes by agents, Git or other apps. */
  watch({ roots }: Params<"files.watch">) {
    const wanted = new Set(roots.filter((root) => existsSync(root)).map((root) => this.root(root)));
    for (const [root, watcher] of this.watched) {
      if (wanted.has(root)) continue;
      watcher.close();
      this.watched.delete(root);
    }
    for (const root of wanted) {
      if (this.watched.has(root)) continue;
      try {
        this.watched.set(root, this.follow(root));
      } catch (error) {
        // The app still looks again when its window comes to the front.
        console.error("[files] can't watch", root, error);
      }
    }
  }

  private follow(root: string): FSWatcher {
    let paths = new Set<string>();
    let inGit = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const tell = () => {
      timer = null;
      const change = { root, paths: paths.size > MANY ? null : [...paths], git: inGit };
      paths = new Set();
      inGit = false;
      this.changed(change);
    };
    const watcher = watch(realpathSync(root), { recursive: true }, (_event, name) => {
      if (!name) return;
      const path = name.toString().split(sep).join("/");
      // A commit or checkout moves these. The rest of .git is busy with nothing to show.
      if (path === ".git" || path.startsWith(".git/")) {
        if (!/^\.git\/(HEAD|index|refs\/heads\/.+)$/.test(path)) return;
        inGit = true;
      } else paths.add(path);
      timer ??= setTimeout(tell, GATHER_MS);
    });
    watcher.on("error", (error) => {
      console.error("[files] stopped watching", root, error);
      if (this.watched.get(root) === watcher) this.watched.delete(root);
    });
    return watcher;
  }
}

/** Text as UTF-8, with a byte order mark kept. Null for anything else, which saving would spoil. */
function textOf(body: Buffer): string | null {
  if (body.includes(0)) return null;
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(body);
  } catch {
    return null;
  }
}

/** How well a path answers what was typed, or null when it doesn't. A name says more than its folders. */
export function scoreOf(path: string, text: string): number | null {
  const want = text.toLowerCase().replaceAll(/\s+/g, "");
  if (!want) return null;
  const full = path.toLowerCase();
  const name = full.slice(full.lastIndexOf("/") + 1);
  if (name === want) return 1000;
  if (name.startsWith(want)) return 900 - name.length;
  if (name.includes(want)) return 700 - name.length;
  if (full.includes(want)) return 500 - full.length / 10;
  // The letters in order, best when they start a word or follow on: "sbl" for sidebar-list.tsx.
  let at = -1;
  let score = 0;
  for (const letter of want) {
    const next = full.indexOf(letter, at + 1);
    if (next < 0) return null;
    const start = next === 0 || /[^a-z0-9]/.test(full[next - 1]!) || /[a-z][A-Z]/.test(path.slice(next - 1, next + 1));
    score += next === at + 1 ? 6 : start ? 5 : -Math.min(3, next - at - 1);
    at = next;
  }
  return score - full.length / 20;
}

async function ignoredIn(folder: string, names: string[]): Promise<Set<string>> {
  if (!names.length) return new Set();
  const { out } = await git(folder, ["check-ignore", "-z", "--stdin"], `${names.map((n) => `./${n}`).join("\0")}\0`);
  return new Set(out.toString().split("\0").filter(Boolean).map((n) => n.replace(/^\.\//, "")));
}

async function git(cwd: string, args: string[], input = ""): Promise<{ ok: boolean; out: Buffer }> {
  try {
    const child = Bun.spawn(["git", "--no-optional-locks", ...args], { cwd, env: await loginEnv(), stdin: new TextEncoder().encode(input), stdout: "pipe", stderr: "ignore" });
    const timer = setTimeout(() => child.kill(), 10_000);
    const out = Buffer.from(await new Response(child.stdout).arrayBuffer());
    const code = await child.exited;
    clearTimeout(timer);
    return { ok: code === 0, out };
  } catch {
    return { ok: false, out: Buffer.alloc(0) };
  }
}

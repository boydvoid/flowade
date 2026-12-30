// Designs, in three parts that build on each other: styles (tokens), components, and pages
// made of components. They sit in the project's repo, so Git handles them like the rest:
//
//   design/styles.css                     the tokens everything uses (shared/design-styles.ts)
//   design/components/Button.html         a component, which others can use (compose.ts)
//   design/<slug>/pages/Accounts.html     a page of one design
//   design/<slug>/canvas.json             where each frame sits, and its size
//   design/folders.json                   folders to list the designs in
//
// They are plain HTML and CSS, and nothing builds or runs them: the canvas reads them from
// disk (files.ts). The design folder never uses the app's code, so the app can be written
// in anything, and an agent exports a design to it.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join, sep } from "node:path";
import { CanvasFile, CanvasFolder, CanvasFrame, DesignFoldersFile, type Canvas, type DesignEdit, type Params, type DesignFolder, type DesignStyles, type Project } from "../../../shared/protocol";
import { countUses, isTokenName, readTokens, renameIn } from "../../../shared/design-styles";
import { STYLE_TEMPLATES } from "../../../shared/design-templates";
import { componentsIn, playsThrough } from "./compose";
import { SORTING_PROMPT, foldersIn, sortingText } from "./sorting";
import { applyEdit, madeBy } from "./edit";
import { keyOf, readDesignFile } from "./files";
import { shotAt } from "./shots";

export type DesignsDeps = {
  projects: () => Project[];
  dataDir: string;
};

const GAP = 120;
/** Components sit in a grid this wide. */
const GRID = 2800;
/** The folder that holds the components, next to the designs. */
const COMPONENTS = "components";

export class Designs {
  constructor(private deps: DesignsDeps) {}

  list(): Canvas[] {
    looked = new Map();
    try {
      return this.listed();
    } finally {
      looked = null;
    }
  }

  private listed(): Canvas[] {
    const out = new Map<string, Canvas>();
    for (const project of this.deps.projects())
      for (const root of project.folders) {
        const home = join(root, "design");
        const slugs = folders(home).filter((slug) => slug !== COMPONENTS);
        const found = slugs.flatMap((slug) => this.read(project.id, root, slug) ?? []);
        // Anything designed here has a place for its components, even before the first one.
        if (found.length || existsSync(join(home, "styles.css")) || existsSync(join(home, COMPONENTS)))
          found.push(...[this.read(project.id, root, COMPONENTS) ?? []].flat());
        // A copied folder has the same id. The first one keeps it.
        for (const canvas of found) if (!out.has(canvas.id)) out.set(canvas.id, canvas);
      }
    return [...out.values()].sort((a, b) => a.name.localeCompare(b.name));
  }

  private read(projectId: string, root: string, slug: string): Canvas | null {
    const folder = join(root, "design", slug);
    const file = join(folder, "canvas.json");
    try {
      const kind = slug === COMPONENTS ? "components" : "pages";
      const saved = this.saved(root, slug);
      if (!saved) return null;
      const { id, name, frames, hidden = [] } = saved;
      const folderId = saved.folderId && this.foldersIn(projectId, root).some((f) => f.id === `${keyOf(root)}/${saved.folderId}`) ? `${keyOf(root)}/${saved.folderId}` : null;
      const pages = this.pages(folder, kind);
      const shown = frames.filter((f, i) => pages.includes(f.file) && frames.findIndex((other) => other.file === f.file) === i);
      const away: CanvasFrame[] = [];
      // New ones show up by themselves: pages in a row, components in a grid.
      for (const page of pages) {
        if (shown.some((f) => f.file === page)) continue;
        const frame = place(page, shown);
        // Each component has a page of its own, so there is no canvas to take one off.
        if (kind === "pages" && hidden.includes(frame.id)) away.push(frame);
        else shown.push(frame);
      }
      // A page may use any component, style, font or image that is shared or in its own design.
      const home = join(root, "design");
      const shared = readdirSync(home, { withFileTypes: true })
        .filter((entry) => entry.name === COMPONENTS || !(entry.isDirectory() && existsSync(join(home, entry.name, "canvas.json"))))
        .flatMap((entry) => (entry.isDirectory() ? partsIn(join(home, entry.name), 1) : PART.test(entry.name) ? [join(home, entry.name)] : []));
      const everywhere = stamp([...shared, ...partsIn(folder)]);
      const versions = Object.fromEntries(shown.map((f) => [f.id, stamp(madeOf(home, join(folder, f.file)), everywhere)]));
      const changed = Object.fromEntries(shown.map((f) => [f.id, new Date(changedAt(join(folder, f.file))).toISOString()]));
      const updatedAt = new Date(Math.max(...[file, ...pages.map((page) => join(folder, page))].map(changedAt))).toISOString();
      const usedIn = kind === "components" ? this.usedIn(home) : {};
      const animated = kind === "pages" && shown.some((f) => about(join(folder, f.file)).plays);
      return { id, kind, usedIn, animated, projectId, name, root, folder, slug, folderId, frames: shown, folders: placed(saved.folders ?? []), hidden: away, address: `/${keyOf(root)}/${slug}/`, versions, changed, updatedAt };
    } catch {
      return null;
    }
  }

  /** What a canvas.json says. The components have one only once something on their canvas was moved. */
  private saved(root: string, slug: string): CanvasFile | null {
    const file = join(root, "design", slug, "canvas.json");
    if (existsSync(file)) return parse(readFileSync(file, "utf8"));
    return slug === COMPONENTS ? { version: 1, id: `components-${keyOf(root)}`, name: "Components", frames: [] } : null;
  }

  /** A design's pages, or the components. */
  private pages(folder: string, kind: Canvas["kind"]): string[] {
    const at = kind === "pages" ? join(folder, "pages") : folder;
    try {
      // Oldest first, so a new one goes after the others instead of moving them along.
      const born = (name: string) => statSync(join(at, name)).birthtimeMs;
      return readdirSync(at)
        .filter((name) => /^[\w-]+\.html$/.test(name))
        .sort((a, b) => born(a) - born(b) || a.localeCompare(b))
        .map((name) => (kind === "pages" ? `pages/${name}` : name));
    } catch {
      return [];
    }
  }

  /** Every page and component of a design folder, by its path in there. */
  private written(home: string): Record<string, string> {
    return Object.fromEntries(this.files(home).map((file) => [file, readFileSync(join(home, file), "utf8")]));
  }

  private files(home: string): string[] {
    return folders(home).flatMap((slug) => {
      const kind = slug === COMPONENTS ? "components" : "pages";
      return this.pages(join(home, slug), kind).map((name) => `${slug}/${name}`);
    });
  }

  private usedIn(home: string): Record<string, string[]> {
    const out: Record<string, string[]> = {};
    for (const file of this.files(home)) for (const name of about(join(home, file)).uses) (out[name] ??= []).push(file);
    return out;
  }

  // ── Styles ──

  private home(projectId: string, root: string): string {
    if (!this.deps.projects().some((p) => p.id === projectId && p.folders.includes(root))) throw new Error("That folder isn't in this project");
    return join(root, "design");
  }

  styles(projectId: string, root: string): DesignStyles {
    const home = this.home(projectId, root);
    const file = join(home, "styles.css");
    const css = existsSync(file) ? readFileSync(file, "utf8") : "";
    return { file, css, uses: countUses(Object.values(this.styled(home))) };
  }

  /** Every file that can use a token, by its full path. */
  private styled(home: string): Record<string, string> {
    const sheets = [home, ...folders(home).map((slug) => join(home, slug))].flatMap((at) => partsIn(at, 3)).filter((path) => path.endsWith(".css"));
    const pages = Object.entries(this.written(home)).map(([file, html]) => [join(home, file), html]);
    return Object.fromEntries([...pages, ...sheets.map((path) => [path, readFileSync(path, "utf8")])]);
  }

  renameToken({ projectId, root, from, to }: { projectId: string; root: string; from: string; to: string }): DesignStyles {
    const { css, uses } = this.styles(projectId, root);
    const names = readTokens(css).map((t) => t.name);
    if (!isTokenName(to)) throw new Error("Use letters, numbers and dashes for the name");
    if (!names.includes(from)) throw new Error(`${from} isn't there anymore`);
    if (names.includes(to)) throw new Error(`There already is a token called ${to}`);
    // var(--project-{color}) puts the name together, so it can't be followed.
    if (Object.keys(uses).some((used) => used.endsWith("*") && from.startsWith(used.slice(0, -1))))
      throw new Error(`A component picks ${from} by its name, so ask an agent to rename it`);
    for (const [path, text] of Object.entries(this.styled(this.home(projectId, root)))) {
      const next = renameIn(text, from, to);
      if (next !== text) replace(path, next);
    }
    return this.styles(projectId, root);
  }

  saveStyles({ projectId, root, css, was }: { projectId: string; root: string; css: string; was: string }): DesignStyles {
    const now = this.styles(projectId, root);
    if (now.css !== was) throw new Error("The styles changed in the meantime. Look again and repeat your change.");
    mkdirSync(dirname(now.file), { recursive: true });
    replace(now.file, css);
    return this.styles(projectId, root);
  }

  // ── Changes by hand ──

  /** A page or component as a full path. Nothing else can be changed, nor anything a link leads to. */
  private editable(projectId: string, root: string, file: string): string {
    const home = this.home(projectId, root);
    const path = join(home, file);
    if (!/^(components|[\w-]+\/pages)\/[\w-]+\.html$/.test(file) || !existsSync(path)) throw new Error("That file isn't there anymore");
    if (!realpathSync(path).startsWith(realpathSync(home) + sep)) throw new Error("That file is a link to somewhere else");
    return path;
  }

  edit({ projectId, root, file, edits }: { projectId: string; root: string; file: string; edits: DesignEdit[] }) {
    const path = this.editable(projectId, root, file);
    const before = readFileSync(path, "utf8");
    let after = before;
    let n: number | null = null;
    for (const edit of edits) {
      n = madeBy(after, edit);
      after = applyEdit(after, edit);
    }
    if (after !== before) replace(path, after);
    return { before, after, n };
  }

  putBack({ projectId, root, file, text, was }: { projectId: string; root: string; file: string; text: string; was: string }) {
    const path = this.editable(projectId, root, file);
    if (readFileSync(path, "utf8") !== was) throw new Error("The file was changed since, so this can't be undone here");
    replace(path, text);
  }

  private require(id: string): Canvas {
    const canvas = this.list().find((c) => c.id === id);
    if (!canvas) throw new Error("That design doesn't exist anymore");
    return canvas;
  }

  /** Changes canvas.json from what is in it now, so an agent's edits since aren't lost. */
  private change(id: string, edit: (file: CanvasFile) => CanvasFile): Canvas {
    const canvas = this.require(id);
    const file = join(canvas.folder, "canvas.json");
    mkdirSync(canvas.folder, { recursive: true });
    write(file, edit(this.saved(canvas.root, canvas.slug)!));
    return this.read(canvas.projectId, canvas.root, canvas.slug)!;
  }

  // ── Folders ──
  // Only how designs are listed. Moving a design's own folder would break its links to the
  // styles and to other designs.

  folders(): DesignFolder[] {
    return this.deps.projects().flatMap((p) => p.folders.flatMap((root) => this.foldersIn(p.id, root)));
  }

  private foldersIn(projectId: string, root: string): DesignFolder[] {
    let saved: DesignFoldersFile["folders"];
    try {
      saved = this.savedFolders(root).folders;
    } catch {
      return [];
    }
    const full = (id: string) => `${keyOf(root)}/${id}`;
    return placed(saved).map(({ id, name, parentId }) => ({ id: full(id), projectId, root, name, parentId: parentId && full(parentId) }));
  }

  private savedFolders(root: string): DesignFoldersFile {
    const file = join(root, "design", "folders.json");
    return existsSync(file) ? DesignFoldersFile.parse(JSON.parse(readFileSync(file, "utf8"))) : { version: 1, folders: [] };
  }

  /** Changes folders.json from what is in it now. One that can't be read is left alone. */
  private changeFolders(root: string, edit: (folders: DesignFoldersFile["folders"]) => DesignFoldersFile["folders"]) {
    let file: DesignFoldersFile;
    try {
      file = this.savedFolders(root);
    } catch {
      throw new Error("design/folders.json can't be read. Fix or delete it first.");
    }
    mkdirSync(join(root, "design"), { recursive: true });
    replace(join(root, "design", "folders.json"), `${JSON.stringify({ ...file, folders: edit(file.folders) }, null, 2)}\n`);
  }

  private requireFolder(id: string): DesignFolder {
    const folder = this.folders().find((f) => f.id === id);
    if (!folder) throw new Error("That folder doesn't exist anymore");
    return folder;
  }

  /** What a file in `root` calls a folder. */
  private localId(root: string, id: string | null | undefined): string | null {
    if (!id) return null;
    if (this.requireFolder(id).root !== root) throw new Error("That folder is in another project folder");
    return ownId(id);
  }

  createFolder({ projectId, root, name, parentId }: { projectId: string; root: string; name: string; parentId?: string | null }): DesignFolder {
    this.home(projectId, root);
    const id = crypto.randomUUID().slice(0, 8);
    const parent = this.localId(root, parentId);
    this.changeFolders(root, (all) => [...all, { id, name: name.trim() || "New folder", parentId: parent }]);
    return this.requireFolder(`${keyOf(root)}/${id}`);
  }

  setFolder(id: string, patch: { name?: string; parentId?: string | null }): DesignFolder {
    const { root } = this.requireFolder(id);
    const parent = this.localId(root, patch.parentId);
    for (let at = patch.parentId ?? null; at; at = this.requireFolder(at).parentId)
      if (at === id) throw new Error("A folder can't go inside itself");
    this.changeFolders(root, (all) =>
      all.map((f) =>
        f.id === ownId(id) ? { ...f, name: patch.name?.trim() || f.name, ...(patch.parentId === undefined ? {} : { parentId: parent }) } : f,
      ),
    );
    return this.requireFolder(id);
  }

  deleteFolder(id: string) {
    const { root, parentId } = this.requireFolder(id);
    const up = this.localId(root, parentId);
    for (const canvas of this.list()) if (canvas.folderId === id) this.move(canvas.id, parentId);
    this.changeFolders(root, (all) => all.filter((f) => f.id !== ownId(id)).map((f) => (f.parentId === ownId(id) ? { ...f, parentId: up } : f)));
  }

  move(id: string, folderId: string | null): Canvas {
    const canvas = this.require(id);
    if (canvas.kind === "components") throw new Error("The components stay beside the styles");
    const local = this.localId(canvas.root, folderId);
    const file = join(canvas.folder, "canvas.json");
    const { atime, mtime } = statSync(file);
    this.change(id, (saved) => ({ ...saved, folderId: local ?? undefined }));
    // The design itself didn't change, so it doesn't say it did.
    utimesSync(file, atime, mtime);
    return this.read(canvas.projectId, canvas.root, canvas.slug)!;
  }

  /** The folders inside a canvas.json, for a design's pages or the components. */
  arrange({ id, add = [], set = [], remove = [], put = {} }: Params<"design.arrange">): Canvas {
    const canvas = this.require(id);
    const now = placed(this.saved(canvas.root, canvas.slug)?.folders ?? []);
    const name = (text: string) => text.trim() || "New folder";
    if (add.some((f) => now.some((other) => other.id === f.id))) throw new Error("That folder is there already");
    const all = [...now, ...add.map((f) => ({ ...f, name: name(f.name) }))].map((f) => {
      const patch = set.find((one) => one.id === f.id);
      return patch ? { ...f, name: patch.name?.trim() || f.name, parentId: patch.parentId === undefined ? f.parentId : patch.parentId } : f;
    });
    /** The nearest folder that stays. */
    const staying = (at: string | null): string | null => {
      const seen = new Set<string>();
      for (; at && remove.includes(at) && !seen.has(at); at = all.find((f) => f.id === at)?.parentId ?? null) seen.add(at);
      return at;
    };
    const folders = all.filter((f) => !remove.includes(f.id)).map((f) => ({ ...f, parentId: staying(f.parentId) }));
    const known = new Set(folders.map((f) => f.id));
    if ([...folders.map((f) => f.parentId), ...Object.values(put)].some((at) => at && !known.has(at))) throw new Error("That folder doesn't exist anymore");
    if (placed(folders).some((f, i) => f.parentId !== folders[i]!.parentId)) throw new Error("A folder can't go inside itself");
    const into = (frame: CanvasFrame): CanvasFrame => {
      const { folderId, ...rest } = frame;
      const to = Object.hasOwn(put, frame.id) ? put[frame.id] : staying(folderId ?? null);
      return to ? { ...rest, folderId: to } : rest;
    };
    const file = join(canvas.folder, "canvas.json");
    const before = statSync(file, { throwIfNoEntry: false });
    this.change(id, (saved) => {
      // One that never was moved on the canvas isn't in the file yet.
      const fresh = canvas.frames.filter((f) => put[f.id] && !saved.frames.some((other) => other.id === f.id));
      return { ...saved, frames: [...saved.frames, ...fresh].map(into), folders: folders.length ? folders.map((f) => ({ ...saved.folders?.find((other) => other.id === f.id), ...f })) : undefined };
    });
    // The design itself didn't change, so it doesn't say it did.
    if (before) utimesSync(file, before.atime, before.mtime);
    return this.read(canvas.projectId, canvas.root, canvas.slug)!;
  }

  /** Sorts what is in no folder, by asking a small model what each one is for. */
  async sort(id: string, ask: (system: string, text: string) => Promise<string>): Promise<Canvas> {
    const loose = (canvas: Canvas) => canvas.frames.filter((f) => !canvas.folders.some((folder) => folder.id === f.folderId));
    const canvas = this.require(id);
    const parts = loose(canvas).map((f) => ({ name: f.name, text: readFileSync(join(canvas.folder, f.file), "utf8") }));
    if (!parts.length) return canvas;
    const groups = foldersIn(await ask(SORTING_PROMPT, sortingText(parts, canvas.folders.map((f) => f.name))), parts.map((p) => p.name));
    if (!groups.length) throw new Error("They couldn't be sorted. Try again, or make folders yourself.");
    // It took a while, so this goes by what is there now.
    const now = this.require(id);
    const add: CanvasFolder[] = [];
    const put: Record<string, string> = {};
    for (const { folder, names } of groups) {
      const frames = loose(now).filter((f) => names.includes(f.name));
      if (!frames.length) continue;
      let to = now.folders.find((f) => f.parentId === null && f.name.toLowerCase() === folder.toLowerCase())?.id;
      if (!to) add.push({ id: (to = crypto.randomUUID().slice(0, 8)), name: folder, parentId: null });
      for (const frame of frames) put[frame.id] = to;
    }
    return this.arrange({ id, add: add.map((f) => ({ id: f.id, name: f.name, parentId: null })), put });
  }

  create(fields: { projectId: string; root: string; name: string; template?: string; folderId?: string | null }): Canvas {
    const home = this.home(fields.projectId, fields.root);
    const name = fields.name.trim() || "Untitled";
    const folderId = this.localId(fields.root, fields.folderId);
    const base = name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "design";
    let slug = base;
    for (let n = 2; slug === COMPONENTS || existsSync(join(home, slug)); n++) slug = `${base}-${n}`;
    mkdirSync(join(home, slug), { recursive: true });
    const template = STYLE_TEMPLATES.find((t) => t.id === fields.template) ?? STYLE_TEMPLATES[0]!;
    if (!existsSync(join(home, "styles.css"))) writeFileSync(join(home, "styles.css"), template.css);
    write(join(home, slug, "canvas.json"), { version: 1, id: crypto.randomUUID(), name, frames: [], ...(folderId ? { folderId } : {}) });
    return this.read(fields.projectId, fields.root, slug)!;
  }

  rename(id: string, name: string) {
    return this.change(id, (file) => ({ ...file, name: name.trim() || file.name }));
  }

  saveFrame(id: string, frame: CanvasFrame) {
    return this.change(id, (file) => ({
      ...file,
      hidden: file.hidden?.filter((h) => h !== frame.id),
      frames: file.frames.some((f) => f.id === frame.id)
        ? file.frames.map((f) => (f.id === frame.id ? { ...f, ...frame } : f))
        : [...file.frames, frame],
    }));
  }

  removeFrame(id: string, frameId: string) {
    return this.change(id, (file) => ({
      ...file,
      frames: file.frames.filter((f) => f.id !== frameId),
      hidden: [...new Set([...(file.hidden ?? []), frameId])],
    }));
  }

  private kept(id: string) {
    if (!/^[\w-]+$/.test(id)) throw new Error("That design doesn't exist anymore");
    return join(this.deps.dataDir, "deleted-designs", id);
  }

  /** It may not be committed, so the folder is kept outside the project rather than deleted. */
  delete(id: string) {
    const canvas = this.require(id);
    if (canvas.kind === "components") throw new Error("Every design here uses the components, so they can't be deleted together");
    const kept = this.kept(id);
    rmSync(kept, { recursive: true, force: true });
    mkdirSync(kept, { recursive: true });
    writeFileSync(join(kept, "from.json"), JSON.stringify({ folder: canvas.folder }));
    move(canvas.folder, join(kept, "design"));
  }

  restore(id: string) {
    const kept = this.kept(id);
    if (!existsSync(join(kept, "design"))) throw new Error("That design isn't kept anymore");
    const { folder } = JSON.parse(readFileSync(join(kept, "from.json"), "utf8")) as { folder: string };
    if (existsSync(folder)) throw new Error(`${folder} is in use again`);
    mkdirSync(dirname(folder), { recursive: true });
    move(join(kept, "design"), folder);
    rmSync(kept, { recursive: true, force: true });
  }

  /** A page, or something a page uses, by its address. */
  file(address: string): { type: string; base64: string } | null {
    const found = readDesignFile(address, this.deps.projects().flatMap((p) => p.folders), shotAt);
    return found && { type: found.type, base64: found.body.toString("base64") };
  }
}

/** Folders as a file has them, made to fit: one whose parents are gone, or go round in a circle, is at the top. */
function placed(saved: CanvasFolder[]): { id: string; name: string; parentId: string | null }[] {
  const folders = saved.filter((f, i) => saved.findIndex((other) => other.id === f.id) === i);
  const parents = new Map(folders.map((f) => [f.id, f.parentId ?? null]));
  const fits = (id: string) => {
    const seen = new Set([id]);
    for (let at = parents.get(id); at; at = parents.get(at)) {
      if (seen.has(at) || !parents.has(at)) return false;
      seen.add(at);
    }
    return true;
  };
  return folders.map(({ id, name, parentId }) => ({ id, name, parentId: parentId && fits(id) ? parentId : null }));
}

/** A folder's id as folders.json has it, without the root's key. */
const ownId = (id: string) => id.slice(id.indexOf("/") + 1);

/** Something a page can use, other than another page. */
const PART = /\.(css|js|svg|png|jpe?g|gif|webp|avif|woff2?|ttf|otf)$/i;

/** Every such file under a folder. */
function partsIn(at: string, depth = 0): string[] {
  try {
    return readdirSync(at, { withFileTypes: true }).flatMap((entry) => {
      const path = join(at, entry.name);
      if (entry.isDirectory()) return depth < 3 ? partsIn(path, depth + 1) : [];
      return PART.test(entry.name) ? [path] : [];
    });
  } catch {
    return [];
  }
}

const changedAt = (path: string) => {
  try {
    return statSync(path).mtimeMs;
  } catch {
    return 0;
  }
};

type About = { plays: boolean; uses: string[]; shows: string[] };
const known = new Map<string, About & { stamp: string }>();
/**
 * What a page or component is made of. The canvas asks every second, so a file is only read
 * again once it changed.
 */
/** The components each page and component of a design folder has in it, by its path in there. */
export const usesIn = (home: string) =>
  new Map(folders(home).flatMap((slug) => {
    const at = slug === COMPONENTS ? slug : `${slug}/pages`;
    const names = existsSync(join(home, at)) ? readdirSync(join(home, at)).filter((name) => /^[\w-]+\.html$/.test(name)) : [];
    return names.map((name): [string, string[]] => [`${at}/${name}`, about(join(home, at, name)).uses]);
  }));

function about(path: string): About {
  const now = stateOf(path);
  const before = known.get(path);
  if (before?.stamp === now) return before;
  let html = "";
  try {
    html = readFileSync(path, "utf8");
  } catch {
    // Gone since it was listed.
  }
  const found = { stamp: now, plays: playsThrough(html), uses: componentsIn(html), shows: componentsIn(html, true) };
  known.set(path, found);
  return found;
}

/** A page or component, and every component in it, however deep. */
function madeOf(home: string, path: string): string[] {
  const all = new Set([path]);
  const add = (names: string[]) => {
    for (const name of names) {
      const part = join(home, COMPONENTS, `${name}.html`);
      if (all.has(part)) continue;
      all.add(part);
      add(about(part).uses);
    }
  };
  add(about(path).shows);
  return [...all];
}

/** While designs are listed, each file is only looked at once, however many pages use it. */
let looked: Map<string, string> | null = null;
function stateOf(path: string): string {
  const seen = looked?.get(path);
  if (seen !== undefined) return seen;
  const stat = statSync(path, { throwIfNoEntry: false });
  const state = stat ? `${stat.mtimeMs}|${stat.size}` : "";
  looked?.set(path, state);
  return state;
}

/** Changes whenever one of the files does, or comes or goes. */
function stamp(paths: string[], more = ""): string {
  const hash = createHash("sha256").update(more);
  for (const path of paths) {
    hash.update(`${path}|${stateOf(path)}\n`);
  }
  return hash.digest("hex").slice(0, 16);
}

/** What canvas.json says. A frame that won't do, such as one with an impossible size, is left out and placed again. */
function parse(text: string): CanvasFile {
  const file = JSON.parse(text) as { frames?: unknown; folders?: unknown };
  const frames = Array.isArray(file.frames) ? file.frames : [];
  const folders = Array.isArray(file.folders) ? file.folders.flatMap((f) => CanvasFolder.safeParse(f).data ?? []) : undefined;
  return CanvasFile.parse({ ...file, folders, frames: frames.flatMap((f) => CanvasFrame.safeParse(f).data ?? []) });
}

/** Where a page nobody has placed yet goes. */
function place(file: string, among: CanvasFrame[]): CanvasFrame {
  const last = among.at(-1);
  if (!file.startsWith("pages/")) {
    const name = file.replace(".html", "");
    const size = { width: 640, height: 400 };
    // Along the bottom row, or a new row when that is full.
    const x = last ? last.x + last.width + GAP : 0;
    const below = last && x + size.width > GRID;
    return { id: file, name, file, x: below ? 0 : x, y: below ? Math.max(...among.map((f) => f.y + f.height)) + GAP : (last?.y ?? 0), ...size };
  }
  const size = last ? { width: last.width, height: last.height } : { width: 1280, height: 800 };
  const x = last ? Math.max(...among.map((f) => f.x + f.width)) + GAP : 0;
  const y = last ? Math.min(...among.map((f) => f.y)) : 0;
  const name = file.split("/")[1]!.replace(".html", "").replace(/([a-z])([A-Z])/g, "$1 $2");
  return { id: file, name, file, x, y, ...size };
}

function folders(at: string): string[] {
  try {
    return readdirSync(at, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  } catch {
    return [];
  }
}

const write = (file: string, canvas: CanvasFile) => replace(file, `${JSON.stringify(canvas, null, 2)}\n`);

function replace(file: string, text: string) {
  const next = `${file}.tmp`;
  writeFileSync(next, text);
  renameSync(next, file);
}

function move(from: string, to: string) {
  try {
    renameSync(from, to);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EXDEV") throw error;
    // On another disk.
    cpSync(from, to, { recursive: true });
    rmSync(from, { recursive: true });
  }
}

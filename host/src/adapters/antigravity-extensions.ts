// Antigravity's skills and hooks, read from its files as `agy` 1.6.6 looks for them. A session would
// announce its skills too, but among its own commands, and it would stay in the person's conversations.
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, isAbsolute, join } from "node:path";
import type { Extensions, ExtensionSource, Hook, Skill } from "../../../shared/extensions";
import { exec } from "../exec";

/** What a project's folder for Antigravity can be called. The first wins when two have a skill of one name. */
const FOLDERS = [".agent", ".agents", "_agent", "_agents"];
const MANIFESTS = ["plugin.json", ".antigravity-plugin/plugin.json", ".gemini-plugin/plugin.json"];

type Json = Record<string, unknown>;
type Plugin = { dir: string; name: string; on: boolean };

const record = (value: unknown) => (value && typeof value === "object" && !Array.isArray(value) ? (value as Json) : {});
const list = (value: unknown) => (Array.isArray(value) ? value : []).map(record);
const str = (value: unknown) => (typeof value === "string" && value ? value : null);

/** Lines of YAML text as it reads them: a line break is a space, and an empty line is a line break. */
const folded = (lines: string[]) =>
  lines
    .map((line) => line.trim())
    .join("\n")
    .split(/\n{2,}/)
    .map((part) => part.replaceAll("\n", " "))
    .join("\n")
    .trim();

function yamlText(first: string, more: string[]): string {
  if (/^>[-+\d]*\s*(#.*)?$/.test(first)) return folded(more);
  if (/^\|[-+\d]*\s*(#.*)?$/.test(first)) {
    const indent = /^\s*/.exec(more.find((line) => line.trim()) ?? "")![0].length;
    return more.map((line) => line.slice(indent)).join("\n").trim();
  }
  const text = folded([first, ...more]);
  const single = /^'((?:[^']|'')*)'/.exec(text);
  if (single) return single[1]!.replaceAll("''", "'");
  const double = /^"((?:[^"\\]|\\.)*)"/.exec(text);
  if (!double) return text.replace(/(^|\s)#.*$/s, "");
  try {
    return JSON.parse(`"${double[1]!.replaceAll("\n", "\\n")}"`);
  } catch {
    return double[1]!;
  }
}

/** The text fields at the top of a SKILL.md. Null when it has no such part, and Antigravity then leaves it out. */
function frontMatter(text: string): Map<string, string> | null {
  const lines = text.split(/\r?\n/);
  const end = lines.findIndex((line, i) => i > 0 && line.trimEnd() === "---");
  if (lines[0]!.trimEnd() !== "---" || end < 0) return null;
  const fields = new Map<string, string>();
  for (let i = 1; i < end; ) {
    const [, key, first] = /^([\w-]+):(?:\s+(.*))?$/.exec(lines[i++]!) ?? [];
    const from = i;
    while (i < end && /^(\s|$)/.test(lines[i]!)) i++;
    if (key) fields.set(key, yamlText(first ?? "", lines.slice(from, i)));
  }
  return fields;
}

/** Reads what others wrote: what isn't there is left out, and what can't be read is kept as a problem. */
class Reader {
  readonly problems = new Set<string>();

  constructor(private home: string) {}

  /** A file as the person knows it. */
  shown(path: string) {
    return path.startsWith(`${this.home}/`) ? `~${path.slice(this.home.length)}` : path;
  }

  private failed(path: string, error: unknown) {
    const { code } = error as NodeJS.ErrnoException;
    if (code !== "ENOENT" && code !== "ENOTDIR") this.problems.add(`${this.shown(path)} couldn't be read.`);
  }

  text(path: string): string | null {
    try {
      // Reading a pipe would wait forever.
      return statSync(path).isFile() ? readFileSync(path, "utf8").replace(/^\uFEFF/, "") : null;
    } catch (error) {
      this.failed(path, error);
      return null;
    }
  }

  json(path: string): Json | null {
    const text = this.text(path);
    if (!text?.trim()) return null;
    try {
      const value: unknown = JSON.parse(text);
      if (value && typeof value === "object" && !Array.isArray(value)) return value as Json;
    } catch {
      // Said below.
    }
    this.problems.add(`${this.shown(path)} isn't a valid JSON object, so what it sets is left out.`);
    return null;
  }

  /** What is in a folder, one level deep, so a link back to a folder above can't go around. */
  within(dir: string): string[] {
    try {
      return readdirSync(dir)
        .sort()
        .map((name) => join(dir, name));
    } catch (error) {
      this.failed(dir, error);
      return [];
    }
  }

  /** The folders a skills.json or plugins.json names, and those in them. A relative path is looked for in each of `bases`. */
  declared(file: string, bases: string[], seen = new Set<string>()): string[] {
    if (seen.has(file)) return [];
    seen.add(file);
    const { entries, inherits } = this.json(file) ?? {};
    const found = (entry: Json, dirsOf: (path: string) => string[]) => {
      const path = str(entry.path);
      if (!path) return [];
      const places = path.startsWith("~/") ? [join(this.home, path.slice(2))] : isAbsolute(path) ? [path] : bases.map((base) => join(base, path));
      const place = places.find((one) => existsSync(one));
      const named = (dir: string, names: unknown) => Array.isArray(names) && names.some((name) => typeof name === "string" && (name.includes("/") ? dir.endsWith(name) : basename(dir) === name));
      return place ? dirsOf(place).filter((dir) => (!Array.isArray(entry.include_only) || named(dir, entry.include_only)) && !named(dir, entry.exclude)) : [];
    };
    return [...list(entries).flatMap((entry) => found(entry, (dir) => [dir, ...this.within(dir)])), ...list(inherits).flatMap((entry) => found(entry, (path) => this.declared(path, bases, seen)))];
  }
}

/** The folders Antigravity looks in for a project's own: from the repository's root down to `cwd`. Outside a repository only `cwd`. */
function projectFolders(cwd: string): string[] {
  const folders: string[] = [];
  for (let dir = cwd; ; dir = dirname(dir)) {
    folders.unshift(dir);
    const git = join(dir, ".git");
    // In a worktree it is a file. An empty folder of that name makes no repository.
    if (existsSync(join(git, "HEAD")) || (existsSync(git) && statSync(git).isFile())) return folders;
    if (dir === dirname(dir)) return [cwd];
  }
}

function skillsIn(reader: Reader, dirs: string[], source: ExtensionSource): Skill[] {
  return dirs.flatMap((dir) => {
    const path = join(dir, "SKILL.md");
    const text = reader.text(path);
    if (text === null) return [];
    const fields = frontMatter(text);
    if (!fields) {
      reader.problems.add(`${reader.shown(path)} doesn't begin with its name and description between "---" lines, so Antigravity leaves it out.`);
      return [];
    }
    return { name: fields.get("name") || basename(dir), description: fields.get("description") ?? "", hint: null, source, path, on: true };
  });
}

/** `on` is whether the plugin they come with is. */
function hooksIn(reader: Reader, path: string, source: ExtensionSource, on = true): Hook[] {
  return Object.entries(reader.json(path) ?? {}).flatMap(([name, value]) => {
    const { enabled, ...events } = record(value);
    return Object.entries(events).flatMap(([event, groups]) =>
      list(groups).flatMap((group, g) => {
        // Only events about a tool have groups with a matcher. The others hold their commands directly.
        const matcher = str(group.matcher);
        return (Array.isArray(group.hooks) ? list(group.hooks) : [group]).flatMap((handler, h) => {
          const command = str(handler.command);
          if (!command) {
            reader.problems.add(`${reader.shown(path)} has a hook without a command, in "${name}".`);
            return [];
          }
          return {
            id: `${path}#${name}/${event}/${g}/${h}`,
            event,
            matcher: matcher === "*" ? null : matcher,
            command,
            source,
            path,
            on: on && enabled !== false,
            trust: null,
            version: null,
            fixed: false,
          };
        });
      }),
    );
  });
}

/** The person's own plugins, as Antigravity lists them. It leaves out a project's, and those in a plugins.json. */
async function listedPlugins(reader: Reader, bin: string, env: Record<string, string>): Promise<Plugin[]> {
  const { stdout } = await exec(bin, ["plugin", "list", "--json"], { env });
  try {
    const plugins: unknown = JSON.parse(stdout);
    if (Array.isArray(plugins)) return list(plugins).flatMap(({ name, path, enabled }) => (str(path) ? { dir: str(path)!, name: str(name) ?? basename(str(path)!), on: enabled !== false } : []));
  } catch {
    // Said below.
  }
  reader.problems.add("Antigravity didn't list its plugins, so the skills and hooks in them may be missing here.");
  return [];
}

/** The plugins among these folders. */
function pluginsIn(reader: Reader, dirs: string[], switched: Json): Plugin[] {
  return dirs.flatMap((dir) => {
    const manifest = MANIFESTS.map((file) => join(dir, file)).find((file) => existsSync(file));
    const says = manifest && reader.json(manifest);
    if (!says) return [];
    // The person's choice goes by the folder's name, and beats what the plugin says itself.
    const { enabled } = record(switched[basename(dir)]);
    return { dir, name: str(says.name) ?? basename(dir), on: typeof enabled === "boolean" ? enabled : says.disabled !== true };
  });
}

export async function extensionsIn(bin: string | null, env: Record<string, string>, cwd: string): Promise<Extensions> {
  const home = env.HOME || homedir();
  const reader = new Reader(home);
  const gemini = join(home, ".gemini");
  const config = join(gemini, "config");
  const project: ExtensionSource = { kind: "project", name: null };
  const personal: ExtensionSource = { kind: "personal", name: null };
  const folders = projectFolders(cwd);
  const root = folders[0]!;
  const own = folders.map((folder) => ({ folder, dirs: FOLDERS.map((name) => join(folder, name)) }));
  const inProject = (what: "skills" | "plugins") =>
    own.flatMap(({ folder, dirs }) => [...dirs.flatMap((dir) => reader.within(join(dir, what))), ...dirs.flatMap((dir) => reader.declared(join(dir, `${what}.json`), [folder, root]))]);

  const switched = record(reader.json(join(config, "config.json"))?.plugins);
  const plugins = new Map<string, Plugin>();
  for (const plugin of [
    ...pluginsIn(reader, inProject("plugins"), switched),
    ...(bin ? await listedPlugins(reader, bin, env) : []),
    ...pluginsIn(reader, reader.declared(join(config, "plugins.json"), [gemini, root]), switched),
  ])
    if (!plugins.has(plugin.dir)) plugins.set(plugin.dir, plugin);

  // In the order Antigravity prefers them: the first of a name is the one it goes by.
  const skills = new Map<string, Skill>();
  for (const skill of [
    ...skillsIn(reader, inProject("skills"), project),
    ...skillsIn(reader, reader.declared(join(config, "skills.json"), [gemini, root]), personal),
    ...[join(gemini, "antigravity-cli"), config, gemini, join(home, ".agents")].flatMap((dir) => skillsIn(reader, reader.within(join(dir, "skills")), personal)),
  ])
    if (!skills.has(skill.name)) skills.set(skill.name, skill);
  // A plugin's stay beside another skill of that name, as in Antigravity's own list, unless they are the same file.
  const files = new Set([...skills.values()].map(({ path }) => realpathSync(path!)));
  const bundled = [...plugins.values()]
    .filter(({ on }) => on)
    .flatMap(({ dir, name }) => skillsIn(reader, reader.within(join(dir, "skills")), { kind: "plugin", name }))
    .filter(({ path }) => !files.has(realpathSync(path!)));

  // Hooks of the CLI's own stand in for the ones it shares with the Antigravity app.
  const mine = [join(gemini, "antigravity-cli/hooks.json"), join(config, "hooks.json")].find((path) => existsSync(path));
  const hooks = [
    ...own.flatMap(({ dirs }) => dirs.flatMap((dir) => hooksIn(reader, join(dir, "hooks.json"), project))),
    ...(mine ? hooksIn(reader, mine, personal) : []),
    ...[...plugins.values()].flatMap(({ dir, name, on }) => hooksIn(reader, join(dir, "hooks.json"), { kind: "plugin", name }, on)),
  ];
  return { skills: [...skills.values(), ...bundled], hooks, switches: { skills: false, hooks: "none" }, problems: [...reader.problems] };
}

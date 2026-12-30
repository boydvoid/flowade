// Which files a shell command works on, so the designs can show the agent that runs it. Agents
// often write files with commands instead of their tools for it, and a command doesn't say which.
import { existsSync, readdirSync, statSync } from "node:fs";
import { dirname, isAbsolute, join, resolve, sep } from "node:path";

/** A page, a component or the styles: what the design screens can show an agent on. */
const DESIGN = /\/design\/(styles\.css|components\/[^/]+\.html|[^/]+\/pages\/[^/]+\.html)$/;
/** These change many files at once, and none of them is what the agent works on. */
const GIT_MOVES = /\bgit\b[^\n;|&]*\s(checkout|switch|pull|merge|rebase|stash|reset|restore|revert|cherry-pick|am)\b/;
/** Past this many it is a sweep through a folder, and the names say nothing. */
const MANY = 40;

/** What `cat` puts in a file, to its end or as far as it is written. The files it mentions aren't worked on. */
const BODY = /(\b(?:cat|tee)\b[^\n]*<<-?\s*(["']?)(\w+)\2[^\n]*)\n[\s\S]*?(?:\n\3(?=\n|$)|$)/g;

type Named = { path: string; dir: string | null };

/** The paths in a command, each with the folder the last `cd` before it went to. */
function pathsIn(command: string, cwd: string): Named[] {
  const out: Named[] = [];
  let dir: string | null = null;
  for (const [, to, path] of command.replace(BODY, "$1\n").matchAll(/(?:^|[\s;&|(])cd\s+["']?([^\s"';&|)]+)|((?:[\w@+~.-]*\/)*[\w@+.-]*[\w-]\.[A-Za-z]\w{0,5})(?![\w/])/g)) {
    if (to) dir = resolve(dir ?? cwd, to);
    else if (path) out.push({ path, dir });
  }
  return out;
}

/** The design files a command names, whole paths, the last one named last. They may not be there yet. */
export function designsNamed(command: string, cwd: string): string[] {
  const out = new Set<string>();
  for (const { path, dir } of pathsIn(command, cwd)) {
    if (!/\.(html|css)$/.test(path)) continue;
    // A page that is being written links its styles this way.
    if (path.startsWith("..") && path.endsWith(".css")) continue;
    // A shell stays in the folder an earlier command went to, which is mostly the design folder.
    const file = [dir, cwd, join(cwd, "design")]
      .flatMap((base) => (base ? [isAbsolute(path) ? path : resolve(base, path)] : []))
      .find((one) => DESIGN.test(one) && (existsSync(one) || existsSync(one.slice(0, one.lastIndexOf("/design/") + 7))));
    if (!file) continue;
    out.delete(file);
    out.add(file);
  }
  return out.size > MANY ? [] : [...out];
}

/** The same, from as much of a command's input as has been written. */
export function designsWritten(json: string, cwd: string): string[] {
  return designsNamed(json.replace(/\\(.)/g, (_, one: string) => (/[nrt]/.test(one) ? "\n" : one)), cwd);
}

const changedAt = (file: string) => {
  const stat = statSync(file, { throwIfNoEntry: false });
  return stat?.isFile() ? stat.mtimeMs : 0;
};
const list = (folder: string) => {
  try {
    return readdirSync(folder);
  } catch {
    return [];
  }
};

/** Every page, component and the styles of a design folder. */
function filesOf(home: string): string[] {
  return [join(home, "styles.css"), ...list(home).flatMap((slug) => {
    const folder = slug === "components" ? join(home, slug) : join(home, slug, "pages");
    return list(folder).filter((name) => name.endsWith(".html")).map((name) => join(folder, name));
  })];
}

/**
 * The files a command changed since `since`, the last one last: any in the design folder, and
 * others that it names. `alone` is false while another agent works there too, whose changes these may be.
 */
export function changedBy(command: string, cwd: string, since: number, alone = true): string[] {
  const named = new Set<string>(designsNamed(command, cwd));
  const homes = new Set([join(cwd, "design")]);
  for (const file of named) homes.add(file.slice(0, file.lastIndexOf("/design/") + 7));
  for (const { path, dir } of pathsIn(command, cwd)) {
    const file = isAbsolute(path) ? path : resolve(dir ?? cwd, path);
    if (file.startsWith(cwd + sep)) named.add(file);
  }
  const found = new Set(named);
  if (!GIT_MOVES.test(command))
    for (const home of homes)
      for (const file of filesOf(home)) if (alone || command.includes(file.slice(dirname(file).length + 1))) found.add(file);
  return [...found]
    .map((file) => ({ file, at: changedAt(file) }))
    .filter(({ at }) => at >= since)
    .sort((a, b) => a.at - b.at)
    .slice(-MANY)
    .map(({ file }) => file);
}

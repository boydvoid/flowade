// The designs of a set of changes, as they were and as they are, for the pictures in the Changes. Those of a commit
// are read out of Git, so nothing is checked out. Those that aren't committed are read where they are worked on,
// which can be a worktree.
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { ShotsOf } from "../../../shared/protocol";
import { baseRef, fetchNew, topOf } from "../changes";
import { defaultBranch, git } from "../git";
import { fetchPull } from "../pulls";
import { componentsIn } from "./compose";
import { usesIn } from "./designs";
import { onDisk, type Reader } from "./files";

/** Enough for what is on screen. The oldest go first. */
const MAX = 40;
/** `uses` has the components each page and component has in it, by its path. */
type Shot = { read: Reader; uses: () => Map<string, string[]> };
const kept = new Map<string, Shot>();

function keep(key: string, make: () => Shot) {
  const shot = kept.get(key) ?? make();
  kept.delete(key);
  kept.set(key, shot);
  if (kept.size > MAX) kept.delete(kept.keys().next().value!);
  return `/${key}/`;
}
const keyOf = (...parts: string[]) => createHash("sha256").update(["shot", ...parts].join("\0")).digest("hex").slice(0, 16);
export const shotAt = (key: string): Reader | null => kept.get(key)?.read ?? null;

const COMPONENT = /^components\/([\w-]+)\.html$/;
const PAGE = /^[^/]+\/pages\/[\w-]+\.html$/;

/** The pages a component is on, by itself or in another one. */
export function pagesWith(name: string, uses: Map<string, string[]>): string[] {
  const names = new Set([name]);
  const pages = new Set<string>();
  // A set goes on to what is added while it is gone through.
  for (const one of names)
    for (const [file, has] of uses) {
      if (!has.includes(one)) continue;
      const component = COMPONENT.exec(file)?.[1];
      if (component) names.add(component);
      else pages.add(file);
    }
  return [...pages].toSorted();
}

/** Reads a folder that Git keeps. A page asks for many components, so those are all read at once. */
function inGit(top: string, tree: string): Shot {
  const run = (args: string[], stdin?: string) => {
    const done = Bun.spawnSync(["git", "-C", top, ...args], { stderr: "ignore", ...(stdin !== undefined && { stdin: Buffer.from(stdin) }) });
    return done.success ? done.stdout : null;
  };
  let components: Map<string, Buffer> | null = null;
  let uses: Map<string, string[]> | null = null;
  const all = (what: RegExp) => {
    const found = new Map<string, Buffer>();
    const names = (run(["ls-tree", "-r", "-z", "--name-only", tree])?.toString() ?? "").split("\0").filter((name) => what.test(name) && !name.includes("\n"));
    const out = names.length ? run(["cat-file", "--batch"], names.map((name) => `${tree}:${name}\n`).join("")) : null;
    for (let at = 0, i = 0; out && i < names.length; i++) {
      const end = out.indexOf(10, at);
      const size = Number(/ blob (\d+)$/.exec(out.subarray(at, end).toString())?.[1] ?? NaN);
      at = end + 1;
      if (Number.isNaN(size)) continue;
      found.set(names[i]!, out.subarray(at, at + size));
      at += size + 1;
    }
    return found;
  };
  const parts = () => (components ??= all(COMPONENT));
  return {
    read: (path) => (COMPONENT.test(path) ? (parts().get(path) ?? null) : run(["cat-file", "blob", `${tree}:${path}`])),
    uses: () => (uses ??= new Map([...parts(), ...all(PAGE)].map(([file, body]) => [file, componentsIn(body.toString("utf8"))]))),
  };
}

const known = async (top: string, sha: string) => /^[0-9a-f]{7,64}$/.test(sha) && (await git(top, ["cat-file", "-e", `${sha}^{commit}`])).ok;
const parentOf = (sha: string) => `${sha}^`;

/** The two commits to compare. Null for what isn't committed. */
async function between(cwd: string, top: string, of: ShotsOf): Promise<{ was: string; now: string | null }> {
  if (of.kind === "work") return { was: "HEAD", now: null };
  if (of.kind === "commit") {
    if (!(await known(top, of.sha))) throw new Error("That commit isn't here");
    return { was: parentOf(of.sha), now: of.sha };
  }
  const meet = async (ref: string | null, sha: string) => {
    const base = ref && (await git(top, ["merge-base", ref, sha]));
    if (!base || !base.ok) throw new Error("There is no main branch to compare with");
    return base.stdout.trim();
  };
  if (of.kind === "branch") return { was: await meet(await baseRef(top, await defaultBranch(top)), "HEAD"), now: "HEAD" };
  await fetchNew(cwd).catch(() => {});
  if (!(await known(top, of.sha)) || (of.from && !(await known(top, of.from)))) await fetchPull(cwd, of.number);
  if (!(await known(top, of.sha))) throw new Error("The pull request's files aren't here");
  if (of.from) return { was: of.from, now: of.sha };
  const was = await meet(await baseRef(top, of.base), of.sha);
  // Once it is merged, the base has all of it.
  const head = await git(top, ["rev-parse", of.sha]);
  return { was: was === head.stdout.trim() && of.first && (await known(top, of.first)) ? parentOf(of.first) : was, now: of.sha };
}

/** Where to show both from, how large the pages in `slugs` are, and which pages the `components` are on. Null for a side without a design folder. */
export async function shots(cwd: string, of: ShotsOf, slugs: string[], components: string[] = []) {
  const at = await topOf(cwd);
  if (!at) throw new Error("This folder isn't kept in Git");
  const { top, prefix } = at;
  const revs = await between(cwd, top, of);
  const read = async (rev: string) => {
    const tree = await git(top, ["rev-parse", "--verify", "--quiet", `${rev}:${prefix}design`]);
    // By what is in it, so a commit of only code doesn't load the pictures again.
    return tree.ok ? keep(keyOf(top, tree.stdout.trim()), () => inGit(top, tree.stdout.trim())) : null;
  };
  const home = join(top, prefix, "design");
  const [was, now] = await Promise.all([read(revs.was), revs.now ? read(revs.now) : existsSync(home) ? keep(keyOf(home), () => ({ read: onDisk(home), uses: () => usesIn(home) })) : null]);
  const usesOf = (side: string | null) => (side && components.length ? kept.get(side.slice(1, -1))!.uses() : new Map<string, string[]>());
  const [before, after] = [usesOf(was), usesOf(now)];
  // One that is gone was on these.
  const on = Object.fromEntries(components.map((name) => [name, pagesWith(name, after.has(`components/${name}.html`) ? after : before)]));
  const sizes: Record<string, { width: number; height: number }> = {};
  for (const slug of new Set([...slugs, ...Object.values(on).flatMap((pages) => pages.map((page) => page.split("/")[0]!))]))
    for (const side of [was, now]) {
      if (!side) continue;
      try {
        const { frames } = JSON.parse(shotAt(side.slice(1, -1))!(`${slug}/canvas.json`)!.toString("utf8")) as { frames: { file: string; width: number; height: number }[] };
        // As it is now, when both have it.
        for (const { file, width, height } of frames) if (width > 0 && height > 0) sizes[`${slug}/${file}`] = { width, height };
      } catch {
        // Without one, the usual size will do.
      }
    }
  return { was, now, sizes, on };
}

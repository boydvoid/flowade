// The code and the designs in a set of changes, apart (design/design-changes). A design goes by its name and not by
// its file, in the list of the design it is part of.
import { blocksOf, type Row } from "@shared/diff";
import type { Canvas, ChangedFile, More } from "@shared/protocol";

export type Kind = "code" | "design";
export const KINDS: Kind[] = ["code", "design"];
type Placed = Pick<ChangedFile, "path" | "design">;
export const kindOf = (file: Pick<ChangedFile, "design">): Kind => (file.design === null ? "code" : "design");
export const ofKind = <T extends Placed>(files: T[], kind: Kind) => files.filter((file) => kindOf(file) === kind);
export const countOf = (files: Placed[], more: More, kind: Kind) => ofKind(files, kind).length + more[kind];
export const allOf = (files: Placed[], more: More) => files.length + more.code + more.design;

/** The kind to begin with: the code, unless only designs changed. */
export const firstKind = (files: Placed[]): Kind => (files.length && files.every((file) => file.design !== null) ? "design" : "code");

export type DesignName = { name: string; is: "page" | "component" | "style" | "file"; /** The group it is listed in. */ group: string; /** The canvas it is on, when that is here. */ canvas: Canvas | null };
const spoken = (slug: string) => slug.replace(/[-_]+/g, " ").replace(/^./, (first) => first.toUpperCase());

/** What a file of the design folder is called. `canvases` are the project's. */
export function designName(path: string, canvases: Canvas[]): DesignName {
  const [slug, ...rest] = path.split("/") as [string, ...string[]];
  const file = rest.join("/");
  const canvas = canvases.find((one) => one.slug === slug) ?? null;
  if (path === "styles.css") return { name: "Styles", is: "style", group: "Styles", canvas: null };
  const page = file.replace(/^pages\//, "").replace(/\.html$/, "");
  if (slug === "components") return file.endsWith(".html") ? { name: page, is: "component", group: "Components", canvas } : { name: file === "canvas.json" ? "Arrangement" : file, is: "file", group: "Components", canvas };
  const group = canvas?.name ?? spoken(slug);
  if (/^pages\/.+\.html$/.test(file)) return { name: canvas?.frames.find((frame) => frame.file === file)?.name ?? page, is: "page", group, canvas };
  if (file === "canvas.json") return { name: "Arrangement", is: "file", group, canvas };
  // Fonts, images and the like are of every design.
  return canvas ? { name: file, is: "file", group, canvas } : { name: path, is: "file", group: "Other files", canvas: null };
}

const LAST = ["Components", "Styles", "Other files"];
/** The designs first, by name, each with its pages as they are on the canvas. */
export function designGroups<T extends Placed>(files: T[], canvases: Canvas[]): { name: string; files: T[] }[] {
  const groups = new Map<string, T[]>();
  /** As they are on their canvas. What isn't on it comes after, and where everything is comes last. */
  const placeOf = ({ design }: T) => {
    const [slug, ...rest] = (design ?? "").split("/");
    if (rest.join("/") === "canvas.json") return Infinity;
    const at = slug === "components" ? -1 : (canvases.find((one) => one.slug === slug)?.frames.findIndex((frame) => frame.file === rest.join("/")) ?? -1);
    return at < 0 ? 1e6 : at;
  };
  for (const file of files) {
    const { group } = designName(file.design ?? file.path, canvases);
    groups.set(group, [...(groups.get(group) ?? []), file]);
  }
  return [...groups]
    .map(([name, files]) => ({ name, files: files.toSorted((a, b) => (placeOf(a) === placeOf(b) ? 0 : placeOf(a) - placeOf(b))) }))
    .toSorted((a, b) => LAST.indexOf(a.name) - LAST.indexOf(b.name) || a.name.localeCompare(b.name));
}

// ── What a picture doesn't say ──

type Token = { name: string; was: string | null; now: string | null };
const rowsOf = (patch: string) => blocksOf(patch).flatMap((block) => (block.kind === "change" ? [block.rows] : []));
const sidesOf = (rows: Row[]) => ({ was: rows.map((row) => row.was).filter((text) => text !== null), now: rows.map((row) => row.now).filter((text) => text !== null) });

/** The tokens that changed in styles.css. `all` is false when other lines did too. */
export function tokensIn(patch: string): { tokens: Token[]; all: boolean } {
  let all = true;
  const read = (lines: string[]) =>
    lines.flatMap((line) => {
      const found = [...line.matchAll(/(--[\w-]+)\s*:\s*([^;]+);?/g)].map(([, name, value]) => ({ name: name!, value: value!.trim() }));
      if (!found.length && line.trim()) all = false;
      return found;
    });
  const tokens = rowsOf(patch).flatMap((rows) => {
    const sides = sidesOf(rows);
    const [was, now] = [read(sides.was), read(sides.now)];
    // A theme gives the same token another value, so one goes with the next of its name.
    const changed = was.map(({ name, value }): Token => {
      const at = now.findIndex((one) => one.name === name);
      return { name, was: value, now: at < 0 ? null : now.splice(at, 1)[0]!.value };
    });
    return [...changed, ...now.map(({ name, value }): Token => ({ name, was: null, now: value }))].filter((one) => one.was !== one.now);
  });
  return { tokens, all };
}

/** The text on a page that changed, without its markup. */
export function wordsIn(patch: string): { was: string[]; now: string[] } {
  const read = (lines: string[]) => lines.flatMap((line) => [...line.matchAll(/>([^<>{}]+)(?=<)/g)].map((match) => match[1]!.trim()).filter((text) => text.length > 1 && /[\p{L}\p{N}]/u.test(text)));
  const all = rowsOf(patch).map((rows) => {
    const sides = sidesOf(rows);
    return { was: read(sides.was), now: read(sides.now) };
  });
  const [was, now] = [all.flatMap((one) => one.was), all.flatMap((one) => one.now)];
  // What only moved is on both sides.
  const without = (list: string[], other: string[]) => {
    const left = [...other];
    return list.filter((text) => {
      const at = left.indexOf(text);
      if (at >= 0) left.splice(at, 1);
      return at < 0;
    });
  };
  return { was: without(was, now), now: without(now, was) };
}

/** Changes when what a design is drawn from does: its own file, or one that any design may use. Without a path, when anything does. */
export function stampOf(files: Pick<ChangedFile, "design" | "patch">[], path: string | null = null) {
  let hash = 5381;
  for (const { design, patch } of files) {
    if (design === null || (path !== null && design !== path && /^[^/]+\/pages\//.test(design))) continue;
    for (let i = 0; i < patch.length; i++) hash = (hash * 33 + patch.charCodeAt(i)) | 0;
  }
  return (hash >>> 0).toString(36);
}

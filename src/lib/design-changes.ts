// The code and the designs in a set of changes, apart (design/design-changes). A design goes by its name and not by
// its file, in the list of the design it is part of.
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
/** The designs first, by name, each with its pages before the rest. */
export function designGroups<T extends Placed>(files: T[], canvases: Canvas[]): { name: string; files: T[] }[] {
  const groups = new Map<string, T[]>();
  for (const file of files) {
    const { group } = designName(file.design ?? file.path, canvases);
    groups.set(group, [...(groups.get(group) ?? []), file]);
  }
  return [...groups]
    .map(([name, files]) => ({ name, files: files.toSorted((a, b) => Number(a.path.endsWith("/canvas.json")) - Number(b.path.endsWith("/canvas.json"))) }))
    .toSorted((a, b) => LAST.indexOf(a.name) - LAST.indexOf(b.name) || a.name.localeCompare(b.name));
}

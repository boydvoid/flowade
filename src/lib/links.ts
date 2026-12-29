// Links in what an agent writes. One to a website opens in a
// browser tab. One to a file
// stays in FlowADE: a design's files open in Design, and the others open in the editor.
import { toast } from "@/components/overlays";
import { openWeb } from "./browser";
import { designPlace } from "./designs";
import { openFile } from "./files";
import { hostCall } from "./host";
import { usePanels } from "./panels";

export type LinkTarget = { url: string } | { path: string; line: number | null } | null;

/** "src/app.ts:12", "/repo/src/app.ts#L12" and "file:///repo/a%20b.md" are files. "#top" is nothing. */
export function readLink(href: string): LinkTarget {
  if (/^(https?|mailto|tel):/i.test(href)) return { url: href };
  let text = href.replace(/^file:\/\/(localhost)?/i, "");
  try {
    text = decodeURIComponent(text);
  } catch {
    // It has a % of its own.
  }
  const [, path, line] = /^(.*?)(?:#L(\d+).*|#.*|:(\d+)(?::\d+)?)?$/.exec(text)?.map((part, i, all) => (i === 2 ? (part ?? all[3]) : part)) ?? [];
  // Any other scheme isn't something to open.
  if (!path || /^[a-z][\w+.-]+:/i.test(path)) return null;
  return { path: path.replace(/^\.\//, ""), line: line ? Number(line) : null };
}

/** Which of the project folders a file is in, and its path from there. A relative one is taken from the first. */
export function inFolder(path: string, folders: string[]): { root: string; path: string } | null {
  if (!/^([a-z]:)?[\\/]/i.test(path)) return folders[0] ? { root: folders[0], path } : null;
  const root = folders.filter((f) => path.startsWith(`${f}/`)).sort((a, b) => b.length - a.length)[0];
  return root ? { root, path: path.slice(root.length + 1) } : null;
}

/** Files with no text to show. */
const NOT_TEXT = /\.(png|jpe?g|gif|webp|avif|ico|pdf|mp4|mov|mp3|wav|zip|docx?|xlsx?|pptx?|woff2?|ttf|otf)$/i;

export async function openLink(href: string, projectId: string | null) {
  const target = readLink(href);
  if (!target) return;
  try {
    if ("url" in target) return await openWeb(target.url);
    const [{ projects }, { canvases }] = await Promise.all([hostCall("projects.list", {}), hostCall("design.list", {})]);
    // A relative path is from the project the chat is in.
    const folders = projects.toSorted((a, b) => Number(b.id === projectId) - Number(a.id === projectId)).flatMap((p) => p.folders);
    const file = inFolder(target.path, folders);
    if (!file) return void (await hostCall("system.open", { path: target.path, in: "finder" }));
    const place = designPlace(canvases, file.root, file.path);
    if (place) {
      place.select();
      usePanels.getState().open(place.content, { mode: "tab" });
    } else if (NOT_TEXT.test(file.path)) await hostCall("system.open", { path: `${file.root}/${file.path}`, in: "app" });
    else openFile({ ...file, line: target.line ?? undefined }, { mode: "beside" });
  } catch (failure) {
    toast(failure instanceof Error ? failure.message : String(failure));
  }
}

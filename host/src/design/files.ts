// Hands a design's files to the canvas. The app asks for them by address, as a browser
// would (design:// in desktop/main.ts), so links, styles, fonts and images work by
// their own relative paths. Nothing listens on a port, and nothing outside a project's
// design folder can be read.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import { extname, join, sep } from "node:path";
import { composePage } from "./compose";
import { INSPECTOR } from "./inspector";

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".mp4": "video/mp4",
};

/** Stands for a project folder in an address, without putting its path there. */
export const keyOf = (root: string) => createHash("sha256").update(root).digest("hex").slice(0, 16);

/** Reads a file of a design folder, by its path in there. Null when there is none. */
export type Reader = (path: string) => Buffer | null;
export const onDisk =
  (home: string): Reader =>
  (path) => {
    const file = join(home, path);
    if (!existsSync(file)) return null;
    // Compared after links are followed, so a link can't lead out either.
    const real = realpathSync(file);
    return real.startsWith(realpathSync(home) + sep) && statSync(real).isFile() ? readFileSync(real) : null;
  };

/** The file at "/<key>/<design>/pages/Cart.html". Null when there is none to show. `other` knows keys that aren't a project folder's. */
export function readDesignFile(address: string, roots: string[], other: (key: string) => Reader | null = () => null): { type: string; body: Buffer } | null {
  let path: string;
  try {
    path = decodeURIComponent(address);
  } catch {
    return null;
  }
  const [, key, rest] = /^\/([0-9a-f]{16})\/(.+)$/.exec(path) ?? [];
  const root = roots.find((r) => keyOf(r) === key);
  const type = rest && TYPES[extname(rest).toLowerCase()];
  const read = root ? onDisk(join(root, "design")) : key ? other(key) : null;
  if (!read || !rest || !type || rest.split("/").includes("..")) return null;
  const body = read(rest);
  if (!body) return null;
  if (!type.startsWith("text/html")) return { type, body };
  const component = (name: string) => read(`components/${name}.html`)?.toString("utf8") ?? null;
  return { type, body: Buffer.from(composePage(body.toString("utf8"), rest, component, `<script>${INSPECTOR}</script>`)) };
}

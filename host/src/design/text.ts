// What a design's page says, without its markup, for search.
import { readFileSync, statSync } from "node:fs";

/** The props that show as text, by the names components usually give them. */
const SHOWN = /\s(?:name|title|label|text|value|placeholder|detail|says)="([^"{]*)"/g;
const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', nbsp: " " };

/** The words a page or component shows, in order. */
export function saidIn(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->|<!doctype[^>]*>|<(style|script|title)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\/?([A-Za-z][\w-]*)((?:"[^"]*"|'[^']*'|[^"'>])*)>/g, (_, tag: string, props: string) => {
      if (/^(mark|b|i|em|strong|a|span|code)$/.test(tag)) return "";
      // An icon's name isn't shown.
      return /^[A-Z]/.test(tag) && tag !== "Icon" ? ` ${[...props.matchAll(SHOWN)].map((m) => m[1]).join(" ")} ` : " ";
    })
    .replace(/\{[\w|. -]*\}/g, " ")
    .replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (all, hex?: string, code?: string, name?: string) =>
      name ? (ENTITIES[name] ?? all) : String.fromCodePoint(Math.min(0x10ffff, hex ? parseInt(hex, 16) : Number(code))),
    )
    .replace(/\s+/g, " ")
    .trim();
}

/** The comment a file starts with, which says what it is for. A page has its title before it. */
export const aboutIn = (html: string): string =>
  /^\s*(?:<!doctype[^>]*>|<html\b[^>]*>|<head\b[^>]*>|<title>[^<]*<\/title>|\s)*<!--([\s\S]*?)-->/i.exec(html)?.[1]?.replace(/\s+/g, " ").trim() ?? "";

/** Reads what pages say, each again only once its file changed. */
export class DesignText {
  private files = new Map<string, { stamp: string; text: string; about: string; at: string }>();

  /** `about` is the comment it starts with, and `at` when the file last changed. A file that is gone says nothing. */
  read(file: string): { text: string; about: string; at: string } {
    try {
      const { mtime, mtimeMs, size } = statSync(file);
      const stamp = `${mtimeMs}:${size}`;
      const known = this.files.get(file);
      if (known?.stamp === stamp) return known;
      const html = size > 1_000_000 ? "" : readFileSync(file, "utf8");
      const read = { stamp, text: saidIn(html), about: aboutIn(html), at: mtime.toISOString() };
      this.files.set(file, read);
      return read;
    } catch {
      this.files.delete(file);
      return { text: "", about: "", at: "" };
    }
  }
}

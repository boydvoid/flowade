// What a link an agent wrote is to.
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

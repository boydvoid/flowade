// Answers `attachment://localhost/<name>` with a video that was sent with a message, for FlowADE's own page to play
// and take stills from. A player asks for one part at a time, so a long one is never all in memory.
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { extname, join } from "node:path";
import { Readable } from "node:stream";

const TYPES: Record<string, string> = { ".mp4": "video/mp4", ".m4v": "video/mp4", ".mov": "video/quicktime", ".webm": "video/webm" };

export async function attachedFile(folder: string, request: Request, origin: string): Promise<Response> {
  const name = new URL(request.url).pathname.slice(1);
  const type = TYPES[extname(name)];
  // Names are the ones FlowADE gave its copies (host/src/attachments.ts), so there is never a folder in one.
  const file = type && /^[\w-]+\.\w+$/.test(name) ? join(folder, name) : null;
  const size = file ? await stat(file).then((found) => (found.isFile() ? found.size : null), () => null) : null;
  if (!file || size === null) return new Response("Not found", { status: 404 });
  // The page's canvas can only be read when the video is meant for the page.
  const headers: Record<string, string> = { "Content-Type": type!, "Accept-Ranges": "bytes", "Access-Control-Allow-Origin": origin };
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
  const body = (start: number, end: number) => Readable.toWeb(createReadStream(file, { start, end })) as ReadableStream;
  if (!range || (!range[1] && !range[2])) return new Response(size ? body(0, size - 1) : null, { headers: { ...headers, "Content-Length": String(size) } });
  const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
  if (start > end) return new Response(null, { status: 416, headers: { ...headers, "Content-Range": `bytes */${size}` } });
  return new Response(body(start, end), { status: 206, headers: { ...headers, "Content-Length": String(end - start + 1), "Content-Range": `bytes ${start}-${end}/${size}` } });
}

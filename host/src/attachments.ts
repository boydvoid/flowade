// Images and videos sent with messages. FlowADE keeps its own copy of each, so the transcript can
// show it later and the agent can read it, whatever happens to the original.
import { constants, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { copyFile } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import type { Attachment } from "../../shared/protocol";

/** Claude takes up to 5 MB an image; anything bigger is made smaller first. */
export const MAX_BYTES = 5 * 1024 * 1024;
/** Longer than any screen recording to ask about, and short enough to copy. */
export const MAX_VIDEO_BYTES = 500 * 1024 * 1024;
/** Longer sides than this are scaled down. Models see no more detail beyond it. */
export const MAX_SIDE = 2000;

const TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
};
const VIDEO_TYPES: Record<string, string> = {
  ".mp4": "video/mp4",
  ".m4v": "video/mp4",
  ".mov": "video/quicktime",
  ".webm": "video/webm",
};
const EXTENSIONS: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/gif": ".gif",
  "image/webp": ".webp",
};

export function mimeFor(path: string): string | null {
  return TYPES[extname(path).toLowerCase()] ?? null;
}

/** Width and height from the file's header, for PNG, GIF, JPEG and WebP. Null when it can't tell. */
export function imageSize(bytes: Uint8Array): { width: number; height: number } | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const ascii = (at: number, n: number) => String.fromCharCode(...bytes.subarray(at, at + n));
  if (bytes.length > 24 && bytes[0] === 0x89 && ascii(1, 3) === "PNG")
    return { width: view.getUint32(16), height: view.getUint32(20) };
  if (bytes.length > 10 && ascii(0, 3) === "GIF")
    return { width: view.getUint16(6, true), height: view.getUint16(8, true) };
  if (bytes.length > 30 && ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP") {
    const chunk = ascii(12, 4);
    if (chunk === "VP8X") return { width: 1 + (view.getUint32(24, true) & 0xffffff), height: 1 + (view.getUint32(27, true) & 0xffffff) };
    if (chunk === "VP8 ") return { width: view.getUint16(26, true) & 0x3fff, height: view.getUint16(28, true) & 0x3fff };
    if (chunk === "VP8L") {
      const b = view.getUint32(21, true);
      return { width: 1 + (b & 0x3fff), height: 1 + ((b >> 14) & 0x3fff) };
    }
  }
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    let at = 2;
    while (at + 9 < bytes.length) {
      if (bytes[at] !== 0xff) return null;
      const marker = bytes[at + 1]!;
      const length = view.getUint16(at + 2);
      // Start-of-frame markers carry the size; C4, C8 and CC are something else.
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc)
        return { height: view.getUint16(at + 5), width: view.getUint16(at + 7) };
      at += 2 + length;
    }
  }
  return null;
}

export class Attachments {
  readonly dir: string;

  constructor(dataDir: string) {
    this.dir = join(dataDir, "attachments");
  }

  /** A pasted image. The app has already made it small enough. */
  save(data: string, mime: string): Attachment {
    const ext = EXTENSIONS[mime];
    if (!ext) throw new Error("Only PNG, JPEG, GIF and WebP images can be attached");
    const bytes = Buffer.from(data, "base64");
    if (bytes.length > MAX_BYTES) throw new Error("That image is larger than 5 MB");
    return this.keep(bytes, mime, ext);
  }

  /** A dropped or picked file. Very large ones are scaled down where the platform can. */
  async import(path: string): Promise<Attachment> {
    const mime = mimeFor(path);
    const video = VIDEO_TYPES[extname(path).toLowerCase()];
    if (!mime && !video) throw new Error(`${path.split(sep).pop()} isn't an image or video FlowADE can attach`);
    if (!existsSync(path) || !statSync(path).isFile()) throw new Error(`${path} doesn't exist`);
    if (!mime) return this.importVideo(path, video!);
    const bytes = readFileSync(path);
    const size = imageSize(bytes);
    const large = bytes.length > MAX_BYTES || (size !== null && Math.max(size.width, size.height) > MAX_SIDE);
    if (!large) return this.keep(bytes, mime, EXTENSIONS[mime]!);
    const smaller = await shrink(path, this.ensureDir());
    if (!smaller) throw new Error("That image is larger than 5 MB");
    const kept = this.keep(readFileSync(smaller), "image/jpeg", ".jpg");
    rmSync(smaller, { force: true });
    return kept;
  }

  private async importVideo(path: string, mime: string): Promise<Attachment> {
    if (statSync(path).size > MAX_VIDEO_BYTES) throw new Error("That video is larger than 500 MB");
    const id = Bun.randomUUIDv7();
    const kept = join(this.ensureDir(), `${id}${extname(path).toLowerCase()}`);
    // Where the disk can, the copy takes no room of its own.
    await copyFile(path, kept, constants.COPYFILE_FICLONE);
    return { id, path: kept, mime, width: null, height: null };
  }

  /** Lets go of one of FlowADE's own copies, such as a video that can't be read. */
  remove(path: string) {
    const full = resolve(path);
    if (!full.startsWith(this.dir + sep)) throw new Error("Only FlowADE's attachments can be removed");
    rmSync(full, { force: true });
  }

  /** The bytes of one of FlowADE's own copies. */
  read(path: string): { data: string; mime: string } {
    const full = resolve(path);
    if (!full.startsWith(this.dir + sep)) throw new Error("Only FlowADE's attachments can be read");
    return { data: readFileSync(full).toString("base64"), mime: mimeFor(full) ?? "application/octet-stream" };
  }

  private ensureDir() {
    mkdirSync(this.dir, { recursive: true });
    return this.dir;
  }

  private keep(bytes: Uint8Array, mime: string, ext: string): Attachment {
    const id = Bun.randomUUIDv7();
    const path = join(this.ensureDir(), `${id}${ext}`);
    writeFileSync(path, bytes);
    const size = imageSize(bytes);
    return { id, path, mime, width: size?.width ?? null, height: size?.height ?? null };
  }
}

/** "0:07.5", or "12:00". */
function clock(seconds: number): string {
  const tenths = Math.round(seconds * 10);
  const rest = (tenths % 600) / 10;
  return `${Math.floor(tenths / 600)}:${rest < 10 ? "0" : ""}${rest}`;
}

/**
 * What goes to the agent: the images, with the stills of a video in its place, and words that say which
 * those are. Agents take no video, but one that has the file can cut more frames from it.
 */
export function forAgent(attachments: Attachment[]): { images: Attachment[]; note: string | null } {
  const images: Attachment[] = [];
  const lines: string[] = [];
  for (const one of attachments) {
    if (!one.video) {
      images.push(one);
      continue;
    }
    const { name, seconds, stills } = one.video;
    const first = images.length + 1;
    images.push(...stills.map(({ path, mime }, i) => ({ id: `${one.id}-${i}`, path, mime, width: null, height: null })));
    const which = stills.length === 1 ? `Image ${first} is a still` : `Images ${first} to ${images.length} are stills`;
    lines.push(`${which} from the video “${name}”, which is ${clock(seconds)} long, at ${stills.map(({ at }) => clock(at)).join(", ")}. They are where the picture changes most. For a moment between them, the video itself is at ${one.path}, and ffmpeg can cut a frame from it if it is installed.`);
  }
  if (!lines.length) return { images, note: null };
  return { images, note: `<flowade-context>\nThe person attached ${lines.length === 1 ? "a video" : `${lines.length} videos`}. You get stills instead, numbered in the order the images of this message come.\n${lines.join("\n")}\n</flowade-context>` };
}

/** A JPEG no longer than MAX_SIDE on its longest side, via macOS's sips. Null elsewhere or on failure. */
async function shrink(path: string, dir: string): Promise<string | null> {
  if (process.platform !== "darwin") return null;
  const out = join(dir, `shrink-${Bun.randomUUIDv7()}.jpg`);
  const child = Bun.spawn(
    ["sips", "-s", "format", "jpeg", "-s", "formatOptions", "85", "-Z", String(MAX_SIDE), path, "--out", out],
    { stdout: "ignore", stderr: "ignore" },
  );
  if ((await child.exited) !== 0 || !existsSync(out)) return null;
  if (statSync(out).size > MAX_BYTES) return null;
  return out;
}

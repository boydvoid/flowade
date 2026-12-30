// Videos in messages. An agent takes images and no video, so it gets the frames where the picture changes most.
// Chromium plays the video, so nothing has to be installed for it.
import type { Attachment, VideoStills } from "@shared/protocol";
import { hostCall } from "./host";

export const VIDEO_EXTENSIONS = ["mp4", "mov", "m4v", "webm"];
export const isVideo = (path: string) => VIDEO_EXTENSIONS.includes(path.split(".").pop()!.toLowerCase());

/** Where the window plays FlowADE's copy from (desktop/attached.ts). */
export const videoUrl = (path: string) => `attachment://localhost/${path.split(/[\\/]/).pop()}`;

/** "0:07", for the corner of a video. */
export const videoTime = (seconds: number) => `${Math.floor(Math.round(seconds) / 60)}:${String(Math.round(seconds) % 60).padStart(2, "0")}`;

/** The most stills one video becomes, and how many of its frames are looked at to pick them. */
const STILLS = 12;
const LOOKS = 60;
/** The longest side of a still, at which the words of a screen recording can be read. */
const SIDE = 1400;
/** What two frames are compared at. */
const SMALL = { width: 64, height: 36 };
/** A change this small, of 1, is only a cursor or noise. */
const SAME = 0.002;

/** When to look: twice a second, or less often in a long video, from the first frame to the last. */
export function lookTimes(seconds: number): number[] {
  // Exactly at the end there is no frame.
  const end = Math.max(0, seconds - 0.05);
  const n = Math.min(LOOKS, Math.max(2, Math.ceil(seconds * 2) + 1));
  return end === 0 ? [0] : Array.from({ length: n }, (_, i) => (end * i) / (n - 1));
}

/** How different two frames are, from 0 to 1. */
export function difference(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += Math.abs(a[i]! - b[i]!);
  return a.length ? sum / a.length / 255 : 0;
}

/**
 * Which frames to send: the first one, then always the one least like those there are already, and of two
 * as different the one further off in time. A frame like the one kept before or after it
 * has nothing new.
 */
export function pickStills(frames: ArrayLike<number>[], most = STILLS): number[] {
  if (!frames.length) return [];
  const kept = [0];
  while (kept.length < most) {
    let best = -1;
    let furthest = 0;
    for (let i = 1; i < frames.length; i++) {
      if (kept.includes(i)) continue;
      const beside = [kept.findLast((k) => k < i)!, kept.find((k) => k > i)];
      if (beside.some((k) => k !== undefined && difference(frames[i]!, frames[k]!) < SAME)) continue;
      const far = Math.min(...kept.map((k) => difference(frames[i]!, frames[k]!) + (0.05 * Math.abs(i - k)) / frames.length));
      if (far > furthest) [best, furthest] = [i, far];
    }
    if (best < 0) break;
    kept.push(best);
    kept.sort((a, b) => a - b);
  }
  return kept;
}

/** Waits for the video, which can also turn out to be broken, or never answer. */
function when(video: HTMLVideoElement, event: "loadeddata" | "seeked", start: () => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const done = (error?: Error) => {
      clearTimeout(late);
      video.removeEventListener(event, went);
      video.removeEventListener("error", broke);
      if (error) reject(error);
      else resolve();
    };
    const went = () => done();
    const broke = () => done(new Error("unreadable"));
    const late = setTimeout(broke, 20_000);
    video.addEventListener(event, went);
    video.addEventListener("error", broke);
    start();
  });
}

const goTo = (video: HTMLVideoElement, at: number) => (video.currentTime === at && !video.seeking ? Promise.resolve() : when(video, "seeked", () => (video.currentTime = at)));

function base64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(",")[1]!);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function takeStills(path: string): Promise<{ width: number; height: number } & Omit<VideoStills, "name">> {
  const video = document.createElement("video");
  video.muted = true;
  video.preload = "auto";
  // Without it the canvas can't be read again.
  video.crossOrigin = "anonymous";
  try {
    await when(video, "loadeddata", () => (video.src = videoUrl(path)));
    // A recording made in a browser doesn't say how long it is until its end was reached.
    if (!Number.isFinite(video.duration)) await goTo(video, 1e7);
    const seconds = Number.isFinite(video.duration) ? video.duration : video.currentTime;
    const { videoWidth: width, videoHeight: height } = video;
    if (!width || !height) throw new Error("unreadable");

    const small = Object.assign(document.createElement("canvas"), SMALL).getContext("2d", { willReadFrequently: true })!;
    const times = lookTimes(seconds);
    const frames: Uint8ClampedArray[] = [];
    for (const at of times) {
      await goTo(video, at);
      small.drawImage(video, 0, 0, SMALL.width, SMALL.height);
      frames.push(small.getImageData(0, 0, SMALL.width, SMALL.height).data);
    }

    const scale = Math.min(1, SIDE / Math.max(width, height));
    const canvas = Object.assign(document.createElement("canvas"), { width: Math.round(width * scale), height: Math.round(height * scale) });
    const stills: VideoStills["stills"] = [];
    for (const i of pickStills(frames)) {
      await goTo(video, times[i]!);
      canvas.getContext("2d")!.drawImage(video, 0, 0, canvas.width, canvas.height);
      const jpeg = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
      if (!jpeg) throw new Error("unreadable");
      const { path: still, mime } = await hostCall("attachments.save", { data: await base64(jpeg), mime: "image/jpeg" });
      stills.push({ path: still, mime, at: times[i]! });
    }
    return { width, height, seconds, stills };
  } finally {
    video.removeAttribute("src");
    video.load();
  }
}

/** A dropped or picked file, kept by the host, and a video with the stills an agent gets of it. */
export async function keepPath(path: string): Promise<Attachment> {
  const kept = await hostCall("attachments.import", { path });
  if (!isVideo(path)) return kept;
  const name = path.split(/[\\/]/).pop()!;
  try {
    const { width, height, ...taken } = await takeStills(kept.path);
    return { ...kept, width, height, video: { name, ...taken } };
  } catch (failure) {
    void hostCall("attachments.remove", { path: kept.path }).catch(() => {});
    if (failure instanceof Error && failure.message !== "unreadable") throw failure;
    throw new Error(`FlowADE can't play ${name}. An MP4 with H.264 works.`);
  }
}

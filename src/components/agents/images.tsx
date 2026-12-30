// Images and videos in messages (design/screens/composer-images.elyx): pasted, dropped or picked
// into the composer, shown as thumbnails, and opened full size with a click.
import { useRef, useState } from "react";
import { motion } from "motion/react";
import { Play, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { Attachment } from "@shared/protocol";
import { viewImage } from "@/components/overlays";
import { hostCall } from "@/lib/host";
import { pathOf } from "@/lib/native";
import { ease } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { keepPath, videoTime, videoUrl } from "@/lib/video";

/** Longer sides than this are scaled down before sending; models see no more detail beyond it. */
const MAX_SIDE = 2000;
const MAX_BYTES = 4 * 1024 * 1024;
export const IMAGE_EXTENSIONS = ["png", "jpg", "jpeg", "gif", "webp"];
const SENDABLE = new Set([
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
]);

/** An attachment as a data URL, read from FlowADE's copy once and cached. A video has its first still. */
export function useImageSrc(attachment: Attachment) {
  const path = attachment.video?.stills[0]?.path ?? attachment.path;
  return useQuery({
    queryKey: ["attachment", path],
    queryFn: async () => {
      const { data, mime } = await hostCall("attachments.read", { path });
      return `data:${mime};base64,${data}`;
    },
    staleTime: Infinity,
    gcTime: 10 * 60_000,
  });
}

function toBase64(buffer: ArrayBuffer) {
  let binary = "";
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.length; i += 0x8000)
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

/** A pasted or dropped image, made small enough to send, kept by the host. A video is kept from where it is on disk. */
export async function keepBlob(blob: Blob): Promise<Attachment> {
  if (blob.type.startsWith("video/")) {
    const path = blob instanceof File ? pathOf(blob) : "";
    if (!path) throw new Error("Save that video first, then attach the file");
    return keepPath(path);
  }
  if (!blob.type.startsWith("image/"))
    throw new Error("Only images and videos can be attached");
  const bitmap = await createImageBitmap(blob);
  const side = Math.max(bitmap.width, bitmap.height);
  const fits =
    side <= MAX_SIDE && blob.size <= MAX_BYTES && SENDABLE.has(blob.type);
  if (fits) {
    bitmap.close();
    return hostCall("attachments.save", {
      data: toBase64(await blob.arrayBuffer()),
      mime: blob.type,
    });
  }
  // Too big, or a type the models don't take: redraw it smaller as a JPEG on white.
  const scale = Math.min(1, MAX_SIDE / side);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const jpeg = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (out) =>
        out ? resolve(out) : reject(new Error("Couldn't read that image")),
      "image/jpeg",
      0.88,
    ),
  );
  return hostCall("attachments.save", {
    data: toBase64(await jpeg.arrayBuffer()),
    mime: "image/jpeg",
  });
}

/**
 * Files dragged onto whatever takes `dropProps`: as paths when they are on disk, or the
 * files themselves. Returns whether files are over it now.
 */
export function useFileDrop(handlers: {
  onPaths: (paths: string[]) => void;
  onFiles: (files: File[]) => void;
}) {
  const [over, setOver] = useState(false);
  const latest = useRef(handlers);
  latest.current = handlers;

  const dropProps = {
    onDragOver: (event: React.DragEvent) => {
      if (!event.dataTransfer.types.includes("Files")) return;
      event.preventDefault();
      setOver(true);
    },
    onDragLeave: (event: React.DragEvent) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node))
        setOver(false);
    },
    onDrop: (event: React.DragEvent) => {
      if (!event.dataTransfer.files.length) return;
      event.preventDefault();
      setOver(false);
      const files = [...event.dataTransfer.files];
      const paths = files.map(pathOf);
      // An image dragged out of a web page has no file on disk.
      if (paths.every(Boolean)) latest.current.onPaths(paths);
      else latest.current.onFiles(files);
    },
  };
  return { over, dropProps };
}

/** One image or video: in the composer with a remove button on hover, or in a sent message. */
export function ImageThumb({
  attachment,
  width,
  height,
  onRemove,
}: {
  attachment: Attachment;
  width: number;
  height: number;
  onRemove?: () => void;
}) {
  const src = useImageSrc(attachment);
  const { video } = attachment;
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={ease}
      className="group/thumb relative shrink-0"
      style={{ width, height }}
    >
      <button
        type="button"
        title={video ? `Play ${video.name}` : "Open full size"}
        onClick={() => (video ? viewImage(videoUrl(attachment.path), true) : src.data && viewImage(src.data))}
        className="relative block size-full overflow-hidden rounded-control border border-line bg-sunken"
      >
        {src.data && (
          <img
            src={src.data}
            alt=""
            draggable={false}
            className="size-full object-cover"
          />
        )}
        {video && (
          <span className="absolute bottom-1 left-1 flex h-[18px] items-center gap-1 rounded-full bg-black/65 pr-1.5 pl-[5px] text-[11px] font-medium text-white tabular-nums">
            <Play size={9} fill="currentColor" strokeWidth={0} />
            {videoTime(video.seconds)}
          </span>
        )}
      </button>
      {onRemove && (
        <button
          type="button"
          title="Remove"
          onClick={onRemove}
          className="absolute top-1 right-1 flex size-[18px] items-center justify-center rounded-full bg-ink text-surface opacity-0 transition-opacity group-hover/thumb:opacity-100 focus:opacity-100"
        >
          <X size={10} strokeWidth={2.5} />
        </button>
      )}
    </motion.div>
  );
}

/** A slot for an image or video still being read, so the row doesn't jump when it lands. */
export function ThumbPlaceholder({
  width,
  height,
}: {
  width: number;
  height: number;
}) {
  return (
    <div
      className={cn("shrink-0 animate-pulse rounded-control bg-fill")}
      style={{ width, height }}
    />
  );
}

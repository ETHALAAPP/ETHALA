/* ---------------------------------------------------------------------------
   PHOTOS AND FILES FOR A CONVERSATION (Messenger 2.0).

   A photo is reduced on the device before anything is kept:
     - its long side to `FULL_EDGE` (enough to read a label or a wound on a
       phone screen), re-encoded as WebP — JPEG where the browser cannot
       encode WebP;
     - re-encoding through a canvas keeps the pixels only: the camera's
       metadata, GPS position included, does not survive;
     - a thumbnail of `THUMB_EDGE`, much lighter, is what the thread shows;
       the reduced photo is read only when someone opens it.
   A file is kept as chosen, up to `FILE_MAX_BYTES`. Videos are refused,
   from the gallery, the camera and the file picker alike.
   ------------------------------------------------------------------------ */

import { FILE_MAX_BYTES, newAttachmentId, type ConversationAttachment } from "@/data/conversations";

export const FULL_EDGE = 1600;
export const THUMB_EDGE = 360;

const IMAGE = /^image\/(jpeg|png|webp|heic|heif|gif|avif)$/i;
const IMAGE_NAME = /\.(jpe?g|png|webp|heic|heif|gif|avif)$/i;
const VIDEO_NAME = /\.(mp4|mov|m4v|webm|avi|mkv|3gp|wmv|flv|mpe?g)$/i;

/** What the file pickers accept — never a video. */
export const PHOTO_ACCEPT = "image/jpeg,image/png,image/webp,image/heic,image/heif,image/gif,image/avif";
export const FILE_ACCEPT = ".pdf,.txt,.doc,.docx,.odt,.rtf,.xls,.xlsx,.ods,.csv,.ppt,.pptx,image/*";

export function isVideo(file: File): boolean {
  return /^video\//i.test(file.type) || VIDEO_NAME.test(file.name);
}

export function isImage(file: File): boolean {
  return !isVideo(file) && (IMAGE.test(file.type) || IMAGE_NAME.test(file.name));
}

export type Prepared = {
  attachment: ConversationAttachment;
  /** What goes to the media store: the reduced photo, or the file. */
  blob: Blob;
  /** A live preview for the composer only — revoke it, never store it. */
  preview?: string;
};

export type PrepareFailure = "video" | "type" | "read" | "size";

function decode(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("decode"));
    };
    img.src = url;
  });
}

function draw(image: HTMLImageElement, edge: number): HTMLCanvasElement | null {
  const scale = Math.min(1, edge / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function encode(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      /* A browser that cannot write WebP hands back PNG: JPEG is lighter. */
      if (blob && blob.type === "image/webp") resolve(blob);
      else canvas.toBlob((jpeg) => resolve(jpeg), "image/jpeg", quality);
    }, "image/webp", quality);
  });
}

function thumbnail(canvas: HTMLCanvasElement): string {
  const url = canvas.toDataURL("image/webp", 0.6);
  return url.startsWith("data:image/webp") ? url : canvas.toDataURL("image/jpeg", 0.6);
}

const baseName = (name: string) => name.replace(/\.[^.]+$/, "") || "photo";

export async function preparePhoto(file: File): Promise<Prepared | PrepareFailure> {
  if (isVideo(file)) return "video";
  if (!isImage(file)) return "type";
  try {
    const image = await decode(file);
    const full = draw(image, FULL_EDGE);
    const small = draw(image, THUMB_EDGE);
    if (!full || !small) return "read";
    const blob = await encode(full, 0.82);
    if (!blob) return "read";
    const ext = blob.type === "image/webp" ? "webp" : "jpg";
    return {
      blob,
      preview: URL.createObjectURL(blob),
      attachment: {
        id: newAttachmentId(),
        kind: "photo",
        name: `${baseName(file.name)}.${ext}`,
        mime: blob.type,
        size: blob.size,
        width: full.width,
        height: full.height,
        thumb: thumbnail(small),
      },
    };
  } catch {
    return "read";
  }
}

export async function prepareFile(file: File): Promise<Prepared | PrepareFailure> {
  if (isVideo(file)) return "video";
  /* A picture chosen as a file is still a photo: reduced the same way. */
  if (isImage(file)) return preparePhoto(file);
  if (file.size > FILE_MAX_BYTES) return "size";
  return {
    blob: file,
    attachment: {
      id: newAttachmentId(),
      kind: "file",
      name: file.name.slice(0, 200) || "document",
      mime: (file.type || "application/octet-stream").slice(0, 100),
      size: file.size,
    },
  };
}

/** « 1,2 Mo », in the reader's locale. */
export function formatBytes(bytes: number, locale: string): string {
  const units = locale.startsWith("fr") ? ["o", "Ko", "Mo"] : locale.startsWith("ar") ? ["بايت", "ك.ب", "م.ب"] : ["B", "KB", "MB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const n = new Intl.NumberFormat(locale, { maximumFractionDigits: unit === 0 ? 0 : 1 }).format(value);
  return `${n} ${units[unit]}`;
}

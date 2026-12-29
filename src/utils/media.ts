/* ---------------------------------------------------------------------------
   LOCAL PHOTOS AND FILES.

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
export const THUMB_EDGE = 128;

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
    canvas.toBlob(
      (blob) => {
        /* A browser that cannot write WebP hands back PNG: JPEG is lighter. */
        if (blob && blob.type === "image/webp") resolve(blob);
        else canvas.toBlob((jpeg) => resolve(jpeg), "image/jpeg", quality);
      },
      "image/webp",
      quality,
    );
  });
}

export const EDGES = { profile: 800, animal: 1200, gallery: FULL_EDGE, health: 1920, thumbnail: THUMB_EDGE };
type Rendition = keyof typeof EDGES;
export const TARGET_KB: Record<Rendition, number> = { profile: 80, animal: 150, gallery: 220, health: 350, thumbnail: 8 };

/** Stop early once the budget is met. Legibility takes priority for health records. */
export function* compressionSteps(kind: Rendition, original: number): Generator<[number, number]> {
  const health = kind === "health";
  let edge = Math.min(original, EDGES[kind]);
  const minimum = health ? Math.min(original, 1600) : 1;
  const floor = health ? 0.7 : 0.6;
  for (const quality of health ? [0.78, 0.72, floor] : [0.78, 0.72, 0.66, floor]) yield [edge, quality];
  while (edge > minimum) {
    edge = Math.max(minimum, Math.floor(edge * 0.85));
    yield [edge, floor];
  }
}

// Always redraw from decoded pixels, never from a previous lossy encoding.
async function compress(source: HTMLImageElement, kind: Rendition) {
  let canvas: HTMLCanvasElement | null = null;
  let result: { blob: Blob; width: number; height: number } | undefined;
  for (const [edge, quality] of compressionSteps(kind, Math.max(source.naturalWidth, source.naturalHeight))) {
    if (!canvas || Math.max(canvas.width, canvas.height) !== edge) canvas = draw(source, edge);
    if (!canvas) throw new Error("canvas");
    const blob = await encode(canvas, quality);
    if (!blob) throw new Error("encode");
    result = { blob, width: canvas.width, height: canvas.height };
    if (blob.size <= TARGET_KB[kind] * 1024) break;
  }
  return result;
}

function asDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

const baseName = (name: string) => name.replace(/\.[^.]+$/, "") || "photo";

export async function preparePhoto(file: File): Promise<Prepared | PrepareFailure> {
  if (isVideo(file)) return "video";
  if (!isImage(file)) return "type";
  try {
    const image = await decode(file);
    const full = await compress(image, "gallery");
    const { blob } = full;
    const small = await compress(image, "thumbnail");
    const ext = blob.type === "image/webp" ? "webp" : "jpg";
    return {
      blob,
      attachment: {
        id: newAttachmentId(),
        kind: "photo",
        name: `${baseName(file.name)}.${ext}`,
        mime: blob.type,
        size: blob.size,
        width: full.width,
        height: full.height,
        thumb: await asDataUrl(small.blob),
      },
    };
  } catch {
    return "read";
  }
}

export async function prepareFile(file: File): Promise<Prepared | PrepareFailure> {
  if (isVideo(file)) return "video";
  /* A picture chosen as a file is still a photo: reduced the same way. */
  if (isImage(file) || /^image\//i.test(file.type)) return preparePhoto(file);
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

/* ---------------------------------------------------------------------------
   THE MEDIA STORE (Messenger 2.0) — the photos and files of conversations,
   kept in this browser's IndexedDB under their attachment id.

   localStorage holds a few megabytes for the whole app, so a conversation
   stores only a light thumbnail of each photo (`ConversationAttachment.thumb`);
   the reduced photo and every file live here and are read when someone opens
   them. Nothing leaves the device. A backend replaces this module with an
   upload (`POST /conversations/:id/attachments`) and a signed download.

   Writes come first: a message is saved only once its media is stored, so a
   message never points at something that was never kept. A media missing on
   read (another device, cleared site data) is said as such by the screen.
   ------------------------------------------------------------------------ */

const DB_NAME = "ethala.media";
const STORE = "media";

let opening: Promise<IDBDatabase> | null = null;

function database(): Promise<IDBDatabase> {
  if (opening) return opening;
  opening = new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("unavailable"));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE);
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        opening = null;
      };
      resolve(db);
    };
    request.onerror = () => reject(request.error ?? new Error("open"));
  });
  opening.catch(() => {
    opening = null;
  });
  return opening;
}

function run<T>(mode: IDBTransactionMode, body: (store: IDBObjectStore) => IDBRequest<T> | null): Promise<T | undefined> {
  return database().then(
    (db) =>
      new Promise<T | undefined>((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const request = body(tx.objectStore(STORE));
        tx.oncomplete = () => resolve(request ? request.result : undefined);
        tx.onerror = () => reject(tx.error ?? new Error("tx"));
        tx.onabort = () => reject(tx.error ?? new Error("abort"));
      }),
  );
}

/** Keep every blob, or none: one transaction. */
export async function putMedia(entries: Array<{ id: string; blob: Blob }>): Promise<boolean> {
  if (entries.length === 0) return true;
  try {
    await database().then(
      (db) =>
        new Promise<void>((resolve, reject) => {
          const tx = db.transaction(STORE, "readwrite");
          const store = tx.objectStore(STORE);
          for (const entry of entries) store.put(entry.blob, entry.id);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error ?? new Error("tx"));
          tx.onabort = () => reject(tx.error ?? new Error("abort"));
        }),
    );
    return true;
  } catch {
    return false;
  }
}

export async function getMedia(id: string): Promise<Blob | null> {
  try {
    const value = await run<unknown>("readonly", (store) => store.get(id));
    return value instanceof Blob ? value : null;
  } catch {
    return null;
  }
}

/* A photograph opened again is there at once: the last few keep their address
   for as long as the app is open, and give it back when others take their
   place or when they are erased. */
let generation = 0;
const MOST_OPEN = 6;
const open = new Map<string, string>();

function close(id: string) {
  const url = open.get(id);
  if (url) URL.revokeObjectURL(url);
  open.delete(id);
}

/** The address of a photograph already opened, if it still has one. */
export const openedMedia = (id: string): string | null => open.get(id) ?? null;

/** An address to draw a stored photograph from; null when it is not here. */
export async function openMedia(id: string): Promise<string | null> {
  const session = generation;
  const blob = open.has(id) ? null : await getMedia(id);
  if (session !== generation) return null;
  const url = open.get(id) ?? (blob && URL.createObjectURL(blob));
  if (!url) return null;
  open.delete(id);
  open.set(id, url);
  if (open.size > MOST_OPEN) close(open.keys().next().value!);
  return url;
}

export async function deleteMedia(ids: string[]): Promise<void> {
  ids.forEach(close);
  if (ids.length === 0) return;
  try {
    await database().then(
      (db) =>
        new Promise<void>((resolve) => {
          const tx = db.transaction(STORE, "readwrite");
          for (const id of ids) tx.objectStore(STORE).delete(id);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        }),
    );
  } catch {
    /* Nothing kept, nothing to delete. */
  }
}

/** The reset erases the conversations; their media goes with them. */
export async function clearMedia(): Promise<void> {
  releaseMedia();
  try {
    await run("readwrite", (store) => store.clear());
  } catch {
    /* Nothing kept. */
  }
}

export function releaseMedia() {
  generation++;
  [...open.keys()].forEach(close);
}

// Existing data is read as stored. Only new uploads pass through this function.
export async function storePhoto(file: File, kind: Exclude<Rendition, "thumbnail">) {
  if (!isImage(file)) return "type" as const;
  try {
    const source = await decode(file);
    const { blob } = await compress(source, kind);
    const ref = "media:" + (kind === "health" ? "health-" : "photo-") + newAttachmentId();
    const entries = [{ id: ref, blob }];
    if (kind !== "health") {
      const thumb = await compress(source, "thumbnail");
      entries.push({ id: ref + "-thumb", blob: thumb.blob });
    }
    return (await putMedia(entries))
      ? { ref, type: blob.type === "image/webp" ? ("image/webp" as const) : ("image/jpeg" as const) }
      : ("read" as const);
  } catch {
    return "read" as const;
  }
}

export function inlineBlob(data: string) {
  const [header, content] = data.split(",", 2);
  const bytes = Uint8Array.from(atob(content), (c) => c.charCodeAt(0));
  return new Blob([bytes], { type: header.slice(5, header.indexOf(";")) });
}

/** Rehydrate a local file only for the explicit personal data download. */
export async function inlineForExport(ref: string): Promise<string> {
  const blob = await getMedia(ref);
  if (!blob) return ref;
  return asDataUrl(blob).catch(() => ref);
}

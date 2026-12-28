import { PDF_MAX_BYTES, type HealthDocument } from "@/data/health";
import { isHealthRef } from "@/data/media-reference";
import { newAttachmentId } from "@/data/conversations";
import { getMedia, putMedia, storePhoto, inlineBlob } from "./media";

export type DocumentResult = { ok: true; document: HealthDocument } | { ok: false; reason: "type" | "size" | "read" };

export async function fileToDocument(file: File): Promise<DocumentResult> {
  const id = "doc-" + newAttachmentId();
  const make = (type: HealthDocument["type"], dataUrl: string): DocumentResult => ({
    ok: true,
    document: { id, name: file.name.trim().slice(0, 80), type, dataUrl, addedAt: new Date().toISOString() },
  });
  if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
    if (file.size > PDF_MAX_BYTES) return { ok: false, reason: "size" };
    try {
      if ((await file.slice(0, 5).text()) !== "%PDF-") return { ok: false, reason: "read" };
      const ref = "media:health-" + id;
      if (await putMedia([{ id: ref, blob: new Blob([file], { type: "application/pdf" }) }])) return make("application/pdf", ref);
    } catch {
      /* show the same retry as a refused write */
    }
    return { ok: false, reason: "read" };
  }
  const photo = await storePhoto(file, "health");
  return typeof photo === "string" ? { ok: false, reason: photo } : make(photo.type, photo.ref);
}

export async function openDocument(doc: HealthDocument) {
  const tab = window.open("about:blank", "_blank");
  if (!tab) return false;
  tab.opener = null;
  try {
    const blob = isHealthRef(doc.dataUrl) ? await getMedia(doc.dataUrl) : inlineBlob(doc.dataUrl);
    if (blob?.type === doc.type) {
      const url = URL.createObjectURL(blob);
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      tab.location.replace(url);
      return true;
    }
  } catch {
    /* invalid legacy record */
  }
  tab.close();
  return false;
}

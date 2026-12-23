/* A paper record or a certificate, chosen on the device: a photo is reduced
   like every photo (`photo.ts`, larger here so the writing stays legible), a
   PDF is kept as it is. Nothing is uploaded: there is no server. */

import { DOCUMENT_MAX_CHARS, PDF_MAX_BYTES, type HealthDocument } from "@/data/health";
import { isAcceptedImage, photoToDataUrl } from "./photo";

const EDGES = [1400, 1000, 760];

export type DocumentResult = { ok: true; document: HealthDocument } | { ok: false; reason: "type" | "size" | "read" };

const isPdf = (file: File) => file.type === "application/pdf" || /\.pdf$/i.test(file.name);

const readDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

export async function fileToDocument(file: File): Promise<DocumentResult> {
  const document = (type: HealthDocument["type"], dataUrl: string): DocumentResult => ({
    ok: true,
    document: {
      id: `doc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name: file.name.trim().slice(0, 80),
      type,
      dataUrl,
      addedAt: new Date().toISOString(),
    },
  });
  if (isPdf(file)) {
    if (file.size > PDF_MAX_BYTES) return { ok: false, reason: "size" };
    try {
      /* The name says PDF; the first bytes have to agree. */
      if ((await file.slice(0, 5).text()) !== "%PDF-") return { ok: false, reason: "read" };
      return document("application/pdf", await readDataUrl(new Blob([file], { type: "application/pdf" })));
    } catch {
      return { ok: false, reason: "read" };
    }
  }
  if (!isAcceptedImage(file)) return { ok: false, reason: "type" };
  for (const edge of EDGES) {
    const photo = await photoToDataUrl(file, edge);
    if ("reason" in photo) return { ok: false, reason: photo.reason };
    if (photo.dataUrl.length <= DOCUMENT_MAX_CHARS) return document("image/jpeg", photo.dataUrl);
  }
  return { ok: false, reason: "size" };
}

/** Open it in its own tab. A browser refuses to navigate to a data URL, so a
    short-lived object URL is made from it. */
export function openDocument(doc: HealthDocument): void {
  const bytes = Uint8Array.from(atob(doc.dataUrl.slice(doc.dataUrl.indexOf(",") + 1)), (c) => c.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes], { type: doc.type }));
  window.open(url, "_blank", "noopener");
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

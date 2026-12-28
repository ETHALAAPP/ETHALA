/* ---------------------------------------------------------------------------
   IDENTITY — A SIMULATION WITH FICTIONAL SPECIMENS ONLY (ETHALA 1.2).

   The applicant chooses ONE document (national identity card or driving
   licence, front and back; or the passport identification page) and a
   separate selfie. In this prototype nothing is captured, uploaded or
   analysed: each slot is filled by picking a FICTIONAL SPECIMEN drawn by the
   app (`components/admission/Specimen.tsx`) — a synthetic portrait and a
   card stamped « SPÉCIMEN FICTIF ». Only the specimen's id is stored. There
   is no camera, no file input, no biometric processing and no automated
   comparison: an administrator compares the selfie with the document portrait
   by eye, in the demo admin space.

   The future process (documented, not built) requires the front camera
   with retake and permission retry, no gallery or file fallback,
   private storage with access logs, and a manual
   comparison by an authorised reviewer.

   The public profile photograph is a separate thing and never comes from
   here.
   ------------------------------------------------------------------------ */

export type IdDocumentType = "nationalId" | "drivingLicence" | "passport";
export const ID_DOCUMENT_TYPES: readonly IdDocumentType[] = ["nationalId", "drivingLicence", "passport"];

export type IdentitySlot = "front" | "back" | "selfie";

/** Which sides a document needs. A passport is its identification page alone. */
export function slotsFor(type: IdDocumentType | null): IdentitySlot[] {
  if (type === null) return ["selfie"];
  return type === "passport" ? ["front", "selfie"] : ["front", "back", "selfie"];
}

/** The synthetic faces the specimens are drawn with. A document and a selfie
    showing the same face are a match a reviewer can see; different faces
    are the case the manual comparison exists to catch. */
export type SyntheticFace = "a" | "b";

export type Specimen = {
  id: string;
  slot: IdentitySlot;
  /** Null for a selfie: it fits every document. */
  documentType: IdDocumentType | null;
  face: SyntheticFace;
  /** A deliberately degraded specimen, to exercise the reviewer's check. */
  quality: "clear" | "blurred";
  /** The fictional expiry printed on the specimen, ISO date — or null. */
  expiresOn: string | null;
};

export const SPECIMENS: readonly Specimen[] = [
  { id: "nid-front-a", slot: "front", documentType: "nationalId", face: "a", quality: "clear", expiresOn: "2034-05-31" },
  { id: "nid-front-blurred", slot: "front", documentType: "nationalId", face: "a", quality: "blurred", expiresOn: "2034-05-31" },
  { id: "nid-back-a", slot: "back", documentType: "nationalId", face: "a", quality: "clear", expiresOn: null },
  { id: "dl-front-a", slot: "front", documentType: "drivingLicence", face: "a", quality: "clear", expiresOn: "2031-09-30" },
  { id: "dl-front-expired", slot: "front", documentType: "drivingLicence", face: "a", quality: "clear", expiresOn: "2023-01-31" },
  { id: "dl-back-a", slot: "back", documentType: "drivingLicence", face: "a", quality: "clear", expiresOn: null },
  { id: "pp-page-a", slot: "front", documentType: "passport", face: "a", quality: "clear", expiresOn: "2033-02-28" },
  { id: "pp-page-expired", slot: "front", documentType: "passport", face: "a", quality: "clear", expiresOn: "2024-06-30" },
  { id: "selfie-a", slot: "selfie", documentType: null, face: "a", quality: "clear", expiresOn: null },
  { id: "selfie-b", slot: "selfie", documentType: null, face: "b", quality: "clear", expiresOn: null },
];

export function getSpecimen(id: string | null | undefined): Specimen | null {
  return SPECIMENS.find((s) => s.id === id) ?? null;
}

export function specimensFor(type: IdDocumentType | null, slot: IdentitySlot): Specimen[] {
  return SPECIMENS.filter((s) => s.slot === slot && (slot === "selfie" || s.documentType === type));
}

export type IdentityMaterials = {
  documentType: IdDocumentType | null;
  front: string | null;
  back: string | null;
  selfie: string | null;
};

export const EMPTY_IDENTITY: IdentityMaterials = Object.freeze({
  documentType: null,
  front: null,
  back: null,
  selfie: null,
});

/** The slots still empty for the chosen document. */
export function missingSlots(materials: IdentityMaterials): IdentitySlot[] {
  /* No document chosen yet: the document itself is what is missing. */
  if (!materials.documentType) return materials.selfie ? ["front"] : ["front", "selfie"];
  return slotsFor(materials.documentType).filter((slot) => !materials[slot]);
}

export function identityComplete(materials: IdentityMaterials): boolean {
  return materials.documentType !== null && missingSlots(materials).length === 0;
}

/** Whether the document chosen is past its (fictional) expiry date. */
export function documentExpired(materials: IdentityMaterials, todayISO: string): boolean {
  const front = getSpecimen(materials.front);
  return Boolean(front?.expiresOn && front.expiresOn < todayISO);
}

/** Storage is untrusted: only known specimen ids, in the slot and document
    they belong to, are kept. */
export function restoreIdentity(value: unknown): IdentityMaterials {
  if (typeof value !== "object" || value === null) return EMPTY_IDENTITY;
  const raw = value as Record<string, unknown>;
  const documentType = (ID_DOCUMENT_TYPES as readonly unknown[]).includes(raw.documentType)
    ? (raw.documentType as IdDocumentType)
    : null;
  const pick = (slot: IdentitySlot) => {
    const specimen = getSpecimen(typeof raw[slot] === "string" ? (raw[slot] as string) : null);
    if (!specimen || specimen.slot !== slot) return null;
    if (slot !== "selfie" && specimen.documentType !== documentType) return null;
    if (slot === "back" && documentType === "passport") return null;
    return specimen.id;
  };
  return { documentType, front: pick("front"), back: pick("back"), selfie: pick("selfie") };
}

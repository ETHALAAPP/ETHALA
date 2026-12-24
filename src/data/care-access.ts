/* ---------------------------------------------------------------------------
   WHO MAY READ THE PRIVATE DETAILS, AND WHEN.

   One rule for both ways of finding care — a direct request and a published
   one — because both are the same thing once two people agreed.

     before    until the care is confirmed, a sitter reads the shared copy
               only (`SharedPet`): vaccination, needs, behaviour, whether a
               treatment has to be given, and that a proof exists — not the
               proof, unless the owner shared that one document (below);
     open      from the confirmation to the last day included, the sitter of
               THIS care reads « Détails de garde » and « Carnet de santé »;
     closed    the day after the last day, as soon as the owner confirms the
               care took place, or as soon as either side cancels.

   NOTHING IS COPIED. The private details are read live from the owner's own
   animal and never written into the request, so closing the access leaves
   nothing behind on the sitter's side, and a correction by the owner during
   the care is seen at once. The owner keeps their record; the request keeps
   its history without the private part.

   In this prototype both sides live in one browser, so this is the rule the
   screens follow, not a security boundary: a server must enforce it.
   ------------------------------------------------------------------------ */

import type { CareCompletion } from "./care-completion";
import type { HealthDocument, HealthRecord } from "./health";
import type { Pet, PetCare } from "./pets";
import type { DateRange, SitterProfile } from "./types";

export type CareAccess = "before" | "open" | "closed";

type Arrangement = { status: string; dates: DateRange; completion?: CareCompletion };

export function careAccess(item: Arrangement, todayISO: string): CareAccess {
  if (item.status === "pending" || item.status === "open") return "before";
  if (item.status !== "accepted" || item.completion || item.dates.end < todayISO) return "closed";
  return "open";
}

/** The private half of an animal, for the sitter of an open care. */
export type PrivateCare = { care: PetCare; health: HealthRecord };

/** Read live, and only while the access is open. Null as well when the owner
    removed the animal's sheet: there is nothing left to show. */
export function privateCareFor(pets: readonly Pet[], petId: string | null, item: Arrangement, todayISO: string): PrivateCare | null {
  if (careAccess(item, todayISO) !== "open") return null;
  const pet = pets.find((p) => p.id === petId);
  return pet ? { care: pet.care, health: pet.health } : null;
}

/* ---------------------------------------------------------------------------
   ONE PROOF, SHARED BEFORE THE CONFIRMATION.

   A sitter who requires a vaccination proof (`sanitary.vaccineProof`) may
   need to see it before committing. The owner then shares ONE document of
   the record with that sitter only, on that request or that proposal —
   never the record, never the other documents, never the care details.

   The share is a document id. The document itself is read live from the
   owner's animal, like the private details: removing it from the record,
   or the request or proposal leaving « pending », ends the share. Once the
   care is confirmed the whole record opens through `privateCareFor`.
   ------------------------------------------------------------------------ */

/** The sitter requires a vaccination proof before committing. */
export const requiresProof = (sitter: Pick<SitterProfile, "sanitary"> | null | undefined): boolean =>
  sitter?.sanitary.vaccineProof === "yes";

/** The one shared document, read live; null once the share has ended. */
export function sharedProofFor(
  pets: readonly Pet[],
  petId: string | null,
  documentId: string | null | undefined,
  pending: boolean,
): HealthDocument | null {
  if (!pending || !documentId) return null;
  return pets.find((p) => p.id === petId)?.health.documents.find((d) => d.id === documentId) ?? null;
}

/* ---------------------------------------------------------------------------
   THE REQUEST IN PREPARATION — one owner, one sitter, before anything is sent.

   It is prepared on the sitter's own profile, in the booking panel, so the
   chosen sitter cannot be lost on the way (Audit 1.3 LOT 01). Its address:

     /sitters/:id?care=…&from=…&to=…&commune=…&pet=…&booking=when|pet|review

   The path names the sitter. The query carries the service, the period, the
   search zone, the chosen animal (a local id — never its name or its needs)
   and the step. A reload, a sign-in and a visit to Mes animaux all come back
   to it. The pages that held these steps before (`/owner/request/…`) lead
   here with their query.

   The demo state's `need` brief is NOT read silently. It only pre-fills the
   service-and-dates step, where the owner sees and confirms it.

   `RequestDraft` is a bookmark: the last request the owner was preparing, so
   Demandes can offer to resume it. The one field that flows the other way is
   `petHandoff`, a one-shot message from Mes animaux (« this is the animal I
   just added ») that the panel consumes on arrival.

   Nothing here is a reservation, and nothing is transmitted anywhere.
   ------------------------------------------------------------------------ */

import type { CareType } from "./types";

export type RequestDraft = {
  sitterId: string;
  /** The request URL's query string, exactly as last shown. */
  search: string;
  /** An animal just added from this request, waiting to be selected by the
      panel. Consumed on arrival. */
  petHandoff: string | null;
  updatedAt: string;
};

export const BOOKING_STEPS = ["when", "pet", "review"] as const;
export type BookingStepName = (typeof BOOKING_STEPS)[number];

/** The step a request in preparation resumes at: the one its address names,
    else the first question still without an answer. */
export function bookingStep(params: URLSearchParams): BookingStepName {
  const saved = params.get("booking");
  if ((BOOKING_STEPS as readonly (string | null)[]).includes(saved)) return saved as BookingStepName;
  if (!params.get("care") || !params.get("from") || !params.get("to")) return "when";
  return params.get("pet") ? "review" : "pet";
}

/** The request to one sitter: their profile, with the booking panel open. */
export function bookingPath(sitterId: string, search = ""): string {
  const params = new URLSearchParams(search);
  params.set("booking", bookingStep(params));
  return `/sitters/${encodeURIComponent(sitterId)}?${params}`;
}

/** The same care asked for again: the animal and the service are known, the
    dates are the first question. */
export function repeatPath(sitterId: string, { care, petId }: { care: CareType | null; petId: string | null }): string {
  const params = new URLSearchParams();
  if (care) params.set("care", care);
  if (petId) params.set("pet", petId);
  return bookingPath(sitterId, params.toString());
}

/** Storage is untrusted input: a draft is restored only if it is whole. */
export function restoreRequestDraft(value: unknown): RequestDraft | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;
  if (typeof raw.sitterId !== "string" || !raw.sitterId) return null;
  if (typeof raw.search !== "string") return null;
  return {
    sitterId: raw.sitterId,
    search: raw.search,
    petHandoff: typeof raw.petHandoff === "string" && raw.petHandoff ? raw.petHandoff : null,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : new Date().toISOString(),
  };
}

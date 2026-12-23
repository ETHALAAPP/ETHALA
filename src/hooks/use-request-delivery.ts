import { useRef } from "react";
import { serviceFits } from "@/data/animal-catalogue";
import { petFit, type SearchCriteria } from "@/data/criteria";
import { hasSession } from "@/data/navigation";
import { offeredServices, overlapsDeclaredUnavailable } from "@/data/offer";
import { forSharing, requestGaps, type Pet } from "@/data/pets";
import { findSitter, isPubliclyListed } from "@/data/repository";
import type { CareRequest, CareType, DateRange, SitterProfile } from "@/data/types";
import { useSave } from "@/hooks/use-save";
import type { DemoState } from "@/state/demo/reducer";
import { stableStringify } from "@/state/demo/context";
import { today, toISODate } from "@/utils/dates";

export function requestPreview(sitter: SitterProfile, account: NonNullable<DemoState["account"]>,
  criteria: SearchCriteria, careType: CareType, dates: DateRange, pet: Pet | null) {
  const draftRequest: Omit<CareRequest, "id" | "createdAt" | "pet"> & { pet: CareRequest["pet"] | null } = {
    sitterId: sitter.id,
    /* A copy without the care plan (§83), and a copy so editing the animal
       later cannot rewrite what this sitter was asked about. */
    pet: pet ? forSharing(pet) : null,
    careType,
    dates,
    /* The OWNER's area. The search zone when it named a commune; the commune
       on the account when the search named no zone at all; otherwise absent —
       better absent than replaced by the sitter's own commune. */
    communeCode: criteria.commune ?? (criteria.wilaya ? null : account.communeId),
    ownerName: `${account.firstName} ${account.lastName.charAt(0).toUpperCase()}.`,
    displayedRate: { amount: sitter.rates[careType] as number, careType },
    status: "pending",
    respondedAt: null,
  };

  return draftRequest;
}

/** Re-read the latest local snapshot at commit time. Never present a refused
 * write or a duplicate as a newly delivered request. */
export function useRequestDelivery() {
  const save = useSave();
  const sending = useRef(false);

  function submit(draft: ReturnType<typeof requestPreview>) {
    if (sending.current || !draft.pet) return null;
    const { sitterId, careType, dates, pet } = draft;
    const matches = (r: CareRequest) => r.status === "pending" && r.sitterId === sitterId &&
      r.pet.id === pet.id && r.careType === careType && r.dates.start === dates.start && r.dates.end === dates.end;
    sending.current = true;
    try {
      const id = crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
      const request: CareRequest = { ...draft, pet, id: `req-${id}`, createdAt: new Date().toISOString() };
      const saved = save.save(base => {
        const { sitter } = findSitter(base, sitterId);
        const current = base.pets.find(p => p.id === pet.id);
        if (!hasSession(base) || !base.account?.accountComplete || !current ||
            stableStringify(forSharing(current)) !== stableStringify(pet) ||
            !sitter || !isPubliclyListed(base, sitter) || !offeredServices(sitter).includes(careType) ||
            !serviceFits(current.species, careType) || requestGaps(current).length > 0 || petFit(current, sitter, careType).level === "incompatible" ||
            sitter.rates[careType] !== draft.displayedRate?.amount || dates.start < toISODate(today()) ||
            dates.end < dates.start || overlapsDeclaredUnavailable(sitter, dates)) return null;
        if (base.requests.some(matches)) {
          return base.requestDraft?.sitterId === sitterId ? { type: "discardRequestDraft" } : [];
        }
        return { type: "addRequest", request };
      });
      const stored = saved?.requests.find(matches);
      return stored ? { request: stored, duplicate: stored.id !== request.id } : null;
    } finally {
      sending.current = false;
    }
  }

  return { save, submit };
}

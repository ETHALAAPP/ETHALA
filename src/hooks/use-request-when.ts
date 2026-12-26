import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { fieldFeedback } from "@/components/shared/field-feedback";
import { normalizeCriteria, parseCriteria } from "@/data/criteria";
import { serviceFits } from "@/data/animal-catalogue";
import { offeredServices, overlapsDeclaredUnavailable } from "@/data/offer";
import type { CareType, DateRange, SitterProfile } from "@/data/types";
import { dateRangeOrNull, oneOf } from "@/hooks/draft-validators";
import { useDraftField } from "@/hooks/use-form-draft";
import { useSave } from "@/hooks/use-save";
import { useDemo } from "@/state/demo/context";
import { fromISODate, isISODate, toISODate, today } from "@/utils/dates";
import { isolate } from "@/utils/format";

function realDay(day: string) {
  return isISODate(day) && toISODate(fromISODate(day)) === day;
}

function restorePeriod(raw: unknown) {
  // A stay still being edited may have only a start date.
  if (raw && typeof raw === "object" && "start" in raw && "end" in raw &&
      isISODate(raw.start) && raw.end === "") return { start: raw.start, end: "" };
  return dateRangeOrNull(raw);
}

export function useRequestWhen(sitter: SitterProfile, search: string, { fromRate = false, fromDraft = false } = {}) {
  const { t } = useTranslation();
  const { state } = useDemo();
  const criteria = useMemo(() => parseCriteria(new URLSearchParams(search)), [search]);
  const offers = useMemo(() => offeredServices(sitter), [sitter]);
  const todayISO = toISODate(today());

  /* Seeded together, because they constrain each other: a walk is one day,
     and a range carried in from the URL or the brief must be collapsed BEFORE
     it is shown — the single-day field displays only the start, and checking
     a hidden end date against the sitter's declarations would refuse a day
     the owner never chose. */
  const [initial] = useState(() => {
    // A bookmark can have just a start date. Never fill its gaps from another search.
    if (fromDraft) {
      const params = new URLSearchParams(search);
      const dates = restorePeriod({ start: params.get("from"), end: params.get("to") ?? "" });
      const care = criteria.care && offers.includes(criteria.care) ? criteria.care : null;
      return { care, dates };
    }
    const care: CareType | null =
      criteria.care && offers.includes(criteria.care)
        ? criteria.care
        : state.need.careType && offers.includes(state.need.careType)
          ? state.need.careType
          : /* One service on offer is not a choice to make. */
            offers.length === 1
            ? offers[0]
            : null;
    const fresh = (d: DateRange | null) => (d && d.start >= todayISO ? d : null);
    const raw = fresh(criteria.dates) ?? fresh(state.need.dates);
    return { care, dates: normalizeCriteria({ ...criteria, care, dates: raw }).dates };
  });
  /* Unsaved answers survive a reload or closing the app (A-01). Keyed by the
     request URL as well as the sitter: the URL is the source of truth for a
     request in preparation, so a draft only ever resumes the same request —
     it never overrides different dates arriving from a new search. */
  const draftScope = `request-when-${sitter.id}-${search}`;
  /* Nothing is committed here — the answers go into the URL — but a resumed
     draft is still announced, and can still be thrown away. */
  const draftState = useSave({ scope: draftScope });
  const [careType, setCareType] = useDraftField<CareType | null>(draftScope, "careType", () => initial.care, {
    validate: fromDraft || (fromRate && criteria.care) ? () => initial.care : oneOf(offers),
  });
  const [dates, setDates] = useDraftField<DateRange | null>(draftScope, "dates", () => initial.dates, {
    validate: fromDraft || (fromRate && criteria.care === "walk") ? () => initial.dates : restorePeriod,
  });
  const careRef = useRef<HTMLDivElement>(null);
  const datesRef = useRef<HTMLButtonElement>(null);
  const endRef = useRef<HTMLButtonElement>(null);

  const sitterName = isolate(sitter.publicName);
  const upcoming = sitter.declaredUnavailable.filter((u) => u.end >= todayISO);

  // Check only what will be submitted. Walks have one visible day.
  const period = normalizeCriteria({ ...criteria, care: careType, dates }).dates;
  const care = fieldFeedback(!!careType && offers.includes(careType));
  const start = period?.start ?? "";
  const end = period?.end ?? "";
  const unavailable = t("request.when.unavailable", { sitter: sitterName });
  let startError: string | undefined;
  let endError: string | undefined;
  if (start && !realDay(start)) startError = t("need.care.datesRequired");
  else if (start && start < todayISO) startError = t("need.care.datesPast");
  else if (start && overlapsDeclaredUnavailable(sitter, { start, end: start })) startError = unavailable;
  if (end && !realDay(end)) endError = t("need.care.datesRequired");
  else if (end && end < start) endError = t("need.care.endBeforeStart");
  else if (!startError && period && end && overlapsDeclaredUnavailable(sitter, period)) endError = unavailable;

  const feedback = {
    start: fieldFeedback(!!start, startError),
    end: fieldFeedback(!!end, endError),
  };
  const ready = care.state === "valid" && feedback.start.state === "valid" && feedback.end.state === "valid";

  function choose(value: CareType) {
    if (!offers.includes(value)) return;
    setCareType(value);
    // Normalize only the displayed period. Switching back to a stay
    // should restore the end date entered before trying a walk.
  }

  function focusInvalid() {
    if (care.state !== "valid") return careRef.current?.focus();
    if (feedback.start.state !== "valid") return datesRef.current?.focus();
    endRef.current?.focus();
  }

  const params = new URLSearchParams(search);
  if (careType) {
    params.set("care", careType);
    if (criteria.species && !serviceFits(criteria.species, careType)) {
      params.delete("species");
      params.delete("kind");
    }
  } else params.delete("care");
  if (period && ready) {
    params.set("from", period.start);
    params.set("to", period.end);
  } else {
    params.delete("from");
    params.delete("to");
  }
  const confirmedSearch = params.toString();
  if (!ready && period?.start) {
    params.set("from", period.start);
    if (period.end) params.set("to", period.end);
  }
  return {
    sitter, sitterName, careType, period, offers, upcoming, choose, setDates,
    feedback, ready, focusInvalid, careRef, datesRef, endRef, draftState,
    draftScope, search: confirmedSearch, draftSearch: params.toString(), criteria, dates,
  };
}

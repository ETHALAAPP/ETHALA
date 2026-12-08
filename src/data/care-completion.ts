/* ---------------------------------------------------------------------------
   « GARDE EFFECTUÉE » AND THE REVIEW THAT MAY FOLLOW (ETHALA 1.0 §5.3).

   Nothing in ETHALA can observe a stay. What can exist is a PERSON saying it
   took place: the owner, once the last day of the care has come, confirms
   that the sitter looked after their animal. This module records exactly
   that statement — made by the owner, at a date — and nothing more. It is a
   declaration and is shown as one, never as something ETHALA checked.

   The minimal extension of the existing model: no new status. An arrangement
   stays `accepted` (two people agreed); `completion` is the owner's later
   statement on top of it, carried by the direct request or by the published
   request whose proposal was accepted. It can be made once, only on an
   accepted arrangement whose last day has come, and it closes cancellation
   (a care that happened cannot be called off).

   A review may follow — once, only on a confirmed care, only by the owner
   (`eligibility.ts`). Since ETHALA 1.2 it appears on the sitter's public
   profile on this device, marked as a local demo review, and counts in the
   rating there; it is sent to nobody.
   ------------------------------------------------------------------------ */

import { RATINGS, type Rating } from "./reviews";
import type { DateRange } from "./types";

export const REVIEW_BODY_MAX = 1000;

export type LocalReview = {
  rating: Rating;
  /** The owner's own words; may be empty — a rating alone is an opinion too. */
  body: string;
  createdAt: string;
  /** The author's public name — first name and initial — taken from the
      account when the review is written (ETHALA 1.2). */
  authorName: string;
};

export type CareCompletion = {
  /** When the owner confirmed that the care took place. */
  confirmedAt: string;
  review: LocalReview | null;
};

/** The fields every arrangement shares, direct or published. */
type Arrangement = { status: string; dates: DateRange; completion?: CareCompletion };

/** The care's last day has come (the owner may confirm on that day). */
export function careEnded(dates: DateRange, todayISO: string): boolean {
  return dates.end <= todayISO;
}

export function canConfirmCompletion(item: Arrangement, todayISO: string): boolean {
  return item.status === "accepted" && !item.completion && careEnded(item.dates, todayISO);
}

export function canReview(item: Arrangement): boolean {
  return item.status === "accepted" && Boolean(item.completion) && !item.completion?.review;
}

/** An arrangement can be called off while it is accepted, nobody has said
    the care took place, and the care has not begun — the sitter's own rule
    (`isPast`). Once it has started there is nothing left to call off, and
    once it is over the owner confirms it or says nothing. */
export function canCancelArrangement(item: Arrangement, todayISO: string): boolean {
  return item.status === "accepted" && !item.completion && item.dates.start >= todayISO;
}

export function isRating(value: unknown): value is Rating {
  return (RATINGS as readonly unknown[]).includes(value);
}

/** A review as typed, trimmed and bounded — or null when it is not one. */
export function makeReview(rating: unknown, body: string, at: string, authorName = ""): LocalReview | null {
  if (!isRating(rating)) return null;
  return { rating, body: body.trim().slice(0, REVIEW_BODY_MAX), createdAt: at, authorName: authorName.trim().slice(0, 40) };
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
/* An instant as `toISOString` writes it (an offset is accepted too) — not
   whatever `Date.parse` happens to forgive, such as « 1 » or « March 3 ». */
const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/;
const isTime = (v: unknown): v is string => typeof v === "string" && ISO_INSTANT.test(v) && Number.isFinite(Date.parse(v));

/** The calendar day before an ISO date. `confirmedAt` is a UTC instant and
    the last day is a local date: one day of slack covers every time zone. */
function dayBefore(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/** Storage is untrusted: a completion reads back only whole, on an accepted
    arrangement, and dated no earlier than the care's last day — a hand-edited
    `completion` on a pending request, or one « confirmed » before the care
    ended, is dropped, or it would show « Garde effectuée » for a care nobody
    agreed to or that had not happened yet. */
export function restoreCompletion(value: unknown, status: string, dates: DateRange): CareCompletion | undefined {
  if (status !== "accepted" || !isRecord(value) || !isTime(value.confirmedAt)) return undefined;
  if (value.confirmedAt.slice(0, 10) < dayBefore(dates.end)) return undefined;
  const raw = isRecord(value.review) ? value.review : null;
  const review =
    raw && isTime(raw.createdAt)
      ? makeReview(raw.rating, typeof raw.body === "string" ? raw.body : "", raw.createdAt, typeof raw.authorName === "string" ? raw.authorName : "")
      : null;
  return { confirmedAt: value.confirmedAt, review };
}

/* ------------------------------------------------------------- tracking */

/** The four steps of a care, in order (§5.3). */
export type TrackStepKey = "sent" | "accepted" | "organising" | "done";
export type TrackStepState = "done" | "current" | "upcoming";
export type TrackStep = { key: TrackStepKey; state: TrackStepState; at: string | null };
/** How a request ended without the care taking place. « expired » is
    derived from the dates, never stored. */
export type TrackEnding = { key: "declined" | "withdrawn" | "cancelled" | "expired"; at: string | null; by?: "owner" | "sitter" };

export type TrackInput = {
  /** A direct request's status, or a published request's. */
  status: "pending" | "open" | "accepted" | "declined" | "withdrawn" | "cancelled";
  dates: DateRange;
  createdAt: string;
  /** When the acceptance was recorded, when it still is. */
  acceptedAt: string | null;
  /** When the ending was recorded (refusal, withdrawal, cancellation). */
  endedAt: string | null;
  cancelledBy?: "owner" | "sitter";
  completion?: CareCompletion;
};

/**
 * The timeline of ONE request, from what is stored — never from a guess.
 *
 * Steps reached are `done`, the one in progress is `current`, the rest are
 * `upcoming`. A request that ended without the care shows the steps it
 * reached and then its ending; the steps it will never reach are not drawn.
 * « Garde effectuée » is `done` only with the owner's confirmation.
 */
export function trackingOf(input: TrackInput, todayISO: string): { steps: TrackStep[]; ending: TrackEnding | null } {
  const sent: TrackStep = { key: "sent", state: "done", at: input.createdAt };
  const waiting = input.status === "pending" || input.status === "open";

  if (waiting) {
    /* Nobody answered before the care started: it can no longer happen. */
    if (input.dates.start < todayISO) return { steps: [sent], ending: { key: "expired", at: null } };
    return {
      steps: [
        sent,
        { key: "accepted", state: "current", at: null },
        { key: "organising", state: "upcoming", at: null },
        { key: "done", state: "upcoming", at: null },
      ],
      ending: null,
    };
  }
  if (input.status === "declined" || input.status === "withdrawn") {
    return { steps: [sent], ending: { key: input.status, at: input.endedAt } };
  }
  /* Only an accepted arrangement can be cancelled, so it was accepted. */
  const accepted: TrackStep = { key: "accepted", state: "done", at: input.acceptedAt };
  if (input.status === "cancelled") {
    return { steps: [sent, accepted], ending: { key: "cancelled", at: input.endedAt, by: input.cancelledBy } };
  }
  const confirmed = input.completion?.confirmedAt ?? null;
  return {
    steps: [
      sent,
      accepted,
      { key: "organising", state: confirmed ? "done" : "current", at: null },
      { key: "done", state: confirmed ? "done" : "upcoming", at: confirmed },
    ],
    ending: null,
  };
}

/* ---------------------------------------------------------------------------
   RATE LIMITS (ETHALA 1.2 — the latest approved rule).

   One price per UNIT, inclusive bounds:

     walk                     200 – 1 000 DZD per walk
     boarding                 500 – 3 000 DZD per night
     atOwner (home visit)     500 – 3 000 DZD per visit

   A sitter chooses freely inside the bounds; an owner chooses freely among
   sitters. The bounds apply to the unit, never to a whole stay, and there is
   no package, extra-charge engine or out-of-range quote.

   ONE RULE, EVERYWHERE. The same functions decide at input, at save, at
   edit, at submission and at listing — including for a value read back from
   storage that was saved under an older rule. Such a value is KEPT as the
   sitter typed it and reported as out of range, so the sitter is asked to
   correct it; it is never clamped silently (that would publish a price the
   sitter did not choose). Rates recorded on a request or a proposal when it
   was sent are history and are never re-checked or rewritten.
   ------------------------------------------------------------------------ */

import { CARE_TYPES, type CareType, type SitterProfile } from "./types";

export type RateLimit = { min: number; max: number };

export const RATE_LIMITS: Readonly<Record<CareType, RateLimit>> = Object.freeze({
  walk: { min: 200, max: 1000 },
  boarding: { min: 500, max: 3000 },
  atOwner: { min: 500, max: 3000 },
});

export type RateIssue = "missing" | "notWhole" | "belowMin" | "aboveMax";

/** What is wrong with one stored or typed rate, or null when it is valid. */
export function rateIssue(careType: CareType, value: unknown): RateIssue | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return "missing";
  if (!Number.isInteger(value)) return "notWhole";
  const { min, max } = RATE_LIMITS[careType];
  if (value < min) return "belowMin";
  if (value > max) return "aboveMax";
  return null;
}

/** A rate typed into a field: digits only (spaces tolerated), then the same rule. */
export function parseRate(careType: CareType, text: string): { ok: true; value: number } | { ok: false; issue: RateIssue } {
  const trimmed = text.replace(/[\s\u00a0\u202f]/g, "");
  if (!trimmed) return { ok: false, issue: "missing" };
  if (!/^\d+([.,]\d+)?$/.test(trimmed)) return { ok: false, issue: "notWhole" };
  const value = Number(trimmed.replace(",", "."));
  const issue = rateIssue(careType, value);
  return issue ? { ok: false, issue } : { ok: true, value };
}

/** The offered services whose CURRENT rate does not satisfy the rule. */
export function invalidRates(profile: Pick<SitterProfile, "services" | "rates">): CareType[] {
  return CARE_TYPES.filter((c) => profile.services.includes(c) && rateIssue(c, profile.rates[c]) !== null);
}

export function ratesValid(profile: Pick<SitterProfile, "services" | "rates">): boolean {
  return profile.services.length > 0 && invalidRates(profile).length === 0;
}

/* ------------------------------------------------- reference durations */

/** Services that are counted per walk or per visit carry a reference
    duration the sitter states in minutes — a description, never a package:
    a 20-minute walk and a 75-minute walk are both valid. */
export const DURATION_SERVICES = ["walk", "atOwner"] as const satisfies readonly CareType[];
export type DurationService = (typeof DURATION_SERVICES)[number];
export const DURATION_LIMITS = { min: 10, max: 240 } as const;

export function needsDuration(careType: CareType): careType is DurationService {
  return (DURATION_SERVICES as readonly CareType[]).includes(careType);
}

export function durationValid(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= DURATION_LIMITS.min &&
    value <= DURATION_LIMITS.max
  );
}

/** Offered walk/visit services with no valid reference duration. */
export function missingDurations(profile: Pick<SitterProfile, "services" | "serviceDurations">): DurationService[] {
  return DURATION_SERVICES.filter((c) => profile.services.includes(c) && !durationValid(profile.serviceDurations?.[c]));
}

/** For a sitter, “my home” would mean boarding. */
export function serviceLabel(service: CareType, side: "owner" | "sitter" = "sitter") {
  return side === "sitter" && service === "atOwner" ? "care.visitOwner" : `care.${service}`;
}

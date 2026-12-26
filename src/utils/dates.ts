import type { AppLocale } from "@/i18n";
import type { DateRange } from "@/data/types";

/** ISO `YYYY-MM-DD` in LOCAL time. `toISOString()` would shift the date across
    the UTC boundary, which in Algeria (UTC+1) turns "today" into "yesterday"
    for anything before 01:00. */
export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** The first column of every calendar in the app (0 Sunday … 6 Saturday):
    Algeria's week starts on Saturday (CLDR, region DZ), whatever the
    language, so two calendars never disagree. */
export const WEEK_START = 6;

export function today(): Date {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return now;
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

/** Parse `YYYY-MM-DD` as a local date. `new Date("2026-08-20")` parses as UTC
    midnight, which renders as the 19th in a negative-offset zone. */
export function fromISODate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function isISODate(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}


const DATE_FORMATS: Record<AppLocale, Intl.DateTimeFormat> = {
  en: new Intl.DateTimeFormat("en-DZ", { day: "numeric", month: "long" }),
  fr: new Intl.DateTimeFormat("fr-DZ", { day: "numeric", month: "long" }),
  ar: new Intl.DateTimeFormat("ar-DZ", { day: "numeric", month: "long" }),
};

export function formatDate(iso: string, locale: AppLocale): string {
  return (DATE_FORMATS[locale] ?? DATE_FORMATS.en).format(fromISODate(iso));
}

/** The locale of the calendars: Western digits in Arabic, as everywhere. */
export const intlDates = (locale: AppLocale) => (locale === "ar" ? "ar-DZ-u-nu-latn" : locale === "fr" ? "fr-DZ" : "en-GB");

const HALF_YEAR = 182 * 86_400_000;

/** "sam. " and "26 déc." — a chosen day in a field, the weekday apart because
    a narrow field does without it. 2 January needs no year while it can only be
    the coming one; in another year and half a year away or more, "26 juin 2027"
    (`far`): the year takes the weekday's place. */
export function fieldDay(iso: string, locale: AppLocale, now: Date = new Date()): { weekday: string; day: string; far: boolean } {
  const date = fromISODate(iso);
  const far = date.getFullYear() !== now.getFullYear() && Math.abs(date.getTime() - now.getTime()) >= HALF_YEAR;
  const write = (weekday?: "short") => new Intl.DateTimeFormat(intlDates(locale), { weekday, day: "numeric", month: "short", year: far ? "numeric" : undefined }).format(date);
  const day = write();
  const whole = far || locale === "ar" ? day : write("short");
  return { weekday: whole.endsWith(day) ? whole.slice(0, -day.length) : "", day, far };
}

const FULL_DATE_FORMATS: Record<AppLocale, Intl.DateTimeFormat> = {
  en: new Intl.DateTimeFormat("en-DZ", { day: "numeric", month: "long", year: "numeric" }),
  fr: new Intl.DateTimeFormat("fr-DZ", { day: "numeric", month: "long", year: "numeric" }),
  ar: new Intl.DateTimeFormat("ar-DZ", { day: "numeric", month: "long", year: "numeric" }),
};

/** "31 mai 2034" — where the year is the point: a birth date, an expiry. */
export function formatFullDate(iso: string, locale: AppLocale): string {
  return (FULL_DATE_FORMATS[locale] ?? FULL_DATE_FORMATS.en).format(fromISODate(iso));
}

/** "12 – 16 août". Collapses to a single date when the range is one day, which
    is how a walk is stored (`start === end`). */
export function formatDateRange(range: DateRange, locale: AppLocale): string {
  if (range.start === range.end) return formatDate(range.start, locale);
  /* Within a month its name is said once, and its two days never part. */
  if (range.start.slice(0, 7) === range.end.slice(0, 7)) {
    return (DATE_FORMATS[locale] ?? DATE_FORMATS.en)
      .formatRange(fromISODate(range.start), fromISODate(range.end))
      .replace(/(\d)(\s?)–(\s?)(\d)/, (_, from, before, after, to) =>
        `${from}${before ? "\u00a0" : "\u2060"}–${after ? "\u00a0" : "\u2060"}${to}`);
  }
  return `${formatDate(range.start, locale)} – ${formatDate(range.end, locale)}`;
}

/**
 * "il y a 5 min", "hier", "12 nov." — when something was written ON THIS
 * DEVICE. Under an hour in minutes, today in hours, then days, then the date.
 * Locale-aware through Intl.RelativeTimeFormat; never "seen", never "sent".
 */
export function formatRelativeTime(iso: string, locale: AppLocale, now: Date = new Date()): string {
  const then = new Date(iso);
  const seconds = Math.round((then.getTime() - now.getTime()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(`${locale}-DZ`, { numeric: "auto", style: "short" });
  const abs = Math.abs(seconds);
  if (abs < 60) return rtf.format(0, "minute");
  if (abs < 3600) return rtf.format(Math.round(seconds / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(seconds / 3600), "hour");
  if (abs < 7 * 86400) return rtf.format(Math.round(seconds / 86400), "day");
  return formatDate(toISODate(then), locale);
}

export type QuickRange = { key: "today" | "tomorrow" | "weekend" | "week"; range: DateRange };

/**
 * The periods asked for most, from today: one tap each above a calendar.
 *
 * The weekend is Friday and Saturday, as in Algeria — what is left of it when
 * it has begun, and nothing on a Saturday, where it would only repeat today.
 * Seven days count from the first day already chosen (`from`), if there is
 * one. A care of a single day offers today and tomorrow.
 */
export function quickRanges(todayISO: string, { singleDay = false, from = null }: { singleDay?: boolean; from?: string | null } = {}): QuickRange[] {
  const plus = (iso: string, days: number) => toISODate(addDays(fromISODate(iso), days));
  const day = (key: QuickRange["key"], iso: string): QuickRange => ({ key, range: { start: iso, end: iso } });
  if (singleDay) return [day("today", todayISO), day("tomorrow", plus(todayISO, 1))];
  const weekday = fromISODate(todayISO).getDay();
  const friday = plus(todayISO, (5 - weekday + 7) % 7);
  const start = from && from >= todayISO ? from : todayISO;
  return [
    day("today", todayISO),
    ...(weekday === 6 ? [] : [{ key: "weekend" as const, range: { start: friday, end: plus(friday, 1) } }]),
    { key: "week", range: { start, end: plus(start, 6) } },
  ];
}

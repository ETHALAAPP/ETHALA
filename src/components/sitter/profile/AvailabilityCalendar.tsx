import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { FluidText } from "@/components/shared/FluidText";
import type { DateRange } from "@/data/types";
import { useAppLocale } from "@/hooks/use-locale";
import { cn } from "@/lib/utils";
import { toISODate, WEEK_START } from "@/utils/dates";

/** Months a visitor can page through, from the current one. */
const MONTHS_AHEAD = 11;

type DayState = "past" | "unavailable" | "confirm";

function within(iso: string, range: DateRange): boolean {
  return iso >= range.start && iso <= range.end;
}

/**
 * The sitter's month, read honestly (ETHALA 1.0 §5.2).
 *
 * Two states only, because only two exist: a day the sitter DECLARED
 * unavailable, and every other day, which is « à confirmer ». Nothing here
 * is a booking calendar — no day is ever shown as available, and the line
 * under the grid says so for the day tapped. The owner's own dates, when the
 * search carries some, are outlined so they can be read against it.
 *
 * Keyboard: one tab stop (the selected day); the arrows move by day and by
 * week, mirrored right to left.
 */
export default function AvailabilityCalendar({
  unavailable,
  asked,
  className,
}: {
  unavailable: DateRange[];
  asked?: DateRange | null;
  className?: string;
}) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const todayIso = toISODate(new Date());
  const first = new Date();
  first.setDate(1);
  first.setHours(12, 0, 0, 0);
  /* Opens on the owner's month when they searched for dates. */
  const initial = asked ? Math.max(0, Math.min(MONTHS_AHEAD, monthsBetween(first, new Date(`${asked.start}T12:00:00`)))) : 0;
  const [offset, setOffset] = useState(initial);
  const [way, setWay] = useState<-1 | 1>(1);
  const [selected, setSelected] = useState<string | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const rtl = typeof document !== "undefined" && document.dir === "rtl";

  const month = useMemo(() => {
    const d = new Date(first);
    d.setMonth(d.getMonth() + offset);
    return d;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offset, first.getMonth(), first.getFullYear()]);

  const intlLocale = lng === "ar" ? "ar-DZ-u-nu-latn" : lng === "fr" ? "fr-DZ" : "en-GB";
  const monthLabel = new Intl.DateTimeFormat(intlLocale, { month: "long", year: "numeric" }).format(month);
  const dayLong = new Intl.DateTimeFormat(intlLocale, { weekday: "long", day: "numeric", month: "long" });
  const weekdays = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(intlLocale, { weekday: "narrow" });
    const longFmt = new Intl.DateTimeFormat(intlLocale, { weekday: "long" });
    /* 2023-01-07 was a Saturday. */
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(2023, 0, 7 + i, 12);
      return { short: fmt.format(d), long: longFmt.format(d) };
    });
  }, [intlLocale]);

  const days = useMemo(() => {
    const year = month.getFullYear();
    const m = month.getMonth();
    const count = new Date(year, m + 1, 0).getDate();
    const lead = (new Date(year, m, 1, 12).getDay() - WEEK_START + 7) % 7;
    const cells: ({ iso: string; day: number; state: DayState; asked: boolean; date: Date } | null)[] = Array.from({ length: lead }, () => null);
    for (let day = 1; day <= count; day += 1) {
      const date = new Date(year, m, day, 12);
      const iso = toISODate(date);
      const state: DayState = iso < todayIso ? "past" : unavailable.some((r) => within(iso, r)) ? "unavailable" : "confirm";
      cells.push({ iso, day, state, asked: Boolean(asked && within(iso, asked)), date });
    }
    return cells;
  }, [month, unavailable, asked, todayIso]);

  const real = days.filter((d): d is NonNullable<typeof d> => d !== null);
  const focusIso = selected && real.some((d) => d.iso === selected) ? selected : (real.find((d) => d.state !== "past") ?? real[0]).iso;
  const chosen = selected ? real.find((d) => d.iso === selected) : null;

  const move = (event: KeyboardEvent<HTMLButtonElement>, iso: string) => {
    const step: Record<string, number> = {
      ArrowRight: rtl ? -1 : 1,
      ArrowLeft: rtl ? 1 : -1,
      ArrowDown: 7,
      ArrowUp: -7,
    };
    const delta = step[event.key];
    if (delta === undefined) return;
    event.preventDefault();
    const index = real.findIndex((d) => d.iso === iso);
    const target = real[index + delta];
    /* Past days are disabled — they cannot take focus — and all lie before
       today, so the arrows stop at the first day that can be chosen. */
    if (!target || target.state === "past") return;
    setSelected(target.iso);
    requestAnimationFrame(() => grid.current?.querySelector<HTMLButtonElement>(`[data-iso="${target.iso}"]`)?.focus());
  };

  const navButton =
    "flex size-11 items-center justify-center rounded-full text-foreground transition-[background-color,transform] duration-150 ease-out hover:bg-secondary active:scale-[0.95] disabled:pointer-events-none disabled:opacity-35 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring";

  return (
    <div className={cn("max-w-[26rem]", className)}>
      <div className="flex items-center justify-between gap-2">
        <button type="button" className={navButton} onClick={() => { setWay(-1); setOffset((o) => Math.max(0, o - 1)); }} disabled={offset === 0} aria-label={t("profile.calendar.prev")}>
          <ChevronLeft className="size-5 rtl:rotate-180" aria-hidden="true" />
        </button>
        <p className="text-ui font-semibold capitalize text-foreground" aria-live="polite">
          <FluidText text={monthLabel} towards={way} />
        </p>
        <button type="button" className={navButton} onClick={() => { setWay(1); setOffset((o) => Math.min(MONTHS_AHEAD, o + 1)); }} disabled={offset === MONTHS_AHEAD} aria-label={t("profile.calendar.next")}>
          <ChevronRight className="size-5 rtl:rotate-180" aria-hidden="true" />
        </button>
      </div>

      <div ref={grid} className="mt-2 grid grid-cols-7 gap-y-1 text-center" role="group" aria-label={monthLabel}>
        {weekdays.map((w) => (
          <abbr key={w.long} title={w.long} className="pb-1 text-caption font-medium text-muted-foreground no-underline">
            {w.short}
          </abbr>
        ))}
        {days.map((cell, i) =>
          cell === null ? (
            <span key={`lead-${i}`} aria-hidden="true" />
          ) : (
            <button
              key={cell.iso}
              type="button"
              data-iso={cell.iso}
              tabIndex={cell.iso === focusIso ? 0 : -1}
              aria-pressed={selected === cell.iso}
              aria-label={t(
                cell.state === "unavailable"
                  ? "profile.calendar.dayLabelUnavailable"
                  : cell.asked
                    ? "profile.calendar.dayLabelAsked"
                    : "profile.calendar.dayLabelConfirm",
                { date: dayLong.format(cell.date) },
              )}
              disabled={cell.state === "past"}
              onClick={() => setSelected(cell.iso)}
              onKeyDown={(e) => move(e, cell.iso)}
              /* A 44px-tall hit area around the 40px day (§17). */
              className="group flex h-11 w-full items-center justify-center focus-visible:outline-none disabled:cursor-default"
            >
              <span
                className={cn(
                  "relative flex size-10 items-center justify-center rounded-full text-sm tabular-nums transition-[background-color,box-shadow,transform] duration-150 ease-out group-active:scale-[0.94]",
                  "group-focus-visible:ring-[3px] group-focus-visible:ring-ring group-focus-visible:ring-offset-1",
                  cell.state === "past" && "text-disabled-foreground",
                  cell.state === "confirm" && "text-foreground group-hover:bg-secondary",
                  /* Hatched, struck through and named: never colour alone. */
                  cell.state === "unavailable" && "calendar-unavailable text-foreground line-through decoration-warning decoration-[1.5px]",
                  cell.asked && "ring-2 ring-inset ring-primary",
                  selected === cell.iso && "bg-primary text-primary-foreground no-underline group-hover:bg-primary",
                  cell.iso === todayIso && selected !== cell.iso && "font-semibold",
                )}
              >
                {cell.day}
              </span>
            </button>
          ),
        )}
      </div>

      <ul role="list" className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-caption text-muted-foreground">
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="calendar-unavailable size-4 rounded-full" />
          {t("profile.calendar.legendUnavailable")}
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="size-4 rounded-full border border-border bg-card" />
          {t("profile.calendar.legendConfirm")}
        </li>
        {asked && (
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="size-4 rounded-full ring-2 ring-inset ring-primary" />
            {t("profile.calendar.legendAsked")}
          </li>
        )}
      </ul>

      <p className="mt-3 min-h-[2.75rem] text-sm text-foreground" aria-live="polite">
        {chosen
          ? t(
              chosen.state === "unavailable"
                ? "profile.calendar.dayUnavailable"
                : chosen.state === "past"
                  ? "profile.calendar.dayPast"
                  : "profile.calendar.dayConfirm",
              { date: dayLong.format(chosen.date) },
            )
          : <span className="text-muted-foreground">{t("profile.calendar.hint")}</span>}
      </p>
    </div>
  );
}

function monthsBetween(from: Date, to: Date): number {
  return (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth());
}

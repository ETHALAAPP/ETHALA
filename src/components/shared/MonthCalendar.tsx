import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { FluidText } from "@/components/shared/FluidText";
import type { DateRange } from "@/data/types";
import { useAppLocale } from "@/hooks/use-locale";
import { cn } from "@/lib/utils";
import { addDays, fromISODate, intlDates, toISODate, WEEK_START } from "@/utils/dates";

export type DayState = "past" | "unavailable" | "open";

const within = (iso: string, range: DateRange) => iso >= range.start && iso <= range.end;
const monthsBetween = (from: Date, to: Date) => (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth());

/**
 * One month, the same wherever a day is read or chosen: the sitter's profile
 * and every « first day, last day » of a form.
 *
 * Two states only for a day to come, because only two exist: DECLARED
 * unavailable, and everything else. Nothing here is a booking calendar, and no
 * day is ever shown as available.
 *
 * Keyboard: one tab stop; the arrows move by day and by week, mirrored right
 * to left, and carry on into the next month.
 */
export default function MonthCalendar({
  unavailable = [],
  outlined,
  range,
  selected,
  opensOn,
  monthsAhead = 11,
  dayLabel,
  onPick,
}: {
  unavailable?: DateRange[];
  /** Days to read the month against (the dates of a search). */
  outlined?: DateRange | null;
  /** The period being chosen: its two ends filled, the days between tinted. */
  range?: { start: string; end: string } | null;
  /** The one day in question. */
  selected?: string | null;
  /** The day whose month is shown first. */
  opensOn?: string | null;
  monthsAhead?: number;
  dayLabel: (date: string, state: DayState, iso: string) => string;
  onPick: (iso: string, state: DayState) => void;
}) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const todayIso = toISODate(new Date());
  const first = useMemo(() => {
    const d = fromISODate(todayIso);
    d.setDate(1);
    return d;
  }, [todayIso]);
  const offsetOf = (iso: string) => Math.max(0, Math.min(monthsAhead, monthsBetween(first, fromISODate(iso))));
  const [offset, setOffset] = useState(() => (opensOn ? offsetOf(opensOn) : 0));
  const [way, setWay] = useState<-1 | 1>(1);
  const [cursor, setCursor] = useState<string | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const toFocus = useRef<string | null>(null);

  const month = useMemo(() => new Date(first.getFullYear(), first.getMonth() + offset, 1, 12), [first, offset]);
  const locale = intlDates(lng);
  const monthLabel = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(month);
  const dayLong = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" });
  const weekdays = useMemo(() => {
    const short = new Intl.DateTimeFormat(locale, { weekday: "narrow" });
    const long = new Intl.DateTimeFormat(locale, { weekday: "long" });
    /* 2023-01-07 was a Saturday. */
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(2023, 0, 7 + i, 12);
      return { short: short.format(d), long: long.format(d) };
    });
  }, [locale]);

  const { lead, days } = useMemo(() => {
    const year = month.getFullYear(), m = month.getMonth();
    const count = new Date(year, m + 1, 0).getDate();
    return {
      lead: (month.getDay() - WEEK_START + 7) % 7,
      days: Array.from({ length: count }, (_, i) => {
        const date = new Date(year, m, i + 1, 12);
        const iso = toISODate(date);
        const state: DayState = iso < todayIso ? "past" : unavailable.some((r) => within(iso, r)) ? "unavailable" : "open";
        return { iso, day: i + 1, date, state };
      }),
    };
  }, [month, unavailable, todayIso]);

  const shown = (iso?: string | null) => (iso && days.some((d) => d.iso === iso && d.state !== "past") ? iso : null);
  const focusIso = shown(cursor) ?? shown(selected) ?? shown(range?.start) ?? (days.find((d) => d.state !== "past") ?? days[0]).iso;

  const turn = (by: -1 | 1) => {
    setWay(by);
    setOffset((o) => Math.max(0, Math.min(monthsAhead, o + by)));
  };

  const move = (event: KeyboardEvent<HTMLButtonElement>, iso: string) => {
    const side = document.dir === "rtl" ? -1 : 1;
    const step: Record<string, number> = { ArrowRight: side, ArrowLeft: -side, ArrowDown: 7, ArrowUp: -7 };
    const delta = step[event.key];
    if (delta === undefined) return;
    event.preventDefault();
    const target = addDays(fromISODate(iso), delta);
    const next = toISODate(target);
    /* Past days cannot be chosen, and the pages stop at the last month. */
    if (next < todayIso || monthsBetween(first, target) > monthsAhead) return;
    const by = monthsBetween(month, target);
    if (by) turn(by > 0 ? 1 : -1);
    setCursor(next);
    toFocus.current = next;
  };
  useEffect(() => {
    if (!toFocus.current) return;
    grid.current?.querySelector<HTMLButtonElement>(`[data-iso="${toFocus.current}"]`)?.focus();
    toFocus.current = null;
  }, [cursor, offset]);

  const navButton =
    "flex size-11 items-center justify-center rounded-full text-foreground transition-[background-color,transform] duration-150 ease-out hover:bg-secondary active:scale-[0.95] disabled:pointer-events-none disabled:text-disabled-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring";

  return (
    <div className="max-w-[26rem]">
      <div className="flex items-center justify-between gap-2">
        <button type="button" data-month="previous" className={navButton} onClick={() => turn(-1)} disabled={offset === 0} aria-label={t("profile.calendar.prev")}>
          <ChevronLeft className="size-5 rtl:rotate-180" aria-hidden="true" />
        </button>
        <p className="text-ui font-semibold capitalize text-foreground" aria-live="polite">
          <FluidText text={monthLabel} towards={way} />
        </p>
        <button type="button" data-month="next" className={navButton} onClick={() => turn(1)} disabled={offset === monthsAhead} aria-label={t("profile.calendar.next")}>
          <ChevronRight className="size-5 rtl:rotate-180" aria-hidden="true" />
        </button>
      </div>

      {/* Six weeks are always kept, so turning a page moves nothing below. */}
      <div ref={grid} className="mt-2 grid min-h-[18.75rem] auto-rows-min grid-cols-7 gap-y-1 text-center" role="group" aria-label={monthLabel}>
        {weekdays.map((w) => (
          <abbr key={w.long} title={w.long} className="pb-1 text-caption font-medium text-muted-foreground no-underline">
            {w.short}
          </abbr>
        ))}
        {days.map(({ iso, day, date, state }, i) => {
          const start = range?.start === iso, end = range?.end === iso;
          const inside = Boolean(range?.start && range.end && range.start !== range.end && within(iso, range));
          const filled = selected === iso || start || end;
          return (
            <button
              key={iso}
              type="button"
              data-iso={iso}
              style={i === 0 && lead ? { gridColumnStart: lead + 1 } : undefined}
              tabIndex={iso === focusIso ? 0 : -1}
              aria-pressed={filled || inside}
              aria-current={iso === todayIso ? "date" : undefined}
              aria-label={dayLabel(dayLong.format(date), state, iso)}
              disabled={state === "past"}
              onClick={() => {
                setCursor(iso);
                onPick(iso, state);
              }}
              onKeyDown={(e) => move(e, iso)}
              /* A 44px-tall hit area around the 40px day (§17). */
              className="group relative flex h-11 w-full items-center justify-center focus-visible:outline-none disabled:cursor-default"
            >
              {inside && (
                <span
                  aria-hidden="true"
                  className={cn("absolute inset-y-0.5 bg-primary-soft", start ? "end-0 start-1/2" : end ? "end-1/2 start-0" : "inset-x-0")}
                />
              )}
              <span
                className={cn(
                  "relative flex size-10 items-center justify-center rounded-full text-sm tabular-nums transition-[background-color,box-shadow,transform] duration-150 ease-out group-active:scale-[0.94]",
                  "group-focus-visible:ring-[3px] group-focus-visible:ring-ring group-focus-visible:ring-offset-1",
                  state === "past" && "text-disabled-foreground",
                  state === "open" && "text-foreground group-hover:bg-secondary",
                  /* Hatched, struck through and named: never colour alone. */
                  state === "unavailable" && "calendar-unavailable text-foreground line-through decoration-warning decoration-[1.5px]",
                  outlined && within(iso, outlined) && "ring-2 ring-inset ring-primary",
                  /* Today is golden, the chosen day teal: today chosen (or
                     declared unavailable) keeps its look in a golden ring. */
                  iso === todayIso && "font-semibold",
                  iso === todayIso && (filled || state === "unavailable") && "today-ring",
                  iso === todayIso && !filled && state === "open" && "bg-highlight text-highlight-foreground group-hover:bg-highlight",
                  filled && "bg-primary bg-none text-primary-foreground no-underline group-hover:bg-primary",
                )}
              >
                {day}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

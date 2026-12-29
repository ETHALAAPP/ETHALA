import { serviceLabel } from "@/data/rates";
import { useDemo } from "@/state/demo/context";
import { useId, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";

import { FluidText } from "@/components/shared/FluidText";
import AnimalPicture from "@/components/illustrations/AnimalPicture";
import Disclosure from "@/components/shared/Disclosure";
import { Button } from "@/components/ui/button";
import {
  assignLevels,
  entriesOn,
  monthWeeks,
  nextDeadline,
  refKey,
  weekSegments,
  type CalendarEntry,
  type Deadline,
} from "@/data/requests-hub";
import { useIsWide } from "@/hooks/use-mobile";
import { useAppLocale } from "@/hooks/use-locale";
import { cn } from "@/lib/utils";
import { formatDateRange, formatFullDate, toISODate, today, WEEK_START } from "@/utils/dates";
import { isolate } from "@/utils/format";
import RequestCardLink from "./RequestCardLink";
import "./requests-hub.css";

/* ---------------------------------------------------------------------------
   SMART CALENDAR (Demandes redesign). The periods of the person's requests
   and cares, read from the stored records: requested dates still waiting
   (a golden bar) and accepted cares (a teal bar), each a
   continuous track across days and weeks, simultaneous periods stacked on
   levels. Choosing a day lists what covers it; it never filters or reorders
   the list beside it. An overlap is drawn, never judged a conflict.
   ------------------------------------------------------------------------ */

const VISIBLE_LEVELS = 3;

export default function RequestsCalendar({ entries, hrefFor }: {
  entries: CalendarEntry[];
  /** Where a period opens: the request in the workspace (desktop) or its own
      screen (phone). */
  hrefFor: (entry: CalendarEntry) => string;
}) {
  const wide = useIsWide();
  const deadline = nextDeadline(entries, toISODate(today()));
  if (wide) {
    return (
      <section aria-labelledby="hub-cal-title" className="hub-cal surface">
        <h2 id="hub-cal-title" className="sr-only">
          <CalendarTitle />
        </h2>
        <NextDeadline deadline={deadline} hrefFor={hrefFor} />
        <div className="mt-4 border-t border-border/70 pt-4">
          <MonthView entries={entries} hrefFor={hrefFor} />
        </div>
      </section>
    );
  }
  return <FoldingCalendar entries={entries} deadline={deadline} hrefFor={hrefFor} />;
}

function CalendarTitle() {
  const { t } = useTranslation();
  return <>{t("requestsHub.calendar.title")}</>;
}

/** Phone: the summary of what comes next; the month unfolds in place. */
function FoldingCalendar({ entries, deadline, hrefFor }: { entries: CalendarEntry[]; deadline: Deadline | null; hrefFor: (entry: CalendarEntry) => string }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const panel = useId();
  return (
    <section aria-label={t("requestsHub.calendar.title")} className="hub-cal surface mb-6">
      <button type="button" aria-expanded={open} aria-controls={panel} onClick={() => setOpen(!open)} className="hub-cal-toggle">
        <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
          <CalendarDays className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          {/* Two lines on a phone: what, and how long until then. */}
          <span className="sr-only">{t("requestsHub.calendar.next.title")} </span>
          <span className="block break-words text-ui font-semibold text-foreground">
            <DeadlineLine deadline={deadline} />
          </span>
          {deadline && <Countdown deadline={deadline} className="text-sm text-muted-foreground" />}
        </span>
        <ChevronDown aria-hidden="true" className={cn("size-5 shrink-0 text-muted-foreground transition-transform duration-300 ease-move motion-reduce:transition-none", open && "rotate-180")} />
        <span className="sr-only">{t(open ? "requestsHub.calendar.hide" : "requestsHub.calendar.show")}</span>
      </button>
      <Disclosure id={panel} open={open}>
        <div className="mt-3 border-t border-border/70 pt-4">
          <MonthView entries={entries} hrefFor={hrefFor} />
        </div>
      </Disclosure>
    </section>
  );
}

function useCountdown() {
  const { t } = useTranslation();
  return (deadline: Deadline) => {
    if (deadline.type === "ongoing") {
      return deadline.daysLeft === 0 ? t("requestsHub.calendar.next.endsToday") : t("requestsHub.calendar.next.daysLeft", { count: deadline.daysLeft });
    }
    if (deadline.daysUntil === 0) return t("requestsHub.calendar.next.startsToday");
    if (deadline.daysUntil === 1) return t("requestsHub.calendar.next.startsTomorrow");
    return t("requestsHub.calendar.next.startsIn", { count: deadline.daysUntil });
  };
}

/** How long until the next date: plain words (the owner's choice — the gold
    stays in the month itself). */
function Countdown({ deadline, className }: { deadline: Deadline; className?: string }) {
  const countdown = useCountdown();
  return (
    <span className={cn("block first-letter:uppercase", className)}>
      {countdown(deadline)}
    </span>
  );
}

function DeadlineLine({ deadline }: { deadline: Deadline | null }) {
  const { t } = useTranslation();
  if (!deadline) return <>{t("requestsHub.calendar.next.none")}</>;
  const name = isolate(deadline.entry.petName);
  const what =
    deadline.type === "ongoing"
      ? t("requestsHub.calendar.next.ongoing", { name })
      : deadline.entry.tone === "validated"
        ? t("requestsHub.calendar.next.care", { name })
        : t("requestsHub.calendar.next.request", { name });
  return <>{what}</>;
}

function NextDeadline({ deadline, hrefFor }: { deadline: Deadline | null; hrefFor: (entry: CalendarEntry) => string }) {
  const workspace = useDemo().state.activeWorkspace;
  const { t } = useTranslation();
  const lng = useAppLocale();
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
        <h3 className="text-caption font-semibold text-muted-foreground">{t("requestsHub.calendar.next.title")}</h3>
        {deadline && <Countdown deadline={deadline} className="text-caption font-semibold text-foreground" />}
      </div>
      {deadline ? (
        <RequestCardLink
          card={`cal-next-${refKey(deadline.entry.ref)}`}
          to={hrefFor(deadline.entry)}
          className="mt-2 flex items-center gap-3 rounded-2xl p-1.5 -mx-1.5 transition-colors duration-200 ease-out hover:bg-secondary/70 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
        >
          <AnimalPicture species={deadline.entry.species} petId={deadline.entry.petId} className="size-portrait-row shrink-0 rounded-[16%]" sizes="64px" />
          <span className="min-w-0 flex-1">
            <span className="block break-words text-ui font-semibold text-foreground">
              <DeadlineLine deadline={deadline} />
            </span>
            <span className="block text-sm text-muted-foreground">
              {t(serviceLabel(deadline.entry.careType, workspace))} · <bdi>{formatDateRange(deadline.entry.dates, lng)}</bdi>
            </span>
          </span>
        </RequestCardLink>
      ) : (
        <p className="mt-1 text-ui font-semibold text-foreground">{t("requestsHub.calendar.next.none")}</p>
      )}
    </div>
  );
}

function MonthView({ entries, hrefFor }: { entries: CalendarEntry[]; hrefFor: (entry: CalendarEntry) => string }) {
  const workspace = useDemo().state.activeWorkspace;
  const { t } = useTranslation();
  const lng = useAppLocale();
  const todayISO = toISODate(today());
  const [month, setMonth] = useState(() => ({ year: +todayISO.slice(0, 4), month: +todayISO.slice(5, 7) - 1 }));
  const [selected, setSelected] = useState(todayISO);
  const weeks = useMemo(() => monthWeeks(month.year, month.month, WEEK_START), [month]);
  const levels = useMemo(() => assignLevels(entries), [entries]);
  const intl = lng === "ar" ? "ar-DZ" : lng;
  const monthLabel = new Intl.DateTimeFormat(intl, { month: "long", year: "numeric", timeZone: "UTC" }).format(Date.UTC(month.year, month.month, 1));
  const weekday = new Intl.DateTimeFormat(intl, { weekday: "narrow", timeZone: "UTC" });
  const weekdayLong = new Intl.DateTimeFormat(intl, { weekday: "long", timeZone: "UTC" });
  const dayNumber = new Intl.DateTimeFormat(intl, { day: "numeric", timeZone: "UTC" });
  const [way, setWay] = useState<-1 | 1>(1);
  const shift = (by: -1 | 1) => {
    setWay(by);
    setMonth(({ year, month: m }) => {
      const d = new Date(Date.UTC(year, m + by, 1));
      return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
    });
  };
  const onDay = entriesOn(entries, selected);
  const listId = useId();

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <p aria-live="polite" className="text-ui font-semibold capitalize text-foreground"><FluidText text={monthLabel} towards={way} /></p>
        <div className="flex gap-1">
          <Button type="button" variant="ghost" size="icon" onClick={() => shift(-1)} aria-label={t("requestsHub.calendar.prev")}>
            <ChevronLeft aria-hidden="true" className="rtl:-scale-x-100" />
          </Button>
          <Button type="button" variant="ghost" size="icon" onClick={() => shift(1)} aria-label={t("requestsHub.calendar.nextMonth")}>
            <ChevronRight aria-hidden="true" className="rtl:-scale-x-100" />
          </Button>
        </div>
      </div>
      <div className="hub-cal-days" aria-hidden="true">
        {weeks[0].map((iso) => (
          <span key={iso}>{weekday.format(Date.parse(iso))}</span>
        ))}
      </div>
      <div role="group" aria-label={monthLabel} className="mt-1 space-y-1">
        {weeks.map((week) => {
          const segments = weekSegments(entries, week, levels);
          /* As many track rows as this week really uses. */
          const rows = Math.min(VISIBLE_LEVELS, Math.max(0, ...segments.map((s) => s.level + 1)));
          return (
            <div key={week[0]} className="hub-week" style={{ gridTemplateRows: `2.25rem repeat(${rows}, .5rem) .25rem` }}>
              {week.map((iso, col) => {
                const covering = entriesOn(entries, iso);
                const hidden = covering.filter((e) => (levels.get(refKey(e.ref)) ?? 0) >= VISIBLE_LEVELS).length;
                const label = [
                  weekdayLong.format(Date.parse(iso)),
                  formatFullDate(iso, lng),
                  covering.length > 0 ? t("requestsHub.calendar.dayCount", { count: covering.length }) : null,
                ].filter(Boolean).join(", ");
                return (
                  <button
                    key={iso}
                    type="button"
                    style={{ gridColumn: col + 1 }}
                    aria-pressed={iso === selected}
                    aria-label={label}
                    aria-controls={listId}
                    data-today={iso === todayISO ? "" : undefined}
                    aria-current={iso === todayISO ? "date" : undefined}
                    data-outside={+iso.slice(5, 7) - 1 !== month.month ? "" : undefined}
                    onClick={() => setSelected(iso)}
                    className="hub-day"
                  >
                    <span className="hub-day-number">{dayNumber.format(Date.parse(iso))}</span>
                    {hidden > 0 && <span className="hub-day-more">+{hidden}</span>}
                  </button>
                );
              })}
              {segments
                .filter((s) => s.level < VISIBLE_LEVELS)
                .map((s) => (
                  <span
                    key={refKey(s.entry.ref)}
                    aria-hidden="true"
                    data-tone={s.entry.tone}
                    data-before={s.continuesBefore ? "" : undefined}
                    data-after={s.continuesAfter ? "" : undefined}
                    className="hub-track"
                    style={{ gridColumn: `${s.from + 1} / ${s.to + 2}`, gridRow: s.level + 2 }}
                  />
                ))}
            </div>
          );
        })}
      </div>
      <p className="hub-legend mt-3">
        <span><span className="hub-legend-swatch hub-track" data-tone="pending" />{t("requestsHub.calendar.pending")}</span>
        <span><span className="hub-legend-swatch hub-track" data-tone="validated" />{t("requestsHub.calendar.validated")}</span>
      </p>

      <div id={listId} aria-live="polite" className="mt-4 border-t border-border/70 pt-4">
        <h3 className="text-ui font-semibold text-foreground first-letter:uppercase">{formatFullDate(selected, lng)}</h3>
        {onDay.length === 0 ? (
          <p className="mt-1 text-sm text-muted-foreground">{t("requestsHub.calendar.dayEmpty")}</p>
        ) : (
          <ul role="list" className="mt-2 space-y-1">
            {onDay.map((entry) => (
              <li key={refKey(entry.ref)}>
                <RequestCardLink
                  card={`cal-${refKey(entry.ref)}`}
                  to={hrefFor(entry)}
                  className="-mx-1.5 flex items-center gap-3 rounded-2xl p-1.5 transition-colors duration-200 ease-out hover:bg-secondary/70 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
                >
                  <AnimalPicture species={entry.species} petId={entry.petId} className="size-portrait-note shrink-0 rounded-[16%]" sizes="56px" />
                  <span className="min-w-0 flex-1">
                    <span className="block break-words font-semibold text-foreground">
                      <bdi>{entry.petName}</bdi>
                    </span>
                    <span className="block text-sm text-muted-foreground">
                      {t(serviceLabel(entry.careType, workspace))} · <bdi>{formatDateRange(entry.dates, lng)}</bdi>
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5 text-caption font-semibold text-muted-foreground">
                    <span aria-hidden="true" className="hub-legend-swatch hub-track !me-0 !w-3" data-tone={entry.tone} />
                    {t(entry.tone === "validated" ? "requestsHub.calendar.validatedShort" : "requestsHub.calendar.pendingShort")}
                  </span>
                </RequestCardLink>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

import { useEffect, useId, useRef, useState, type Ref } from "react";
import { useTranslation } from "react-i18next";
import { CalendarDays } from "lucide-react";

import type { FieldFeedback } from "./field-feedback";
import Disclosure from "@/components/shared/Disclosure";
import MonthCalendar, { type DayState } from "@/components/shared/MonthCalendar";
import { FieldShell } from "@/components/shared/fields";
import type { DateRange } from "@/data/types";
import { useAppLocale } from "@/hooks/use-locale";
import { MOTION, motionReduced } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { formatFieldDay } from "@/utils/dates";

type End = "start" | "end";

/**
 * A first and a last day, asked the same way everywhere: two fields side by
 * side, and one calendar under them. A tap on a field opens it; the first day
 * chosen leads to the last, and the last one folds it.
 *
 * `inline` keeps it open, where dates are all the section is about.
 * `unavailable` shows the days the sitter declared: they can still be tapped,
 * and the form says why they do not suit.
 */
export default function DateRangeField({
  singleDay,
  requireEndSelection = false,
  inline = false,
  unavailable = NONE,
  feedback,
  value,
  onChange,
  startLabel,
  endLabel,
  singleLabel,
  help,
  error,
  startRef,
  endError,
  endRef,
}: {
  singleDay: boolean;
  requireEndSelection?: boolean;
  inline?: boolean;
  unavailable?: DateRange[];
  feedback?: { start: FieldFeedback; end: FieldFeedback };
  value: DateRange | null;
  onChange: (next: DateRange | null) => void;
  startLabel: string;
  endLabel: string;
  singleLabel: string;
  help?: string;
  error?: string;
  /** Focused by a form whose dates are missing. */
  startRef?: Ref<HTMLButtonElement>;
  /** An error the form found on the end date. */
  endError?: string;
  endRef?: Ref<HTMLButtonElement>;
}) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const panel = useId();
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<End | null>(inline ? "start" : null);
  /* Each opening starts on the month of the day already chosen. */
  const [opened, setOpened] = useState(0);
  const start = value?.start || null;
  const end = singleDay ? null : value?.end || null;
  /* A restored draft can still hold an end before its start (OWN-005). */
  const inverted = Boolean(start && end && end < start);
  const shownEndError = feedback?.end.error ?? endError ?? (inverted ? t("need.care.endBeforeStart") : undefined);

  const open = (which: End) => {
    if (active === which && !inline) return setActive(null);
    if (!active) setOpened((n) => n + 1);
    setActive(which === "end" && !start ? "start" : which);
  };
  /* A calendar that opens under the edge of the screen is brought into view
     once it has its height. */
  useEffect(() => {
    if (inline || !opened) return;
    const timer = window.setTimeout(() => root.current?.scrollIntoView({
      block: "nearest", behavior: motionReduced() ? "instant" : "smooth",
    }), motionReduced() ? 0 : MOTION.reveal);
    return () => clearTimeout(timer);
  }, [inline, opened]);
  const fold = () => {
    if (inline) return setActive("start");
    const inside = root.current?.querySelector(`[id="${panel}"]`)?.contains(document.activeElement);
    setActive(null);
    if (inside) root.current?.querySelector<HTMLButtonElement>(`[data-date-field="${singleDay ? "start" : "end"}"]`)?.focus({ preventScroll: true });
  };
  const pick = (iso: string) => {
    if (singleDay) {
      onChange({ start: iso, end: iso });
      return fold();
    }
    if (active === "end" && start && iso >= start) {
      onChange({ start, end: iso });
      /* A period the sitter cannot take stays open, to be corrected. */
      if (!unavailable.some((r) => r.start <= iso && r.end >= start)) fold();
      return;
    }
    /* An end before the new start is not an error to report, it is a value to
       choose again. */
    onChange({ start: iso, end: end && end >= iso && active === "start" ? end : requireEndSelection ? "" : iso });
    setActive("end");
  };

  const field = (which: End, label: string, day: string | null, ref: Ref<HTMLButtonElement> | undefined, wiring: { id: string; describedBy?: string; invalid: boolean }) => (
    <button
      type="button"
      id={wiring.id}
      ref={ref}
      data-date-field={which}
      data-value={day ?? ""}
      data-active={active === which || undefined}
      aria-label={`${label}, ${day ? formatFieldDay(day, lng) : t("common.chooseDay")}`}
      aria-expanded={inline ? undefined : active !== null}
      aria-controls={panel}
      aria-describedby={wiring.describedBy}
      data-invalid={wiring.invalid || undefined}
      onClick={() => open(which)}
      className={cn(
        "flex h-12 w-full items-center gap-2 rounded-md border bg-card px-3 text-start text-base tabular-nums transition-[box-shadow,border-color] duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15",
        wiring.invalid ? "border-destructive" : active === which ? "border-primary shadow-[inset_0_0_0_1px_hsl(var(--primary))]" : "border-input",
      )}
    >
      <CalendarDays className="size-5 shrink-0 text-primary" aria-hidden="true" />
      <bdi className={cn("min-w-0 truncate", day ? "text-foreground" : "text-tertiary")}>{day ? formatFieldDay(day, lng) : t("common.chooseDay")}</bdi>
    </button>
  );
  const dayLabel = (date: string, state: DayState) =>
    state === "unavailable" ? t("profile.calendar.dayLabelUnavailable", { date }) : date;

  return (
    <div ref={root} className="scroll-mb-28 scroll-mt-20">
      <div className={cn("grid items-start gap-3", !singleDay && "grid-cols-2")}>
        <FieldShell label={singleDay ? singleLabel : startLabel} feedback={feedback?.start} error={feedback?.start.error ?? error}>
          {(wiring) => field("start", singleDay ? singleLabel : startLabel, start, startRef, wiring)}
        </FieldShell>
        {!singleDay && (
          <FieldShell label={endLabel} feedback={feedback?.end} error={shownEndError}>
            {(wiring) => field("end", endLabel, end, endRef, wiring)}
          </FieldShell>
        )}
      </div>
      <Disclosure measured id={panel} open={active !== null} className="mx-auto max-w-[26rem] pt-3">
        <MonthCalendar
          key={opened}
          unavailable={unavailable}
          range={start ? { start, end: end ?? "" } : null}
          opensOn={(active === "end" && end) || start}
          monthsAhead={23}
          dayLabel={dayLabel}
          onPick={pick}
        />
        {unavailable.length > 0 && (
          <p className="flex items-center gap-2 pb-1 text-caption text-muted-foreground">
            <span aria-hidden="true" className="calendar-unavailable size-4 rounded-full" />
            {t("profile.calendar.legendUnavailable")}
          </p>
        )}
      </Disclosure>
      {help && <p className="mt-2 text-sm text-muted-foreground">{help}</p>}
    </div>
  );
}

const NONE: DateRange[] = [];

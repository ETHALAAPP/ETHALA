import { useState } from "react";
import { useTranslation } from "react-i18next";

import MonthCalendar, { type DayState } from "@/components/shared/MonthCalendar";
import type { DateRange } from "@/data/types";
import { useAppLocale } from "@/hooks/use-locale";
import { cn } from "@/lib/utils";
import { fromISODate, intlDates } from "@/utils/dates";

/**
 * The sitter's month, read honestly (ETHALA 1.0 §5.2): a day the sitter
 * DECLARED unavailable, and every other day, which is « à confirmer ». The
 * line under the grid says so for the day tapped. The owner's own dates, when
 * the search carries some, are outlined so they can be read against it.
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
  const [chosen, setChosen] = useState<{ iso: string; state: DayState } | null>(null);
  const long = new Intl.DateTimeFormat(intlDates(lng), { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className={cn("max-w-[26rem]", className)}>
      <MonthCalendar
        unavailable={unavailable}
        outlined={asked}
        opensOn={asked?.start}
        selected={chosen?.iso}
        onPick={(iso, state) => setChosen({ iso, state })}
        dayLabel={(date, state, iso) =>
          t(
            state === "unavailable"
              ? "profile.calendar.dayLabelUnavailable"
              : asked && iso >= asked.start && iso <= asked.end
                ? "profile.calendar.dayLabelAsked"
                : "profile.calendar.dayLabelConfirm",
            { date },
          )}
      />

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
          ? t(chosen.state === "unavailable" ? "profile.calendar.dayUnavailable" : "profile.calendar.dayConfirm", {
              date: long.format(fromISODate(chosen.iso)),
            })
          : <span className="text-muted-foreground">{t("profile.calendar.hint")}</span>}
      </p>
    </div>
  );
}

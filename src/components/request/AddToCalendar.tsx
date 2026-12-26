import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { FluidText } from "@/components/shared/FluidText";
import type { CareType, DateRange } from "@/data/types";
import { careCalendar } from "@/utils/ics";

/**
 * « Ajouter à mon agenda », under the dates of a care that was accepted: a
 * calendar file with the days, the animal and the other person's first name.
 * Nothing private, and nothing is sent: the device opens the file.
 */
export default function AddToCalendar({ id, pet, careType, dates, otherName }: {
  id: string;
  pet: string;
  careType: CareType;
  dates: DateRange;
  otherName: string;
}) {
  const { t } = useTranslation();
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (!saved) return;
    const timer = window.setTimeout(() => setSaved(false), 2600);
    return () => window.clearTimeout(timer);
  }, [saved]);

  const add = () => {
    const title = t("agenda.event", { care: t(`care.${careType}`), pet, name: otherName.trim().split(/\s+/)[0] ?? "" });
    const url = URL.createObjectURL(new Blob([careCalendar({ uid: id, title, dates, stamp: new Date() })], { type: "text/calendar;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `ETHALA-${dates.start}.ics`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
    setSaved(true);
  };

  return (
    <button
      type="button"
      data-add-calendar=""
      onClick={add}
      className="-mb-3 inline-flex min-h-11 items-center rounded-md text-start text-sm font-semibold text-primary underline decoration-primary/40 decoration-1 underline-offset-4 transition-colors duration-150 hover:decoration-current focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <FluidText text={t(saved ? "agenda.saved" : "agenda.add")} />
      <span role="status" className="sr-only">{saved ? t("agenda.saved") : ""}</span>
    </button>
  );
}

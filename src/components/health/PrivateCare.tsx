import { useTranslation } from "react-i18next";

import { Lock } from "@/components/icons/symbols";
import { careAccess, privateCareFor } from "@/data/care-access";
import type { CareCompletion } from "@/data/care-completion";
import type { DateRange } from "@/data/types";
import { useAppLocale } from "@/hooks/use-locale";
import { cn } from "@/lib/utils";
import { useDemo } from "@/state/demo/context";
import { formatDate, formatFullDate, toISODate, today } from "@/utils/dates";

import { DocumentList, EntryList } from "./RecordLists";

/**
 * « Détails de garde » and « Carnet de santé », as the sitter in charge reads
 * them: from the confirmation to the last day, then no more. Before and
 * after, one sentence says when the access opens, or that it has closed.
 */
export default function PrivateCare({ petId, item, heading: Heading = "h3", className }: {
  petId: string | null;
  item: { status: string; dates: DateRange; completion?: CareCompletion };
  heading?: "h2" | "h3";
  className?: string;
}) {
  const { t } = useTranslation();
  const locale = useAppLocale();
  const { state } = useDemo();
  const todayISO = toISODate(today());
  const access = careAccess(item, todayISO);
  const given = privateCareFor(state.pets, petId, item, todayISO);

  if (!given)
    return (
      <p data-private-care={access} className={cn("flex items-start gap-1.5 text-sm text-muted-foreground", className)}>
        <Lock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span>{t(`privateCare.${access === "open" ? "removed" : access}`)}</span>
      </p>
    );

  const { care, health } = given;
  const missing = t("vaccination.answer.unknown");
  const rows = [
    { key: "feeding", label: t("pets.care.feeding"), value: care.feeding || missing },
    { key: "treatment", label: t("pets.care.medication"), value: care.treatment === "no" ? t("careDetails.treatmentNone") : care.medication || missing },
    { key: "vet", label: t("pets.care.vet"), value: care.hasVet === "no" ? t("careDetails.vetNone") : care.vet || missing },
    { key: "emergency", label: t("pets.care.emergency"), value: care.emergencyContact || missing },
  ];
  const empty = health.entries.length === 0 && health.documents.length === 0 && !health.antiparasiticOn;

  return (
    <div data-private-care="open" className={cn("space-y-6", className)}>
      <div>
        <Heading className="text-title font-semibold text-foreground">{t("pets.sections.care")}</Heading>
        <p className="mt-1 text-sm text-muted-foreground">{t("privateCare.until", { date: formatDate(item.dates.end, locale) })}</p>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          {rows.map(({ key, label, value }) => (
            <div key={key} data-care-detail={key} className="min-w-0">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="mt-0.5 whitespace-pre-line break-words text-base text-foreground"><bdi>{value}</bdi></dd>
            </div>
          ))}
        </dl>
      </div>
      <div>
        <Heading className="text-title font-semibold text-foreground">{t("health.title")}</Heading>
        {empty ? (
          <p className="mt-1 text-sm text-muted-foreground">{t("privateCare.emptyRecord")}</p>
        ) : (
          <>
            {health.entries.length > 0 && <EntryList entries={health.entries} />}
            {health.antiparasiticOn && (
              <p className="mt-3 text-ui text-foreground">
                {t("health.antiparasitic")} · <bdi>{formatFullDate(health.antiparasiticOn, locale)}</bdi>
              </p>
            )}
            {health.documents.length > 0 && <DocumentList documents={health.documents} />}
            <p className="mt-3 text-sm text-muted-foreground">{t("vaccination.declaredNote")}</p>
          </>
        )}
      </div>
    </div>
  );
}

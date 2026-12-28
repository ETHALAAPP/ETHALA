import { useState, type ReactNode } from "react";
import { CalendarClock, FileText, Image as ImageIcon } from "lucide-react";
import { useTranslation } from "react-i18next";

import { entryOverdue, type HealthDocument, type VaccineEntry } from "@/data/health";
import { useAppLocale } from "@/hooks/use-locale";
import { formatFullDate, toISODate, today } from "@/utils/dates";
import { openDocument } from "@/utils/health-document";

/* « Carnet de santé » as lists, read by the owner on the animal's sheet and by
   the sitter of a confirmed care. `action` is the owner's edit or remove. */

export function EntryList({ entries, action }: { entries: readonly VaccineEntry[]; action?: (entry: VaccineEntry, name: string) => ReactNode }) {
  const { t } = useTranslation();
  const locale = useAppLocale();
  const todayISO = toISODate(today());
  const sorted = [...entries].sort((a, b) => (b.givenOn ?? "").localeCompare(a.givenOn ?? ""));
  return (
    <ul role="list" className="divide-y divide-border/70">
      {sorted.map((entry) => {
        const name = entry.vaccine === "other" ? entry.otherName : t(`vaccination.vaccine.${entry.vaccine}`);
        const late = entryOverdue(entries, entry, todayISO);
        return (
          <li key={entry.id} data-vaccine-entry={entry.vaccine} className="flex min-h-14 items-center gap-3 py-2">
            <div className="min-w-0 flex-1">
              <p className="break-words text-ui font-medium text-foreground"><bdi>{name}</bdi></p>
              <p className="text-sm text-muted-foreground">
                {entry.givenOn ? t("health.givenOn", { date: formatFullDate(entry.givenOn, locale) }) : t("health.noDate")}
                {entry.dueOn && !late && <> · {t("health.dueOn", { date: formatFullDate(entry.dueOn, locale) })}</>}
              </p>
              {late && (
                <p className="mt-0.5 flex items-start gap-1.5 text-sm font-medium text-warning">
                  <CalendarClock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  {t("health.overdue", { date: formatFullDate(entry.dueOn!, locale) })}
                </p>
              )}
            </div>
            {action?.(entry, name)}
          </li>
        );
      })}
    </ul>
  );
}

export function DocumentList({ documents, action }: { documents: readonly HealthDocument[]; action?: (doc: HealthDocument, name: string) => ReactNode }) {
  const [failed, setFailed] = useState("");
  const { t } = useTranslation();
  return (
    <ul role="list" className="divide-y divide-border/70">
      {documents.map((doc) => {
        const Icon = doc.type === "application/pdf" ? FileText : ImageIcon;
        const name = doc.name || t("health.document");
        return (
          <li key={doc.id} className="flex items-center gap-2 py-1">
            <button
              type="button"
              data-health-document={doc.type}
              onClick={async () => setFailed(await openDocument(doc) ? "" : doc.id)}
              className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-lg text-start text-ui font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              <Icon className="size-5 shrink-0" aria-hidden="true" />
              <bdi className="min-w-0 break-words">{name}</bdi>
              <span className="sr-only"> — {t("health.opensNewTab")}</span>
            </button>
            {action?.(doc, name)}
            {failed===doc.id && <p role="alert">{t("ops.missingMedia")}</p>}
          </li>
        );
      })}
    </ul>
  );
}

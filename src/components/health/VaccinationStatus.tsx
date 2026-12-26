import { useTranslation } from "react-i18next";

import { CalendarBadgeExclamationmark, Nosign, QuestionmarkCircle, Syringe } from "@/components/icons/symbols";
import type { EthalaSymbol } from "@/components/icons/symbol";
import { asksAntiparasitic, asksRabies, healthOf, vaccinationView, type VaccineState } from "@/data/health";
import type { Pet, SharedPet } from "@/data/pets";
import { useAppLocale } from "@/hooks/use-locale";
import { cn } from "@/lib/utils";
import { formatFullDate, toISODate, today } from "@/utils/dates";

import { vaccineLine } from "./vaccination-text";

/* A syringe, never a shield or a seal: the owner declared it, nobody checked
   it. Each state has its own words and its own icon. */
const ICON: Record<VaccineState, EthalaSymbol> = {
  yes: Syringe,
  overdue: CalendarBadgeExclamationmark,
  no: Nosign,
  unknown: QuestionmarkCircle,
};
const TONE: Record<VaccineState, string> = {
  yes: "text-foreground",
  overdue: "text-warning",
  no: "text-warning",
  unknown: "text-muted-foreground",
};
/* The picture is coloured in part: its structure stays neutral and only the
   part that says the state takes the colour (`mode="palette"`). */
const SIGNAL: Record<VaccineState, string> = {
  yes: "text-success",
  overdue: "text-warning",
  no: "text-destructive",
  unknown: "text-foreground",
};

type AnyPet = Pet | SharedPet;

/** Two compact lines for a card. Nothing for a species no vaccine concerns. */
export function VaccinationLines({ pet, className }: { pet: AnyPet; className?: string }) {
  const { t } = useTranslation();
  const view = vaccinationView(pet, toISODate(today()));
  const items = (["rabies", "others"] as const).flatMap((kind) => (view[kind] ? [{ kind, state: view[kind] }] : []));
  if (items.length === 0) return null;
  return (
    <ul aria-label={t("vaccination.title")} className={cn("flex flex-wrap gap-x-4 gap-y-1 text-sm", className)}>
      {items.map(({ kind, state }) => {
        const Icon = ICON[state];
        return (
          <li key={kind} data-vaccine={kind} data-state={state} className={cn("flex items-start gap-1.5", TONE[state])}>
            <Icon mode="palette" className={cn("mt-0.5 size-4 shrink-0", SIGNAL[state])} aria-hidden="true" />
            {vaccineLine(pet, kind, state, t)}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * « Santé », in the details of a request: what a sitter reads BEFORE saying
 * yes. The reminder dates and whether a proof exists — never the documents,
 * and that a treatment is needed — never which one.
 */
export function HealthFacts({ pet, heading: Heading = "h3", className }: { pet: AnyPet; heading?: "h2" | "h3" | "h4"; className?: string }) {
  const { t } = useTranslation();
  const locale = useAppLocale();
  const view = vaccinationView(pet, toISODate(today()));
  const health = healthOf(pet);
  const names = view.otherIds.map((v) => t(`vaccination.vaccine.${v}`)).join(", ");
  const lateNames = health.otherDue
    .filter((r) => view.overdue.includes(r.vaccine))
    .map((r) => t("vaccination.dueFor", { vaccine: t(`vaccination.vaccine.${r.vaccine}`), date: formatFullDate(r.dueOn, locale) }));
  const rows: { key: string; label: string; state?: VaccineState; value: string; more?: string | null }[] = [];
  if (view.rabies)
    rows.push({
      key: "rabies",
      label: t("vaccination.rabies"),
      state: view.rabies,
      value: t(`vaccination.answer.${view.rabies}`),
      more: health.rabiesDueOn && view.rabies !== "no" ? t("vaccination.due", { date: formatFullDate(health.rabiesDueOn, locale) }) : null,
    });
  if (view.others)
    rows.push({
      key: "others",
      label: t(asksRabies(pet.species) ? "vaccination.others" : "vaccination.title"),
      state: view.others,
      value: view.others === "yes" && names ? names : t(`vaccination.answer.${view.others}`),
      more: view.others === "overdue" ? lateNames.join(", ") : null,
    });
  if (view.rabies || view.others || health.hasDocument)
    rows.push({ key: "document", label: t("vaccination.proof"), value: t(health.hasDocument ? "vaccination.proofGiven" : "vaccination.proofNone") });
  if (asksAntiparasitic(pet.species))
    rows.push({
      key: "antiparasitic",
      label: t("health.antiparasitic"),
      value: health.antiparasiticOn ? formatFullDate(health.antiparasiticOn, locale) : t("vaccination.answer.unknown"),
    });
  rows.push({ key: "treatment", label: t("pets.care.medication"), value: t(`vaccination.treatment.${health.treatment}`) });

  return (
    <div data-health-facts="" className={className}>
      <Heading className="text-ui font-semibold text-foreground">{t("vaccination.healthTitle")}</Heading>
      <dl className="mt-2 grid gap-x-4 gap-y-3 sm:grid-cols-2">
        {rows.map(({ key, label, state, value, more }) => {
          const Icon = state && ICON[state];
          return (
            <div key={key} data-health={key} data-state={state} className="min-w-0">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className={cn("mt-0.5 text-ui", state ? TONE[state] : "text-foreground")}>
                <span className="flex items-start gap-1.5">
                  {Icon && <Icon mode="palette" className={cn("mt-1 size-4 shrink-0", SIGNAL[state])} aria-hidden="true" />}
                  <span>{value}</span>
                </span>
                {more && <span className="block text-sm text-muted-foreground">{more}</span>}
              </dd>
            </div>
          );
        })}
      </dl>
      <p className="mt-3 text-sm text-muted-foreground">{t("vaccination.declaredNote")}</p>
    </div>
  );
}

import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { BedDouble, Ban, Clock, DoorOpen, Heart, Home, Layers, PawPrint, Trees } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { CARE_ICON, HOUSING_ICON, OUTDOOR_ICON } from "@/components/icons/domain-icons";
import { AnimalPortrait } from "@/components/illustrations/animals";
import { careLines } from "@/components/sitter/care-lines";
import { getKind } from "@/data/animal-kinds";
import { acceptanceOf } from "@/data/compatibility";
import { offeredServices } from "@/data/offer";
import { CARE_UNIT_KEY, localized, type SitterProfile } from "@/data/types";
import { useAppLocale } from "@/hooks/use-locale";
import { cn } from "@/lib/utils";
import { formatDZD, formatList } from "@/utils/format";

/* ---------------------------------------------------------------------------
   The open sections of a public profile (ETHALA 1.0 §5.2). Open — no folds,
   no cards inside cards — and separated by hairlines by the page. Every fact
   is the sitter's own declaration; the page says so once.
   ------------------------------------------------------------------------ */

export type SectionTag = "h2" | "h3";

export function ProfileSection({
  id,
  heading: Heading,
  title,
  aside,
  children,
  className,
}: {
  id: string;
  heading: SectionTag;
  title: string;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section aria-labelledby={id} className={cn("py-7 first:pt-0 md:py-8", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <Heading id={id} className="text-title font-semibold text-foreground">
          {title}
        </Heading>
        {aside}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** The categories accepted, as a row of pictures — no breeds, nothing to tap. */
export function AcceptedAnimals({ sitter, heading }: { sitter: SitterProfile; heading: SectionTag }) {
  const { t } = useTranslation();
  const count = sitter.acceptedSpecies.length;
  if (count === 0) return null;
  return (
    <ProfileSection
      id="profile-animals"
      heading={heading}
      title={t("profile.page.animals")}
      aside={<span className="shrink-0 text-sm text-muted-foreground">{t("profile.page.animalsCount", { count })}</span>}
    >
      <ul
        role="list"
        /* Inside the profile sheet the row bleeds to the sheet's edge on a
           phone, so it reads as scrollable; embedded elsewhere (the sitter's
           preview) it stays inside its column. */
        className="flex snap-x gap-3 overflow-x-auto overscroll-x-contain pb-1 [scrollbar-width:none] [article_&]:-mx-5 [article_&]:px-5 md:flex-wrap md:overflow-visible md:[article_&]:mx-0 md:[article_&]:px-0"
      >
        {sitter.acceptedSpecies.map((sp) => (
          <li key={sp} className="w-[5.5rem] shrink-0 snap-start text-center">
            <AnimalPortrait species={sp} sizes="88px" className="size-[5.5rem] rounded-2xl" />
            <span className="mt-2 block text-[0.8125rem] font-medium leading-tight text-foreground">{t(`species.${sp}`)}</span>
          </li>
        ))}
      </ul>
    </ProfileSection>
  );
}

/** Every service with its price and unit, one row each. */
export function ServicesRates({ sitter, heading, note }: { sitter: SitterProfile; heading: SectionTag; note?: ReactNode }) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const services = offeredServices(sitter);
  if (services.length === 0) return null;
  return (
    <ProfileSection id="profile-services" heading={heading} title={t("profile.page.services")}>
      <ul role="list" className="divide-y divide-border/70">
        {services.map((service) => {
          const Icon = CARE_ICON[service];
          return (
            <li key={service} className="flex items-center gap-3 py-3 first:pt-0">
              <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                <Icon className="size-5" />
              </span>
              <span className="min-w-0 flex-1 text-[0.9375rem] font-medium text-foreground">{t(`care.${service}`)}</span>
              <span className="sr-only"> · </span>
              <span className="shrink-0 text-end">
                <span className="block whitespace-nowrap text-[0.9375rem] font-semibold tabular-nums text-foreground">
                  {formatDZD(sitter.rates[service] as number, lng)}
                </span>
                <span className="block text-xs text-muted-foreground">{t(CARE_UNIT_KEY[service])}</span>
              </span>
            </li>
          );
        })}
      </ul>
      {note}
    </ProfileSection>
  );
}

type Tile = { key: string; icon: LucideIcon; label: string; value: string | null };

/**
 * Hosting conditions as a grid of pictograms. A question the sitter did not
 * answer shows « Non précisé », outlined in dashes — never as a « no », which
 * would be a declaration nobody made.
 */
export function HostingConditions({ sitter, heading }: { sitter: SitterProfile; heading: SectionTag }) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const [details, setDetails] = useState(false);
  const { housing, care } = sitter;

  const residentPets =
    housing.residentPets.length === 0
      ? t("profile.residentPets.none")
      : housing.residentPets.map((p) => t(`profile.residentPets.${p.species}`, { count: p.count })).join(" · ");

  const tiles: Tile[] = [
    { key: "housing", icon: housing.type ? HOUSING_ICON[housing.type] : Home, label: t("profile.facts.housing"), value: housing.type ? t(`housing.type.${housing.type}`) : null },
    { key: "outdoor", icon: housing.outdoor ? OUTDOOR_ICON[housing.outdoor] : Trees, label: t("profile.facts.outdoor"), value: housing.outdoor ? t(`housing.outdoor.${housing.outdoor}`) : null },
    { key: "max", icon: PawPrint, label: t("profile.facts.max"), value: t("profile.facts.maxValue", { count: sitter.maxAnimals }) },
    { key: "pets", icon: Heart, label: t("profile.facts.residentPets"), value: residentPets },
    {
      key: "separate",
      icon: Layers,
      label: t("profile.page.separate"),
      value: housing.canSeparateAnimals === "unknown" ? null : t(`profile.page.separateValue.${housing.canSeparateAnimals}`),
    },
    { key: "presence", icon: Clock, label: t("profile.page.presence"), value: care.presence ? t(`profile.page.presenceValue.${care.presence}`) : null },
    { key: "movement", icon: DoorOpen, label: t("profile.page.movement"), value: care.movement ? t(`profile.page.movementValue.${care.movement}`) : null },
    { key: "sleeping", icon: BedDouble, label: t("profile.page.sleeping"), value: care.sleeping ? t(`profile.page.sleepingValue.${care.sleeping}`) : null },
  ];
  const someUnstated = tiles.some((tile) => tile.value === null);
  /* Only ANSWERED questions, as sentences (§57) — behind one tap. */
  const blocks = careLines(care, sitter.acceptedSpecies, t, lng);
  const conditions = housing.conditions ? localized(housing.conditions, lng) : "";

  return (
    <ProfileSection id="profile-hosting" heading={heading} title={t("profile.page.hosting")}>
      <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {tiles.map(({ key, icon: Icon, label, value }) => (
          <div
            key={key}
            className={cn(
              "flex min-h-[6.5rem] flex-col gap-2 rounded-2xl p-3.5",
              value === null ? "border border-dashed border-border" : "bg-secondary/70",
            )}
          >
            <Icon className={cn("size-5", value === null ? "text-muted-foreground" : "text-primary")} aria-hidden="true" />
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className={cn("text-sm leading-snug", value === null ? "italic text-muted-foreground" : "font-semibold text-foreground")}>
              {value ?? t("profile.page.notDeclared")}
            </dd>
          </div>
        ))}
      </dl>
      {someUnstated && <p className="mt-3 max-w-[60ch] text-sm text-muted-foreground">{t("profile.page.notDeclaredNote")}</p>}

      {(blocks.length > 0 || conditions) && (
        <div className="mt-4">
          <button
            type="button"
            aria-expanded={details}
            aria-controls="profile-hosting-details"
            onClick={() => setDetails((d) => !d)}
            className="inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {details ? t("profile.page.hideDetails") : t("profile.page.showDetails")}
          </button>
          <div id="profile-hosting-details" hidden={!details} className="mt-3 max-w-[64ch] space-y-5">
            {blocks.map((block) => (
              <div key={block.id}>
                <p className="text-[0.9375rem] font-semibold text-foreground">{block.title}</p>
                <ul role="list" className="mt-1.5 space-y-1.5">
                  {block.lines.map((line, i) => (
                    <li key={i} className="text-base leading-relaxed text-foreground">
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            {conditions && <p className="text-base leading-relaxed text-foreground">{conditions}</p>}
          </div>
        </div>
      )}
      <p className="mt-4 max-w-[64ch] text-sm text-muted-foreground">{t("profile.care.declaredNote")}</p>
    </ProfileSection>
  );
}

/**
 * What the sitter cannot accept: their stated limits, and the breeds or
 * species they restrict a category to. Terracotta pictograms — warmth, not
 * alarm: declining what one's home does not suit is the matching working.
 * Omitted when there is none: « aucune restriction » would state that this
 * person accepts everything, which they never said.
 */
export function Restrictions({ sitter, heading }: { sitter: SitterProfile; heading: SectionTag }) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const kindLines = sitter.acceptedSpecies.flatMap((sp) => {
    const acceptance = acceptanceOf(sitter, sp);
    if (!acceptance || acceptance.mode === "all") return [];
    const names = [
      ...acceptance.ids.map((id) => getKind(id, sp)?.name[lng]).filter((n): n is string => Boolean(n)),
      ...acceptance.others,
    ];
    return names.length ? [t("profile.page.onlyKinds", { animals: t(`speciesPlural.${sp}`), kinds: formatList(names, lng) })] : [];
  });
  const items = [...kindLines, ...sitter.limits.map((limit) => localized(limit, lng)).filter(Boolean)];
  if (items.length === 0) return null;
  return (
    <ProfileSection id="profile-restrictions" heading={heading} title={t("profile.page.restrictions")}>
      <p className="max-w-[60ch] text-sm text-muted-foreground">{t("profile.page.restrictionsIntro")}</p>
      <ul role="list" className="mt-4 space-y-3">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-3">
            <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <Ban className="size-5" />
            </span>
            <span className="min-w-0 pt-2 text-base leading-snug text-foreground">{item}</span>
          </li>
        ))}
      </ul>
    </ProfileSection>
  );
}

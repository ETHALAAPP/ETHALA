import { type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { BedDouble, Ban } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { DoorLeftHandOpen, HeartTextClipboard, House, Pawprint, PersonBadgeClock, RectangleSplit2x1, Syringe, Tree } from "@/components/icons/symbols";
import ProfileDetails from "./ProfileDetails";
import { FoodBadge } from "@/components/explore/SitterBadges";
import { HOUSING_ICON, OUTDOOR_ICON } from "@/components/icons/domain-icons";
import { AnimalPortrait } from "@/components/illustrations/animals";
import { careLines, type CareBlock } from "@/components/sitter/care-lines";
import { feedsAnimals, hostsAtHome } from "@/data/care-conditions";
import { asksAntiparasitic, vaccinationConcerns } from "@/data/health";
import { getKind } from "@/data/animal-kinds";
import { acceptanceOf, restrictionsFor } from "@/data/compatibility";
import { ServiceBadges } from "@/components/explore/SitterBadges";
import { offeredServices } from "@/data/offer";
import { SANITARY_RULES, SITUATIONS, type CareType, localized, type SitterProfile } from "@/data/types";
import { useAppLocale } from "@/hooks/use-locale";
import { cn } from "@/lib/utils";
import { formatList } from "@/utils/format";

/* ---------------------------------------------------------------------------
   The open sections of a public profile (ETHALA 1.0 §5.2). Open — no folds,
   no cards inside cards — and separated by hairlines by the page. Every fact
   is the sitter's own declaration; the page says so once.
   ------------------------------------------------------------------------ */

export type SectionTag = "h2" | "h3" | "h4";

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
          <li key={sp} className="w-24 md:w-32 shrink-0 snap-start text-center">
            <AnimalPortrait species={sp} sizes="(min-width: 768px) 128px, 96px" className="aspect-square w-full rounded-[16%]" />
            <span className="mt-2 block text-caption font-medium leading-tight text-foreground">{t(`species.${sp}`)}</span>
          </li>
        ))}
      </ul>
    </ProfileSection>
  );
}

/** Every service with its price and unit, one row each. */
export function ServicesRates({ sitter, heading, care, onRate }: {
  sitter: SitterProfile;
  heading: SectionTag;
  care: CareType | null;
  onRate?: (element: HTMLElement, service: CareType) => void;
}) {
  const { t } = useTranslation();
  if (!offeredServices(sitter).length) return null;
  return (
    <ProfileSection id="profile-services" heading={heading} title={t("profile.page.services")}>
      <ul role="list" className="grid gap-3">
        <ServiceBadges sitter={sitter} care={care} onRate={onRate} titled />
      </ul>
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
  const { housing, care } = sitter;

  /* Only ANSWERED questions, as sentences (§57) — and only those that the
     services offered give a meaning to. */
  const blocks = careLines(sitter, t, lng);
  if (!hostsAtHome(sitter.services)) {
    const feeds = feedsAnimals(sitter.services);
    if (!feeds && blocks.length === 0) return null;
    return (
      <ProfileSection id="profile-hosting" heading={heading} title={t("profile.page.careConditions")}>
        {feeds && <div className="mb-4"><FoodBadge sitter={sitter} /></div>}
        <div className="space-y-4">
          <CareBlocks blocks={blocks} />
        </div>
      </ProfileSection>
    );
  }

  const residentPets =
    housing.residentPets.length === 0
      ? t("profile.residentPets.none")
      : housing.residentPets
          .map((p) =>
            t(
              vaccinationConcerns(p.species) && p.vaccinated !== "unknown"
                ? `profile.residentPets.vaccinated.${p.vaccinated}`
                : "profile.residentPets.line",
              { animals: t(`speciesPlural.${p.species}`), n: p.count },
            ),
          )
          .join(" · ");
  const maxAnimals = [
    t("profile.facts.maxValue", { count: sitter.maxAnimals }),
    housing.hostsOthers !== "unknown" && sitter.maxAnimals > 1 && t(`profile.facts.families.${housing.hostsOthers}`),
  ].filter(Boolean).join(" · ");

  const tiles: Tile[] = [
    { key: "housing", icon: housing.type ? HOUSING_ICON[housing.type] : House, label: t("profile.facts.housing"), value: housing.type ? t(`housing.type.${housing.type}`) : null },
    { key: "outdoor", icon: housing.outdoor ? OUTDOOR_ICON[housing.outdoor] : Tree, label: t("profile.facts.outdoor"), value: housing.outdoor ? t(`housing.outdoor.${housing.outdoor}`) : null },
    { key: "max", icon: Pawprint, label: t("profile.facts.max"), value: maxAnimals },
    { key: "pets", icon: Pawprint, label: t("profile.facts.residentPets"), value: residentPets },
    {
      key: "separate",
      icon: RectangleSplit2x1,
      label: t("profile.page.separate"),
      value: housing.canSeparateAnimals === "unknown" ? null : t(`profile.page.separateValue.${housing.canSeparateAnimals}`),
    },
    { key: "presence", icon: PersonBadgeClock, label: t("profile.page.presence"), value: care.presence ? t(`profile.page.presenceValue.${care.presence}`) : null },
    { key: "movement", icon: DoorLeftHandOpen, label: t("profile.page.movement"), value: care.movement ? t(`profile.page.movementValue.${care.movement}`) : null },
    { key: "sleeping", icon: BedDouble, label: t("profile.page.sleeping"), value: care.sleeping ? t(`profile.page.sleepingValue.${care.sleeping}`) : null },
  ];
  const conditions = housing.conditions ? localized(housing.conditions, lng) : "";

  return (
    <ProfileSection id="profile-hosting" heading={heading} title={t("profile.page.hosting")}>
      <div className="mb-4"><FoodBadge sitter={sitter} /></div>
      <dl data-facts="" className="symbols-hierarchical grid grid-cols-2 gap-x-4 gap-y-5">
        {tiles.map(({ key, icon: Icon, label, value }) => (
          <div
            key={key}
            className="grid min-w-0 content-start gap-1 sm:grid-cols-[1.5rem_1fr] sm:gap-x-2"
          >
            <Icon className={cn("size-5 sm:row-span-2", value === null ? "text-muted-foreground" : "text-primary")} aria-hidden="true" />
            <dt className="text-caption text-muted-foreground">{label}</dt>
            <dd className={cn("text-sm leading-snug", value === null ? "italic text-muted-foreground" : "font-semibold text-foreground")}>
              {value ?? t("profile.page.notDeclared")}
            </dd>
          </div>
        ))}
      </dl>

      {conditions && <p className="mt-4 max-w-[64ch] text-ui font-medium"><bdi>{conditions}</bdi></p>}
      {blocks.length > 0 && (
        <ProfileDetails id="profile-hosting-details" label={t("profile.page.showDetails")}>
          <CareBlocks blocks={blocks} />
        </ProfileDetails>
      )}
    </ProfileSection>
  );
}

function CareBlocks({ blocks }: { blocks: CareBlock[] }) {
  return blocks.map((block) => (
    <div key={block.id}>
      <p className="text-ui font-semibold text-foreground">{block.title}</p>
      <ul role="list" className="mt-1.5 space-y-1.5">
        {block.lines.map((line, i) => (
          <li key={i} className="text-base leading-relaxed text-foreground">
            {line}
          </li>
        ))}
      </ul>
    </div>
  ));
}

/**
 * What the sitter does not take, and what they ask for: the breeds or species
 * they restrict a category to, the restrictions and the situations declined
 * (the same answers the matching reads), their own words, then their health
 * requirements. Terracotta pictograms — warmth, not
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
  const relevant = restrictionsFor(sitter.acceptedSpecies);
  const items = [
    ...kindLines,
    ...sitter.restrictions.filter((r) => relevant.includes(r)).map((r) => t(`restriction.${r}`)),
    ...SITUATIONS.filter((s) => sitter.accepts[s] === "no").map((s) => t(`sitterExperience.${s}.fact`)),
    ...sitter.limits.map((limit) => localized(limit, lng)).filter(Boolean),
  ].map((text) => ({ text, icon: Ban }));
  const required = SANITARY_RULES.filter(
    (rule) => sitter.sanitary[rule] === "yes" && sitter.acceptedSpecies.some(rule === "antiparasitic" ? asksAntiparasitic : vaccinationConcerns),
  ).map((rule) => ({ text: t(`sanitary.${rule}.required`), icon: rule === "vaccineProof" ? HeartTextClipboard : Syringe }));
  if (items.length + required.length === 0) return null;
  return (
    <ProfileSection
      id="profile-restrictions"
      heading={heading}
      title={t(required.length === 0 ? "profile.page.restrictions" : items.length === 0 ? "sitterFlow.sanitary.title" : "profile.page.restrictionsHealth")}
    >
      <ul role="list" className="mt-4 space-y-3">
        {[...items, ...required].map(({ text, icon: Icon }, i) => (
          <li key={i} className="flex items-start gap-3">
            <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <Icon className="size-5" />
            </span>
            <span className="min-w-0 pt-2 text-base leading-snug text-foreground">{text}</span>
          </li>
        ))}
      </ul>
    </ProfileSection>
  );
}

import { MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { ReactNode } from "react";

import { MatchReasonList, MismatchList } from "@/components/sitter/match";
import { ProvenanceLabel } from "@/components/shared/trust";
import PortfolioSection from "@/components/sitter/PortfolioSection";
import ReviewSection from "@/components/sitter/ReviewSection";
import AvailabilityCalendar from "@/components/sitter/profile/AvailabilityCalendar";
import { AcceptedAnimals, HostingConditions, ProfileSection, Restrictions, ServicesRates } from "@/components/sitter/profile/ProfileSections";
import FoodOffering from "@/components/sitter/FoodOffering";
import { sitterPortfolio, sitterReviews } from "@/data/repository";
import { isAbsenceReason, type MatchReason } from "@/data/criteria";
import { placeName } from "@/data/algeria";
import { CARE_UNIT_KEY, localized, type DateRange, type SitterProfile } from "@/data/types";
import { useAppLocale } from "@/hooks/use-locale";
import { useAction } from "@/hooks/use-action";
import { SaveFeedback } from "@/components/shared/SaveFeedback";
import { useDemo } from "@/state/demo/context";
import { cn } from "@/lib/utils";
import { formatDZD, initialsOf } from "@/utils/format";

/**
 * The public sitter profile — ONE component.
 *
 * The audit requires the sitter's own preview to show "exactement le même
 * profil" the owner sees, so there is exactly one implementation and the
 * preview embeds it. That is also why this component owns no page chrome:
 * no container, no sticky bar, no `<Helmet>`. The page supplies those.
 *
 * ETHALA 1.0 §5.2 — OPEN SECTIONS, in the order an owner decides:
 *
 *   profile        photo or monogram · name · area · the sitter's sentence
 *   fit            only when the visitor searched: why this fits, what does
 *                  not, what is « à confirmer »
 *   animals        the categories accepted, as pictures — no breeds
 *   services       each service with its price and unit
 *   about          the sitter's own words, experience, a declared profession
 *   hosting        a grid of pictograms; « Non précisé » is never a « no »
 *   restrictions   terracotta pictograms; omitted when there is none
 *   availability   a month to page through: declared unavailable, or « à
 *                  confirmer » — never available
 *   evidence       care moments and reviews (« Nouveau sur ETHALA »)
 *
 * No folds (the 1.4 corrections closed them by default; 1.0 opens the page
 * and separates the sections with hairlines). Everything is category A of
 * the trust architecture: declared by the sitter. No rating, verification or
 * availability guarantee exists, because no mechanism produces one (§6.1).
 */
export default function SitterProfileView({
  sitter,
  hasCriteria,
  reasons,
  mismatches,
  uncertain = [],
  petName,
  headingLevel = "h1",
  askedDates = null,
  /** Rendered at the end of the profile block — the example notice. */
  ledeAside,
  allowReport = false,
}: {
  sitter: SitterProfile;
  /** Whether the visitor arrived with a search. Passed in rather than derived
      here, so the page and the view cannot disagree about what counts as one. */
  hasCriteria: boolean;
  reasons: MatchReason[];
  /** Things the visitor asked for that this sitter does not offer. */
  mismatches: string[];
  /** Facts the search could not settle — neither a match nor a mismatch. */
  uncertain?: string[];
  /** Only pass a name when the criteria still describe THAT animal. */
  petName: string | null;
  headingLevel?: "h1" | "h2";
  /** The owner's dates, outlined on the calendar. */
  askedDates?: DateRange | null;
  ledeAside?: ReactNode;
  /** Readers may report a review (the public page); a preview may not. */
  allowReport?: boolean;
}) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const { state } = useDemo();
  const reviews = sitterReviews(state, sitter.id);
  /* Reporting a review is a one-tap decision: through `useAction`, with its
     feedback (ETHALA 1.2). */
  const report = useAction();
  const portfolio = sitterPortfolio(sitter.id);

  const Heading = headingLevel;
  /* Sections sit one level below the name, whatever level that is. */
  const Section = headingLevel === "h1" ? "h2" : "h3";

  /* Only the capabilities answered "yes". A "no" is a limit; an "unknown" is
     silence and belongs nowhere. */
  const experienceFacts = (
    [
      ["puppiesKittens", sitter.experience.puppiesKittens],
      ["seniors", sitter.experience.seniors],
      ["specialNeeds", sitter.experience.specialNeeds],
      ["oralMedication", sitter.experience.oralMedication],
      ["multipleAnimals", sitter.experience.multipleAnimals],
      ["reactiveAnimals", sitter.experience.reactiveAnimals],
    ] as const
  )
    .filter(([, value]) => value === "yes")
    .map(([key]) => t(`sitterExperience.${key}.fact`));

  /* "Hydra, Alger" — or "Aflou (wilaya)" for a sitter who gave only the
     wilaya, so a large wilaya is not read as its chef-lieu commune. */
  const location = sitter.communeCode
    ? placeName(sitter, lng)
    : (() => {
        const name = placeName(sitter, lng);
        return name ? t("location.wilayaOnly", { name }) : null;
      })();
  const headline = localized(sitter.headline, lng);
  const about = localized(sitter.about, lng);
  /* Two shapes, because "surtout avec : ." is not a sentence. */
  const experienceLine =
    sitter.experience.years > 0
      ? sitter.experience.species.length > 0
        ? t("profile.experienceLine", {
            count: sitter.experience.years,
            species: sitter.experience.species.map((sp) => t(`speciesPlural.${sp}`)).join(" · "),
          })
        : t("profile.experienceYears", { count: sitter.experience.years })
      : "";
  const hasProfession = Boolean(sitter.professional.kind && sitter.professional.kind !== "none");
  const hasAbout = Boolean(about || experienceLine || hasProfession || experienceFacts.length > 0);

  return (
    <div className="divide-y divide-border/70">
      {/* --------------------------------------------------------- profile */}
      <header className="pb-7 md:pb-8">
        <div className="flex items-center gap-4">
          {/* The sitter's own photograph when they added one — theirs to
              publish; otherwise the terracotta monogram. Never a stock
              portrait (§21, §40). */}
          {sitter.photoUrl ? (
            <img data-shared="portrait" src={sitter.photoUrl} alt="" className="size-20 shrink-0 rounded-full object-cover md:size-24" />
          ) : (
            sitter.publicName && (
              <span
                aria-hidden="true"
                data-shared="portrait"
                className="flex size-20 shrink-0 items-center justify-center rounded-full bg-brand-soft text-3xl font-semibold text-brand md:size-24 md:text-4xl"
              >
                {initialsOf(sitter.publicName)}
              </span>
            )
          )}
          <div className="min-w-0">
            <Heading data-shared="name" className={cn("text-balance font-semibold text-foreground", headingLevel === "h1" ? "text-h1 md:text-h1-lg" : "text-title")}>
              <bdi>{sitter.publicName}</bdi>
            </Heading>
            {location && (
              <p data-shared="location" className="mt-1 flex items-center gap-1.5 text-base text-muted-foreground">
                <MapPin className="size-4 shrink-0" aria-hidden="true" />
                <bdi>{location}</bdi>
                {sitter.publicLocation && sitter.publicLocation.mode !== "administrative" && sitter.publicLocation.confirmed && (
                  <span>· {t("locationPicker.precision.precise")}</span>
                )}
              </p>
            )}
          </div>
        </div>
        {headline && <p data-shared="headline" className="mt-5 max-w-[60ch] text-lg leading-relaxed text-foreground">{headline}</p>}
        <FoodOffering sitter={sitter} className="mt-4" />
        {/* Scopes the whole page: everything below is what this person says
            about themselves. Said once. */}
        <ProvenanceLabel className="mt-4" />
        {ledeAside && <div className="mt-4">{ledeAside}</div>}
      </header>

      {/* Why this fits — only when the visitor searched, and only what the
          sitter's own data supports. The heading names what is actually
          underneath it (see `isAbsenceReason`). */}
      {hasCriteria && (reasons.length > 0 || mismatches.length > 0 || uncertain.length > 0) && (
        <ProfileSection
          id="profile-fit"
          heading={Section}
          title={
            !reasons.some((r) => !isAbsenceReason(r))
              ? mismatches.length === 0 && uncertain.length > 0
                ? t("profile.uncertainTitle")
                : t("profile.mismatchTitle")
              : petName
                ? t("profile.section.fitNamed", { name: petName })
                : t("profile.section.fit")
          }
        >
          <div className="rounded-2xl bg-secondary/60 p-4">
            <MatchReasonList reasons={reasons} />
            {uncertain.map((line) => (
              <p key={line} className="mt-3 max-w-[64ch] text-sm font-medium text-foreground first:mt-0">
                {line}
              </p>
            ))}
            {mismatches.length > 0 && (
              <div className={cn(reasons.length > 0 || uncertain.length > 0 ? "mt-3" : "")}>
                {reasons.some((r) => !isAbsenceReason(r)) && (
                  <p className="text-sm font-medium text-foreground">{t("profile.mismatchTitle")}</p>
                )}
                <MismatchList className={reasons.some((r) => !isAbsenceReason(r)) ? "mt-2" : ""} items={mismatches} />
              </div>
            )}
          </div>
        </ProfileSection>
      )}

      <AcceptedAnimals sitter={sitter} heading={Section} />

      <ServicesRates
        sitter={sitter}
        heading={Section}
        /* True today and commits to nothing: the payment model is explicitly
           unvalidated (§28), so this must not imply one. */
        note={<p className="mt-3 text-sm text-muted-foreground">{t("profile.noPayment")}</p>}
      />

      {/* Omitted when the sitter has said nothing about themselves. */}
      {hasAbout && (
        <ProfileSection id="profile-about" heading={Section} title={t("profile.section.about")}>
          {about && <p className="max-w-[64ch] text-base leading-relaxed text-foreground">{about}</p>}
          {experienceLine && (
            <p className={cn("max-w-[64ch] text-base leading-relaxed text-muted-foreground", about && "mt-3")}>{experienceLine}</p>
          )}
          {/* A DECLARED profession (§40): naming one is not a credential, and
              there is no check behind it (§68). */}
          {hasProfession && (
            <div className={cn("rounded-2xl bg-secondary/60 p-4", (about || experienceLine) && "mt-4")}>
              <p className="max-w-[64ch] text-base font-medium text-foreground">
                {t(`profession.${sitter.professional.kind}`)}
                {sitter.professional.years !== null && (
                  <span className="font-normal text-muted-foreground">
                    {" · "}
                    {t("profile.professionalYears", { count: sitter.professional.years })}
                  </span>
                )}
              </p>
              {localized(sitter.professional.detail, lng) && (
                <p className="mt-1 max-w-[64ch] text-base leading-relaxed text-muted-foreground">
                  {localized(sitter.professional.detail, lng)}
                </p>
              )}
              <p className="mt-1.5 max-w-[64ch] text-sm text-muted-foreground">{t("profile.professionalUnverified")}</p>
            </div>
          )}
          {experienceFacts.length > 0 && (
            <ul role="list" className={cn("flex flex-wrap gap-2", (about || experienceLine || hasProfession) && "mt-4")}>
              {experienceFacts.map((fact) => (
                <li key={fact} className="rounded-full bg-secondary px-3 py-1.5 text-sm text-foreground">
                  {fact}
                </li>
              ))}
            </ul>
          )}
        </ProfileSection>
      )}

      <HostingConditions sitter={sitter} heading={Section} />

      <Restrictions sitter={sitter} heading={Section} />

      <ProfileSection id="profile-availability" heading={Section} title={t("profile.page.availability")}>
        <AvailabilityCalendar unavailable={sitter.declaredUnavailable} asked={askedDates} />
        {/* Phrased once in the product: not-declared-busy is not a
            reservation. */}
        <p className="mt-1 max-w-[64ch] text-sm text-muted-foreground">{t("need.care.availabilityNote")}</p>
      </ProfileSection>

      {/* COMMUNITY evidence, and the absence of it — last, because it
          qualifies everything above rather than replacing it. */}
      <PortfolioSection items={portfolio} isDemoFixture={sitter.isDemoFixture} headingLevel={Section} />

      <ReviewSection
        headingLevel={Section}
        reviews={reviews}
        sitterName={sitter.publicName}
        isDemoFixture={sitter.isDemoFixture}
        onReport={allowReport ? (reviewId) => report.run({ type: "reportReview", reviewId, at: new Date().toISOString() }) : undefined}
      />
      {allowReport && <SaveFeedback save={report.save} onRetry={report.retry} />}
    </div>
  );
}

/** The rate to quote in a sticky bar or a rail: the service the owner asked
    for when they asked for one, otherwise the cheapest on offer. */
export function QuotedRate({
  amount,
  careType,
  isFrom,
  compact = false,
  className,
}: {
  amount: number;
  careType: keyof typeof CARE_UNIT_KEY;
  isFrom: boolean;
  /** Stacked, smaller labels around the amount — for the floating pill. */
  compact?: boolean;
  className?: string;
}) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  if (compact) {
    return (
      <p className={cn("min-w-0 whitespace-nowrap leading-tight", className)}>
        {/* Never truncated: "à partir de" qualifies the amount, and an
            amount without its qualifier says something false. */}
        {isFrom && <span className="block text-caption text-muted-foreground">{t("search.card.from")}</span>}
        <span className="block text-price font-semibold tabular-nums text-foreground">{formatDZD(amount, lng)}</span>
        <span className="block text-caption text-muted-foreground">{t(CARE_UNIT_KEY[careType])}</span>
      </p>
    );
  }
  return (
    <p className={cn("min-w-0", className)}>
      {isFrom && <span className="text-sm text-muted-foreground">{t("search.card.from")} </span>}
      <span className="text-price font-semibold tabular-nums text-foreground">{formatDZD(amount, lng)}</span>{" "}
      <span className="whitespace-nowrap text-sm text-muted-foreground">{t(CARE_UNIT_KEY[careType])}</span>
    </p>
  );
}

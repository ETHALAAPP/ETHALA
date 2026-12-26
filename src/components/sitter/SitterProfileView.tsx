import { Link } from "react-router-dom";
import RatingStar from "@/components/shared/RatingStar";
import { BubbleLeft, Mappin } from "@/components/icons/symbols";
import { summarise } from "@/data/reviews";
import ProfileDetails from "@/components/sitter/profile/ProfileDetails";
import { useTranslation } from "react-i18next";
import type { CareType } from "@/data/types";

import { MatchReasonList, MismatchList } from "@/components/sitter/match";
import PortfolioSection from "@/components/sitter/PortfolioSection";
import ReviewSection from "@/components/sitter/ReviewSection";
import AvailabilityCalendar from "@/components/sitter/profile/AvailabilityCalendar";
import { AcceptedAnimals, HostingConditions, ProfileSection, Restrictions, ServicesRates } from "@/components/sitter/profile/ProfileSections";
import { sitterPortfolio, sitterReviews } from "@/data/repository";
import { isAbsenceReason, type MatchReason } from "@/data/criteria";
import { placeName } from "@/data/algeria";
import { sharedPoint } from "@/data/location";
import { CARE_UNIT_KEY, SITUATIONS, localized, type DateRange, type SitterProfile } from "@/data/types";
import { useAppLocale } from "@/hooks/use-locale";
import { useAction } from "@/hooks/use-action";
import { SaveFeedback } from "@/components/shared/SaveFeedback";
import { useDemo } from "@/state/demo/context";
import { cn } from "@/lib/utils";
import { formatDZD, formatList, initialsOf } from "@/utils/format";

/**
 * The public sitter profile — ONE component.
 *
 * The audit requires the sitter's own preview to show "exactement le même
 * profil" the owner sees, so there is exactly one implementation and the
 * preview embeds it. That is also why this component owns no page chrome:
 * no container, no sticky bar, no `<Helmet>`. The page supplies those.
 *
 * Public services and restrictions stay visible. Only supporting details fold.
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
  care = null,
  onRate,
  askTo,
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
  care?: CareType | null;
  onRate?: (element: HTMLElement, service: CareType) => void;
  askTo?: string;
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

  const rating = summarise(reviews);
  const Subheading = headingLevel === "h1" ? "h3" : "h4";
  const Heading = headingLevel;
  /* Sections sit one level below the name, whatever level that is. */
  const Section = headingLevel === "h1" ? "h2" : "h3";

  /* What they have done and still take, then what they take without having
     done it. A situation they decline is a restriction and is listed there;
     silence belongs nowhere. */
  const practised = SITUATIONS.filter((s) => sitter.experience[s] === "yes" && sitter.accepts[s] !== "no");
  const willing = SITUATIONS.filter((s) => sitter.accepts[s] === "yes" && !practised.includes(s));
  const experienceFacts = [
    ...practised.map((s) => t(`sitterExperience.${s}.fact`)),
    ...(["paidBefore", "volunteered"] as const).filter((key) => sitter.experience[key] === "yes").map((key) => t(`sitterExperience.${key}.fact`)),
  ];
  const qualifications = [
    ...(sitter.professional.firstAid === "yes" ? [t("sitterProfessional.firstAidFact")] : []),
    ...sitter.professional.trainings.map((line) => localized(line, lng)).filter(Boolean),
  ];

  /* "Hydra, Alger" — or "Aflou (wilaya)" for a sitter who gave only the
     wilaya, so a large wilaya is not read as its chef-lieu commune. */
  const location = sitter.communeCode
    ? placeName(sitter, lng)
    : (() => {
        const name = placeName(sitter, lng);
        return name ? t("location.wilayaOnly", { name }) : null;
      })();
  const given = sharedPoint(sitter);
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
  const splitAt = about.length > 260 ? about.indexOf(" ", 200) : -1;
  const hasAbout = Boolean(about || experienceLine || hasProfession || experienceFacts.length > 0 || willing.length > 0 || qualifications.length > 0);

  return (
    <div className="profile-content sheet-columns divide-y divide-border/70">
      {/* --------------------------------------------------------- profile */}
      <header className="pb-7 md:pb-8">
        <div className="flex items-center gap-4">
          {/* The sitter's own photograph when they added one — theirs to
              publish; otherwise the terracotta monogram. Never a stock
              portrait (§21, §40). */}
          {sitter.photoUrl ? (
            <img data-shared="portrait" src={sitter.photoUrl} alt="" className="sitter-portrait" />
          ) : (
            sitter.publicName && (
              <span
                aria-hidden="true"
                data-shared="portrait"
                className="sitter-portrait grid place-items-center bg-primary-soft font-semibold text-primary"
              >
                {initialsOf(sitter.publicName)}
              </span>
            )
          )}
          <div className="min-w-0">
            <Heading data-shared="name" className={cn("text-balance font-semibold text-foreground", headingLevel === "h1" ? "text-h1" : "text-title")}>
              <bdi>{sitter.publicName}</bdi>
            </Heading>
            {location && (
              <p data-shared="location" className="mt-1 flex items-start gap-1.5 text-base text-muted-foreground">
                <Mappin className="mt-1 size-4 shrink-0" aria-hidden="true" />
                <span className="min-w-0 break-words">
                  <bdi>{location}</bdi>
                  {given && <span className="block text-sm">{t(`locationPicker.precision.${given.precision}`)}</span>}
                </span>
              </p>
            )}
            <p className="mt-2 flex flex-wrap items-center gap-x-1.5 text-sm text-muted-foreground">
              {rating && <>
                <RatingStar filled className="size-4" />
                <strong className="text-foreground" aria-label={t("reviews.ratingLabel", { value: rating.average })}>
                  {rating.average.toLocaleString(lng, { minimumFractionDigits: 1 })}
                </strong>
                <span aria-hidden="true">·</span>
              </>}
              {t("reviews.count", { count: rating?.count ?? 0 })}
              {sitter.isDemoFixture && (
                <span className="rounded-full bg-secondary px-2 py-1 text-caption font-medium">{t("search.card.demoTag")}</span>
              )}
            </p>
            {askTo && (
              <Link to={askTo} aria-label={t("messages.askName", { name: sitter.publicName })}
                className="mt-1 hidden min-h-11 items-center gap-2 text-sm font-semibold text-primary underline-offset-4 hover:underline lg:inline-flex">
                <BubbleLeft className="size-4" aria-hidden="true" />{t("messages.ask")}
              </Link>
            )}
          </div>
        </div>
        {headline && <p data-shared="headline" className="mt-5 max-w-[60ch] text-name font-normal leading-relaxed text-foreground"><bdi>{headline}</bdi></p>}
      </header>

      {/* Two columns on a very large screen (`src/wide.css`), one after the
          other everywhere else. */}
      <div className="sheet-column divide-y divide-border/70">
      <ServicesRates sitter={sitter} heading={Section} care={care} onRate={onRate} />

      <ProfileSection id="profile-compatibility" heading={Section} title={t("booking.compatibility")}>
        <AcceptedAnimals sitter={sitter} heading={Subheading} />
        {/* Why this fits — only when the visitor searched, and only what the
            sitter's own data supports. The heading names what is actually
            underneath it (see `isAbsenceReason`). */}
        {hasCriteria && (reasons.length > 0 || mismatches.length > 0 || uncertain.length > 0) && (
          <ProfileSection
            id="profile-fit"
            heading={Subheading}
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
            <div className="space-y-1">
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
        <Restrictions sitter={sitter} heading={Subheading} />
        <HostingConditions sitter={sitter} heading={Subheading} />
      </ProfileSection>
      </div>

      <div className="sheet-column divide-y divide-border/70">
      <ProfileSection id="profile-availability" heading={Section} title={t("profile.page.availability")}>
        <AvailabilityCalendar unavailable={sitter.declaredUnavailable} asked={askedDates} />
      </ProfileSection>

      <ProfileSection id="profile-about" heading={Section} title={t("booking.experience")}>
        {!hasAbout && !portfolio.length && <p className="text-muted-foreground">{t("profile.page.notDeclared")}</p>}
        {about && <p className="max-w-[64ch] leading-relaxed"><bdi>{splitAt < 0 ? about : about.slice(0, splitAt) + "…"}</bdi></p>}
        {experienceLine && <p className="mt-3 leading-relaxed text-muted-foreground">{experienceLine}</p>}
        {(splitAt >= 0 || hasProfession || experienceFacts.length > 0 || willing.length > 0 || qualifications.length > 0) && (
          <ProfileDetails id="profile-experience-details" label={t("booking.moreExperience")}>
            {splitAt >= 0 && <p className="leading-relaxed"><bdi>{about.slice(splitAt + 1)}</bdi></p>}
            {/* A DECLARED profession (§40): naming one is not a credential, and
                there is no check behind it (§68). */}
            {hasProfession && (
              <div className="space-y-1">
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
                    <bdi>{localized(sitter.professional.detail, lng)}</bdi>
                  </p>
                )}
              </div>
            )}
            {qualifications.length > 0 && (
              <div>
                <p className="text-ui font-semibold text-foreground">{t("profile.qualifications")}</p>
                <ul role="list" className="mt-1.5 space-y-1">
                  {qualifications.map((line) => (
                    <li key={line} dir="auto" className="max-w-[64ch] text-base leading-relaxed text-foreground">
                      {line}
                    </li>
                  ))}
                </ul>
                <p className="mt-1 text-sm text-muted-foreground">{t("profile.qualificationsDeclared")}</p>
              </div>
            )}
            {experienceFacts.length > 0 && (
              <div>
                <p className="text-ui font-semibold text-foreground">{t("profile.practised")}</p>
                <ul role="list" className="mt-2 flex flex-wrap gap-2">
                  {experienceFacts.map((fact) => (
                    <li key={fact} className="rounded-full bg-secondary px-3 py-1.5 text-sm text-foreground">
                      {fact}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {willing.length > 0 && (
              <p className="max-w-[64ch] text-base leading-relaxed text-foreground">
                {t("profile.willing", { list: formatList(willing.map((s) => t(`sitterExperience.${s}.fact`)), lng) })}
              </p>
            )}
          </ProfileDetails>
        )}
        <PortfolioSection items={portfolio} isDemoFixture={sitter.isDemoFixture} headingLevel={Subheading} />
      </ProfileSection>

      <ReviewSection
        headingLevel={Section}
        reviews={reviews}
        sitterName={sitter.publicName}
        onReport={allowReport ? (reviewId) => report.run({ type: "reportReview", reviewId, at: new Date().toISOString() }) : undefined}
      />
      {allowReport && <SaveFeedback save={report.save} onRetry={report.retry} />}
      </div>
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

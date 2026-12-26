import RatingStar from "@/components/shared/RatingStar";
import { ArrowUturnBackward, BubbleLeft, CalendarBadgeExclamationmark, Mappin, Nosign } from "@/components/icons/symbols";
import { HealthFacts } from "@/components/health/VaccinationStatus";
import { SHEET_SECTION, TrackingPanel, type PanelStep } from "@/components/requests/RequestDetail";
import { useEffect, useId, useState, type ReactNode, type Ref } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { CalendarDays, UserRound, X, type LucideIcon } from "lucide-react";

import { CARE_ICON } from "@/components/icons/domain-icons";
import AnimalPicture from "@/components/illustrations/AnimalPicture";
import { KindTag } from "@/components/posts/post-ui";
import { categoryText, petFacts } from "@/components/request/pet-facts";
import StatusBadge, { type StatusKey } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { placeName } from "@/data/algeria";
import {
  REVIEW_BODY_MAX,
  isRating,
  type LocalReview,
  type TrackEnding,
  type TrackStep,
  type TrackStepKey,
} from "@/data/care-completion";
import { kindLabel } from "@/data/pets";
import { RATINGS, type Rating } from "@/data/reviews";
import type { ReviewBlock } from "@/data/eligibility";
import { findSitter, sitterNameFor } from "@/data/repository";
import { CARE_UNIT_KEY, type CareType, type DateRange, type SharedPet } from "@/data/types";
import { useAppLocale } from "@/hooks/use-locale";
import { cn } from "@/lib/utils";
import { useDemo } from "@/state/demo/context";
import { formatDate, formatDateRange, toISODate } from "@/utils/dates";
import { formatDZD, initialsOf, isolate } from "@/utils/format";
import { DraftNotice } from "@/components/shared/SaveFeedback";
import { clearDraft, discardDraft, hasDraftFromEarlierVisit, useDraftField } from "@/hooks/use-form-draft";

/* ---------------------------------------------------------------------------
   The tracking space of one request (ETHALA 1.0 §5.3), shared by a direct
   request and a published one so the two read as one product. Each fact is
   said once: the status in the header, the sitter in their card, the steps
   in the timeline, what was asked under « La demande ».
   ------------------------------------------------------------------------ */

const dayOf = (at: string, lng: ReturnType<typeof useAppLocale>) => formatDate(toISODate(new Date(at)), lng);

/** The animal, the one status and the kind of request. */
export function TrackingHeader({ pet, status, kind }: { pet: SharedPet; status: StatusKey; kind: "direct" | "post" }) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  /* The age is in « À propos » below: said once. */
  const parts = [categoryText(pet, t), kindLabel(pet, lng)].filter(Boolean) as string[];
  return (
    <header data-tracking-header="" className="flex items-center gap-4">
      <AnimalPicture species={pet.species} petId={pet.id} className="size-[4.5rem] shrink-0 rounded-[16%] md:size-20" sizes="80px" eager />
      <div className="min-w-0 flex-1">
        <h1 className="break-words text-h1 font-semibold text-foreground">
          <bdi>{pet.name}</bdi>
        </h1>
        <p className="mt-0.5 break-words text-ui text-muted-foreground">
          {parts.map((part, i) => (
            <span key={i}>
              {i > 0 && <span aria-hidden="true"> · </span>}
              <bdi>{part}</bdi>
            </span>
          ))}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <StatusBadge status={status} />
          <KindTag kind={kind} />
        </div>
      </div>
    </header>
  );
}

/**
 * The sitter this request is with: who, where, the rate shown when it was
 * made, and the two ways to reach them. One card, so nothing about the
 * sitter is repeated elsewhere on the page.
 */
export function ChosenSitter({
  sitterId,
  title,
  rate,
  children,
}: {
  sitterId: string;
  title: string;
  rate: { amount: number; careType: CareType } | null;
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const { state } = useDemo();
  const { sitter } = findSitter(state, sitterId);
  const name = sitterNameFor(state, sitterId);
  const place = sitter ? placeName(sitter, lng) : null;
  const location = sitter && place ? (sitter.communeCode ? place : t("location.wilayaOnly", { name: place })) : null;
  return (
    <section aria-labelledby="tracking-sitter" className={SHEET_SECTION}>
      <h2 id="tracking-sitter" className="text-title font-semibold text-foreground">
        {title}
      </h2>
      <div className="mt-4 flex items-center gap-3.5">
        {sitter?.photoUrl ? (
          <img src={sitter.photoUrl} alt="" className="size-14 shrink-0 rounded-full object-cover" />
        ) : (
          <span aria-hidden="true" className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary-soft text-title font-semibold text-primary">
            {initialsOf(name)}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="break-words text-name font-semibold text-foreground">
            <bdi>{name}</bdi>
          </p>
          {location && (
            <p className="mt-0.5 flex items-start gap-1 text-sm text-muted-foreground">
              <Mappin className="mt-[0.1875rem] size-3.5 shrink-0" aria-hidden="true" />
              {/* A place is information: it wraps beside the rate, never « Hydra, Alg… ». */}
              <bdi className="min-w-0 break-words">{location}</bdi>
            </p>
          )}
        </div>
        {rate && (
          <p className="shrink-0 text-end">
            <span className="block whitespace-nowrap text-ui font-semibold tabular-nums text-foreground">
              {formatDZD(rate.amount, lng)}
            </span>
            <span className="block text-caption text-muted-foreground">{t(CARE_UNIT_KEY[rate.careType])}</span>
          </p>
        )}
      </div>
      {children}
      {sitter && (
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button asChild variant="outline">
            <Link to={`/sitters/${encodeURIComponent(sitter.id)}`}>
              <UserRound aria-hidden="true" />
              {t("tracking.profile")}
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to={`/messages/to/${encodeURIComponent(sitter.id)}`}>
              <BubbleLeft aria-hidden="true" />
              {t("tracking.message")}
            </Link>
          </Button>
        </div>
      )}
      {rate && <p className="mt-3 text-caption text-muted-foreground">{t("tracking.rateNote")}</p>}
    </section>
  );
}

/** What was asked, as two sections: the care (service, dates, the owner's
 *  area) and the animal (its facts, then the needs and constraints). */
export function CareFacts({
  pet,
  careType,
  dates,
  area,
  needs,
  children,
  extra,
  needsTitle,
}: {
  pet: SharedPet;
  careType: CareType;
  dates: DateRange;
  area: string | null;
  /** The owner's words, or the explicit « rien à signaler » / « non renseigné ». */
  needs: string;
  /** An action on what was asked (« Modifier la garde ou les dates »). */
  children?: ReactNode;
  /** Something more about the care (who published it), under its facts. */
  extra?: ReactNode;
  needsTitle?: string;
}) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const CareIcon = CARE_ICON[careType];
  const facts = petFacts(pet, t, lng);
  const rows: { key: string; icon: typeof CalendarDays; label: string; value: string }[] = [
    { key: "care", icon: CareIcon, label: t("request.summary.care"), value: t(`care.${careType}`) },
    { key: "dates", icon: CalendarDays, label: t("request.summary.dates"), value: formatDateRange(dates, lng) },
    ...(area ? [{ key: "zone", icon: Mappin, label: t("request.summary.ownerZone"), value: area }] : []),
  ];
  return (
    <div className="care-facts">
      <section aria-labelledby="tracking-facts" className={SHEET_SECTION}>
        <h2 id="tracking-facts" className="text-title font-semibold text-foreground">
          {t("tracking.careTitle")}
        </h2>
        {/* As many columns as hold a date and a place whole, not a count per width. */}
        <dl className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(min(100%,12.5rem),1fr))] gap-4">
          {rows.map(({ key, icon: Icon, label, value }) => (
            <div key={key} className="flex min-w-0 items-start gap-3">
              <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                <Icon className="size-5" />
              </span>
              <div className="min-w-0">
                <dt className="text-caption text-muted-foreground">{label}</dt>
                <dd className="mt-0.5 break-words text-ui font-semibold text-foreground">
                  <bdi>{value}</bdi>
                </dd>
              </div>
            </div>
          ))}
        </dl>
        {extra}
        {children}
      </section>
      <section aria-labelledby="tracking-pet" className={SHEET_SECTION}>
        <h2 id="tracking-pet" className="text-title font-semibold text-foreground">
          {t("tracking.petTitle")}
        </h2>
        {facts.length > 0 && (
          <dl className="mt-4 grid gap-x-4 gap-y-2 sm:grid-cols-2">
            {facts.map((fact) => (
              <div key={fact.key} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 border-b border-border/70 pb-2 sm:block sm:border-0 sm:pb-0">
                <dt className="text-sm text-muted-foreground">{fact.label}</dt>
                <dd className="text-ui text-foreground">
                  <bdi>{fact.value}</bdi>
                </dd>
              </div>
            ))}
          </dl>
        )}
        <HealthFacts pet={pet} className="mt-6" />
        <h3 className="mt-6 text-ui font-semibold text-foreground">{needsTitle ?? t("request.summary.needs")}</h3>
        <p dir="auto" className="mt-1 max-w-[64ch] whitespace-pre-line text-base leading-relaxed text-foreground">
          {needs}
        </p>
      </section>
    </div>
  );
}

const ENDING_ICON: Record<TrackEnding["key"], LucideIcon> = {
  declined: X,
  withdrawn: ArrowUturnBackward,
  cancelled: Nosign,
  expired: CalendarBadgeExclamationmark,
};

/**
 * Demande envoyée → acceptée → organisation → garde effectuée. A step is
 * drawn as reached only from what is stored; « Garde effectuée » only with
 * the owner's confirmation. An ending replaces the steps that will never
 * come, in terracotta — an outcome, not an error.
 */
export function CareTimeline({
  steps,
  ending,
  kind,
  hints = {},
  endingBody,
  children,
  focus,
  side = "owner",
}: {
  children?: ReactNode;
  /** Whose screen this is: the sitter reads « the request received » and
      « your answer », not the owner's « your request ». */
  side?: "owner" | "sitter";
  /** The step to open on when it, not the current one, holds what the
      owner has to do now (confirming the care took place). */
  focus?: TrackStepKey | null;
  steps: TrackStep[];
  ending: TrackEnding | null;
  kind: "direct" | "post";
  hints?: Partial<Record<TrackStepKey, ReactNode>>;
  endingBody?: ReactNode;
}) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  /* « Acceptée » is said once it happened; until then the step names what
     is awaited — the sitter's answer, or the owner's choice among offers —
     never an acceptance that has not taken place. */
  const label = (step: TrackStep) =>
    step.key === "accepted" && step.state !== "done"
      ? side === "sitter" && kind === "direct"
        ? t("tracking.step.awaiting.reply")
        : t(`tracking.step.awaiting.${kind}`)
      : step.key === "sent" || step.key === "accepted"
        ? t(`tracking.step.${step.key}.${kind}`)
        : t(`tracking.step.${step.key}`);
  const EndIcon = ending ? ENDING_ICON[ending.key] : null;
  /* One step at a time, as on the booking panel: what the step is, when it
     was reached, and what it asks of the owner (its hint). */
  const panelSteps: PanelStep[] = steps.map((step) => {
    const hint = hints[step.key];
    return {
      key: step.key,
      label: label(step),
      state: step.state,
      hint: t(`tracking.state.${step.state}`),
      /* A step to come opens only when it has something to say (« you can
         confirm it from … »); otherwise it is locked, as on the booking form. */
      locked: step.state === "upcoming" && !hint,
      body: (
        <>
          <p className="text-sm text-muted-foreground first-letter:uppercase">
            {t(`tracking.state.${step.state}`)}
            {step.at && (
              <>
                <span aria-hidden="true"> · </span>
                <time dateTime={step.at}>{dayOf(step.at, lng)}</time>
              </>
            )}
          </p>
          {hint && <div className="mt-3 max-w-[60ch] text-base leading-relaxed text-foreground">{hint}</div>}
        </>
      ),
    };
  });
  /* An ending replaces the steps that will never come, in terracotta — an
     outcome, not an error. */
  if (ending && EndIcon) {
    panelSteps.push({
      key: "ending",
      label: t(`tracking.ending.${ending.key}`),
      state: "done",
      body: (
        <div className="flex items-start gap-3">
          <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
            <EndIcon className="size-5" />
          </span>
          <div className="min-w-0">
            {ending.at && (
              <p className="text-sm text-muted-foreground">
                <time dateTime={ending.at}>{dayOf(ending.at, lng)}</time>
              </p>
            )}
            {endingBody && <div className="mt-1 max-w-[60ch] text-base leading-relaxed text-foreground">{endingBody}</div>}
          </div>
        </div>
      ),
    });
  }
  const current = steps.findIndex((step) => step.state === "current");
  const lastDone = panelSteps.map((step) => step.state).lastIndexOf("done");
  const focused = focus ? steps.findIndex((step) => step.key === focus) : -1;
  const initial = ending ? panelSteps.length - 1 : focused >= 0 ? focused : current >= 0 ? current : Math.max(0, lastDone);
  const title = side === "sitter" ? t("tracking.panel.received") : t("request.review.title");
  return <TrackingPanel title={title} steps={panelSteps} initial={initial} footer={children} />;
}

/* ------------------------------------------------------------- review */

/**
 * The owner's review, after they confirmed the care. Local: kept in this
 * browser, sent to nobody, and shown — marked as a review left on this
 * device — on the sitter's profile in this browser only (ETHALA 1.2). Said
 * above the form at full weight.
 *
 * `blocked` is `reviewEligibility`'s answer: when the owner may not review
 * (their own sitter profile), the form is not offered and the reason is said.
 */
export function CareReview({
  sitterName,
  review,
  onSubmit,
  draftScope,
  headingRef,
  blocked = null,
}: {
  sitterName: string;
  review: LocalReview | null;
  blocked?: ReviewBlock | null;
  onSubmit: (rating: Rating, body: string) => void;
  /** The review being typed is a draft like any other form (`nidz.draft.*`):
      it survives a reload until it is saved. */
  draftScope: string;
  /** Focus lands here once the owner confirms the care (ConfirmAction). */
  headingRef?: Ref<HTMLHeadingElement>;
}) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const scope = review ? null : draftScope;
  const [rating, setRating] = useDraftField<Rating | null>(scope, "rating", () => null, {
    validate: (raw) => (isRating(raw) ? raw : null),
  });
  const [body, setBody] = useDraftField(scope, "body", () => "", {
    validate: (raw) => (typeof raw === "string" ? raw.slice(0, REVIEW_BODY_MAX) : null),
  });
  const [restored, setRestored] = useState(() => !review && hasDraftFromEarlierVisit(draftScope));
  const [missing, setMissing] = useState(false);
  const id = useId();

  /* Saved: the draft has become the review. */
  useEffect(() => {
    if (review) clearDraft(draftScope);
  }, [review, draftScope]);

  return (
    <section aria-labelledby={`${id}-title`} className="rounded-2xl bg-card p-4 shadow-card md:p-5">
      <h2 id={`${id}-title`} ref={headingRef} tabIndex={-1} className="text-title font-semibold text-foreground focus:outline-none">
        {t("tracking.review.title")}
      </h2>

      {review ? (
        <div className="mt-4">
          <p className="flex items-center gap-1" aria-label={t("tracking.review.stars", { count: review.rating })} role="img">
            {RATINGS.map((n) => (
              <RatingStar key={n} filled={n <= review.rating} className="size-5" />
            ))}
          </p>
          {review.body && (
            <p dir="auto" className="mt-2 max-w-[64ch] whitespace-pre-line text-base leading-relaxed text-foreground">
              {review.body}
            </p>
          )}
          <p className="mt-2 text-sm text-muted-foreground">{t("tracking.review.savedOn", { date: dayOf(review.createdAt, lng) })}</p>
        </div>
      ) : blocked ? (
        <p className="mt-4 text-base text-foreground">{t(blocked === "selfReview" ? "tracking.review.blockedSelf" : "tracking.review.blocked")}</p>
      ) : (
        <form
          className="mt-4"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (!rating) {
              setMissing(true);
              return;
            }
            onSubmit(rating, body);
          }}
        >
          <DraftNotice
            className="mb-3 mt-0"
            save={{
              restored: restored && !review,
              discard: () => {
                setRestored(false);
                setMissing(false);
                discardDraft(draftScope);
              },
            }}
          />
          <fieldset aria-describedby={missing ? `${id}-missing` : undefined}>
            <legend className="text-ui font-medium text-foreground">{t("tracking.review.lead", { name: isolate(sitterName) })}</legend>
            <div className="mt-2 flex gap-1">
              {RATINGS.map((n) => (
                <label key={n} className="group relative flex size-11 cursor-pointer items-center justify-center rounded-full has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring">
                  <input
                    type="radio"
                    name={`${id}-rating`}
                    value={n}
                    checked={rating === n}
                    onChange={() => {
                      setRating(n);
                      setMissing(false);
                    }}
                    className="sr-only"
                  />
                  <RatingStar
                    filled={rating !== null && n <= rating}
                    className="size-7 transition-[color,fill,transform] duration-150 ease-out group-active:scale-90"
                  />
                  <span className="sr-only">{t("tracking.review.stars", { count: n })}</span>
                </label>
              ))}
            </div>
            {missing && (
              <p id={`${id}-missing`} role="alert" className="mt-1 text-sm font-medium text-destructive">
                {t("tracking.review.needRating")}
              </p>
            )}
          </fieldset>
          <label htmlFor={`${id}-body`} className="mt-4 block text-ui font-medium text-foreground">
            {t("tracking.review.bodyLabel")}
          </label>
          <Textarea
            id={`${id}-body`}
            dir="auto"
            value={body}
            maxLength={REVIEW_BODY_MAX}
            onChange={(e) => setBody(e.target.value)}
            className="mt-1.5 min-h-[6.5rem]"
          />
          <Button type="submit" className="mt-4">
            {t("tracking.review.submit")}
          </Button>
        </form>
      )}
    </section>
  );
}

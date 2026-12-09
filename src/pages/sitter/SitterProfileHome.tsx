import { useEffect, useRef } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, Navigate } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronDown,
  ClipboardCheck,
  HandHeart,
  House,
  IdCard,
  ImageIcon,
  UserRound,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { ACCOUNT_PATH } from "@/components/layout/workspace-nav";
import BackButton from "@/components/shared/BackButton";
import { ACTION_LINK } from "@/components/shared/link-styles";
import { LIST_GROUP, REGISTER_ROW } from "@/components/shared/register";
import { SaveFeedback } from "@/components/shared/SaveFeedback";
import { DemoNotice } from "@/components/shared/trust";
import { Button } from "@/components/ui/button";
import {
  ADMISSION_STEPS,
  APPLY,
  PUBLICATION_STEPS,
  admissionRequirements,
  criticalChanges,
  guidedNextPath,
  nextAction,
  notDiscoverableReasons,
  publicationRequirements,
  sitterStage,
  stepProgress,
  type AdmissionStep,
  type ApplicationEvent,
  type PublicationStep,
  type Requirement,
} from "@/data/admission";
import { sitterVisibility } from "@/data/navigation";
import { publicationFlags } from "@/data/repository";
import { FROM_DASHBOARD } from "@/data/sitter-sections";
import { useAction } from "@/hooks/use-action";
import { useAppLocale } from "@/hooks/use-locale";
import { GUIDED } from "@/hooks/use-return-to-dashboard";
import { cn } from "@/lib/utils";
import { useDemo } from "@/state/demo/context";
import { formatDate, toISODate, today } from "@/utils/dates";
import type { AppLocale } from "@/i18n";

/**
 * « Mon profil pet-sitter » — the sitter's application and public profile.
 *
 * ETHALA 1.3 simplified it. It used to be three permanent checklists of
 * thirteen rows. It is now, in order:
 *
 *   1. ONE stage card — where things stand, the team's message when there is
 *      one, a compact step meter, and ONE primary action that opens the next
 *      unanswered step (`guidedNextPath`); each step then continues to the
 *      next as it is saved.
 *   2. The steps themselves, compact: five for the application (personal
 *      details; experience and services; care and safety; assessment;
 *      identity), each disclosing its screens only when opened; after
 *      approval, the three « finish my profile » steps (presentation; rates
 *      and durations; availability) — and the approved application folded
 *      away, since changing it means a new review.
 *   3. The history.
 *
 * No review time is promised anywhere, because none can be. Completeness is
 * administrative (§118): it says what is answered, never how good or how
 * safe a sitter is.
 */

type Sub = { id: string; path: string; done: boolean };

const STEP_ICON: Record<AdmissionStep | PublicationStep, LucideIcon> = {
  personal: UserRound,
  experience: HandHeart,
  care: House,
  assessment: ClipboardCheck,
  identity: IdCard,
  presentation: ImageIcon,
  rates: Wallet,
  availability: CalendarDays,
};

export default function SitterProfileHome() {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const { state } = useDemo();
  const heading = useRef<HTMLHeadingElement>(null);
  const action = useAction((s) => s.sitter?.application ?? null);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);

  const workspace = state.sitter;
  if (!workspace) return <Navigate to="/sitter/start" replace />;

  const app = workspace.application;
  const profile = workspace.profile;
  const todayISO = toISODate(today());
  const flags = publicationFlags(state, app);
  const stage = sitterStage(app, flags, profile);
  const next = nextAction(app, flags, profile, todayISO);
  const guided = guidedNextPath(app, flags, profile, todayISO);
  const admission = admissionRequirements(app, profile, todayISO);
  const publication = publicationRequirements(profile);
  const changes = criticalChanges(app, profile);
  const visibility = sitterVisibility(state);
  const approved = app.status === "approved";
  const editable = stage === "preparing" || stage === "correction" || stage === "rejected";
  const correctionSections = app.status === "correction" ? (app.correction?.sections ?? []) : [];

  /* The meter follows the stage: the five application steps while it is
     being written, the three publication steps once approved. */
  const meter =
    editable ? stepProgress(admission, ADMISSION_STEPS) : stage === "approvedIncomplete" || stage === "ready" ? stepProgress(publication, PUBLICATION_STEPS) : null;
  const blockers = stage === "active" ? notDiscoverableReasons(app, flags, profile).filter((b) => b !== "notActivated" && b !== "notApproved" && b !== "suspended" && b !== "publicationIncomplete") : [];

  const ok = (...ids: string[]) => ids.every((id) => admission.find((r) => r.id === id)?.ok ?? true);
  const boarding = profile.services.includes("boarding");
  const admissionSubs: Record<AdmissionStep, Sub[]> = {
    personal: [
      { id: "identity", path: APPLY.identity, done: ok("legalName", "birthDate") },
      { id: "contact", path: APPLY.contact, done: ok("phone") },
      { id: "area", path: APPLY.area, done: ok("area") },
    ],
    experience: [
      { id: "animals", path: APPLY.animals, done: ok("animals") },
      { id: "services", path: APPLY.services, done: ok("services") },
      { id: "experience", path: APPLY.experience, done: ok("experience") },
      { id: "professional", path: APPLY.professional, done: ok("professional") },
    ],
    care: [
      ...(boarding ? [{ id: "housing", path: APPLY.housing, done: ok("housing") }] : []),
      { id: "care", path: APPLY.care, done: ok("boardingCare", "feeding", "emergency") },
      { id: "limits", path: APPLY.limits, done: ok("limits") },
    ],
    assessment: [{ id: "quiz", path: APPLY.quiz, done: ok("assessment") }],
    identity: [{ id: "documents", path: APPLY.documents, done: ok("identity") }],
  };
  /* Which application steps the team asked to correct. */
  const STEP_SECTIONS: Record<AdmissionStep, string[]> = {
    personal: ["general"],
    experience: ["services", "animals", "experience"],
    care: ["housing", "care"],
    assessment: ["assessment"],
    identity: ["identity"],
  };
  const flagged = (step: AdmissionStep) => STEP_SECTIONS[step].some((s) => correctionSections.includes(s as never));

  const pubOk = (...ids: string[]) => ids.every((id) => publication.find((r) => r.id === id)?.ok ?? true);
  const publicationSubs: Record<PublicationStep, Sub[]> = {
    presentation: [{ id: "presentation", path: APPLY.about, done: pubOk("photo", "headline", "area", "animals", "housing") }],
    rates: [{ id: "rates", path: APPLY.services, done: pubOk("rates", "durations") }],
    availability: [{ id: "availability", path: APPLY.availability, done: pubOk("availability") }],
  };

  const applicationList = (
    <StepList
      steps={ADMISSION_STEPS}
      subs={admissionSubs}
      requirements={admission}
      flagged={flagged}
    />
  );

  return (
    <div className="container pb-10 pt-4 md:pb-16 md:pt-8">
      <Helmet>
        <title>
          {t("common.appName")} — {t("admission.hub.title")}
        </title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <div className="mx-auto max-w-[720px]">
        <BackButton fallback={ACCOUNT_PATH} />
        <h1 ref={heading} tabIndex={-1} className="text-h1 font-semibold text-foreground focus:outline-none md:text-h1-lg">
          {t("admission.hub.title")}
        </h1>

        {/* ------------------------------------------------- the stage card */}
        <section aria-labelledby="app-status" className="mt-5 rounded-3xl bg-card p-5 shadow-card md:p-7">
          <h2 id="app-status" className="text-title font-semibold text-foreground">
            {t(`admission.stage.${stage}.title`)}
          </h2>
          <p className="mt-2 max-w-[60ch] text-base leading-relaxed text-muted-foreground">{t(`admission.stage.${stage}.body`)}</p>

          <TeamMessage
            text={
              app.suspension?.reason ??
              (app.status === "correction" ? app.correction?.reason : app.status === "rejected" ? app.rejectionReason : null) ??
              null
            }
            extra={
              app.status === "correction" && app.correction
                ? t("admission.hub.sectionsToFix", {
                    list: app.correction.sections.map((s) => t(`admission.section.${s}`)).join(", "),
                  })
                : null
            }
          />

          {meter && <StepMeter progress={meter} kind={editable ? "admission" : "publication"} />}

          {stage === "active" && (
            <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              <span className={cn("inline-flex items-center gap-1.5 font-medium", visibility === "listed" ? "text-primary" : "text-foreground")}>
                <span aria-hidden="true" className={cn("size-2 rounded-full", visibility === "listed" ? "bg-primary" : "bg-track")} />
                {t(`admission.visibility.${visibility === "listed" ? "listed" : flags.hidden ? "hidden" : "blocked"}`)}
              </span>
              {visibility === "listed" && (
                <Link to={`/sitters/${profile.id}`} className={ACTION_LINK}>
                  {t("sitterFlow.published.viewProfile")}
                </Link>
              )}
            </p>
          )}
          {blockers.length > 0 && (
            <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
              {blockers.map((b) => (
                <li key={b}>{t(`admission.blocker.${b}`)}</li>
              ))}
            </ul>
          )}

          <PrimaryAction next={next} guided={guided} onActivate={() => action.run({ type: "publishSitterProfile" })} />
          <SaveFeedback className="mt-3" save={action.save} onRetry={action.retry} />
        </section>

        {/* ------------------------------ approved: changes to review */}
        {changes.length > 0 && (
          <section aria-labelledby="app-changes" className="mt-6 rounded-3xl bg-card p-5 shadow-card md:p-6">
            <h2 id="app-changes" className="text-name font-semibold text-foreground">
              {t("admission.changes.title")}
            </h2>
            <p className="mt-1 text-base text-muted-foreground">{t("admission.changes.body")}</p>
            <ul className="mt-3 list-disc space-y-1 ps-5 text-base text-foreground">
              {changes.map((c) => (
                <li key={c}>{t(`admission.changes.kind.${c}`)}</li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button asChild>
                <Link to={APPLY.submit} state={FROM_DASHBOARD}>
                  {t("admission.next.submitChanges")}
                </Link>
              </Button>
              <Button variant="ghost" onClick={() => action.run({ type: "revertCriticalChanges" })}>
                {t("admission.changes.revert")}
              </Button>
            </div>
          </section>
        )}

        {/* ------------------------------------------------- the steps */}
        {approved ? (
          <>
            <section aria-labelledby="pub-steps" className="mt-10">
              <h2 id="pub-steps" className="text-title font-semibold text-foreground">
                {t("admission.hub.publicProfile")}
              </h2>
              <p className="mt-1.5 max-w-[64ch] text-sm text-muted-foreground">{t("admission.hub.publicProfileHint")}</p>
              <div className="mt-3">
                <StepList steps={PUBLICATION_STEPS} subs={publicationSubs} requirements={publication} flagged={() => false} />
              </div>
              <div className={`mt-3 ${LIST_GROUP}`}>
                <Link to="/sitter/preview" state={FROM_DASHBOARD} className={REGISTER_ROW}>
                  <span className="min-w-0">
                    <span className="block font-medium text-foreground">{t("admission.hub.preview")}</span>
                    <span className="mt-0.5 block text-sm text-muted-foreground">{t("admission.hub.previewHint")}</span>
                  </span>
                  <ArrowRight className="size-5 shrink-0 text-muted-foreground rtl:-scale-x-100" aria-hidden="true" />
                </Link>
              </div>
            </section>

            <details className="group/app mt-10">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-xl text-title font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                {t("admission.hub.approvedApplication")}
                <ChevronDown
                  className="size-5 shrink-0 text-muted-foreground transition-transform duration-200 ease-out group-open/app:rotate-180 motion-reduce:transition-none"
                  aria-hidden="true"
                />
              </summary>
              <p className="mt-1.5 max-w-[64ch] text-sm text-muted-foreground">{t("admission.hub.approvedApplicationHint")}</p>
              <div className="mt-3">{applicationList}</div>
            </details>
          </>
        ) : (
          <section aria-labelledby="app-steps" className="mt-10">
            <div className="flex items-end justify-between gap-4">
              <h2 id="app-steps" className="text-title font-semibold text-foreground">
                {t("admission.hub.application")}
              </h2>
            </div>
            <p className="mt-1.5 max-w-[64ch] text-sm text-muted-foreground">{t("admission.hub.applicationHint")}</p>
            <div className="mt-3">{applicationList}</div>
          </section>
        )}

        {app.history.length > 0 && <History events={app.history} locale={lng} />}

        <DemoNotice compact className="mt-8" title={t("admission.hub.demoTitle")} body={t("admission.hub.demoBody")} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- pieces */

function TeamMessage({ text, extra }: { text: string | null; extra: string | null }) {
  const { t } = useTranslation();
  if (!text) return null;
  return (
    <div className="mt-4 rounded-2xl bg-secondary p-4">
      <p className="text-sm font-medium text-foreground">{t("admission.hub.reviewerSays")}</p>
      <p className="mt-1 whitespace-pre-line text-base text-foreground">{text}</p>
      {extra && <p className="mt-2 text-sm text-muted-foreground">{extra}</p>}
    </div>
  );
}

/**
 * The compact progress indicator: one segment per step, filled when the step
 * is complete, with the same fact in words (never colour alone). The fill
 * eases in when a step completes (transform only, 240 ms ease-out; none
 * under reduced motion).
 */
function StepMeter({
  progress,
  kind,
}: {
  progress: ReturnType<typeof stepProgress>;
  kind: "admission" | "publication";
}) {
  const { t } = useTranslation();
  const label = progress.current
    ? t("admission.progress.meter", {
        done: progress.done,
        total: progress.total,
        name: t(`admission.step.${progress.current}.label`),
      })
    : t(`admission.progress.allDone.${kind}`);
  return (
    <div className="mt-5">
      <div
        role="progressbar"
        aria-label={t(`admission.progress.label.${kind}`)}
        aria-valuemin={0}
        aria-valuemax={progress.total}
        aria-valuenow={progress.done}
        aria-valuetext={label}
        className="flex gap-1.5"
      >
        {Array.from({ length: progress.total }, (_, i) => (
          <span key={i} className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-track">
            <span
              className={cn(
                "absolute inset-0 origin-left rounded-full bg-primary transition-transform ease-out [transition-duration:240ms] motion-reduce:transition-none rtl:origin-right",
                i < progress.done ? "scale-x-100" : "scale-x-0",
              )}
            />
          </span>
        ))}
      </div>
      <p className="mt-2 text-sm text-foreground" aria-hidden="true">
        {label}
      </p>
    </div>
  );
}

function PrimaryAction({
  next,
  guided,
  onActivate,
}: {
  next: ReturnType<typeof nextAction>;
  guided: string | null;
  onActivate: () => void;
}) {
  const { t } = useTranslation();
  const wrap = (node: React.ReactNode) => <div className="mt-6">{node}</div>;
  switch (next) {
    case "complete":
    case "submit":
    case "correct":
    case "reapply":
    case "finishProfile":
      return wrap(
        <Button asChild size="lg" className="w-full sm:w-auto">
          <Link to={guided ?? APPLY.submit} state={GUIDED}>
            {t(`admission.next.${next}`)}
            <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />
          </Link>
        </Button>,
      );
    case "activate":
      return wrap(
        <Button size="lg" className="w-full sm:w-auto" onClick={onActivate}>
          {t("admission.next.activate")}
        </Button>,
      );
    case "wait":
      return wrap(
        <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
          <Link to={APPLY.submit} state={FROM_DASHBOARD}>
            {t("admission.next.wait")}
          </Link>
        </Button>,
      );
    default:
      return null;
  }
}

function DoneMark({ done }: { done: boolean }) {
  return done ? (
    <span className="absolute -bottom-0.5 -end-0.5 flex size-[1.125rem] items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-card">
      <Check className="size-3" strokeWidth={3} />
    </span>
  ) : null;
}

/**
 * The steps, compact. A step with one screen is a row that opens it; a step
 * with several discloses its screens in place (native `<details>`: keyboard,
 * screen readers and find-in-page work with nothing added).
 */
function StepList<S extends AdmissionStep | PublicationStep>({
  steps,
  subs,
  requirements,
  flagged,
}: {
  steps: readonly S[];
  subs: Record<S, Sub[]>;
  requirements: readonly Requirement[];
  flagged: (step: S) => boolean;
}) {
  const { t } = useTranslation();
  return (
    <div className={LIST_GROUP}>
      {steps.map((step) => {
        const Icon: LucideIcon = STEP_ICON[step as AdmissionStep | PublicationStep];
        const done = requirements.filter((r) => r.step === step).every((r) => r.ok);
        const flag = flagged(step);
        const head = (
          <span className="flex min-w-0 flex-1 items-center gap-3.5">
            <span aria-hidden="true" className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground">
              <Icon className="size-5" />
              <DoneMark done={done} />
            </span>
            <span className="min-w-0">
              <span className="block font-medium text-foreground">
                {t(`admission.step.${step}.label`)}
                <span className="sr-only"> — {done ? t("sitterSections.answeredState") : t("admission.hub.toDo")}</span>
              </span>
              <span className="mt-0.5 block text-sm text-muted-foreground">{t(`admission.step.${step}.hint`)}</span>
              {flag && <span className="mt-1 block text-sm font-medium text-brand">{t("admission.hub.flagged")}</span>}
            </span>
          </span>
        );
        const items = subs[step];
        if (items.length === 1) {
          return (
            <Link key={step} to={items[0].path} state={FROM_DASHBOARD} className={REGISTER_ROW}>
              {head}
              <ArrowRight className="size-5 shrink-0 text-muted-foreground rtl:-scale-x-100" aria-hidden="true" />
            </Link>
          );
        }
        return (
          <details key={step} className="group/step">
            <summary className={cn(REGISTER_ROW, "cursor-pointer list-none [&::-webkit-details-marker]:hidden")}>
              {head}
              <ChevronDown
                className="size-5 shrink-0 text-muted-foreground transition-transform duration-200 ease-out group-open/step:rotate-180 motion-reduce:transition-none"
                aria-hidden="true"
              />
            </summary>
            <ul className="pb-2">
              {items.map((sub) => (
                <li key={sub.id}>
                  <Link
                    to={sub.path}
                    state={FROM_DASHBOARD}
                    className="flex min-h-11 items-center justify-between gap-3 py-2 pe-4 ps-[4.375rem] text-base text-foreground transition-colors hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      {sub.done ? (
                        <Check className="size-4 shrink-0 text-primary" strokeWidth={2.5} aria-hidden="true" />
                      ) : (
                        <span aria-hidden="true" className="size-4 shrink-0 rounded-full border-2 border-muted-foreground/60" />
                      )}
                      <span className="min-w-0">
                        {t(`admission.row.${sub.id}.label`)}
                        <span className="sr-only"> — {sub.done ? t("sitterSections.answeredState") : t("admission.hub.toDo")}</span>
                      </span>
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-muted-foreground rtl:-scale-x-100" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        );
      })}
    </div>
  );
}

function History({ events, locale }: { events: ApplicationEvent[]; locale: AppLocale }) {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="app-history" className="mt-10">
      <h2 id="app-history" className="text-title font-semibold text-foreground">
        {t("admission.hub.history")}
      </h2>
      <ol className="mt-3 space-y-3">
        {[...events].reverse().map((e) => (
          <li key={e.id} className="border-b border-border pb-3">
            <p className="text-base font-medium text-foreground">{t(`admission.event.${e.action}`)}</p>
            <p className="text-sm text-muted-foreground">
              {formatDate(e.at.slice(0, 10), locale)}
              {e.actor.kind === "admin" ? ` · ${t("admission.hub.byTeam")}` : ""}
              {e.snapshotVersion ? ` · ${t("admission.hub.version", { v: e.snapshotVersion })}` : ""}
            </p>
            {/* An approval's justification is for the team, not the sitter. */}
            {e.reason && e.action !== "approve" && <p className="mt-1 whitespace-pre-line text-sm text-foreground">{e.reason}</p>}
          </li>
        ))}
      </ol>
    </section>
  );
}

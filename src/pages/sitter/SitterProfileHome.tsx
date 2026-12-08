import { useEffect, useRef } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, Navigate } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  CalendarOff,
  Check,
  ClipboardCheck,
  HandHeart,
  House,
  IdCard,
  ListChecks,
  MapPin,
  PawPrint,
  Phone,
  Send,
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
  APPLY,
  applicationRequirements,
  criticalChanges,
  nextAction,
  notDiscoverableReasons,
  type ApplicationEvent,
  type Requirement,
} from "@/data/admission";
import { sitterVisibility } from "@/data/navigation";
import { publicationFlags } from "@/data/repository";
import { FROM_DASHBOARD, SITTER_SECTIONS } from "@/data/sitter-sections";
import { useAction } from "@/hooks/use-action";
import { useAppLocale } from "@/hooks/use-locale";
import { cn } from "@/lib/utils";
import { useDemo } from "@/state/demo/context";
import { formatDate, toISODate, today } from "@/utils/dates";
import type { AppLocale } from "@/i18n";

/**
 * « Mon profil pet-sitter » — since ETHALA 1.2, THE ADMISSION APPLICATION.
 *
 * Self-publication is gone. A sitter completes a resumable application —
 * general information, profile and services, the admission quiz, the identity
 * simulation — and submits it; an ETHALA team member reviews it in `/admin`.
 * Only an approved application can be activated and found by owners.
 *
 * The screen answers, in order: where the application stands and what to do
 * next (one action), why (the reviewer's reasons and the sections they named),
 * what is still missing (each item a link to the screen that answers it), and
 * what happened so far (the history). No review time is promised anywhere,
 * because none can be.
 *
 * Completeness is administrative (§118): it says what is answered, never how
 * good or how safe a sitter is.
 */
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
  const requirements = applicationRequirements(app, profile, todayISO);
  const flags = publicationFlags(state, app);
  const next = nextAction(app, flags, profile, todayISO);
  const changes = criticalChanges(app, profile);
  const visibility = sitterVisibility(state);
  const blockers = app.status === "approved" ? notDiscoverableReasons(app, flags, profile) : [];
  const missing = requirements.filter((r) => !r.ok);
  const correctionSections = app.status === "correction" ? app.correction?.sections ?? [] : [];

  const ok = (...ids: string[]) => ids.every((id) => requirements.find((r) => r.id === id)?.ok ?? true);
  const flagged = (section: string) => correctionSections.includes(section as never);

  const generalRows: Row[] = [
    { id: "identity", icon: UserRound, path: APPLY.identity, done: ok("legalName", "birthDate"), section: "general" },
    { id: "contact", icon: Phone, path: APPLY.contact, done: ok("phone"), section: "general" },
    { id: "area", icon: MapPin, path: APPLY.area, done: ok("area"), section: "general" },
    { id: "presentation", icon: BookOpen, path: APPLY.about, done: ok("photo", "headline"), section: "presentation" },
  ];
  const boarding = profile.services.includes("boarding");
  const profileRows: Row[] = [
    { id: "services", icon: Wallet, path: APPLY.services, done: ok("services", "rates", "durations"), section: "services" },
    { id: "animals", icon: PawPrint, path: APPLY.animals, done: ok("animals"), section: "animals" },
    { id: "limits", icon: ListChecks, path: APPLY.limits, done: ok("limits"), section: "animals" },
    { id: "experience", icon: HandHeart, path: APPLY.experience, done: ok("experience"), section: "experience" },
    { id: "professional", icon: IdCard, path: APPLY.professional, done: ok("professional"), section: "experience" },
    ...(boarding ? [{ id: "housing", icon: House, path: APPLY.housing, done: ok("housing"), section: "housing" } as Row] : []),
    { id: "care", icon: HandHeart, path: APPLY.care, done: ok("boardingCare", "feeding", "emergency"), section: "care" },
  ];
  const checkRows: Row[] = [
    { id: "quiz", icon: ClipboardCheck, path: APPLY.quiz, done: ok("quiz"), section: null },
    { id: "documents", icon: IdCard, path: APPLY.documents, done: ok("identity"), section: "identity" },
  ];
  const availability = SITTER_SECTIONS.find((s) => s.id === "availability")!;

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

        {/* ------------------------------------------------ where it stands */}
        <section aria-labelledby="app-status" className="mt-5 rounded-3xl bg-card p-5 shadow-card md:p-6">
          <p className="text-sm text-muted-foreground">{t("admission.hub.statusLabel")}</p>
          <h2 id="app-status" className="mt-1 text-title font-semibold text-foreground">
            {app.suspension ? t("admission.status.suspended") : t(`admission.status.${app.status}`)}
          </h2>
          <p className="mt-2 max-w-[60ch] text-base leading-relaxed text-muted-foreground">
            {app.suspension
              ? t("admission.statusBody.suspended")
              : t(`admission.statusBody.${app.status === "approved" && flags.published ? "approvedActive" : app.status}`)}
          </p>

          {app.status === "correction" && app.correction && (
            <div className="mt-4 rounded-2xl bg-secondary p-4">
              <p className="text-sm font-medium text-foreground">{t("admission.hub.reviewerSays")}</p>
              <p className="mt-1 whitespace-pre-line text-base text-foreground">{app.correction.reason}</p>
              <p className="mt-2 text-sm text-muted-foreground">
                {t("admission.hub.sectionsToFix", {
                  list: app.correction.sections.map((s) => t(`admission.section.${s}`)).join(", "),
                })}
              </p>
            </div>
          )}
          {app.status === "rejected" && app.rejectionReason && (
            <div className="mt-4 rounded-2xl bg-secondary p-4">
              <p className="text-sm font-medium text-foreground">{t("admission.hub.reviewerSays")}</p>
              <p className="mt-1 whitespace-pre-line text-base text-foreground">{app.rejectionReason}</p>
            </div>
          )}
          {app.suspension && (
            <div className="mt-4 rounded-2xl bg-secondary p-4">
              <p className="text-sm font-medium text-foreground">{t("admission.hub.reviewerSays")}</p>
              <p className="mt-1 whitespace-pre-line text-base text-foreground">{app.suspension.reason}</p>
            </div>
          )}

          {app.status === "approved" && !app.suspension && (
            <p className="mt-3 flex flex-wrap items-center gap-x-4 text-sm">
              <span className={cn("inline-flex items-center gap-1.5 font-medium", visibility === "listed" ? "text-primary" : "text-foreground")}>
                <span aria-hidden="true" className={cn("size-2 rounded-full", visibility === "listed" ? "bg-primary" : "bg-track")} />
                {t(`admission.visibility.${visibility === "listed" ? "listed" : flags.hidden ? "hidden" : flags.published ? "blocked" : "notActivated"}`)}
              </span>
              {visibility === "listed" && (
                <Link to={`/sitters/${profile.id}`} className={ACTION_LINK}>
                  {t("sitterFlow.published.viewProfile")}
                </Link>
              )}
            </p>
          )}
          {blockers.length > 0 && flags.published && !app.suspension && (
            <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
              {blockers
                .filter((b) => b !== "notActivated" && b !== "notApproved" && b !== "suspended")
                .map((b) => (
                  <li key={b}>{t(`admission.blocker.${b}`)}</li>
                ))}
            </ul>
          )}

          <div className="mt-5 flex flex-wrap gap-3">
            <NextStep next={next} missing={missing} onActivate={() => action.run({ type: "publishSitterProfile" })} />
          </div>
          <SaveFeedback className="mt-3" save={action.save} onRetry={action.retry} />
        </section>

        {/* ----------------------------------- approved: changes to review */}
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

        <Group id="general" title={t("admission.hub.general")} hint={t("admission.hub.generalHint")} rows={generalRows} flagged={flagged} />
        <Group id="profile" title={t("admission.hub.profile")} hint={t("admission.hub.profileHint")} rows={profileRows} flagged={flagged} />
        <Group id="checks" title={t("admission.hub.checks")} hint={t("admission.hub.checksHint")} rows={checkRows} flagged={flagged} />

        <section aria-labelledby="app-optional" className="mt-10">
          <h2 id="app-optional" className="text-title font-semibold text-foreground">
            {t("admission.hub.optional")}
          </h2>
          <div className={`mt-3 ${LIST_GROUP}`}>
            <Link to={availability.path} state={FROM_DASHBOARD} className={REGISTER_ROW}>
              <RowBody icon={CalendarOff} label={t(availability.labelKey)} hint={t(availability.hintKey)} done={availability.isAnswered(profile)} />
            </Link>
            {app.status !== "draft" && (
              <Link to="/sitter/preview" state={FROM_DASHBOARD} className={REGISTER_ROW}>
                <RowBody icon={UserRound} label={t("admission.hub.preview")} hint={t("admission.hub.previewHint")} done={false} />
              </Link>
            )}
          </div>
        </section>

        {app.history.length > 0 && <History events={app.history} locale={lng} />}

        <DemoNotice compact className="mt-8" title={t("admission.hub.demoTitle")} body={t("admission.hub.demoBody")} />
      </div>
    </div>
  );
}

type Row = { id: string; icon: LucideIcon; path: string; done: boolean; section: string | null };

function NextStep({ next, missing, onActivate }: { next: ReturnType<typeof nextAction>; missing: Requirement[]; onActivate: () => void }) {
  const { t } = useTranslation();
  switch (next) {
    case "complete": {
      const first = missing[0];
      return (
        <div className="w-full">
          <Button asChild size="lg" className="w-full sm:w-auto">
            <Link to={first?.path ?? APPLY.identity} state={FROM_DASHBOARD}>
              {t("admission.next.complete")}
              <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />
            </Link>
          </Button>
          <p className="mt-3 text-sm text-muted-foreground">{t("admission.hub.remaining", { n: missing.length })}</p>
        </div>
      );
    }
    case "submit":
    case "correct":
    case "reapply":
    case "submitChanges":
      return (
        <Button asChild size="lg" className="w-full sm:w-auto">
          <Link to={APPLY.submit} state={FROM_DASHBOARD}>
            <Send className="size-4" aria-hidden="true" />
            {t(`admission.next.${next}`)}
          </Link>
        </Button>
      );
    case "activate":
      return (
        <Button size="lg" className="w-full sm:w-auto" onClick={onActivate}>
          {t("admission.next.activate")}
        </Button>
      );
    case "wait":
      return (
        <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
          <Link to={APPLY.submit} state={FROM_DASHBOARD}>
            {t("admission.next.wait")}
          </Link>
        </Button>
      );
    default:
      return null;
  }
}

function RowBody({ icon: Icon, label, hint, done, flag }: { icon: LucideIcon; label: string; hint: string; done: boolean; flag?: string }) {
  const { t } = useTranslation();
  return (
    <>
      <span className="flex min-w-0 flex-1 items-center gap-3.5">
        <span aria-hidden="true" className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground">
          <Icon className="size-5" />
          {done && (
            <span className="absolute -bottom-0.5 -end-0.5 flex size-[1.125rem] items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-card">
              <Check className="size-3" strokeWidth={3} />
            </span>
          )}
        </span>
        <span className="min-w-0">
          <span className="block font-medium text-foreground">
            {label}
            <span className="sr-only"> — {done ? t("sitterSections.answeredState") : t("admission.hub.toDo")}</span>
          </span>
          <span className="mt-0.5 block text-sm text-muted-foreground">{hint}</span>
          {flag && <span className="mt-1 block text-sm font-medium text-brand">{flag}</span>}
        </span>
      </span>
      <ArrowRight className="size-5 shrink-0 text-muted-foreground rtl:-scale-x-100" aria-hidden="true" />
    </>
  );
}

function Group({
  id,
  title,
  hint,
  rows,
  flagged,
}: {
  id: string;
  title: string;
  hint: string;
  rows: Row[];
  flagged: (section: string) => boolean;
}) {
  const { t } = useTranslation();
  const done = rows.filter((r) => r.done).length;
  return (
    <section aria-labelledby={`group-${id}`} className="mt-10">
      <div className="flex items-end justify-between gap-4">
        <h2 id={`group-${id}`} className="text-title font-semibold text-foreground">
          {title}
        </h2>
        <span className="shrink-0 pb-1 text-sm tabular-nums text-muted-foreground">
          {t("admission.hub.count", { done, total: rows.length })}
        </span>
      </div>
      <p className="mt-1.5 max-w-[64ch] text-sm text-muted-foreground">{hint}</p>
      <div className={`mt-3 ${LIST_GROUP}`}>
        {rows.map((row) => (
          <Link key={row.id} to={row.path} state={FROM_DASHBOARD} className={REGISTER_ROW}>
            <RowBody
              icon={row.icon}
              label={t(`admission.row.${row.id}.label`)}
              hint={t(`admission.row.${row.id}.hint`)}
              done={row.done}
              flag={row.section && flagged(row.section) ? t("admission.hub.flagged") : undefined}
            />
          </Link>
        ))}
      </div>
    </section>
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
            {e.reason && <p className="mt-1 whitespace-pre-line text-sm text-foreground">{e.reason}</p>}
          </li>
        ))}
      </ol>
    </section>
  );
}

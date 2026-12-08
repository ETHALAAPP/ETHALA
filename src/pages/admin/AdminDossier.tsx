import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Check, X } from "lucide-react";

import Specimen from "@/components/admission/Specimen";
import { SaveFeedback } from "@/components/shared/SaveFeedback";
import SitterProfileView from "@/components/sitter/SitterProfileView";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { useAdminSession } from "@/data/admin-session";
import { getDemoAdmin } from "@/data/admins";
import {
  CHECK_IDS,
  CORRECTION_SECTIONS,
  EMPTY_CHECKLIST,
  applicationRequirements,
  completedYears,
  criticalChanges,
  reinstateEligible,
  type Checklist,
  type CorrectionSection,
} from "@/data/admission";
import { documentExpired, getSpecimen, slotsFor } from "@/data/identity-specimens";
import { QUIZ_LENGTH, passedAttempt } from "@/data/quiz";
import { applicationProfile, findApplication } from "@/data/repository";
import { useAction } from "@/hooks/use-action";
import { useAppLocale } from "@/hooks/use-locale";
import { useDemo } from "@/state/demo/context";
import { formatDate, toISODate, today } from "@/utils/dates";
import { formatList } from "@/utils/format";

import { StatusPill } from "./AdminPages";
import { ADMIN } from "./AdminShell";

/* ---------------------------------------------------------------------------
   ONE APPLICATION, AS THE REVIEWER SEES IT.

   What was SUBMITTED (the latest snapshot), not the live profile: the
   sitter can keep editing while the review is open, and a decision applies
   to a version. The public preview is the very component owners see. The
   private information is shown here and nowhere public. The document and the
   selfie sit side by side for the manual comparison — there is no automatic
   matching. Approval needs every check ticked (the domain refuses it
   otherwise); a correction names its sections and a reason; a refusal, a
   suspension and a reinstatement need a reason.
   ------------------------------------------------------------------------ */

type Mode = "approve" | "requestCorrection" | "reject" | null;

export default function AdminDossier() {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const { id } = useParams();
  const { state } = useDemo();
  const admin = useAdminSession();
  const app = findApplication(state, id);
  const action = useAction((s) => findApplication(s, id) ?? null);
  const [checklist, setChecklist] = useState<Checklist>(() => app?.checklist ?? EMPTY_CHECKLIST);
  const [mode, setMode] = useState<Mode>(null);
  const [reason, setReason] = useState("");
  const [sections, setSections] = useState<CorrectionSection[]>([]);
  const [error, setError] = useState<string>();

  if (!app) {
    return (
      <>
        <h1 className="text-h1 font-semibold text-foreground">{t("admin.dossier.notFound")}</h1>
        <Link to={ADMIN.applications} className="mt-4 inline-flex items-center gap-2 text-primary underline-offset-4 hover:underline">
          <ArrowLeft className="size-4 rtl:-scale-x-100" aria-hidden="true" />
          {t("admin.dossier.back")}
        </Link>
      </>
    );
  }

  const todayISO = toISODate(today());
  const live = applicationProfile(state, app);
  const snapshot = app.snapshots.at(-1) ?? null;
  const submitted = snapshot ? { ...snapshot.profile, photoUrl: live?.photoUrl } : live;
  const general = snapshot?.general ?? app.general;
  const identity = snapshot?.identity ?? app.identity;
  const passed = passedAttempt(app.quiz);
  const requirements = submitted ? applicationRequirements({ ...app, general, identity }, submitted, todayISO) : [];
  const missing = requirements.filter((r) => !r.ok);
  const expired = documentExpired(identity, todayISO);
  const changes = live ? criticalChanges(app, live) : [];
  const reviewing = app.status === "inReview";
  const allChecked = CHECK_IDS.every((c) => checklist[c]);
  const name = `${general.legalFirstName} ${general.legalLastName}`.trim();

  const run = (decision: Parameters<typeof action.run>[0]) => {
    if (action.run(decision)) {
      setMode(null);
      setReason("");
      setSections([]);
      setError(undefined);
    }
  };

  const decide = () => {
    if (!admin || !mode) return;
    const at = new Date().toISOString();
    if (mode === "approve") {
      if (!allChecked) return setError(t("admin.decision.allChecks"));
      if (!passed) return setError(t("admin.decision.quizMissing"));
      return run({ type: "adminDecide", applicationId: app.id, decision: { action: "approve", at, adminId: admin.id, checklist } });
    }
    if (reason.trim().length < 3) return setError(t("admin.decision.reasonRequired"));
    if (mode === "requestCorrection") {
      if (sections.length === 0) return setError(t("admin.decision.sectionsRequired"));
      return run({
        type: "adminDecide",
        applicationId: app.id,
        decision: { action: "requestCorrection", at, adminId: admin.id, reason: reason.trim(), sections, checklist, todayISO },
      });
    }
    return run({ type: "adminDecide", applicationId: app.id, decision: { action: "reject", at, adminId: admin.id, reason: reason.trim(), checklist } });
  };

  return (
    <>
      <Helmet>
        <title>
          {t("common.appName")} — {name || app.id}
        </title>
      </Helmet>
      <Link to={ADMIN.applications} className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm text-primary underline-offset-4 hover:underline">
        <ArrowLeft className="size-4 rtl:-scale-x-100" aria-hidden="true" />
        {t("admin.dossier.back")}
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-h1 font-semibold text-foreground md:text-h1-lg">
          <bdi>{name || app.id}</bdi>
        </h1>
        <StatusPill app={app} />
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        {app.isDemoFixture ? t("admin.applications.fictional") : t("admin.applications.thisDevice")}
        {snapshot ? ` · ${t("admission.hub.version", { v: snapshot.version })} · ${formatDate(snapshot.submittedAt.slice(0, 10), lng)}` : ""}
      </p>

      <div className="mt-8 grid gap-8 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-10">
          {/* --------------------------------------------- private info */}
          <section aria-labelledby="d-private" className="rounded-3xl bg-card p-5 shadow-card">
            <h2 id="d-private" className="text-title font-semibold text-foreground">
              {t("admin.dossier.private")}
            </h2>
            <dl className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
              <Fact label={t("admission.general.firstName")} value={general.legalFirstName} />
              <Fact label={t("admission.general.lastName")} value={general.legalLastName} />
              <Fact
                label={t("admission.general.birthDate")}
                value={general.birthDate ? `${formatDate(general.birthDate, lng)} · ${t("admin.dossier.age", { n: completedYears(general.birthDate, todayISO) })}` : ""}
              />
              <Fact label={t("admission.general.phone")} value={general.phone} ltr />
              <Fact label={t("admission.general.email")} value={general.email} ltr />
              <Fact label={t("admin.dossier.publish")} value={snapshot?.publishAfterApproval ? t("admin.dossier.publishYes") : t("admin.dossier.publishNo")} />
            </dl>
            <p className="mt-4 text-sm text-muted-foreground">{t("admin.dossier.phoneNote")}</p>
          </section>

          {/* ------------------------------------------------- identity */}
          <section aria-labelledby="d-identity">
            <h2 id="d-identity" className="text-title font-semibold text-foreground">
              {t("admin.dossier.identity")}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {identity.documentType ? t(`admission.identity.type.${identity.documentType}`) : t("admission.identity.missing")}
              {expired ? ` · ${t("admin.dossier.expired")}` : ""}
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {slotsFor(identity.documentType).map((slot) => {
                const s = getSpecimen(identity[slot]);
                return (
                  <figure key={slot} className="rounded-2xl bg-card p-3 shadow-card">
                    {s ? <Specimen specimen={s} className="rounded-xl" /> : <div className="grid aspect-[3/2] place-items-center rounded-xl bg-muted text-sm text-muted-foreground">{t("admission.identity.missing")}</div>}
                    <figcaption className="mt-2 text-sm text-foreground">
                      {slot === "selfie" ? t("admission.identity.selfieTitle") : t(`admission.identity.slot.${slot}`)}
                    </figcaption>
                  </figure>
                );
              })}
            </div>
            <p className="mt-3 text-sm text-muted-foreground">{t("admin.dossier.manualCompare")}</p>
          </section>

          {/* ----------------------------------------------------- quiz */}
          <section aria-labelledby="d-quiz">
            <h2 id="d-quiz" className="text-title font-semibold text-foreground">
              {t("admin.dossier.quiz")}
            </h2>
            {app.quiz.length === 0 ? (
              <p className="mt-2 text-base text-muted-foreground">{t("admin.dossier.noQuiz")}</p>
            ) : (
              <ul className="mt-3 divide-y divide-border rounded-3xl bg-card shadow-card">
                {app.quiz.map((a, i) => (
                  <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                    <span className="text-base text-foreground">
                      {t("admin.dossier.attempt", { n: i + 1 })} · {t("admission.quiz.score", { score: a.score, total: QUIZ_LENGTH })}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {a.passed ? t("admission.quiz.passedShort") : a.criticalOk ? t("admission.quiz.failedShort") : t("admin.dossier.criticalMissed")}
                      {" · "}
                      {formatDate(a.submittedAt.slice(0, 10), lng)} · {a.bankVersion}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* ------------------------------------------- requirements */}
          <section aria-labelledby="d-req">
            <h2 id="d-req" className="text-title font-semibold text-foreground">
              {t("admin.dossier.requirements")}
            </h2>
            {app.isDemoFixture && app.status === "approved" && missing.length > 0 && (
              <p className="mt-2 text-sm text-muted-foreground">{t("admin.dossier.requirementsLegacy")}</p>
            )}
            {missing.length === 0 ? (
              <p className="mt-2 flex items-center gap-2 text-base text-foreground">
                <Check className="size-4 text-primary" aria-hidden="true" />
                {t("admin.dossier.requirementsOk")}
              </p>
            ) : (
              <ul className="mt-2 space-y-1">
                {missing.map((r) => (
                  <li key={r.id} className="flex items-center gap-2 text-base text-foreground">
                    <X className="size-4 text-destructive" aria-hidden="true" />
                    {t(`admission.requirement.${r.id}`)}
                  </li>
                ))}
              </ul>
            )}
            {changes.length > 0 && (
              <p className="mt-3 text-sm text-foreground">
                {t("admin.dossier.liveChanges", { list: formatList(changes.map((c) => t(`admission.changes.kind.${c}`)), lng) })}
              </p>
            )}
          </section>

          {/* --------------------------------------------- public preview */}
          {submitted && (
            <section aria-labelledby="d-preview" className="rounded-3xl bg-background">
              <h2 id="d-preview" className="text-title font-semibold text-foreground">
                {t("admin.dossier.preview")}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">{t("admin.dossier.previewNote")}</p>
              <div className="mt-4 rounded-3xl border border-border p-4 md:p-6">
                <SitterProfileView sitter={submitted} hasCriteria={false} reasons={[]} mismatches={[]} petName={null} headingLevel="h2" />
              </div>
            </section>
          )}

          {/* --------------------------------------------------- history */}
          <section aria-labelledby="d-history">
            <h2 id="d-history" className="text-title font-semibold text-foreground">
              {t("admission.hub.history")}
            </h2>
            <ol className="mt-3 space-y-3">
              {[...app.history].reverse().map((e) => (
                <li key={e.id} className="border-b border-border pb-3">
                  <p className="text-base font-medium text-foreground">
                    {t(`admission.event.${e.action}`)}
                    <span className="font-normal text-muted-foreground">
                      {" "}
                      · {t(`admission.status.${e.from}`)} → {t(`admission.status.${e.to}`)}
                    </span>
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {formatDate(e.at.slice(0, 10), lng)} ·{" "}
                    {e.actor.kind === "admin"
                      ? <bdi>{getDemoAdmin(e.actor.id)?.name}</bdi>
                      : e.actor.kind === "sitter"
                        ? t("admin.dossier.bySitter")
                        : t("admin.dossier.bySystem")}
                    {e.snapshotVersion ? ` · ${t("admission.hub.version", { v: e.snapshotVersion })}` : ""}
                  </p>
                  {e.sections.length > 0 && (
                    <p className="text-sm text-foreground">{formatList(e.sections.map((s) => t(`admission.section.${s}`)), lng)}</p>
                  )}
                  {e.reason && <p className="mt-1 whitespace-pre-line text-sm text-foreground">{e.reason}</p>}
                </li>
              ))}
            </ol>
          </section>
        </div>

        {/* ------------------------------------------------- decision rail */}
        <aside aria-labelledby="d-decision" className="xl:sticky xl:top-6 xl:self-start">
          <div className="space-y-5 rounded-3xl bg-card p-5 shadow-card">
            <h2 id="d-decision" className="text-title font-semibold text-foreground">
              {t("admin.dossier.decision")}
            </h2>

            {app.status === "submitted" && admin && (
              <Button
                className="w-full"
                onClick={() => run({ type: "adminDecide", applicationId: app.id, decision: { action: "startReview", at: new Date().toISOString(), adminId: admin.id } })}
              >
                {t("admin.decision.startReview")}
              </Button>
            )}

            {reviewing && (
              <>
                <fieldset>
                  <legend className="text-sm font-medium text-foreground">{t("admin.dossier.checklist")}</legend>
                  <ul className="mt-3 space-y-2.5">
                    {CHECK_IDS.map((c) => (
                      <li key={c}>
                        <label className="flex cursor-pointer items-start gap-3 text-[0.9375rem] leading-snug text-foreground">
                          <Checkbox
                            className="mt-0.5"
                            checked={checklist[c]}
                            onCheckedChange={(v) => {
                              setChecklist((list) => ({ ...list, [c]: v === true }));
                              setError(undefined);
                            }}
                          />
                          {t(`admin.check.${c}`)}
                        </label>
                      </li>
                    ))}
                  </ul>
                </fieldset>

                <div role="radiogroup" aria-label={t("admin.dossier.decision")} className="grid gap-2">
                  {(["approve", "requestCorrection", "reject"] as const).map((m) => (
                    <Button
                      key={m}
                      role="radio"
                      aria-checked={mode === m}
                      variant={mode === m ? "default" : "outline"}
                      className={mode !== m && m === "reject" ? "text-brand hover:bg-brand-soft hover:text-brand" : undefined}
                      onClick={() => {
                        setMode(m);
                        setError(undefined);
                      }}
                    >
                      {t(`admin.decision.${m}`)}
                    </Button>
                  ))}
                </div>

                {mode === "requestCorrection" && (
                  <fieldset>
                    <legend className="text-sm font-medium text-foreground">{t("admin.decision.sections")}</legend>
                    <ul className="mt-2 grid grid-cols-2 gap-2">
                      {CORRECTION_SECTIONS.map((s) => (
                        <li key={s}>
                          <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
                            <Checkbox
                              checked={sections.includes(s)}
                              onCheckedChange={(v) => setSections((list) => (v === true ? [...list, s] : list.filter((x) => x !== s)))}
                            />
                            {t(`admission.section.${s}`)}
                          </label>
                        </li>
                      ))}
                    </ul>
                  </fieldset>
                )}

                {(mode === "requestCorrection" || mode === "reject") && (
                  <label className="block">
                    <span className="text-sm font-medium text-foreground">{t("admin.decision.reasonForSitter")}</span>
                    <Textarea className="mt-1" rows={4} value={reason} onChange={(e) => setReason(e.target.value)} />
                  </label>
                )}

                {mode === "approve" && (
                  <p className="text-sm text-muted-foreground">
                    {snapshot?.publishAfterApproval ? t("admin.decision.willPublish") : t("admin.decision.willNotPublish")}
                  </p>
                )}

                {mode && (
                  <Button className="w-full" onClick={decide} aria-disabled={mode === "approve" && (!allChecked || !passed) ? true : undefined}>
                    {t(`admin.decision.confirm.${mode}`)}
                  </Button>
                )}
              </>
            )}

            {app.status === "approved" && (
              <p className="text-sm text-muted-foreground">
                {app.suspension
                  ? reinstateEligible(app, live ?? submitted!)
                    ? t("admin.dossier.suspendedEligible")
                    : t("admin.sitters.notEligible")
                  : t("admin.dossier.approvedNote")}{" "}
                <Link to={ADMIN.sitters} className="text-primary underline-offset-4 hover:underline">
                  {t("admin.nav.sitters")}
                </Link>
              </p>
            )}

            {!reviewing && app.status !== "submitted" && app.status !== "approved" && (
              <p className="text-sm text-muted-foreground">{t(`admin.dossier.waiting.${app.status}`)}</p>
            )}

            {error && (
              <p role="alert" className="text-sm font-medium text-destructive">
                {error}
              </p>
            )}
            <SaveFeedback save={action.save} onRetry={action.retry} />
          </div>
        </aside>
      </div>
    </>
  );
}

function Fact({ label, value, ltr = false }: { label: string; value: string; ltr?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="break-words text-base text-foreground" dir={ltr ? "ltr" : undefined}>
        {value || "—"}
      </dd>
    </div>
  );
}

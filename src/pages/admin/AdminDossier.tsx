import PersonPortrait from "@/components/shared/PersonPortrait";
import { Assignee, InternalNote, Waiting } from "./ReviewTeam";
import { useCommands } from "./shortcut-context";
import { applicationQueue, matchesStatus, nextPending, rowsOf } from "./admin-rows";
import { InfoCircle, QuestionmarkBubble } from "@/components/icons/symbols";
import Disclosure, { FeedbackReveal } from "@/components/shared/Disclosure";
import { isPhotoRef } from "@/data/media-reference";
import { getMedia } from "@/utils/media";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { AlertTriangle, Check, ChevronDown, Circle, X } from "lucide-react";
import { BackControl } from "@/components/shared/BackButton";

import SidePanel from "@/components/shared/SidePanel";
import { useMediaQuery } from "@/hooks/use-mobile";
import { useDeskState } from "./desk";
import Evidence from "./Evidence";
import { ChipGroup } from "@/components/shared/Chip";
import { SaveFeedback } from "@/components/shared/SaveFeedback";
import SitterProfileView from "@/components/sitter/SitterProfileView";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { useAdminSession } from "@/data/admin-session";
import { getDemoAdmin } from "@/data/admins";
import {
  ANSWER_MARKS,
  NOTE_MAX,
  answersAllowApproval,
  evaluationProgress,
  reviewChecks,
  photoKey,
  type CheckId,
  CORRECTION_SECTIONS,
  EMPTY_CHECKLIST,
  JUSTIFICATION_MIN,
  REASON_MIN,
  applicationRequirements,
  approvalNeedsJustification,
  completedYears,
  criticalChanges,
  reinstateEligible,
  submittedAssessment,
  type AnswerEvaluation,
  type AnswerMark,
  type Checklist,
  type CorrectionSection,
} from "@/data/admission";
import { documentExpired, identityComplete, getSpecimen, slotsFor } from "@/data/identity-specimens";
import { getAssessmentQuestion } from "@/data/assessment-questions";
import { type ChoiceAttempt, type OpenAttempt } from "@/data/quiz";
import { getQuestion } from "@/data/quiz-bank";
import { localized } from "@/data/types";
import type { AppLocale } from "@/i18n";

import { cn } from "@/lib/utils";
import { applicationProfile, findApplication } from "@/data/repository";
import { useAction } from "@/hooks/use-action";
import { useAppLocale } from "@/hooks/use-locale";
import { useDemo } from "@/state/demo/context";
import { formatDate, formatFullDate, toISODate, today } from "@/utils/dates";
import { formatList } from "@/utils/format";

import Contact from "./Contact";
import { accountFor } from "@/data/directory";
import AdminConfirm from "./AdminConfirm";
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

   The assessment is READ here, never passed or failed. The ten written
   answers are evaluated one by one by the reviewer — satisfactory, to
   clarify, dangerous, with a private note — and each evaluation is saved as
   it is made. An approval needs all ten read and none judged dangerous; an
   application with a dangerous answer is refused or sent back, with a
   reason. Applications made with the earlier multiple-choice questionnaire
   show it as it was, and approving one after a critical mistake still needs
   a justification. Naming « assessment » in a correction grants one new
   attempt. The applicant sees none of this.
   ------------------------------------------------------------------------ */

type Mode = "approve" | "requestCorrection" | "reject" | null;

/** A prerequisite of the chosen decision, met or not — said in words and by
    the shape of the mark, never by colour alone. */
function Prereq({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  const { t } = useTranslation();
  return (
    <li className="flex items-start gap-2.5 text-sm leading-snug text-foreground">
      {ok ? (
        <Check className="mt-px size-4 shrink-0 text-success" aria-hidden="true" />
      ) : (
        <Circle className="mt-px size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      )}
      <span>
        {children}
        <span className="sr-only"> — {ok ? t("admin.decision.met") : t("admin.decision.unmet")}</span>
      </span>
    </li>
  );
}

function UnavailablePhoto({ source }: { source?: string }) {
  const { t } = useTranslation();
  const [missing, setMissing] = useState<string>();
  useEffect(() => {
    if (!source || !isPhotoRef(source)) return;
    let active = true;
    void getMedia(source).then((blob) => {
      if (active && !blob) setMissing(source);
    });
    return () => {
      active = false;
    };
  }, [source]);
  return !source || missing === source ? <p>{t("ops.photo")}</p> : null;
}

export default function AdminDossier() {
  const { id } = useParams();
  return <DossierContent key={id} />;
}
function DossierContent() {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const { id } = useParams();
  const { state } = useDemo();
  const admin = useAdminSession();
  const app = findApplication(state, id);
  const action = useAction((s) => findApplication(s, id) ?? null);
  const location = useLocation();
  const [worklist] = useDeskState("applications:list", "");
  const list = location.state?.list ?? worklist;
  const scope = "dossier:" + id + ":" + app?.snapshots.at(-1)?.version + ":";
  // Keep the position at entry. Starting the review can remove this row
  // from the "submitted" filter and marking an answer can move it in a sort.
  const [finished, setFinished] = useState(false);
  const visible = useMemo(() => applicationQueue(rowsOf(state), new URLSearchParams(list), lng, t).shown, [state, list, lng, t]);
  const [inOrder] = useState(() => visible.map((row) => row.app.id));
  const pending = visible.filter((row) => matchesStatus(row.app, "process")).map((row) => row.app.id);
  const remaining = nextPending(inOrder, id, pending);
  const [checklist, setChecklist] = useDeskState<Checklist>(scope + "checks", app?.checklist ?? EMPTY_CHECKLIST);
  const [mode, setMode] = useDeskState<Mode>(scope + "mode", null);
  const [reason, setReason] = useDeskState(scope + "reason:" + mode, "");
  const [sections, setSections] = useDeskState<CorrectionSection[]>(scope + "sections", []);
  const [justification, setJustification] = useDeskState(scope + "justification", "");
  const [section, select] = useDeskState(scope + "section", "summary");
  const [actor, setActor] = useDeskState(scope + "actor", "");
  const [version, setVersion] = useDeskState(scope + "version", "");
  const [preview, setPreview] = useDeskState(scope + "preview", "submitted");
  const wide = useMediaQuery("(min-width: 1024px)");
  const [panel, setPanel] = useDeskState(scope + (wide ? "rail" : "sheet"), wide);
  const opener = useRef<HTMLButtonElement>(null);
  const [error, setError] = useState<string>();
  const [confirming, setConfirming] = useState(false);

  const navigate = useNavigate();
  const move = (target?: string) => {
    if (target) navigate(ADMIN.applications + "/" + target, { replace: true, state: { list } });
  };
  useCommands({
    next: () => move(remaining[0]),
    previous: () => move(nextPending([...inOrder].reverse(), id, pending)[0]),
    close: panel ? () => setPanel(false) : () => navigate(ADMIN.applications + (list ? "?" + list : "")),
  });
  if (!app) {
    return (
      <>
        <h1 className="text-h1 font-semibold text-foreground">{t("admin.dossier.notFound")}</h1>
        <BackControl to={ADMIN.applications} label={t("admin.dossier.back")} className="mt-4" />
      </>
    );
  }

  const accountId = accountFor(state, app.sitterId);
  const todayISO = toISODate(today());
  const live = applicationProfile(state, app);
  const snapshot = app.snapshots.at(-1) ?? null;
  const samePhoto = snapshot?.photoKey && snapshot.photoKey === photoKey(live?.photoUrl);
  const submitted = snapshot ? { ...snapshot.profile, photoUrl: snapshot.photoRef ?? (samePhoto ? live?.photoUrl : undefined) } : null;
  const general = snapshot?.general ?? app.general;
  const identity = snapshot?.identity ?? app.identity;
  const assessed = submittedAssessment(app);
  const needsJustification = approvalNeedsJustification(app);
  const requirements = submitted ? applicationRequirements({ ...app, general, identity }, submitted, todayISO) : [];
  const missing = requirements.filter((r) => !r.ok);
  const expires = getSpecimen(identity.front)?.expiresOn;
  const expired = documentExpired(identity, todayISO);
  // Compare against the version being inspected, even on a first submission.
  const changes = live && snapshot ? criticalChanges({ ...app, approvedVersion: snapshot.version }, live) : [];
  const reviewing = app.status === "inReview";
  const checks = reviewChecks(app);
  const ticked = checks.filter((c) => checklist[c]).length;
  const allChecked = ticked === checks.length;
  const name = `${general.legalFirstName} ${general.legalLastName}`.trim() || live?.publicName || app.id;
  const showPreview = Boolean(submitted && snapshot?.scope !== "assessmentIdentity");
  const reasonOk = reason.trim().length >= REASON_MIN;
  const evaluated = evaluationProgress(app);
  const justificationOk = !needsJustification || justification.trim().length >= JUSTIFICATION_MIN;

  const entries = {
    summary: t("ops.summary"),
    identity: t("ops.identity"),
    documents: t("ops.documents"),
    assessment: t("admin.dossier.assessment"),
    checks: t("ops.checks"),
    ...(showPreview ? { profile: t("ops.profile") } : {}),
    history: t("admission.hub.history"),
  };
  const latest = [...app.history]
    .reverse()
    .find((e) => ["approve", "reject", "requestCorrection", "suspend", "reinstate"].includes(e.action));
  const checkSection = (c: CheckId) =>
    c === "assessmentReviewed"
      ? "assessment"
      : c === "identityConsistent"
        ? "identity"
        : c === "documentReadable" || c === "faceComparison"
          ? "documents"
          : "profile";
  const jump = (key: string) => {
    select(key);
    document.getElementById("admin-main")?.scrollTo(0, 0);
    requestAnimationFrame(() => document.querySelector<HTMLElement>("#d-content h2")?.focus({ preventScroll: true }));
  };
  const actorName = (e: (typeof app.history)[number]) =>
    e.actor.kind === "admin"
      ? (getDemoAdmin(e.actor.id)?.name ?? e.actor.id)
      : t(e.actor.kind === "sitter" ? "admin.dossier.bySitter" : "admin.dossier.bySystem");
  const history = [...app.history].reverse().sort((a, b) => b.at.localeCompare(a.at));
  const filters = (label: string, values: string[], value: string, change: (next: string) => void) => (
    <select
      className="min-h-11 max-w-full rounded-xl bg-card px-3 text-sm"
      aria-label={label}
      value={value}
      onChange={(e) => change(e.target.value)}
    >
      <option value="">{label}</option>
      {[...new Set(values)].map((x) => (
        <option key={x}>{x}</option>
      ))}
    </select>
  );
  /* Checks, then — once everything the decision needs is there — the
     confirmation dialog, which writes it (ADM-R07). The domain refuses an
     incomplete decision anyway; this says why before it is tried. */
  const review = () => {
    if (!admin || !mode) return;
    if (mode === "approve") {
      if (!allChecked) return setError(t("admin.decision.allChecks"));
      if (!assessed) return setError(t("admin.decision.quizMissing"));
      if (!answersAllowApproval(app))
        return setError(t(evaluated?.dangerous ? "admin.decision.answersDangerous" : "admin.decision.answersUnread"));
      if (!justificationOk) return setError(t("admin.decision.justificationRequired", { min: JUSTIFICATION_MIN }));
    } else {
      if (mode === "requestCorrection" && sections.length === 0) return setError(t("admin.decision.sectionsRequired"));
      if (!reasonOk) return setError(`${t("admin.decision.reasonRequired")} ${t("admin.decision.reasonMin", { min: REASON_MIN })}`);
    }
    setError(undefined);
    setConfirming(true);
  };

  const write = (decision: Extract<import("@/state/demo/reducer").DemoAction, { type: "adminDecide" }>) => {
    if (!action.run(decision)) return false;
    if (["approve", "requestCorrection", "reject"].includes(decision.decision.action)) {
      setFinished(true);
      setPanel(false);
      document.getElementById("admin-main")?.scrollTo(0, 0);
    }
    setMode(null);
    setReason("");
    setSections([]);
    setJustification("");
    setError(undefined);
    return true;
  };

  const decide = () => {
    if (!admin || !mode) return false;
    const at = new Date().toISOString();
    if (mode === "approve") {
      return write({
        type: "adminDecide",
        applicationId: app.id,
        decision: {
          action: "approve",
          at,
          adminId: admin.id,
          checklist,
          justification: needsJustification ? justification.trim() : undefined,
        },
      });
    }
    if (mode === "requestCorrection") {
      return write({
        type: "adminDecide",
        applicationId: app.id,
        decision: { action: "requestCorrection", at, adminId: admin.id, reason: reason.trim(), sections, checklist, todayISO },
      });
    }
    return write({
      type: "adminDecide",
      applicationId: app.id,
      decision: { action: "reject", at, adminId: admin.id, reason: reason.trim(), checklist },
    });
  };

  /* An evaluation is the reviewer's working note, not a decision: it leaves
     the decision being prepared beside it as it is. */
  const evaluate = (questionId: string, mark: AnswerMark, note: string) =>
    Boolean(
      admin &&
        action.run({
          type: "adminDecide",
          applicationId: app.id,
          decision: { action: "evaluate", at: new Date().toISOString(), adminId: admin.id, questionId, mark, note },
        }),
    );

  const manual = (items: readonly CheckId[]) => (
    <fieldset>
      <legend className="flex w-full items-baseline justify-between gap-3 text-sm font-medium text-foreground">
        {t("admin.dossier.checklist")}
        <span className="font-normal tabular-nums text-muted-foreground">
          {t("admin.decision.checksCount", { done: ticked, total: checks.length })}
        </span>
      </legend>
      <ul className="mt-2">
        {items.map((c) => (
          <li key={c}>
            <label className="flex min-h-11 cursor-pointer items-start gap-3 text-ui leading-snug text-foreground">
              <Checkbox
                className="mt-0.5"
                disabled={!reviewing}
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
  );
  const blockers = [
    ...(!identityComplete(identity) ? [{ label: t("admission.identity.missing"), target: "documents" }] : []),
    ...checks.filter((c) => !checklist[c]).map((c) => ({ label: t(`admin.check.${c}`), target: checkSection(c) })),
    ...(!assessed || !answersAllowApproval(app)
      ? [
          {
            label: t(
              !assessed
                ? "admin.decision.quizMissing"
                : evaluated?.dangerous
                  ? "admin.decision.answersDangerous"
                  : "admin.decision.answersUnread",
            ),
            target: "assessment",
          },
        ]
      : []),
    ...(!justificationOk
      ? [{ label: t("admin.decision.justificationRequired", { min: JUSTIFICATION_MIN }), target: "justification" }]
      : []),
  ];
  const inspect = (target: string) => {
    if (target === "justification") {
      setPanel(true);
      setMode("approve");
      requestAnimationFrame(() => document.getElementById("approve-justification")?.focus());
      return;
    }
    if (!wide) setPanel(false);
    jump(target === "profile" && !showPreview ? "checks" : target);
  };
  const barriers = (reviewing || app.status === "submitted") && blockers.length > 0 && (
    <div className="text-sm">
      <h3 className="font-semibold">{t("ops.blockers")}</h3>
      <ul className="mt-1 list-disc space-y-1 ps-5 text-muted-foreground">
        {blockers.map((b) => (
          <li key={b.label}>
            <button className="min-h-9 text-start underline underline-offset-4" onClick={() => inspect(b.target)}>
              {b.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
  const heading = "text-title font-semibold text-foreground focus:outline-none";

  return (
    <>
      <Helmet>
        <title>
          {t("common.appName")} — {name || app.id}
        </title>
      </Helmet>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <BackControl to={ADMIN.applications + (list ? "?" + list : "")} label={t("admin.dossier.back")} />
        <Contact id={accountId} inspect context={{ kind: "application", id: app.id }} />
      </div>
      {finished && !matchesStatus(app, "process") && (
        <section className="my-3 rounded-2xl bg-card p-4 shadow-card" aria-live="polite">
          {remaining.length ? (
            <Button asChild>
              <Link replace state={{ list }} to={ADMIN.applications + "/" + remaining[0]}>
                {t("desk.next")} · {t("desk.left", { n: remaining.length })}
              </Link>
            </Button>
          ) : (
            <h2 className="text-title font-semibold">{t("desk.done")}</h2>
          )}
        </section>
      )}
      <header className="sticky top-0 z-20 bg-background py-2">
        <div className="flex flex-wrap items-center gap-2">
          <PersonPortrait lazy name={name} photoUrl={submitted?.photoUrl} className="size-10 shrink-0" />
          <h1 className="min-w-0 max-w-full truncate text-title font-semibold">
            <bdi>{name}</bdi>
          </h1>
          <StatusPill app={app} />
          {snapshot && <span className="text-sm">{t("admission.hub.version", { v: snapshot.version })}</span>}
          <Button ref={opener} className="ms-auto" aria-expanded={panel} onClick={() => setPanel(!panel)}>
            {t("admin.dossier.decision")}
          </Button>
        </div>
        <nav className="mt-2 flex gap-1 overflow-x-auto" aria-label={t("admin.dossier.index")}>
          {Object.entries(entries).map(([key, label]) => (
            <button
              key={key}
              className="min-h-11 shrink-0 rounded-full px-3 text-sm aria-[current=page]:bg-card aria-[current=page]:font-semibold aria-[current=page]:text-primary aria-[current=page]:shadow-pill focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              aria-current={section === key ? "page" : undefined}
              onClick={() => jump(key)}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>
      <div className={cn("mt-4 grid items-start gap-5", wide && panel && "lg:grid-cols-[minmax(0,1fr)_minmax(17rem,29%)]")}>
        <div id="d-content" className="min-w-0 space-y-5">
          {section === "summary" && (
            <section className="space-y-5">
              <h2 tabIndex={-1} className={heading}>
                {t("ops.summary")}
              </h2>
              <Assignee app={app} />
              {matchesStatus(app, "process") && snapshot?.submittedAt && <Waiting at={snapshot.submittedAt} />}
              <div className="divide-y divide-border rounded-2xl bg-card px-4 shadow-card">
                {[
                  ["checks", t("ops.complete"), missing.length || !submitted ? "wait" : "ok"],
                  ["identity", entries.identity, checklist.identityConsistent ? "ok" : "review"],
                  [
                    "documents",
                    entries.documents,
                    !identityComplete(identity)
                      ? "block"
                      : expired || !checklist.documentReadable || !checklist.faceComparison
                        ? "review"
                        : "ok",
                  ],
                  [
                    "assessment",
                    entries.assessment +
                      (evaluated ? " · " + t("admin.dossier.answersRead", { done: evaluated.read, total: evaluated.total }) : ""),
                    !assessed || evaluated?.dangerous
                      ? "block"
                      : !answersAllowApproval(app) || !checklist.assessmentReviewed
                        ? "review"
                        : "ok",
                  ],
                  [
                    "checks",
                    t("admin.dossier.checklist") + " · " + ticked + "/" + checks.length,
                    allChecked ? "ok" : reviewing ? "review" : "wait",
                  ],
                  ...(showPreview && changes.length ? [["profile", t("ops.profile"), "review"]] : []),
                ].map(([key, label, status]) => (
                  <button
                    key={label}
                    onClick={() => jump(key)}
                    className="flex min-h-14 w-full items-center justify-between gap-3 py-2 text-start text-sm hover:underline"
                  >
                    {label}
                    <span
                      className={cn(
                        "font-medium",
                        status === "block" ? "text-destructive" : status === "ok" ? "text-success" : "text-primary",
                      )}
                    >
                      {t(`ops.${status}`)}
                    </span>
                  </button>
                ))}
              </div>
              {(!panel || !reviewing) && barriers}
              <p className="break-all text-sm text-muted-foreground">
                {t("ops.id")} · <bdi>{app.id}</bdi>
              </p>
              <InternalNote id={app.id} />
              <button onClick={() => jump("history")} className="min-h-11 text-start font-medium text-primary underline">
                {t("ops.latest")} ·{" "}
                {latest
                  ? t(`admission.event.${latest.action}`) + " · " + formatDate(latest.at.slice(0, 10), lng)
                  : t("admin.overview.noDecisions")}
              </button>
            </section>
          )}
          {section === "identity" && (
            <section aria-labelledby="d-private" className="rounded-2xl bg-card p-5 shadow-card">
              <h2 id="d-private" tabIndex={-1} className={heading}>
                {t("admin.dossier.private")}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">{t("admin.dossier.privateNote")}</p>
              <dl className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
                <Fact label={t("admission.general.firstName")} value={general.legalFirstName} />
                <Fact label={t("admission.general.lastName")} value={general.legalLastName} />
                <Fact
                  label={t("admission.general.birthDate")}
                  value={
                    general.birthDate
                      ? `${formatFullDate(general.birthDate, lng)} · ${t("admin.dossier.age", { n: completedYears(general.birthDate, todayISO) })}`
                      : ""
                  }
                />
                <Fact label={t("admission.general.phone")} value={general.phone} ltr />
                <Fact label={t("admission.general.email")} value={general.email} ltr />
              </dl>
              <p className="mt-4 text-sm text-muted-foreground">{t("admin.dossier.phoneNote")}</p>
            </section>
          )}

          {section === "documents" && (
            <section aria-labelledby="d-identity">
              <h2 id="d-identity" tabIndex={-1} className={heading}>
                {t("admin.dossier.identity")}
              </h2>
              <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(12rem,35%)]">
                <dl className="space-y-3 break-words rounded-2xl bg-card p-4 shadow-card lg:sticky lg:top-36 lg:col-start-2 lg:row-start-1">
                  <Fact label={t("desk.declared")} value={name} />
                  <Fact label={t("admission.general.birthDate")} value={general.birthDate ? formatFullDate(general.birthDate, lng) : ""} />
                  <Fact
                    label={t("desk.docType")}
                    value={identity.documentType ? t(`admission.identity.type.${identity.documentType}`) : t("admission.identity.missing")}
                  />
                  <Fact
                    label={t("desk.expires")}
                    value={expires ? formatFullDate(expires, lng) + (expired ? " · " + t("admin.dossier.expired") : "") : ""}
                  />
                </dl>
                <div className="grid min-w-0 gap-4">
                  {slotsFor(identity.documentType)
                    .sort((a, b) => Number(a === "back") - Number(b === "back"))
                    .map((slot) => {
                      const s = getSpecimen(identity[slot]);
                      const slotLabel =
                        slot === "front" && identity.documentType === "passport"
                          ? t("admission.identity.slot.page")
                          : t(`admission.identity.slot.${slot}`);
                      return (
                        <figure key={slot} className="rounded-2xl bg-card p-3 shadow-card">
                          {s ? (
                            <Evidence sample={s} title={slotLabel} />
                          ) : (
                            <div className="grid aspect-[3/2] place-items-center rounded-lg bg-muted text-sm text-muted-foreground">
                              {t("admission.identity.missing")}
                            </div>
                          )}
                          <figcaption className="mt-2 space-y-0.5 text-sm">
                            <span className="block font-medium text-foreground">
                              {slot === "selfie" ? t("admission.identity.selfieTitle") : slotLabel}
                            </span>
                            {s?.expiresOn && (
                              <span className="block text-foreground">
                                {t("admission.identity.expires", { date: formatFullDate(s.expiresOn, lng) })}
                                {s.expiresOn < todayISO ? ` · ${t("admin.dossier.expired")}` : ""}
                              </span>
                            )}
                            {s && (
                              <span className="flex items-start gap-1.5 text-muted-foreground">
                                <InfoCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                                {t("admin.dossier.specimen")}
                              </span>
                            )}
                          </figcaption>
                        </figure>
                      );
                    })}
                </div>
              </div>
              <p className="mt-3 text-sm text-muted-foreground">{t("admin.dossier.manualCompare")}</p>
            </section>
          )}

          {section === "assessment" && (
            <Assessment
              app={app}
              assessedId={assessed?.id ?? null}
              locale={lng}
              headingClass={heading}
              onEvaluate={reviewing && admin ? evaluate : null}
            >
              <SaveFeedback save={action.save} onRetry={action.retry} />
            </Assessment>
          )}

          {/* ------------------------------------------- requirements */}
          {section === "checks" && (
            <section className="space-y-4" aria-labelledby="d-req">
              <h2 id="d-req" tabIndex={-1} className={heading}>
                {t("admin.dossier.requirements")}
              </h2>
              {app.isDemoFixture && app.status === "approved" && missing.length > 0 && (
                <p className="mt-2 text-sm text-muted-foreground">{t("admin.dossier.requirementsLegacy")}</p>
              )}
              {missing.length === 0 ? (
                <p className="mt-2 flex items-center gap-2 text-base text-foreground">
                  <Check className="size-4 text-success" aria-hidden="true" />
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
                  {t("admin.dossier.liveChanges", {
                    list: formatList(
                      changes.map((c) => t(`admission.changes.kind.${c}`)),
                      lng,
                    ),
                  })}
                </p>
              )}
              {manual(checks)}
              {(!panel || !reviewing) && barriers}
            </section>
          )}
          {section === "profile" && showPreview && submitted && (
            <section>
              <h2 tabIndex={-1} className={heading}>
                {t("ops.profile")}
              </h2>
              <div className="my-3 flex flex-wrap gap-2">
                {(live ? ["submitted", "current", "compare"] : ["submitted"]).map((key) => (
                  <Button
                    key={key}
                    aria-pressed={preview === key}
                    variant={preview === key ? "default" : "outline"}
                    onClick={() => setPreview(key)}
                  >
                    {t(`ops.${key}`)}
                  </Button>
                ))}
              </div>
              <Contact id={accountId} context={{ kind: "profile", id: app.sitterId }} />
              {preview === "compare" && changes.length > 0 && (
                <p>
                  {t("admin.dossier.liveChanges", {
                    list: formatList(
                      changes.map((c) => t(`admission.changes.kind.${c}`)),
                      lng,
                    ),
                  })}
                </p>
              )}
              <div className={cn("grid gap-4", preview === "compare" && "xl:grid-cols-2")}>
                {(preview === "compare" ? ["submitted", "current"] : [preview]).map((key) => (
                  <div
                    key={key}
                    className="min-w-0 rounded-xl border border-border p-3 [overflow-wrap:anywhere] [&_[data-facts]]:grid-cols-2"
                  >
                    <h3 className="mb-2 font-semibold">{t(`ops.${key}`)}</h3>
                    {key === "submitted" && snapshot?.photoKey && <UnavailablePhoto source={submitted.photoUrl} />}
                    <SitterProfileView
                      sitter={key === "current" && live ? live : submitted}
                      hasCriteria={false}
                      reasons={[]}
                      mismatches={[]}
                      petName={null}
                      headingLevel="h2"
                    />
                  </div>
                ))}
              </div>
            </section>
          )}
          {section !== "checks" &&
            checks.some((c) => checkSection(c) === section) &&
            manual(checks.filter((c) => checkSection(c) === section))}
          {section === "history" && (
            <section>
              <h2 tabIndex={-1} className={heading}>
                {entries.history}
              </h2>
              <div className="my-3 flex flex-wrap gap-2">
                {filters(t("ops.actors"), history.map(actorName), actor, setActor)}
                {filters(
                  t("ops.versions"),
                  history.flatMap((e) => (e.snapshotVersion ? [String(e.snapshotVersion)] : [])),
                  version,
                  setVersion,
                )}
              </div>
              {history
                .filter((e) => (!actor || actorName(e) === actor) && (!version || String(e.snapshotVersion) === version))
                .map((e) => (
                  <details key={e.id} className="border-t border-border py-2 text-sm">
                    <summary className="min-h-11 cursor-pointer py-2 font-medium">
                      {t(`admission.event.${e.action}`)} · <bdi>{actorName(e)}</bdi> ·{" "}
                      {Number.isFinite(Date.parse(e.at)) ? new Date(e.at).toLocaleString(lng) : e.at}
                      {e.snapshotVersion && " · " + t("admission.hub.version", { v: e.snapshotVersion })}
                    </summary>
                    <p>
                      {t(`admission.status.${e.from}`)} → {t(`admission.status.${e.to}`)}
                    </p>
                    {e.sections.length > 0 && (
                      <p>
                        {formatList(
                          e.sections.map((x) => t(`admission.section.${x}`)),
                          lng,
                        )}
                      </p>
                    )}
                    <Contact id={accountId} context={{ kind: "history", id: e.id }} />
                    {e.reason && (
                      <p dir="auto" className="whitespace-pre-wrap break-words">
                        {e.reason}
                      </p>
                    )}
                  </details>
                ))}
            </section>
          )}
        </div>
        {(!wide || panel) && (
          <SidePanel
            wide={wide}
            open={panel}
            title={t("admin.dossier.decision")}
            closeLabel={t("ops.close")}
            onClose={() => setPanel(false)}
            onCloseFocus={() => opener.current?.focus()}
            className="sticky top-32 col-span-1 max-h-[calc(100dvh-10rem)] min-w-0 px-4 pt-5"
          >
            <div className="space-y-5 pb-10">
              <h2 id="d-decision" tabIndex={-1} className={cn(heading, "pe-12")}>
                {t("admin.dossier.decision")}
              </h2>

              {app.status === "submitted" && admin && (
                <Button
                  className="w-full"
                  onClick={() =>
                    write({
                      type: "adminDecide",
                      applicationId: app.id,
                      decision: { action: "startReview", at: new Date().toISOString(), adminId: admin.id },
                    })
                  }
                >
                  {t("admin.decision.startReview")}
                </Button>
              )}

              {reviewing && (
                <>
                  <details className="text-sm">
                    <summary className="min-h-11 cursor-pointer font-medium">
                      {t("admin.decision.checksCount", { done: ticked, total: checks.length })}
                    </summary>
                    {manual(checks)}
                  </details>
                  {barriers}
                  <div role="radiogroup" aria-label={t("admin.dossier.decision")} className="grid gap-2">
                    {(["approve", "requestCorrection", "reject"] as const).map((m) => (
                      <Button
                        key={m}
                        role="radio"
                        aria-checked={mode === m}
                        variant="outline"
                        className={cn(
                          "justify-start",
                          mode === m && "font-semibold shadow-[inset_0_0_0_1.5px_hsl(var(--select-outline))]",
                          m === "reject" && "text-destructive hover:bg-destructive-soft hover:text-destructive",
                        )}
                        onClick={() => {
                          setMode(m);
                          setError(undefined);
                        }}
                      >
                        {mode === m ? (
                          <Check className="size-4 shrink-0" aria-hidden="true" />
                        ) : (
                          <Circle className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                        )}
                        {t(`admin.decision.${m}`)}
                      </Button>
                    ))}
                  </div>

                  <Disclosure compact open={mode === "requestCorrection"}>
                    <fieldset>
                      <legend className="text-sm font-medium text-foreground">{t("admin.decision.sections")}</legend>
                      <ul className="mt-2 grid gap-x-3 gap-y-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                        {CORRECTION_SECTIONS.filter(
                          (s) => snapshot?.scope !== "assessmentIdentity" || s === "assessment" || s === "identity",
                        ).map((s) => (
                          <li key={s}>
                            <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-foreground">
                              <Checkbox
                                checked={sections.includes(s)}
                                onCheckedChange={(v) => {
                                  setSections((list) => (v === true ? [...list, s] : list.filter((x) => x !== s)));
                                  setError(undefined);
                                }}
                              />
                              {t(`admission.section.${s}`)}
                            </label>
                          </li>
                        ))}
                      </ul>
                    </fieldset>
                  </Disclosure>

                  <Disclosure compact open={mode === "requestCorrection" || mode === "reject"}>
                    <div className="mb-3 flex flex-wrap gap-2">
                      {(mode === "reject" ? ["safety", "conflict"] : ["unreadable", "details", "answers"]).map((key) => (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          key={key}
                          onClick={() => {
                            setReason(t(`desk.reasons.${key}`));
                            setError(undefined);
                          }}
                        >
                          {t(`desk.presets.${key}`)}
                        </Button>
                      ))}
                    </div>
                    <label className="block">
                      <span className="text-sm font-medium text-foreground">{t("admin.decision.reasonForSitter")}</span>
                      <Textarea
                        variant="soft"
                        placeholder={t("common.writeHere")}
                        className="mt-1"
                        rows={4}
                        dir="auto"
                        value={reason}
                        onChange={(e) => {
                          setReason(e.target.value);
                          setError(undefined);
                        }}
                      />
                    </label>
                  </Disclosure>

                  <Disclosure compact open={mode === "approve" && needsJustification}>
                    <label className="block">
                      <span className="text-sm font-medium text-foreground">{t("admin.decision.justification")}</span>
                      <span className="mt-0.5 block text-sm text-muted-foreground">{t("admin.decision.justificationHelp")}</span>
                      <Textarea
                        variant="soft"
                        placeholder={t("common.writeHere")}
                        className="mt-1"
                        rows={4}
                        dir="auto"
                        id="approve-justification"
                        value={justification}
                        onChange={(e) => {
                          setJustification(e.target.value);
                          setError(undefined);
                        }}
                      />
                    </label>
                  </Disclosure>

                  {mode && (
                    <div>
                      <p id="d-prereq" className="text-sm font-medium text-foreground">
                        {t("admin.decision.prereqTitle")}
                      </p>
                      <ul aria-labelledby="d-prereq" className="mt-2 space-y-1.5">
                        {mode === "approve" ? (
                          <>
                            <Prereq ok={allChecked}>{t("admin.decision.checksCount", { done: ticked, total: checks.length })}</Prereq>
                            <Prereq ok={Boolean(assessed)}>{t("admin.decision.prereqQuiz")}</Prereq>
                            {evaluated && (
                              <>
                                <Prereq ok={evaluated.read === evaluated.total}>
                                  {t("admin.decision.prereqAnswers", { done: evaluated.read, total: evaluated.total })}
                                </Prereq>
                                <Prereq ok={evaluated.dangerous === 0}>{t("admin.decision.prereqNoDanger")}</Prereq>
                              </>
                            )}
                            {needsJustification && (
                              <Prereq ok={justificationOk}>{t("admin.decision.prereqJustification", { min: JUSTIFICATION_MIN })}</Prereq>
                            )}
                          </>
                        ) : (
                          <>
                            {mode === "requestCorrection" && <Prereq ok={sections.length > 0}>{t("admin.decision.prereqSections")}</Prereq>}
                            <Prereq ok={reasonOk}>{t("admin.decision.prereqReason", { min: REASON_MIN })}</Prereq>
                          </>
                        )}
                      </ul>
                    </div>
                  )}

                  {mode === "approve" && <p className="text-sm text-muted-foreground">{t("admin.decision.staysPrivate")}</p>}

                  {mode === "requestCorrection" && sections.includes("assessment") && (
                    <p className="text-sm text-muted-foreground">{t("admin.decision.reassessNote")}</p>
                  )}

                  {mode && (
                    <Button variant={mode === "reject" ? "destructive" : "default"} className="w-full" onClick={review}>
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
                  <Link to={ADMIN.users} className="text-primary underline-offset-4 hover:underline">
                    {t("admin.nav.users")}
                  </Link>
                </p>
              )}

              {!reviewing && app.status !== "submitted" && app.status !== "approved" && (
                <p className="text-sm text-muted-foreground">{t(`admin.dossier.waiting.${app.status}`)}</p>
              )}

              <FeedbackReveal>
                {error && (
                  <p role="alert" className="text-sm font-medium text-destructive">
                    {error}
                  </p>
                )}
              </FeedbackReveal>
              {!confirming && <SaveFeedback save={action.save} onRetry={action.retry} />}
            </div>
          </SidePanel>
        )}
      </div>

      {mode && (
        <AdminConfirm
          open={confirming}
          onOpenChange={setConfirming}
          title={t(`admin.decision.confirmTitle.${mode}`)}
          subject={name || app.id}
          confirm={t(`admin.decision.confirm.${mode}`)}
          tone={mode === "reject" ? "ending" : "default"}
          /* The reason was written on the screen before: a tap confirms. */
          asked
          onConfirm={decide}
          save={action.save}
        >
          {mode === "approve" && (
            <>
              <p>{t("admin.decision.staysPrivate")}</p>
              {needsJustification && (
                <>
                  <p className="font-medium">{t("admin.decision.justification")}</p>
                  <p dir="auto" className="whitespace-pre-line border-s-2 border-border ps-3.5 text-muted-foreground">
                    {justification.trim()}
                  </p>
                </>
              )}
            </>
          )}
          {mode === "requestCorrection" && (
            <>
              <p className="font-medium">{t("admin.decision.sections")}</p>
              <ul className="list-disc space-y-0.5 ps-5">
                {sections.map((s) => (
                  <li key={s}>{t(`admission.section.${s}`)}</li>
                ))}
              </ul>
              {sections.includes("assessment") && <p>{t("admin.decision.reassessNote")}</p>}
            </>
          )}
          {mode === "reject" && <p>{t("admin.dossier.waiting.rejected")}</p>}
          {mode !== "approve" && (
            <>
              <p className="font-medium">{t("admin.decision.reasonForSitter")}</p>
              <p dir="auto" className="whitespace-pre-line border-s-2 border-border ps-3.5 text-muted-foreground">
                {reason.trim()}
              </p>
            </>
          )}
        </AdminConfirm>
      )}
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

/** The assessment as the reviewer reads it: every attempt, newest first, the
    one this version was submitted with open. States are said in words and
    icons, never by colour alone. */
function Assessment({
  app,
  assessedId,
  locale,
  headingClass,
  onEvaluate,
  children,
}: {
  app: Parameters<typeof submittedAssessment>[0];
  assessedId: string | null;
  locale: AppLocale;
  headingClass: string;
  /** Saves the reading of one answer; null while nothing is under review. */
  onEvaluate: ((questionId: string, mark: AnswerMark, note: string) => boolean) | null;
  /** What to say when saving one failed. */
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const sentWith = (id: string) => {
    const versions = app.snapshots.filter((s) => s.assessment?.id === id).map((s) => s.version);
    return versions.length > 0 ? ` · ${t("admin.dossier.sentWith", { list: versions.join(", ") })}` : "";
  };
  const evaluated = evaluationProgress(app) !== null;
  return (
    <section aria-labelledby="d-quiz">
      <h2 id="d-quiz" tabIndex={-1} className={headingClass}>
        {t("admin.dossier.assessment")}
      </h2>
      {/* An attempt at the earlier questionnaire has nothing to evaluate. */}
      {evaluated && <p className="mt-1 max-w-[64ch] text-sm text-muted-foreground">{t("admin.dossier.assessmentNote")}</p>}
      {evaluated && app.status === "submitted" && (
        <p className="mt-2 max-w-[64ch] text-sm font-medium text-foreground">{t("admin.dossier.startToEvaluate")}</p>
      )}
      {children}
      {app.quiz.length === 0 ? (
        <p className="mt-2 text-base text-muted-foreground">{t("admin.dossier.noQuiz")}</p>
      ) : (
        <ol className="mt-3 space-y-3">
          {[...app.quiz].reverse().map((attempt) => (
            <li key={attempt.id}>
              <AttemptShell
                number={app.quiz.indexOf(attempt) + 1}
                open={attempt.id === assessedId}
                summary={
                  attempt.kind === "open" ? (
                    <EvaluationSummary app={app} attempt={attempt} />
                  ) : (
                    <span className={cn(!attempt.criticalOk && "font-semibold")}>
                      {attempt.criticalOk
                        ? t("admin.dossier.noCritical")
                        : t("admin.dossier.criticalCount", { count: attempt.criticalMistakes.length })}
                    </span>
                  )
                }
                detail={
                  <>
                    {formatDate(attempt.submittedAt.slice(0, 10), locale)} ·{" "}
                    {attempt.kind === "choice" ? t("admin.dossier.earlierQuestionnaire") : attempt.bankVersion}
                    {sentWith(attempt.id)}
                  </>
                }
              >
                {attempt.kind === "open" ? (
                  <OpenAnswers
                    scope={app.id + ":" + attempt.id}
                    attempt={attempt}
                    evaluations={app.evaluations[attempt.id] ?? {}}
                    locale={locale}
                    onEvaluate={attempt.id === assessedId ? onEvaluate : null}
                  />
                ) : (
                  <ChoiceAnswers attempt={attempt} locale={locale} />
                )}
              </AttemptShell>
            </li>
          ))}
        </ol>
      )}
      {app.reassessments.length > 0 && (
        <ul className="mt-4 space-y-2">
          {app.reassessments.map((r) => (
            <li key={r.id} className="text-sm text-foreground">
              {t("admin.dossier.reassessment", {
                date: formatDate(r.at.slice(0, 10), locale),
                name: getDemoAdmin(r.by)?.name ?? "—",
              })}{" "}
              <span className="text-muted-foreground">
                {r.attemptId
                  ? t("admin.dossier.reassessmentUsed", { n: app.quiz.findIndex((a) => a.id === r.attemptId) + 1 })
                  : t("admin.dossier.reassessmentOpen")}
              </span>
              <span className="mt-0.5 block whitespace-pre-line text-muted-foreground">{r.reason}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function EvaluationSummary({ app, attempt }: { app: Parameters<typeof submittedAssessment>[0]; attempt: OpenAttempt }) {
  const { t } = useTranslation();
  const marks = Object.values(app.evaluations[attempt.id] ?? {});
  const dangerous = marks.filter((e) => e.mark === "dangerous").length;
  return (
    <span>
      {t("admin.dossier.answersRead", { done: marks.length, total: attempt.questionIds.length })}
      {dangerous > 0 && <span className="font-semibold"> · {t("admin.dossier.dangerousCount", { count: dangerous })}</span>}
    </span>
  );
}

/** One attempt, folded: what it is, then its answers. */
function AttemptShell({
  number,
  open,
  summary,
  detail,
  children,
}: {
  number: number;
  open: boolean;
  summary: ReactNode;
  detail: ReactNode;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const [expanded, toggle] = useState(open);
  return (
    <details open={expanded} onToggle={(e) => toggle(e.currentTarget.open)} className="group/attempt rounded-2xl bg-card shadow-card">
      <summary className="flex min-h-11 cursor-pointer list-none items-start justify-between gap-4 rounded-2xl px-5 py-4 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 space-y-0.5">
          <span className="block text-base font-medium text-foreground">
            {t("admin.dossier.attempt", { n: number })} · {summary}
          </span>
          <span className="block text-sm text-muted-foreground">{detail}</span>
        </span>
        <ChevronDown
          className="mt-0.5 size-5 shrink-0 text-muted-foreground transition-transform duration-300 ease-move group-open/attempt:rotate-180 motion-reduce:transition-none"
          aria-hidden="true"
        />
      </summary>
      {expanded && children}
    </details>
  );
}

const MARK_ICON = { satisfactory: Check, toClarify: QuestionmarkBubble, dangerous: AlertTriangle } as const;

/** The ten written answers, in the applicant's own words and language, each
    with its evaluation. */
function OpenAnswers({
  scope,
  attempt,
  evaluations,
  locale,
  onEvaluate,
}: {
  scope: string;
  attempt: OpenAttempt;
  evaluations: Record<string, AnswerEvaluation>;
  locale: AppLocale;
  onEvaluate: ((questionId: string, mark: AnswerMark, note: string) => boolean) | null;
}) {
  const { t } = useTranslation();
  const [i, go] = useDeskState("question:" + scope, 0);
  const qid = attempt.questionIds[i];
  useCommands(
    onEvaluate
      ? {
          back: () => go(Math.max(0, i - 1)),
          forward: () => go(Math.min(attempt.questionIds.length - 1, i + 1)),
        }
      : {},
  );
  // A refused write leaves the evaluation unchanged. A successful retry
  // commits through the same store and advances the same pending question.
  const saving = useRef<{ id: string; mark: AnswerMark; note: string; before?: string } | null>(null);
  useEffect(() => {
    const pending = saving.current;
    if (!pending || pending.id !== qid) {
      saving.current = null;
      return;
    }
    const saved = evaluations[qid];
    if (!saved || saved.at === pending.before || saved.mark !== pending.mark || (saved.note ?? "").trim() !== pending.note.trim()) return;
    saving.current = null;
    const ids = attempt.questionIds;
    const next = [...ids.slice(i + 1), ...ids.slice(0, i)].find((key) => !evaluations[key]);
    if (next) go(ids.indexOf(next));
  }, [attempt.questionIds, evaluations, go, i, qid]);
  return (
    <div className="border-t border-border px-4 pb-4">
      <div className="flex flex-wrap items-center justify-between gap-2 py-3">
        <Button variant="outline" disabled={!i} onClick={() => go(i - 1)}>
          {t("ops.prev")}
        </Button>
        <span aria-live="polite">
          {i + 1} / {attempt.questionIds.length}
        </span>
        <Button variant="outline" disabled={i + 1 === attempt.questionIds.length} onClick={() => go(i + 1)}>
          {t("ops.next")}
        </Button>
      </div>
      <div key={qid}>
        <p id={`a-${scope}-${qid}`} className="max-w-[64ch] text-base font-medium leading-snug text-foreground">
          <span className="tabular-nums">{i + 1}.</span> {localized(getAssessmentQuestion(qid)?.text ?? null, locale)}
        </p>
        <p dir="auto" className="mt-2 max-w-[64ch] whitespace-pre-line break-words text-base leading-relaxed text-foreground">
          {attempt.answers[i]}
        </p>
        <AnswerReading
          labelledBy={`a-${scope}-${qid}`}
          evaluation={evaluations[qid] ?? null}
          onEvaluate={
            onEvaluate &&
            ((mark, note) => {
              saving.current = { id: qid, mark, note, before: evaluations[qid]?.at };
              return onEvaluate(qid, mark, note);
            })
          }
        />
      </div>
      <div className="mt-4 flex flex-wrap gap-1 border-t border-border pt-3">
        {attempt.questionIds.map((id, n) => {
          const mark = evaluations[id]?.mark;
          const Icon = mark ? MARK_ICON[mark] : Circle;
          return (
            <button
              key={id}
              className="flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-xl text-sm aria-pressed:bg-primary-soft aria-pressed:font-semibold"
              onClick={() => go(n)}
              aria-pressed={i === n}
              aria-label={String(n + 1) + " · " + (mark ? t(`admin.answer.${mark}`) : t("ops.review"))}
            >
              {n + 1}
              <Icon className={cn("size-4", mark === "dangerous" ? "text-destructive" : mark ? "text-primary" : "text-muted-foreground")} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

function AnswerReading({
  labelledBy,
  evaluation,
  onEvaluate,
}: {
  labelledBy: string;
  evaluation: AnswerEvaluation | null;
  onEvaluate: ((mark: AnswerMark, note: string) => boolean) | null;
}) {
  const { t } = useTranslation();
  const [note, setNote] = useDeskState("note:" + labelledBy, evaluation?.note ?? "");
  const saved = evaluation?.note ?? "";
  const markAnswer = (mark: AnswerMark) => {
    if (document.getElementById(labelledBy)?.getClientRects().length) onEvaluate?.(mark, note);
  };
  useCommands(
    onEvaluate
      ? {
          satisfactory: () => markAnswer("satisfactory"),
          toClarify: () => markAnswer("toClarify"),
          dangerous: () => markAnswer("dangerous"),
        }
      : {},
  );
  if (!onEvaluate) {
    if (!evaluation) return null;
    const Icon = MARK_ICON[evaluation.mark];
    return (
      <div className="mt-3 text-sm text-foreground">
        <p className="flex items-start gap-1.5 font-medium">
          <Icon
            className={cn(
              "mt-px size-4 shrink-0",
              evaluation.mark === "satisfactory"
                ? "text-success"
                : evaluation.mark === "dangerous"
                  ? "text-destructive"
                  : "text-muted-foreground",
            )}
            aria-hidden="true"
          />
          {t(`admin.answer.${evaluation.mark}`)}
        </p>
        {evaluation.note && (
          <p dir="auto" className="mt-1 max-w-[64ch] whitespace-pre-line text-muted-foreground">
            {evaluation.note}
          </p>
        )}
      </div>
    );
  }
  return (
    <div className="mt-4">
      <ChipGroup
        labelledBy={labelledBy}
        value={evaluation?.mark ?? null}
        onChange={(mark) => onEvaluate(mark, note)}
        options={ANSWER_MARKS.map((mark) => ({ value: mark, label: t(`admin.answer.${mark}`), icon: MARK_ICON[mark] }))}
      />
      <Disclosure compact open={evaluation !== null}>
        <label className="block max-w-[64ch] pt-3">
          <span className="text-sm font-medium text-foreground">{t("admin.answer.note")}</span>
          <Textarea
            variant="soft"
            placeholder={t("common.writeHere")}
            className="mt-1 min-h-[4.5rem]"
            rows={2}
            dir="auto"
            maxLength={NOTE_MAX}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
        {evaluation && note.trim() !== saved && (
          <Button variant="outline" size="sm" className="mt-2" onClick={() => onEvaluate(evaluation.mark, note)}>
            {t("admin.answer.saveNote")}
          </Button>
        )}
      </Disclosure>
    </div>
  );
}

/** An attempt at the multiple-choice questionnaire that the written one
    replaced: read-only history. */
function ChoiceAnswers({ attempt, locale }: { attempt: ChoiceAttempt; locale: AppLocale }) {
  const { t } = useTranslation();
  return (
    <ol className="divide-y divide-border border-t border-border px-5">
      {attempt.questionIds.map((qid, i) => {
        const q = getQuestion(qid);
        if (!q) return null;
        const chosen = attempt.answers[i];
        const right = chosen === q.correct;
        return (
          <li key={qid} className="flex items-start gap-3 py-4">
            <span
              className={cn(
                "mt-0.5 grid size-6 shrink-0 place-items-center rounded-full",
                right ? "bg-success text-success-foreground" : "bg-destructive text-destructive-foreground",
              )}
              aria-hidden="true"
            >
              {right ? <Check className="size-3.5" /> : <X className="size-3.5" />}
            </span>
            <div className="min-w-0 space-y-1.5">
              <p className="text-base font-medium leading-snug text-foreground">
                <span className="sr-only">{right ? t("admission.quiz.correct") : t("admission.quiz.incorrect")} — </span>
                {localized(q.scenario, locale)}
                {q.critical && (
                  <span className="ms-2 inline-block rounded-full bg-secondary px-2 py-0.5 align-middle text-caption font-medium text-foreground">
                    {t("admission.quiz.critical")}
                  </span>
                )}
              </p>
              <p className="text-sm text-foreground">
                {t("admission.quiz.yourAnswer")} <bdi>{localized(q.options[chosen], locale)}</bdi>
              </p>
              {!right && (
                <p className="text-sm text-foreground">
                  {t("admission.quiz.rightAnswer")} <bdi className="font-medium">{localized(q.options[q.correct], locale)}</bdi>
                </p>
              )}
              <p className="text-sm leading-relaxed text-muted-foreground">{localized(q.explanation, locale)}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

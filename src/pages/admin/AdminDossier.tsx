import Disclosure, { FeedbackReveal } from "@/components/shared/Disclosure";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Check, ChevronDown, Circle, Info, X } from "lucide-react";

import Specimen from "@/components/admission/Specimen";
import { SaveFeedback } from "@/components/shared/SaveFeedback";
import SitterProfileView from "@/components/sitter/SitterProfileView";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { useAdminSession } from "@/data/admin-session";
import { getDemoAdmin } from "@/data/admins";
import {
  reviewChecks,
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
  type Checklist,
  type CorrectionSection,
} from "@/data/admission";
import { documentExpired, getSpecimen, slotsFor } from "@/data/identity-specimens";
import { QUIZ_LENGTH, type QuizAttempt } from "@/data/quiz";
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

   ETHALA 1.3: the assessment is READ here, never passed or failed — the
   score out of ten, each selected answer against the right one, the
   explanations, the critical mistakes and every attempt. Approving after a
   critical mistake needs a written justification; naming « assessment » in
   a correction grants one new attempt. The applicant sees none of this.
   ------------------------------------------------------------------------ */

type Mode = "approve" | "requestCorrection" | "reject" | null;

/** The dossier's sections, in reading order. `rail` is the decision: on a
    phone it sits in the flow and the index leads to it; from 1024 px it is a
    sticky column and needs no entry. */
type IndexEntry = { id: string; label: string; rail?: boolean };

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ETHALA 1.5 (ADM-R05): a sticky index of the dossier. The current section
   — the last one whose heading has passed under the index — carries
   `aria-current`; choosing one scrolls there and moves focus to its heading. */
function DossierIndex({ entries }: { entries: IndexEntry[] }) {
  const { t } = useTranslation();
  const [current, setCurrent] = useState(entries[0]?.id);
  const list = useRef<HTMLUListElement>(null);
  const ids = entries.map((e) => e.id).join(" ");

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const visible = ids
        .split(" ")
        .map((id) => document.getElementById(id))
        .filter((el): el is HTMLElement => Boolean(el && el.getClientRects().length))
        .filter((el) => document.querySelector(`a[href="#${el.id}"]`)?.getClientRects().length);
      let next = visible[0]?.id;
      for (const el of visible) if (el.getBoundingClientRect().top <= 120) next = el.id;
      /* At the end of the page the last section is current, however short. */
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) next = visible.at(-1)?.id ?? next;
      setCurrent(next);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ids]);

  /* Keep the current entry in view in the phone's scrolling row. */
  useLayoutEffect(() => {
    const ul = list.current;
    const link = ul?.querySelector<HTMLElement>("[aria-current]");
    if (!ul || !link || ul.scrollWidth <= ul.clientWidth) return;
    const u = ul.getBoundingClientRect();
    const l = link.getBoundingClientRect();
    if (l.left < u.left + 16 || l.right > u.right - 16) ul.scrollLeft += l.left + l.width / 2 - (u.left + u.width / 2);
  }, [current]);

  const go = (event: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const heading = document.getElementById(id);
    if (!heading) return;
    event.preventDefault();
    heading.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
    heading.focus({ preventScroll: true });
    setCurrent(id);
  };

  return (
    <nav aria-label={t("admin.dossier.index")} className="sticky top-0 z-20 mt-4 -mx-4 bg-background/95 px-4 py-2 backdrop-blur-sm md:-mx-8 md:px-8 lg:-mx-8 lg:px-8 xl:-mx-10 xl:px-10">
      <ul ref={list} className="flex gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {entries.map((e) => (
          <li key={e.id} className={cn("shrink-0", e.rail && "lg:hidden")}>
            <a
              href={`#${e.id}`}
              onClick={(event) => go(event, e.id)}
              aria-current={current === e.id ? "location" : undefined}
              className={cn(
                "inline-flex min-h-10 items-center whitespace-nowrap rounded-full px-3.5 text-sm transition-colors duration-150",
                "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
                current === e.id
                  ? "bg-card font-semibold text-foreground shadow-[inset_0_0_0_1.5px_hsl(var(--select-outline))]"
                  : "text-muted-foreground hover:bg-card hover:text-foreground",
              )}
            >
              {e.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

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
  const [justification, setJustification] = useState("");
  const [error, setError] = useState<string>();
  const [confirming, setConfirming] = useState(false);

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
  const assessed = submittedAssessment(app);
  const needsJustification = approvalNeedsJustification(app);
  const requirements = submitted ? applicationRequirements({ ...app, general, identity }, submitted, todayISO) : [];
  const missing = requirements.filter((r) => !r.ok);
  const expired = documentExpired(identity, todayISO);
  const changes = live ? criticalChanges(app, live) : [];
  const reviewing = app.status === "inReview";
  const checks = reviewChecks(app);
  const ticked = checks.filter((c) => checklist[c]).length;
  const allChecked = ticked === checks.length;
  const name = `${general.legalFirstName} ${general.legalLastName}`.trim();
  const showPreview = Boolean(submitted && snapshot?.scope !== "assessmentIdentity");
  const reasonOk = reason.trim().length >= REASON_MIN;
  const justificationOk = !needsJustification || justification.trim().length >= JUSTIFICATION_MIN;

  const entries: IndexEntry[] = [
    { id: "d-private", label: t("admin.dossier.private") },
    { id: "d-identity", label: t("admin.dossier.identity") },
    { id: "d-quiz", label: t("admin.dossier.assessment") },
    { id: "d-req", label: t("admin.dossier.requirements") },
    ...(showPreview ? [{ id: "d-preview", label: t("admin.dossier.preview") }] : []),
    { id: "d-decision", label: t("admin.dossier.decision"), rail: true },
    { id: "d-history", label: t("admission.hub.history") },
  ];

  /* Checks, then — once everything the decision needs is there — the
     confirmation dialog, which writes it (ADM-R07). The domain refuses an
     incomplete decision anyway; this says why before it is tried. */
  const review = () => {
    if (!admin || !mode) return;
    if (mode === "approve") {
      if (!allChecked) return setError(t("admin.decision.allChecks"));
      if (!assessed) return setError(t("admin.decision.quizMissing"));
      if (!justificationOk) return setError(t("admin.decision.justificationRequired", { min: JUSTIFICATION_MIN }));
    } else {
      if (mode === "requestCorrection" && sections.length === 0) return setError(t("admin.decision.sectionsRequired"));
      if (!reasonOk) return setError(`${t("admin.decision.reasonRequired")} ${t("admin.decision.reasonMin", { min: REASON_MIN })}`);
    }
    setError(undefined);
    setConfirming(true);
  };

  const write = (decision: Parameters<typeof action.run>[0]) => {
    if (!action.run(decision)) return false;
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
        decision: { action: "approve", at, adminId: admin.id, checklist, justification: needsJustification ? justification.trim() : undefined },
      });
    }
    if (mode === "requestCorrection") {
      return write({
        type: "adminDecide",
        applicationId: app.id,
        decision: { action: "requestCorrection", at, adminId: admin.id, reason: reason.trim(), sections, checklist, todayISO },
      });
    }
    return write({ type: "adminDecide", applicationId: app.id, decision: { action: "reject", at, adminId: admin.id, reason: reason.trim(), checklist } });
  };

  const heading = "text-title font-semibold text-foreground focus:outline-none";

  return (
    <>
      <Helmet>
        <title>
          {t("common.appName")} — {name || app.id}
        </title>
      </Helmet>
      <Link to={ADMIN.applications} className="mb-3 inline-flex min-h-11 items-center gap-2 text-sm text-primary underline-offset-4 hover:underline">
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

      <DossierIndex entries={entries} />

      <div className="mt-4 grid gap-x-8 gap-y-10 lg:grid-cols-[minmax(0,1fr)_19rem] xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-10 lg:col-start-1 lg:row-start-1">
          {/* --------------------------------------------- private info */}
          <section aria-labelledby="d-private" className="rounded-3xl bg-card p-5 shadow-card">
            <h2 id="d-private" tabIndex={-1} className={heading}>
              {t("admin.dossier.private")}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{t("admin.dossier.privateNote")}</p>
            <dl className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
              <Fact label={t("admission.general.firstName")} value={general.legalFirstName} />
              <Fact label={t("admission.general.lastName")} value={general.legalLastName} />
              <Fact
                label={t("admission.general.birthDate")}
                value={general.birthDate ? `${formatFullDate(general.birthDate, lng)} · ${t("admin.dossier.age", { n: completedYears(general.birthDate, todayISO) })}` : ""}
              />
              <Fact label={t("admission.general.phone")} value={general.phone} ltr />
              <Fact label={t("admission.general.email")} value={general.email} ltr />
            </dl>
            <p className="mt-4 text-sm text-muted-foreground">{t("admin.dossier.phoneNote")}</p>
          </section>

          {/* ------------------------------------------------- identity */}
          <section aria-labelledby="d-identity">
            <h2 id="d-identity" tabIndex={-1} className={heading}>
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
                    <figcaption className="mt-2 space-y-0.5 text-sm">
                      <span className="block font-medium text-foreground">
                        {slot === "selfie" ? t("admission.identity.selfieTitle") : t(`admission.identity.slot.${slot}`)}
                      </span>
                      {s?.expiresOn && (
                        <span className="block text-foreground">
                          {t("admission.identity.expires", { date: formatFullDate(s.expiresOn, lng) })}
                          {s.expiresOn < todayISO ? ` · ${t("admin.dossier.expired")}` : ""}
                        </span>
                      )}
                      {s && (
                        <span className="flex items-start gap-1.5 text-muted-foreground">
                          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                          {t("admin.dossier.specimen")}
                        </span>
                      )}
                    </figcaption>
                  </figure>
                );
              })}
            </div>
            <p className="mt-3 text-sm text-muted-foreground">{t("admin.dossier.manualCompare")}</p>
          </section>

          {/* ------------------------------------------------ assessment */}
          <Assessment app={app} assessedId={assessed?.id ?? null} locale={lng} headingClass={heading} />

          {/* ------------------------------------------- requirements */}
          <section aria-labelledby="d-req">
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
                {t("admin.dossier.liveChanges", { list: formatList(changes.map((c) => t(`admission.changes.kind.${c}`)), lng) })}
              </p>
            )}
          </section>

          {/* --------------------------------------------- public preview */}
          {showPreview && submitted && (
            <section aria-labelledby="d-preview">
              <h2 id="d-preview" tabIndex={-1} className={heading}>
                {t("admin.dossier.preview")}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">{t("admin.dossier.previewNote")}</p>
              {/* Between 1024 and 1280 px the rail leaves this column too narrow for
                  four fact tiles abreast: two, as on a phone. */}
              <div className="mt-4 rounded-3xl border border-dashed border-border p-4 md:p-6 lg:max-xl:[&_[data-facts]]:grid-cols-2">
                <SitterProfileView sitter={submitted} hasCriteria={false} reasons={[]} mismatches={[]} petName={null} headingLevel="h2" />
              </div>
            </section>
          )}
        </div>

        {/* ------------------------------------------------- decision rail */}
        <aside aria-labelledby="d-decision" className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <div className="space-y-5 rounded-3xl bg-card p-5 shadow-card lg:sticky lg:top-16 lg:max-h-[calc(100dvh-5rem)] lg:overflow-y-auto lg:overscroll-contain">
            <h2 id="d-decision" tabIndex={-1} className={heading}>
              {t("admin.dossier.decision")}
            </h2>

            {app.status === "submitted" && admin && (
              <Button
                className="w-full"
                onClick={() => write({ type: "adminDecide", applicationId: app.id, decision: { action: "startReview", at: new Date().toISOString(), adminId: admin.id } })}
              >
                {t("admin.decision.startReview")}
              </Button>
            )}

            {reviewing && (
              <>
                <fieldset>
                  <legend className="flex w-full items-baseline justify-between gap-3 text-sm font-medium text-foreground">
                    {t("admin.dossier.checklist")}
                    <span className="font-normal tabular-nums text-muted-foreground">{t("admin.decision.checksCount", { done: ticked, total: checks.length })}</span>
                  </legend>
                  <ul className="mt-3 space-y-2.5">
                    {checks.map((c) => (
                      <li key={c}>
                        <label className="flex cursor-pointer items-start gap-3 text-ui leading-snug text-foreground">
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
                      variant="outline"
                      className={cn(
                        "justify-start",
                        mode === m && "font-semibold shadow-[inset_0_0_0_1.5px_hsl(var(--select-outline))]",
                        m === "reject" && "text-brand hover:bg-brand-soft hover:text-brand",
                      )}
                      onClick={() => {
                        setMode(m);
                        setError(undefined);
                      }}
                    >
                      {mode === m ? <Check className="size-4 shrink-0" aria-hidden="true" /> : <Circle className="size-4 shrink-0 opacity-50" aria-hidden="true" />}
                      {t(`admin.decision.${m}`)}
                    </Button>
                  ))}
                </div>

                <Disclosure compact open={mode === "requestCorrection"}>
                  <fieldset>
                    <legend className="text-sm font-medium text-foreground">{t("admin.decision.sections")}</legend>
                    <ul className="mt-2 grid gap-x-3 gap-y-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                      {CORRECTION_SECTIONS.filter((s) => snapshot?.scope !== "assessmentIdentity" || s === "assessment" || s === "identity").map((s) => (
                        <li key={s}>
                          <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-sm text-foreground">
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

                <Disclosure compact open={(mode === "requestCorrection" || mode === "reject")}>
                  <label className="block">
                    <span className="text-sm font-medium text-foreground">{t("admin.decision.reasonForSitter")}</span>
                    <Textarea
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
                      className="mt-1"
                      rows={4}
                      dir="auto"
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
                  <Button variant={mode === "reject" ? "ending" : "default"} className="w-full" onClick={review}>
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

            <FeedbackReveal>
              {error && (
                <p role="alert" className="text-sm font-medium text-destructive">
                  {error}
                </p>
              )}
            </FeedbackReveal>
            {!confirming && <SaveFeedback save={action.save} onRetry={action.retry} />}
          </div>
        </aside>

        {/* --------------------------------------------------- history */}
        <section aria-labelledby="d-history" className="min-w-0 lg:col-start-1 lg:row-start-2">
          <h2 id="d-history" tabIndex={-1} className={heading}>
            {t("admission.hub.history")}
          </h2>
          <ol className="mt-3 border-b border-border">
            {[...app.history].reverse().map((e) => (
              <li key={e.id} className="border-t border-border py-3">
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
                {e.reason && <p dir="auto" className="mt-1 whitespace-pre-line text-sm text-foreground">{e.reason}</p>}
              </li>
            ))}
          </ol>
        </section>
      </div>

      {mode && (
        <AdminConfirm
          open={confirming}
          onOpenChange={setConfirming}
          title={t(`admin.decision.confirmTitle.${mode}`)}
          subject={name || app.id}
          confirm={t(`admin.decision.confirm.${mode}`)}
          tone={mode === "reject" ? "ending" : "default"}
          onConfirm={decide}
          save={action.save}
          onRetry={action.retry}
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
    one this version was submitted with open. Right and wrong are said in
    words and icons, never by colour alone. */
function Assessment({
  app,
  assessedId,
  locale,
  headingClass,
}: {
  app: Parameters<typeof submittedAssessment>[0];
  assessedId: string | null;
  locale: AppLocale;
  headingClass: string;
}) {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="d-quiz">
      <h2 id="d-quiz" tabIndex={-1} className={headingClass}>
        {t("admin.dossier.assessment")}
      </h2>
      <p className="mt-1 max-w-[64ch] text-sm text-muted-foreground">{t("admin.dossier.assessmentNote")}</p>
      {app.quiz.length === 0 ? (
        <p className="mt-2 text-base text-muted-foreground">{t("admin.dossier.noQuiz")}</p>
      ) : (
        <ol className="mt-3 space-y-3">
          {[...app.quiz].reverse().map((attempt) => (
            <li key={attempt.id}>
              <AttemptDetail
                attempt={attempt}
                number={app.quiz.indexOf(attempt) + 1}
                versions={app.snapshots.filter((s) => s.assessment?.id === attempt.id).map((s) => s.version)}
                open={attempt.id === assessedId}
                locale={locale}
              />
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

function AttemptDetail({
  attempt,
  number,
  versions,
  open,
  locale,
}: {
  attempt: QuizAttempt;
  number: number;
  versions: number[];
  open: boolean;
  locale: AppLocale;
}) {
  const { t } = useTranslation();
  return (
    <details open={open} className="group/attempt rounded-3xl bg-card shadow-card">
      <summary className="flex min-h-11 cursor-pointer list-none items-start justify-between gap-4 rounded-3xl px-5 py-4 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        {/* ADM-R04: the critical mistakes first, the score after them. */}
        <span className="min-w-0 space-y-0.5">
          <span className="block text-base font-medium text-foreground">
            {t("admin.dossier.attempt", { n: number })} ·{" "}
            <span className={cn(!attempt.criticalOk && "font-semibold")}>
              {attempt.criticalOk
                ? t("admin.dossier.noCritical")
                : t("admin.dossier.criticalCount", { count: attempt.criticalMistakes.length })}
            </span>
          </span>
          <span className="block text-sm text-muted-foreground">
            <span className="tabular-nums">{t("admin.dossier.scoreLine", { score: t("admission.quiz.score", { score: attempt.score, total: QUIZ_LENGTH }) })}</span>
            {" · "}
            {formatDate(attempt.submittedAt.slice(0, 10), locale)} · {attempt.bankVersion}
            {versions.length > 0 ? ` · ${t("admin.dossier.sentWith", { list: versions.join(", ") })}` : ""}
          </span>
        </span>
        <ChevronDown
          className="mt-0.5 size-5 shrink-0 text-muted-foreground transition-transform duration-200 ease-out group-open/attempt:rotate-180 motion-reduce:transition-none"
          aria-hidden="true"
        />
      </summary>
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
                    <span className="ms-2 inline-block rounded-full bg-secondary px-2 py-0.5 align-middle text-xs font-medium text-foreground">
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
    </details>
  );
}

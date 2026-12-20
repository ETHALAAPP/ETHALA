import { useRef, useState, type ReactNode } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Navigate, useLocation, useNavigate } from "react-router-dom";

import FlowScreen from "@/components/shared/FlowScreen";
import { FieldShell } from "@/components/shared/fields";
import AreaFields from "@/components/explore/AreaFields";
import { DraftNotice, SaveFeedback } from "@/components/shared/SaveFeedback";
import { DemoLine } from "@/components/shared/trust";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  APPLY,
  MIN_AGE,
  emailValid,
  guidedNextPath,
  normalizeAlgerianPhone,
  oldEnough,
  type GeneralInfo,
} from "@/data/admission";
import { checkLocation, normalizeCommuneId, normalizeWilayaId, wilayaOfPlace } from "@/data/algeria";
import { cameFromDashboard } from "@/data/sitter-sections";
import { useDraftField } from "@/hooks/use-form-draft";
import { useAppLocale } from "@/hooks/use-locale";
import { isGuided, useReturnToDashboard } from "@/hooks/use-return-to-dashboard";
import { useSave, type SaveController } from "@/hooks/use-save";
import { useDemo } from "@/state/demo/context";
import type { SitterWorkspace } from "@/state/demo/reducer";
import { toISODate, today } from "@/utils/dates";

/* ---------------------------------------------------------------------------
   PROFILE COMPLETION — personal details, after application submission.

     1. missing legal name or date of birth (private)
     2. missing phone or corrections to stored contact information (private)
     3. wilaya and optional commune (public once activated)

   What stays private is said on the screen that asks for it, every time. The
   public name is derived (first name and initial) and never typed twice.
   Nothing here is verified: the phone number is recorded, not checked, and
   the screen says so rather than implying an SMS was sent.

   Each screen chains to the next on a first pass, and the last one continues
   along the guided path; opened from the hub's single action it continues
   along the guided path too, and opened from a step row it returns to the
   hub.
   ------------------------------------------------------------------------ */

const TOTAL = 3;

function beforeSubmission(sitter: SitterWorkspace): string | null {
  return sitter.application.snapshots.length === 0
    ? guidedNextPath(sitter.application, sitter, sitter.profile, toISODate(today()))
    : null;
}

/** `next` null: the end of the first pass — continue along the guided path. */
function useNext(next: string | null) {
  const navigate = useNavigate();
  const location = useLocation();
  const back = useReturnToDashboard();
  return (saved: unknown) => {
    if (cameFromDashboard(location.state) || isGuided(location.state)) back(saved);
    else if (next) navigate(next);
    else back(saved, { guided: true });
  };
}

function GeneralStep({
  ready,
  step,
  title,
  intro,
  backTo,
  formId,
  save,
  onSubmit,
  children,
  footNote,
}: {
  ready: boolean;
  step: number;
  title: string;
  intro: string;
  backTo: string;
  formId: string;
  save: SaveController;
  onSubmit: (force: boolean) => void;
  children: ReactNode;
  footNote?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <>
      <Helmet>
        <title>
          {t("common.appName")} — {title}
        </title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <FlowScreen
        backTo={backTo}
        title={title}
        intro={intro}
        progress={{ current: step, total: TOTAL, label: t("admission.general.progress", { current: step, total: TOTAL }) }}
        headerExtra={<DraftNotice save={save} />}
        action={
          <Button type="submit" form={formId} size="lg" data-ready={ready}>
            {t("common.continue")}
          </Button>
        }
        footNote={footNote}
      >
        <form
          id={formId}
          noValidate
          className="space-y-6"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(false);
          }}
        >
          {children}
          <SaveFeedback save={save} onRetry={() => onSubmit(false)} onKeepMine={() => onSubmit(true)} />
        </form>
      </FlowScreen>
    </>
  );
}

const watchGeneral =
  <K extends keyof GeneralInfo>(keys: readonly K[]) =>
  (s: { sitter: { application: { general: GeneralInfo } } | null }) =>
    s.sitter ? Object.fromEntries(keys.map((k) => [k, s.sitter!.application.general[k]])) : null;

/* ------------------------------------------------------------ 1. identity */

export function ApplyIdentity() {
  const { t } = useTranslation();
  const { state } = useDemo();
  const general = state.sitter?.application.general;
  const scope = "apply-identity";
  const save = useSave({ scope, watch: watchGeneral(["legalFirstName", "legalLastName", "birthDate"]) });
  const next = useNext(APPLY.contact);

  const [first, setFirst] = useDraftField(scope, "first", () => general?.legalFirstName ?? "");
  const [last, setLast] = useDraftField(scope, "last", () => general?.legalLastName ?? "");
  const [birth, setBirth] = useDraftField(scope, "birth", () => general?.birthDate ?? "");
  const [errors, setErrors] = useState<{ first?: string; last?: string; birth?: string }>({});
  const firstRef = useRef<HTMLInputElement>(null);
  const lastRef = useRef<HTMLInputElement>(null);
  const birthRef = useRef<HTMLInputElement>(null);

  if (!state.sitter) return <Navigate to="/sitter/start" replace />;
  const admission = beforeSubmission(state.sitter);
  if (admission) return <Navigate to={admission} replace state={{ guided: true }} />;

  const todayISO = toISODate(today());
  const correctingGeneral = state.sitter.application.correction?.sections.includes("general");
  const askFirst = correctingGeneral || !general?.legalFirstName.trim();
  const askLast = correctingGeneral || !general?.legalLastName.trim();
  const askBirth = correctingGeneral || !oldEnough(general?.birthDate ?? null, todayISO);
  if (!askFirst && !askLast && !askBirth) return <Navigate to={APPLY.contact} replace />;

  const legalFirstName = (askFirst ? first : general?.legalFirstName ?? "").trim();
  const legalLastName = (askLast ? last : general?.legalLastName ?? "").trim();
  const birthDate = askBirth ? birth : general?.birthDate ?? null;
  const found = {
    first: legalFirstName ? undefined : t("admission.errors.firstRequired"),
    last: legalLastName ? undefined : t("admission.errors.lastRequired"),
    birth: !birthDate
      ? t("admission.errors.birthRequired")
      : oldEnough(birthDate, todayISO)
        ? undefined
        : t("admission.errors.tooYoung", { age: MIN_AGE }),
  };
  const submit = (force: boolean) => {
    setErrors(found);
    if (found.first) return firstRef.current?.focus();
    if (found.last) return lastRef.current?.focus();
    if (found.birth) return birthRef.current?.focus();
    const done = save.save(
      { type: "saveApplicationGeneral", patch: { legalFirstName, legalLastName, birthDate } },
      { force },
    );
    if (done) next(done);
  };

  return (
    <GeneralStep
      step={1}
      ready={!found.first && !found.last && !found.birth}
      title={t("admission.general.identityTitle")}
      intro={t("admission.general.identityIntro")}
      backTo="/sitter/profile"
      formId="apply-identity"
      save={save}
      onSubmit={submit}
      footNote={<DemoLine>{t("admission.general.privateNote")}</DemoLine>}
    >
      {askFirst && <FieldShell label={t("admission.general.firstName")} error={errors.first}>
        {({ id, describedBy, invalid }) => (
          <Input
            id={id}
            ref={firstRef}
            autoComplete="given-name"
            value={first}
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
            onChange={(e) => setFirst(e.target.value)}
          />
        )}
      </FieldShell>}
      {askLast && <FieldShell label={t("admission.general.lastName")} help={t("admission.general.lastNameHelp")} error={errors.last}>
        {({ id, describedBy, invalid }) => (
          <Input
            id={id}
            ref={lastRef}
            autoComplete="family-name"
            value={last}
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
            onChange={(e) => setLast(e.target.value)}
          />
        )}
      </FieldShell>}
      {askBirth && <FieldShell
        label={t("admission.general.birthDate")}
        help={t("admission.general.birthHelp", { age: MIN_AGE })}
        error={errors.birth}
      >
        {({ id, describedBy, invalid }) => (
          <Input
            id={id}
            ref={birthRef}
            type="date"
            autoComplete="bday"
            max={todayISO}
            className="max-w-[14rem]"
            value={birth}
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
            onChange={(e) => setBirth(e.target.value)}
          />
        )}
      </FieldShell>}
    </GeneralStep>
  );
}

/* ------------------------------------------------------------- 2. contact */

export function ApplyContact() {
  const { t } = useTranslation();
  const { state } = useDemo();
  const general = state.sitter?.application.general;
  const scope = "apply-contact";
  const save = useSave({ scope, watch: watchGeneral(["phone", "email"]) });
  const next = useNext(APPLY.area);

  const [phone, setPhone] = useDraftField(scope, "phone", () => general?.phone ?? "");
  const [email, setEmail] = useDraftField(scope, "email", () => general?.email ?? "");
  const [errors, setErrors] = useState<{ phone?: string; email?: string }>({});
  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  if (!state.sitter) return <Navigate to="/sitter/start" replace />;
  const admission = beforeSubmission(state.sitter);
  if (admission) return <Navigate to={admission} replace state={{ guided: true }} />;
  const existingPhone = normalizeAlgerianPhone(general?.phone ?? "");
  const askPhone = !existingPhone || state.sitter.application.correction?.sections.includes("general");
  if (!askPhone && emailValid(general?.email ?? "")) return <Navigate to={APPLY.area} replace />;

  const normalized = askPhone ? normalizeAlgerianPhone(phone) : existingPhone;
  const nextEmail = general?.email ? email.trim() : "";
  const found = {
    phone: askPhone && !phone.trim()
      ? t("admission.errors.phoneRequired")
      : normalized
        ? undefined
        : t("admission.errors.phoneInvalid"),
    email: emailValid(nextEmail) ? undefined : t("admission.errors.emailInvalid"),
  };
  const submit = (force: boolean) => {
    setErrors(found);
    if (found.phone) return phoneRef.current?.focus();
    if (found.email) return emailRef.current?.focus();
    const done = save.save(
      { type: "saveApplicationGeneral", patch: { phone: normalized!, email: nextEmail } },
      { force },
    );
    if (done) next(done);
  };

  return (
    <GeneralStep
      step={2}
      ready={!found.phone && !found.email}
      title={t("admission.general.contactTitle")}
      intro={t("admission.general.contactIntro")}
      backTo="/sitter/profile"
      formId="apply-contact"
      save={save}
      onSubmit={submit}
      footNote={<DemoLine>{t("admission.general.phoneNotVerified")}</DemoLine>}
    >
      {askPhone && <FieldShell label={t("admission.general.phone")} help={t("admission.general.phoneHelp")} error={errors.phone}>
        {({ id, describedBy, invalid }) => (
          <Input
            id={id}
            ref={phoneRef}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            dir="ltr"
            className="max-w-[16rem] text-start"
            value={phone}
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
            onChange={(e) => setPhone(e.target.value)}
          />
        )}
      </FieldShell>}
      {general?.email && <FieldShell label={t("admission.general.email")} help={t("admission.general.emailHelp")} error={errors.email}>
        {({ id, describedBy, invalid }) => (
          <Input
            id={id}
            ref={emailRef}
            type="email"
            inputMode="email"
            autoComplete="email"
            dir="ltr"
            className="text-start"
            value={email}
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
            onChange={(e) => setEmail(e.target.value)}
          />
        )}
      </FieldShell>}
    </GeneralStep>
  );
}

/* ---------------------------------------------------------------- 3. area */

const AREA_SCOPE = "sitter-location";

/**
 * Where the sitter offers their services — the wilaya, and the commune when
 * they want to give it.
 *
 * ETHALA 1.2: ADMINISTRATIVE ONLY. The application never asks for an address
 * or a device position (the brief: « no exact address/GPS »); what becomes
 * public after approval is the wilaya and, if chosen, the commune. A precise
 * point saved under 1.1 is replaced by the administrative area on the next
 * save here. `checkLocation` is the rule, shared with every location form.
 */
export function ApplyArea() {
  const { t } = useTranslation();
  const locale = useAppLocale();
  const { state } = useDemo();
  const profile = state.sitter?.profile;
  const save = useSave({
    scope: AREA_SCOPE,
    watch: (s) => {
      const p = s.sitter?.profile;
      return p && { wilayaCode: p.wilayaCode, communeCode: p.communeCode, publicLocation: p.publicLocation };
    },
  });
  const next = useNext(null);
  const [location, setLocation] = useDraftField<{ wilayaCode: string | null; communeCode: string | null }>(
    AREA_SCOPE,
    "location",
    () => ({
      wilayaCode: profile ? wilayaOfPlace(profile) : null,
      communeCode: profile?.communeCode || null,
    }),
    {
      validate: (raw) => {
        if (typeof raw !== "object" || raw === null) return null;
        const r = raw as { wilayaCode?: unknown; communeCode?: unknown };
        const value = {
          wilayaCode: normalizeWilayaId(typeof r.wilayaCode === "string" ? r.wilayaCode : null),
          communeCode: normalizeCommuneId(typeof r.communeCode === "string" ? r.communeCode : null),
        };
        return checkLocation(value, { wilayaRequired: false }) ? null : value;
      },
    },
  );
  const [error, setError] = useState<string>();
  const wilayaRef = useRef<HTMLButtonElement>(null);

  if (!state.sitter) return <Navigate to="/sitter/start" replace />;
  const admission = beforeSubmission(state.sitter);
  if (admission) return <Navigate to={admission} replace state={{ guided: true }} />;

  const submit = (force: boolean) => {
    const problem = checkLocation(location, { wilayaRequired: true });
    if (problem) {
      setError(t(problem === "wilayaRequired" ? "sitterFlow.location.wilayaRequired" : "location.invalid"));
      wilayaRef.current?.focus();
      return;
    }
    const done = save.save(
      {
        type: "patchSitterProfile",
        patch: {
          wilayaCode: location.wilayaCode!,
          communeCode: location.communeCode ?? "",
          publicLocation: { mode: "administrative" },
        },
      },
      { force },
    );
    if (done) next(done);
  };

  return (
    <GeneralStep
      step={3}
      ready={!checkLocation(location, { wilayaRequired: true })}
      title={t("sitterFlow.location.title")}
      intro={t("admission.general.areaIntro")}
      backTo="/sitter/profile"
      formId="apply-area"
      save={save}
      onSubmit={submit}
    >
      <AreaFields
        locale={locale}
        wilayaCode={location.wilayaCode}
        communeCode={location.communeCode}
        wilayaRef={wilayaRef}
        onChange={(value) => {
          setLocation(value);
          setError(undefined);
        }}
        wilayaLabel={t("need.location.wilayaLabel")}
        wilayaPlaceholder={t("need.location.wilayaPlaceholder")}
        communeLabel={t("need.location.communeLabel")}
        anyCommuneLabel={t("sitterFlow.location.noCommune")}
        help={t("admission.general.areaPrivacy")}
        error={error}
      />
      <p className="text-sm text-muted-foreground">{t("need.location.coverage")}</p>
    </GeneralStep>
  );
}

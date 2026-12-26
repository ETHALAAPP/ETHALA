import { useRef, useState, type ReactNode } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Navigate, useLocation, useNavigate } from "react-router-dom";

import { useLiveErrors } from "@/hooks/use-live-errors";
import FlowScreen from "@/components/shared/FlowScreen";
import { FieldShell } from "@/components/shared/fields";
import PlaceField from "@/components/explore/PlaceField";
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
import { checkLocation, wilayaOfPlace } from "@/data/algeria";
import { suggestedPlace, restoreGivenPlace, type GivenPlace } from "@/data/location";
import { cameFromDashboard } from "@/data/sitter-sections";
import { useDraftField } from "@/hooks/use-form-draft";
import { isGuided, useReturnToDashboard } from "@/hooks/use-return-to-dashboard";
import { useSave, type SaveController } from "@/hooks/use-save";
import { useDemo } from "@/state/demo/context";
import type { SitterWorkspace } from "@/state/demo/reducer";
import { toISODate, today } from "@/utils/dates";

/* ---------------------------------------------------------------------------
   PROFILE COMPLETION — personal details, after application submission.

     1. missing legal name or date of birth (private)
     2. missing phone or corrections to stored contact information (private)
     3. the area served, as precise as they choose (public once activated)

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
  /* Opened from its row: one section to save, not a step of the first pass. */
  const alone = cameFromDashboard(useLocation().state);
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
        progress={alone ? undefined : { current: step, total: TOTAL, label: t("admission.general.progress", { current: step, total: TOTAL }) }}
        headerExtra={<DraftNotice save={save} />}
        action={
          <Button type="submit" form={formId} size="lg" data-ready={ready}>
            {t(alone ? "sitterSections.save" : "common.continue")}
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
  const live = useLiveErrors<"first" | "last" | "birth">();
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
  const errors = live.shown(found);
  const submit = (force: boolean) => {
    live.ask(["first", "last", "birth"]);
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
            {...live.field("first", first, found.first)}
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
            {...live.field("last", last, found.last)}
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
            {...live.field("birth", birth, found.birth)}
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
  const live = useLiveErrors<"phone" | "email">();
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
  const errors = live.shown(found);
  const submit = (force: boolean) => {
    live.ask(["phone", "email"]);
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
            {...live.field("phone", phone, found.phone)}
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
            {...live.field("email", email, found.email)}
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
 * Where the sitter offers their services, given as every place in ETHALA is
 * (`PlaceField`): GPS, the map, or the wilaya and commune.
 *
 * What becomes public after approval is what they chose here: the wilaya and
 * commune, the approximate area around a point (the default), or the exact
 * point when they ask for exactly that. An address is never asked.
 */
export function ApplyArea() {
  const { t } = useTranslation();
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
  /* The profile's own area, else the place already in the settings. */
  const [place, setPlace] = useDraftField<GivenPlace>(
    AREA_SCOPE,
    "location",
    () => (profile && wilayaOfPlace(profile)
      ? { wilayaCode: wilayaOfPlace(profile), communeCode: profile.communeCode || null, publicLocation: profile.publicLocation ?? null }
      : suggestedPlace(state.account)),
    { validate: restoreGivenPlace },
  );
  const [error, setError] = useState<string>();
  const [communeError, setCommuneError] = useState<string>();
  const wilayaRef = useRef<HTMLButtonElement>(null);
  const communeRef = useRef<HTMLButtonElement>(null);

  if (!state.sitter) return <Navigate to="/sitter/start" replace />;
  const admission = beforeSubmission(state.sitter);
  if (admission) return <Navigate to={admission} replace state={{ guided: true }} />;

  const submit = (force: boolean) => {
    const problem = checkLocation(place, { wilayaRequired: true, manual: true });
    if (problem === "communeRequired") {
      setCommuneError(t("location.communeRequired"));
      requestAnimationFrame(() => communeRef.current?.focus());
      return;
    }
    if (problem) {
      setError(t(problem === "wilayaRequired" ? "sitterFlow.location.wilayaRequired" : "location.invalid"));
      // `PlaceField` unfolds the wilaya on an error; then it takes the focus.
      requestAnimationFrame(() => wilayaRef.current?.focus());
      return;
    }
    const done = save.save(
      {
        type: "patchSitterProfile",
        patch: {
          wilayaCode: place.wilayaCode!,
          communeCode: place.communeCode ?? "",
          publicLocation: place.publicLocation ?? { mode: "administrative" },
        },
      },
      { force },
    );
    if (done) next(done);
  };

  return (
    <GeneralStep
      step={3}
      ready={!checkLocation(place, { wilayaRequired: true, manual: true })}
      title={t("sitterFlow.location.title")}
      intro={t("admission.general.areaIntro")}
      backTo="/sitter/profile"
      formId="apply-area"
      save={save}
      onSubmit={submit}
    >
      <PlaceField
        value={place}
        onChange={(value) => {
          setPlace(value);
          setError(undefined);
          setCommuneError(undefined);
        }}
        purpose="sitter"
        wilayaRef={wilayaRef}
        communeRef={communeRef}
        help={t("admission.general.areaPrivacy")}
        error={error}
        communeError={communeError}
      />
      <p className="text-sm text-muted-foreground">{t("need.location.coverage")}</p>
    </GeneralStep>
  );
}

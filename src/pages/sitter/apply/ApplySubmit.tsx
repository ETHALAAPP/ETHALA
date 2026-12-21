import { FeedbackReveal } from "@/components/shared/Disclosure";
import { useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";

import FlowScreen from "@/components/shared/FlowScreen";
import { ACTION_LINK } from "@/components/shared/link-styles";
import { SaveFeedback } from "@/components/shared/SaveFeedback";
import { DemoNotice } from "@/components/shared/trust";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  ADMISSION_STEPS,
  TRANSITIONS,
  acknowledgmentsComplete,
  applicationRequirements,
  canSubmit,
  criticalChanges,
  type Acknowledgments,
} from "@/data/admission";
import { wilayaName, communeName, wilayaOfPlace } from "@/data/algeria";
import { FROM_DASHBOARD } from "@/data/sitter-sections";
import { useAction } from "@/hooks/use-action";
import { useAppLocale } from "@/hooks/use-locale";
import { useDemo } from "@/state/demo/context";
import { toISODate, today } from "@/utils/dates";

/* ---------------------------------------------------------------------------
   ETHALA 1.2 — SENDING THE APPLICATION.

   What is still missing (each a link), a short summary of what will be sent,
   the acknowledgments and the privacy information — then one action.

   Sitters can complete the required profile sections while review is
   pending. Activation is a separate action after approval and completion.

   The same screen withdraws a pending application, resubmits after a
   correction or a refusal, and sends the critical changes of an approved
   profile for review. Nowhere does it promise how long a review takes.
   ------------------------------------------------------------------------ */

const ACKS = ["accuracy", "responsibleCare", "privacyRead"] as const;

export default function ApplySubmit() {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const navigate = useNavigate();
  const { state } = useDemo();
  const action = useAction((s) => s.sitter?.application ?? null);
  const [error, setError] = useState<string>();
  /* Withdrawing ends the review: one more tap to confirm it, as for every
     « ending » action. */
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const missingRef = useRef<HTMLHeadingElement>(null);
  const ackRefs = useRef<Partial<Record<(typeof ACKS)[number], HTMLButtonElement | null>>>({});

  const sitter = state.sitter;
  if (!sitter) return <Navigate to="/sitter/start" replace />;
  const app = sitter.application;
  const profile = sitter.profile;
  const todayISO = toISODate(today());
  const requirements = applicationRequirements(app, profile, todayISO);
  const missing = requirements.filter((r) => !r.ok);
  const acks = app.acknowledgments;
  const pending = TRANSITIONS.withdraw.from.includes(app.status) && app.status !== "correction";
  const changes = criticalChanges(app, profile);
  const ready = canSubmit(app, profile, todayISO);

  const setAck = (patch: Partial<Acknowledgments>) => action.run({ type: "setAcknowledgments", patch });

  const submit = () => {
    if (missing.length > 0) {
      setError(t("admission.submit.missingError"));
      missingRef.current?.focus();
      return;
    }
    if (!acknowledgmentsComplete(acks)) {
      setError(t("admission.submit.ackError"));
      ackRefs.current[ACKS.find((key) => !acks[key]) ?? "accuracy"]?.focus();
      return;
    }
    if (!ready) return;
    if (action.run({ type: "submitApplication", at: new Date().toISOString() })) navigate("/sitter/profile", { replace: true });
  };

  const title = pending
    ? t("admission.submit.pendingTitle")
    : app.status === "approved"
      ? t("admission.submit.changesTitle")
      : t("admission.submit.title");

  const wilaya = wilayaOfPlace(profile);

  return (
    <>
      <Helmet>
        <title>
          {t("common.appName")} — {title}
        </title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <FlowScreen
        backTo="/sitter/profile"
        title={title}
        intro={pending ? t(`admission.statusBody.${app.status}`) : t("admission.submit.intro")}
        action={
          pending ? (
            <Button asChild size="lg">
              <Link to="/sitter/profile">{t("admission.preview.back")}</Link>
            </Button>
          ) : (
            <Button size="lg" onClick={submit} aria-disabled={!ready || undefined}>
              {app.status === "approved" ? t("admission.next.submitChanges") : t("admission.submit.send")}
            </Button>
          )
        }
        secondaryAction={
          TRANSITIONS.withdraw.from.includes(app.status) ? (
            <Button
              variant="ghost"
              size="lg"
              className="text-brand hover:bg-brand-soft hover:text-brand"
              onClick={() => {
                if (!confirmWithdraw) return setConfirmWithdraw(true);
                if (action.run({ type: "withdrawApplication", at: new Date().toISOString() })) setConfirmWithdraw(false);
              }}
            >
              {confirmWithdraw ? t("admission.submit.withdrawConfirm") : t("admission.submit.withdraw")}
            </Button>
          ) : undefined
        }
      >
        <div className="space-y-8">
          {!pending && (
            <section aria-labelledby="submit-missing">
              <h2 ref={missingRef} tabIndex={-1} id="submit-missing" className="text-name font-semibold text-foreground focus:outline-none">
                {missing.length > 0 ? t("admission.submit.missingTitle", { n: missing.length }) : t("admission.submit.allDone")}
              </h2>
              {missing.length > 0 ? (
                <ul className="mt-2 flex flex-col gap-1">
                  {missing.map((r) => (
                    <li key={r.id}>
                      <Link to={r.path} state={FROM_DASHBOARD} className={ACTION_LINK}>
                        {t(`admission.requirement.${r.id}`)}
                        <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <ul className="mt-2 grid gap-1 sm:grid-cols-2">
                  {ADMISSION_STEPS.map((g) => (
                    <li key={g} className="flex items-center gap-2 text-base text-foreground">
                      <Check className="size-4 text-primary" aria-hidden="true" />
                      {t(`admission.step.${g}.label`)}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {changes.length > 0 && (
            <section aria-labelledby="submit-changes">
              <h2 id="submit-changes" className="text-name font-semibold text-foreground">
                {t("admission.changes.title")}
              </h2>
              <ul className="mt-2 list-disc space-y-1 ps-5 text-base text-foreground">
                {changes.map((c) => (
                  <li key={c}>{t(`admission.changes.kind.${c}`)}</li>
                ))}
              </ul>
            </section>
          )}

          {app.status === "approved" && <section aria-labelledby="submit-summary" className="rounded-3xl bg-card p-5 shadow-card">
            <h2 id="submit-summary" className="text-name font-semibold text-foreground">
              {t("admission.submit.summary")}
            </h2>
            <dl className="mt-3 grid gap-x-6 gap-y-3 text-base sm:grid-cols-2">
              <div>
                <dt className="text-sm text-muted-foreground">{t("admission.submit.publicName")}</dt>
                <dd className="text-foreground">{profile.publicName || "—"}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">{t("admission.submit.area")}</dt>
                <dd className="text-foreground">
                  {wilaya ? (
                    <bdi>
                      {profile.communeCode ? `${communeName(profile.communeCode, lng)}, ` : ""}
                      {wilayaName(wilaya, lng)}
                    </bdi>
                  ) : (
                    "—"
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">{t("admission.submit.services")}</dt>
                <dd className="text-foreground">{profile.services.map((s) => t(`care.${s}`)).join(", ") || "—"}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">{t("admission.submit.private")}</dt>
                <dd className="text-foreground">{t("admission.submit.privateValue")}</dd>
              </div>
            </dl>
          </section>}

          {app.status !== "approved" && (
            <section aria-labelledby="submit-after">
              <h2 id="submit-after" className="text-name font-semibold text-foreground">
                {t("admission.submit.afterTitle")}
              </h2>
              <p className="mt-1 max-w-[60ch] text-base leading-relaxed text-muted-foreground">{t("admission.submit.afterBody")}</p>
            </section>
          )}

          {/* ETHALA 1.5 (SIT-007): the privacy text comes before the
              commitment that says it was read, and everything sits above the
              send action. */}
          <section aria-labelledby="submit-privacy">
            <h2 id="submit-privacy" className="text-name font-semibold text-foreground">
              {t("admission.submit.privacyTitle")}
            </h2>
            <p className="mt-1 text-base leading-relaxed text-muted-foreground">{t("admission.submit.privacyBody")}</p>
          </section>

          {!pending && (
            <fieldset className="space-y-4">
              <legend className="mb-2 text-name font-semibold text-foreground">{t("admission.submit.ackTitle")}</legend>
              {ACKS.map((key) => (
                <label key={key} className="flex cursor-pointer items-start gap-3 text-base leading-relaxed text-foreground">
                  <Checkbox
                    ref={(el) => {
                      ackRefs.current[key] = el;
                    }}
                    className="mt-1"
                    checked={acks[key]}
                    onCheckedChange={(v) => {
                      setAck({ [key]: v === true });
                      setError(undefined);
                    }}
                  />
                  <span>{t(`admission.submit.ack.${key}`)}</span>
                </label>
              ))}
            </fieldset>
          )}

          <FeedbackReveal>
            {confirmWithdraw && (
              <p role="status" className="text-base text-foreground">
                {t("admission.submit.withdrawWarning")}
              </p>
            )}
          </FeedbackReveal>
          <FeedbackReveal>
            {error && (
              <p role="alert" className="text-sm font-medium text-destructive">
                {error}
              </p>
            )}
          </FeedbackReveal>
          <SaveFeedback save={action.save} onRetry={action.retry} />
          <DemoNotice compact title={t("admission.submit.demoTitle")} body={t("admission.submit.demoBody")} />
        </div>
      </FlowScreen>
    </>
  );
}

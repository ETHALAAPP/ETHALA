import { useRef, useState } from "react";
import { Check } from "lucide-react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Navigate } from "react-router-dom";

import Specimen from "@/components/admission/Specimen";
import { APPLY, assessedAttempt } from "@/data/admission";
import FlowScreen from "@/components/shared/FlowScreen";
import OptionGroup from "@/components/shared/OptionGroup";
import { DraftNotice, SaveFeedback } from "@/components/shared/SaveFeedback";
import { DemoNotice } from "@/components/shared/trust";
import { Button } from "@/components/ui/button";
import {
  ID_DOCUMENT_TYPES,
  documentExpired,
  getSpecimen,
  missingSlots,
  restoreIdentity,
  slotsFor,
  specimensFor,
  type IdDocumentType,
  type IdentityMaterials,
  type IdentitySlot,
  type Specimen as SpecimenData,
} from "@/data/identity-specimens";
import { useDraftField } from "@/hooks/use-form-draft";
import { useGuidedProgress, useReturnToDashboard } from "@/hooks/use-return-to-dashboard";
import { useSave } from "@/hooks/use-save";
import { useDemo } from "@/state/demo/context";
import { cn } from "@/lib/utils";
import { toISODate, today } from "@/utils/dates";

/* ---------------------------------------------------------------------------
   ETHALA 1.2 — THE IDENTITY STEP, SIMULATED.

   One document (a national identity card or a driving licence, front and
   back, or a passport's photo page) and a separate selfie. NOTHING IS
   CAPTURED: no camera, no file input, no upload, no biometrics, no automatic
   matching. The sitter picks among fictional specimens drawn by the app
   (`Specimen`), and only the specimen ids are stored with the application —
   the review compares them by eye on the admin side.

   Some specimens are deliberately unusable (blurred, expired, another face) so
   the reviewer's checks have something to find. The public profile photo is a
   different thing and stays in « Présentation ».
   ------------------------------------------------------------------------ */

const SCOPE = "apply-documents";

function variantKey(s: SpecimenData, todayISO: string): string {
  if (s.quality === "blurred") return "blurred";
  if (s.expiresOn && s.expiresOn < todayISO) return "expired";
  if (s.slot === "selfie") return s.face === "a" ? "faceA" : "faceB";
  return "clear";
}

function SlotPicker({
  slot,
  type,
  value,
  onChange,
  todayISO,
}: {
  slot: IdentitySlot;
  type: IdDocumentType | null;
  value: string | null;
  onChange: (next: string | null) => void;
  todayISO: string;
}) {
  const { t } = useTranslation();
  const [choosing, setChoosing] = useState(value === null);
  const picking = useRef(false);
  const current = getSpecimen(value);
  const options = specimensFor(type, slot);
  const headingId = `slot-${slot}`;

  return (
    <section aria-labelledby={headingId} className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id={headingId} className="text-name font-semibold text-foreground">
          {slot === "selfie" ? t("admission.identity.selfieTitle") : t(`admission.identity.slot.${slot}`)}
        </h2>
        {!current && <span className="text-sm font-medium text-muted-foreground">{t("admission.identity.missing")}</span>}
      </div>

      {current && !choosing && (
        <div className="space-y-3">
          <div className="mx-auto max-w-xs overflow-hidden rounded-2xl shadow-card">
            <Specimen specimen={current} />
          </div>
          <p className="text-center text-sm text-muted-foreground">
            {t(`admission.identity.variant.${variantKey(current, todayISO)}`)}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button type="button" variant="outline" onClick={() => setChoosing(true)}>
              {t("admission.identity.replace")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                onChange(null);
                setChoosing(true);
              }}
            >
              {t("admission.identity.remove")}
            </Button>
          </div>
        </div>
      )}

      {(choosing || !current) && (
        <fieldset>
          <legend className="mb-3 text-sm text-muted-foreground">{t("admission.identity.choose")}</legend>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {options.map((s) => {
              const id = `specimen-${s.id}`;
              const selected = value === s.id;
              return (
                <div key={s.id}>
                  <input
                    type="radio"
                    id={id}
                    name={`slot-${slot}`}
                    className="peer sr-only"
                    checked={selected}
                    onChange={() => {
                      onChange(s.id);
                      /* A tap or click chooses and closes. Arrow keys move
                         the choice inside the group and must not close it,
                         or a keyboard user could never browse the options. */
                      if (picking.current) setChoosing(false);
                      picking.current = false;
                    }}
                  />
                  <label
                    htmlFor={id}
                    onPointerDown={() => {
                      picking.current = true;
                    }}
                    className={cn(
                      "relative block cursor-pointer rounded-2xl bg-card p-2 shadow-card outline-none ring-offset-2 ring-offset-background transition-transform duration-150 ease-out active:scale-[0.97]",
                      "peer-focus-visible:ring-2 peer-focus-visible:ring-ring",
                      selected && "ring-2 ring-primary",
                    )}
                  >
                    <Specimen specimen={s} className="rounded-xl" />
                    {/* Selection is not only a ring: focus draws one too. */}
                    {selected && (
                      <span className="absolute end-1 top-1 flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-card">
                        <Check className="size-4" aria-hidden="true" />
                      </span>
                    )}
                    <span className="mt-2 block text-center text-sm text-foreground">
                      {t(`admission.identity.variant.${variantKey(s, todayISO)}`)}
                    </span>
                  </label>
                </div>
              );
            })}
          </div>
          {current && (
            <Button type="button" variant="ghost" className="mt-2" onClick={() => setChoosing(false)}>
              {t("admission.identity.done")}
            </Button>
          )}
        </fieldset>
      )}
    </section>
  );
}

export default function ApplyDocuments() {
  const { t } = useTranslation();
  const { state } = useDemo();
  const back = useReturnToDashboard();
  const progress = useGuidedProgress();
  const application = state.sitter?.application;
  const legacyDocument = application?.snapshots.some((snapshot) => snapshot.scope !== "assessmentIdentity");
  const allowedDocument = (raw: unknown) => {
    const restored = restoreIdentity(raw);
    if (legacyDocument || restored.documentType === "nationalId") return restored;
    return { ...restored, documentType: "nationalId" as const, front: null, back: null };
  };
  const save = useSave({ scope: SCOPE, watch: (s) => s.sitter?.application.identity ?? null });
  const [materials, setMaterials] = useDraftField<IdentityMaterials>(
    SCOPE,
    "materials",
    () => allowedDocument(application?.identity),
    { validate: allowedDocument },
  );

  if (!state.sitter || !application) return <Navigate to="/sitter/start" replace />;
  if (application.status === "submitted" || application.status === "inReview") return <Navigate to={APPLY.submit} replace />;
  if (!assessedAttempt(application)) return <Navigate to={APPLY.quiz} replace state={{ guided: true }} />;

  const todayISO = toISODate(today());
  const missing = missingSlots(materials);
  const expired = documentExpired(materials, todayISO);

  const submit = (force = false) => {
    const saved = save.save({ type: "setApplicationIdentity", identity: materials }, { force });
    if (saved) back(saved, { guided: missing.length === 0 });
  };

  return (
    <>
      <Helmet>
        <title>
          {t("common.appName")} — {t("admission.identity.title")}
        </title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <FlowScreen
        backTo="/sitter/profile"
        title={t("admission.identity.title")}
        intro={t("admission.identity.intro")}
        progress={progress}
        headerExtra={<DraftNotice save={save} />}
        action={
          <Button size="lg" onClick={() => submit()} disabled={missing.length > 0}>
            {progress ? t("admission.saveContinue") : t("sitterSections.save")}
          </Button>
        }
      >
        <div className="space-y-10">
          <DemoNotice compact title={t("admission.identity.demoTitle")} body={t("admission.identity.demoBody")} />

          <div>
            <p id="doc-type" className="mb-3 text-[0.9375rem] font-medium text-foreground">
              {t("admission.identity.typeLabel")}
            </p>
            <OptionGroup
              labelledBy="doc-type"
              value={materials.documentType}
              onChange={(type) =>
                /* Another document: its sides no longer belong. The selfie stays. */
                setMaterials((m) => ({ documentType: type, front: null, back: null, selfie: m.selfie }))
              }
              options={(legacyDocument ? ID_DOCUMENT_TYPES : ["nationalId"] as const).map((type) => ({
                value: type,
                label: t(`admission.identity.type.${type}`),
                description: t(`admission.identity.typeHint.${type}`),
              }))}
            />
          </div>

          {slotsFor(materials.documentType)
            .filter((slot) => materials.documentType !== null || slot === "selfie")
            .map((slot) => (
              <SlotPicker
                key={`${materials.documentType}-${slot}`}
                slot={slot}
                type={materials.documentType}
                value={materials[slot]}
                todayISO={todayISO}
                onChange={(id) => setMaterials((m) => ({ ...m, [slot]: id }))}
              />
            ))}

          <div aria-live="polite" className="space-y-2">
            {missing.length > 0 ? (
              <p className="text-base text-muted-foreground">
                {t("admission.identity.stillMissing", {
                  list: missing.map((slot) => t(`admission.identity.slot.${slot}`)).join(", "),
                })}
              </p>
            ) : (
              <p className="text-base font-medium text-foreground">{t("admission.identity.complete")}</p>
            )}
            {expired && <p className="text-base text-brand">{t("admission.identity.expiredWarning")}</p>}
          </div>

          <p className="text-sm text-muted-foreground">{t("admission.identity.photoSeparate")}</p>
          <SaveFeedback save={save} onRetry={() => submit()} onKeepMine={() => submit(true)} />
        </div>
      </FlowScreen>
    </>
  );
}

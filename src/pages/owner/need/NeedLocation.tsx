import { useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Navigate, useNavigate } from "react-router-dom";
import { Loader2, LocateFixed, MapPin, Navigation, ShieldCheck } from "lucide-react";

import FlowScreen from "@/components/shared/FlowScreen";
import InfoTip from "@/components/shared/InfoTip";
import OptionGroup from "@/components/shared/OptionGroup";
import { LocationFields } from "@/components/shared/fields";
import { DraftNotice, SaveFeedback } from "@/components/shared/SaveFeedback";
import { Button } from "@/components/ui/button";
import { checkLocation, normalizeCommuneId, normalizeWilayaId, wilayaName } from "@/data/algeria";
import { useDraftField } from "@/hooks/use-form-draft";
import { useAppLocale } from "@/hooks/use-locale";
import { POSITION_ERRORS, useDevicePosition } from "@/hooks/use-device-position";
import { useSave } from "@/hooks/use-save";
import { useDemo } from "@/state/demo/context";
import { isolate } from "@/utils/format";

import { stepPath, useNeedFlow } from "./animal-draft";

const FORM_ID = "need-location";
const SCOPE = "need-location";

type Method = "manual" | "nearby";

/**
 * « Où cherchez-vous ? » (Nidz 1.7 §11).
 *
 * Two methods, chosen explicitly:
 *
 *   Sélectionner manuellement  wilaya (required) and commune (optional), from
 *                              ETHALA's reference of the 69 wilayas and 1 541
 *                              communes. Never asks for a position.
 *   À proximité de moi         the device position, asked only when the
 *                              person presses « Utiliser ma position », kept
 *                              in memory for this visit to order sitters from
 *                              where they are (ETHALA 1.0: no wilaya or
 *                              commune to confirm). Only the approximate zone
 *                              it falls in is saved with the need, for a
 *                              publication. Every failure falls back to
 *                              choosing by hand.
 *
 * The zone ORDERS results and the sitter feed (nearest first); it does not
 * hide anyone, which is what the explanation under the title says.
 */
export default function NeedLocation() {
  const { t } = useTranslation();
  const locale = useAppLocale();
  const navigate = useNavigate();
  const flow = useNeedFlow();
  const { state } = useDemo();
  const save = useSave({ scope: SCOPE });
  const nearby = useDevicePosition();

  const [method, setMethod] = useDraftField<Method>(SCOPE, "method", () => (state.need.nearMe ? "nearby" : "manual"), {
    validate: (raw) => (raw === "manual" || raw === "nearby" ? raw : null),
  });
  /* Pre-filled from the brief, else from the owner's own area. */
  const [location, setLocation] = useDraftField<{ wilayaCode: string | null; communeCode: string | null }>(
    SCOPE,
    "location",
    () => ({
      wilayaCode: state.need.wilayaCode ?? state.account?.wilayaId ?? null,
      communeCode: state.need.wilayaCode ? state.need.communeCode : (state.account?.communeId ?? null),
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

  const found = nearby.state.status === "found" ? nearby.state : null;

  const petId = flow.petId ?? state.need.petId;
  const pet = petId ? state.pets.find((p) => p.id === petId) : null;
  if (!pet) return <Navigate to={stepPath("pet", "")} replace />;

  const submit = () => {
    if (method === "nearby") {
      if (!found) return;
      const saved = save.save({
        type: "setNeed",
        patch: {
          petId: pet.id,
          species: pet.species,
          kindId: pet.kindId,
          wilayaCode: found.point.wilayaId,
          communeCode: null,
          nearMe: true,
          step: "care",
        },
      });
      if (saved) navigate(stepPath("care", flow.search));
      return;
    }
    const problem = checkLocation(location, { wilayaRequired: true });
    if (problem) {
      setError(problem === "wilayaRequired" ? t("need.location.wilayaRequired") : t("location.invalid"));
      wilayaRef.current?.focus();
      return;
    }
    const saved = save.save({
      type: "setNeed",
      patch: {
        petId: pet.id,
        species: pet.species,
        kindId: pet.kindId,
        wilayaCode: location.wilayaCode,
        communeCode: location.communeCode,
        nearMe: false,
        step: "care",
      },
    });
    if (!saved) return;
    navigate(stepPath("care", flow.search));
  };


  return (
    <>
      <Helmet>
        <title>
          {t("common.appName")} — {t("need.location.title")}
        </title>
      </Helmet>
      <FlowScreen
        backTo={flow.petId ? "/" : stepPath("needs", flow.search)}
        title={t("need.location.title")}
        intro={t("needFlow.location.intro")}
        titleAdornment={<InfoTip topic={t("need.location.title")}>{t("needFlow.location.privacyInfo")}</InfoTip>}
        headerExtra={<DraftNotice save={save} />}
        action={
          <Button type="submit" form={FORM_ID} size="lg" disabled={method === "nearby" && !found}>
            {t("common.continue")}
          </Button>
        }
      >
        <form
          id={FORM_ID}
          noValidate
          className="space-y-7"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <p id="location-method" className="sr-only">
            {t("needFlow.location.methodLabel")}
          </p>
          <OptionGroup
            labelledBy="location-method"
            value={method}
            onChange={(value) => {
              setMethod(value);
              setError(undefined);
              if (value === "manual") nearby.reset();
            }}
            options={[
              { value: "manual" as const, label: t("needFlow.location.manual"), description: t("needFlow.location.manualHint"), icon: MapPin },
              { value: "nearby" as const, label: t("needFlow.location.nearby"), description: t("needFlow.location.nearbyHint"), icon: Navigation },
            ]}
          />

          {method === "nearby" && (
            <div className="surface p-4 animate-fade-in" aria-live="polite">
              {nearby.state.status === "idle" && (
                <>
                  <p className="text-sm text-muted-foreground">{t("needFlow.location.askHint")}</p>
                  <Button type="button" className="mt-3" onClick={nearby.locate}>
                    <LocateFixed aria-hidden="true" />
                    {t("needFlow.location.useMyPosition")}
                  </Button>
                </>
              )}
              {nearby.state.status === "locating" && (
                <p className="flex items-center gap-2 text-sm text-foreground">
                  <Loader2 className="size-4 animate-spin text-primary motion-reduce:animate-none" aria-hidden="true" />
                  {t("needFlow.location.locating")}
                </p>
              )}
              {found && (
                <div className="space-y-2">
                  <p className="flex items-start gap-2 text-sm font-medium text-foreground">
                    <LocateFixed className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                    {t("needFlow.location.found")}
                  </p>
                  {found.imprecise && (
                    <p className="text-sm text-muted-foreground">
                      {t("needFlow.location.imprecise", { km: Math.round(found.point.accuracyM / 1000) })}
                    </p>
                  )}
                  <p className="text-sm text-muted-foreground">
                    {t("needFlow.location.foundZone", { wilaya: isolate(wilayaName(found.point.wilayaId, locale) ?? "") })}
                  </p>
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <ShieldCheck className="size-3.5" aria-hidden="true" />
                    {t("needFlow.location.notStored")}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button type="button" variant="ghost" size="sm" onClick={nearby.locate}>
                      {t("needFlow.location.relocate")}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setMethod("manual");
                        setError(undefined);
                      }}
                    >
                      {t("needFlow.location.chooseManually")}
                    </Button>
                  </div>
                </div>
              )}
              {(POSITION_ERRORS as readonly string[]).includes(nearby.state.status) && (
                <div role="alert">
                  <p className="text-sm font-medium text-foreground">{t(`needFlow.location.error.${nearby.state.status}`)}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {nearby.state.status !== "unsupported" && (
                      <Button type="button" variant="surface" onClick={nearby.locate}>
                        {t("needFlow.location.retry")}
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        setMethod("manual");
                        nearby.reset();
                      }}
                    >
                      {t("needFlow.location.chooseManually")}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {method === "manual" && (
            <LocationFields
              locale={locale}
              wilayaCode={location.wilayaCode}
              communeCode={location.communeCode}
              wilayaRef={wilayaRef}
              onChange={(next) => {
                setLocation(next);
                setError(undefined);
              }}
              wilayaLabel={t("need.location.wilayaLabel")}
              wilayaPlaceholder={t("need.location.wilayaPlaceholder")}
              communeLabel={t("need.location.communeLabel")}
              anyCommuneLabel={t("need.location.anyCommune")}
              help={t("need.location.privacy")}
              error={error}
            />
          )}
          <SaveFeedback save={save} onRetry={submit} />
        </form>
      </FlowScreen>
    </>
  );
}

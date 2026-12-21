import { useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Megaphone, Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Navigate, useNavigate } from "react-router-dom";

import PointPicker from "@/components/explore/PointPicker";
import LocationMethods, { type LocationMode } from "@/components/explore/LocationMethods";
import FlowScreen from "@/components/shared/FlowScreen";
import InfoTip from "@/components/shared/InfoTip";
import { LocationFields } from "@/components/shared/fields";
import { DraftNotice, SaveFeedback } from "@/components/shared/SaveFeedback";
import { Button } from "@/components/ui/button";
import { placeName, checkLocation, normalizeCommuneId, normalizeWilayaId, wilayaName, wilayaPosition } from "@/data/algeria";
import { ownerLocation, pointWilaya, publicPoint, type OwnerLocation } from "@/data/location";
import { criteriaFromNeed, criteriaToParams } from "@/data/criteria";
import { useDraftField } from "@/hooks/use-form-draft";
import { useAppLocale } from "@/hooks/use-locale";
import { useSave } from "@/hooks/use-save";
import { useDemo } from "@/state/demo/context";

import { stepPath, useNeedFlow } from "./animal-draft";

const FORM_ID = "need-location";
const SCOPE = "need-location";
type Destination = "search" | "publish" | "continue";

export default function NeedLocation() {
  const { t } = useTranslation();
  const locale = useAppLocale();
  const navigate = useNavigate();
  const flow = useNeedFlow();
  const { state } = useDemo();
  const save = useSave({ scope: SCOPE });
  const [manual, setManual] = useState(false);
  const [choice, setChoice] = useState<OwnerLocation>(state.need.publicLocation ?? { mode: "administrative" });
  const [open, setOpen] = useState<LocationMode | null>(null);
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
  const lastAction = useRef<Destination>("continue");
  const selectedPoint = choice.mode === "administrative" ? null : publicPoint({ publicLocation: choice });
  const selectedWilaya = selectedPoint ? pointWilaya(selectedPoint.point) : null;
  const point = (method: "map" | "gps") => (
    <PointPicker
      mode={method}
      hidePreview={!!flow.panel && method === "map"}
      purpose="owner"
      initial={selectedPoint?.point ?? wilayaPosition(location.wilayaCode)}
      onCancel={() => { setOpen("administrative"); setManual(true); setChoice({ mode: "administrative" }); }}
      onConfirm={(picked) => {
        const safe = ownerLocation(picked, method);
        if (safe) { setManual(false); setChoice(safe); setOpen(null); }
      }}
    />
  );

  const petId = flow.petId ?? state.need.petId;
  const pet = petId ? state.pets.find((p) => p.id === petId) : null;
  if (!pet) return <Navigate to={stepPath("pet", "")} replace />;

  const place = choice.mode === "administrative" ? location : { wilayaCode: selectedWilaya, communeCode: null };
  const problem = checkLocation(place, { wilayaRequired: true });
  const submit = (destination: Destination) => {
    lastAction.current = destination;
    if (problem) {
      setError(problem === "wilayaRequired" ? t("need.location.wilayaRequired") : t("location.invalid"));
      // The fields unfold first, then take the focus.
      if (choice.mode === "administrative") { setManual(true); setOpen("administrative"); }
      requestAnimationFrame(() => wilayaRef.current?.focus());
      return;
    }
    const saved = save.save({
      type: "setNeed",
      patch: {
        petId: pet.id,
        species: pet.species,
        kindId: pet.kindId,
        ...place,
        publicLocation: choice,
        nearMe: false,
        step: "care",
      },
    });
    if (!saved) return;
    if (destination === "search") {
      const criteria = criteriaFromNeed({ ...saved.need, careType: null, dates: null, minPrice: null, maxPrice: null });
      const query = new URLSearchParams(criteriaToParams(criteria));
      if (flow.panel?.results) return flow.panel.results(query);
      navigate({ pathname: "/search", search: query.toString() });
      return;
    }
    const params = new URLSearchParams(flow.search);
    if (destination === "publish") params.set("intent", "publish");
    else if (!flow.panel) params.delete("intent");
    navigate(stepPath("care", params.size ? `?${params}` : ""));
  };

  return (
    <>
      <Helmet>
        <title>{t("common.appName")} — {t("need.location.title")}</title>
      </Helmet>
      <FlowScreen
        backTo={flow.petId ? "/" : stepPath("needs", flow.search)}
        title={t("need.location.title")}
        intro={t("needFlow.location.intro")}
        titleAdornment={<InfoTip topic={t("need.location.title")}>{t("locationPicker.disclosure.owner")}</InfoTip>}
        headerExtra={<DraftNotice save={save} />}
        action={<Button className={flow.panel ? "sm:order-last" : undefined} type="submit" form={FORM_ID} data-ready={!problem} size="lg">{t("common.continue")}</Button>}
        secondaryAction={<>
          {(!flow.panel || flow.intent === "search") && <Button className={flow.panel ? "sm:ms-auto" : undefined} type="button" variant="surface" size="lg" onClick={() => submit("search")}><Search aria-hidden="true" />{t("needFlow.care.see")}</Button>}
          {(!flow.panel || flow.intent === "publish") && <Button className={flow.panel ? "sm:ms-auto" : undefined} type="button" variant="surface" size="lg" onClick={() => submit("publish")}><Megaphone aria-hidden="true" />{t("needFlow.care.publish")}</Button>}
        </>}
        /* OWN-006: locating, publishing and exploring say what they do. */
        footNote={!flow.panel && t("needFlow.care.publishNote")}
      >
        <form id={FORM_ID} noValidate className="space-y-6" onSubmit={(event) => { event.preventDefault(); submit("continue"); }}>
          <LocationMethods
            expandMap={!!flow.panel}
            value={choice.mode === "administrative" && !manual ? null : choice.mode}
            open={open}
            onToggle={(mode) => {
              setError(undefined);
              if (open === mode) return setOpen(null);
              setOpen(mode);
              if (mode === "administrative") { setManual(true); setChoice({ mode }); }
            }}
            panels={{
              gps: point("gps"),
              map: point("map"),
              administrative: (
                <LocationFields
                  locale={locale}
                  wilayaCode={location.wilayaCode}
                  communeCode={location.communeCode}
                  wilayaRef={wilayaRef}
                  onChange={(next) => { setLocation(next); setError(undefined); }}
                  wilayaLabel={t("need.location.wilayaLabel")}
                  wilayaPlaceholder={t("need.location.wilayaPlaceholder")}
                  communeLabel={t("need.location.communeLabel")}
                  anyCommuneLabel={t("need.location.anyCommune")}
                  help={t("need.location.privacy")}
                  error={error}
                />
              ),
            }}
          />
          {open === null && (choice.mode === "administrative" ? (
            <p className="empty:hidden text-sm" role="status">{error ?? placeName(location, locale)}</p>
          ) : (
            <p className="rounded-xl bg-card p-3 text-sm">{t("locationPicker.precision.area")} · <bdi>{wilayaName(selectedWilaya, locale)}</bdi></p>
          ))}
          <SaveFeedback save={save} onRetry={() => submit(lastAction.current)} />
        </form>
      </FlowScreen>
    </>
  );
}

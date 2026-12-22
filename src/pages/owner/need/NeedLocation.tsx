import { useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Megaphone, Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Navigate, useNavigate } from "react-router-dom";

import PlaceField from "@/components/explore/PlaceField";
import FlowScreen from "@/components/shared/FlowScreen";
import InfoTip from "@/components/shared/InfoTip";
import { DraftNotice, SaveFeedback } from "@/components/shared/SaveFeedback";
import { Button } from "@/components/ui/button";
import { checkLocation } from "@/data/algeria";
import { suggestedPlace, restoreGivenPlace, type GivenPlace } from "@/data/location";
import { criteriaFromNeed, criteriaToParams } from "@/data/criteria";
import { useDraftField } from "@/hooks/use-form-draft";
import { useSave } from "@/hooks/use-save";
import { useDemo } from "@/state/demo/context";

import { stepPath, useNeedFlow } from "./animal-draft";

const FORM_ID = "need-location";
const SCOPE = "need-location";
type Destination = "search" | "publish" | "continue";

export default function NeedLocation() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const flow = useNeedFlow();
  const { state } = useDemo();
  const save = useSave({ scope: SCOPE });
  /* The last place given for a request, else the one in the settings. */
  const [place, setPlace] = useDraftField<GivenPlace>(
    SCOPE,
    "location",
    () => (state.need.wilayaCode ? { wilayaCode: state.need.wilayaCode, communeCode: state.need.communeCode, publicLocation: state.need.publicLocation } : suggestedPlace(state.account)),
    { validate: restoreGivenPlace },
  );
  const [error, setError] = useState<string>();
  const wilayaRef = useRef<HTMLButtonElement>(null);
  const lastAction = useRef<Destination>("continue");
  const petId = flow.petId ?? state.need.petId;
  const pet = petId ? state.pets.find((p) => p.id === petId) : null;
  if (!pet) return <Navigate to={stepPath("pet", "")} replace />;

  const problem = checkLocation(place, { wilayaRequired: true });
  const submit = (destination: Destination) => {
    lastAction.current = destination;
    if (problem) {
      setError(problem === "wilayaRequired" ? t("need.location.wilayaRequired") : t("location.invalid"));
      // `PlaceField` unfolds the wilaya on an error; then it takes the focus.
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
        publicLocation: place.publicLocation ?? { mode: "administrative" },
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
        titleAdornment={<InfoTip topic={t("need.location.title")}>{t("need.location.privacy")}</InfoTip>}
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
          <PlaceField
            value={place}
            onChange={(next) => { setPlace(next); setError(undefined); }}
            purpose="owner"
            fill={!!flow.panel}
            wilayaRef={wilayaRef}
            error={error}
          />
          <SaveFeedback save={save} onRetry={() => submit(lastAction.current)} />
        </form>
      </FlowScreen>
    </>
  );
}

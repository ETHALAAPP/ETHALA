import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams } from "react-router-dom";
import { PanelFlow } from "@/components/shared/panel-flow";
import { requestsPath } from "@/data/navigation";
import type { Pet } from "@/data/pets";
import NeedCare from "@/pages/owner/need/NeedCare";
import NeedLocation from "@/pages/owner/need/NeedLocation";
import NeedNeeds from "@/pages/owner/need/NeedNeeds";
import NeedPublish from "@/pages/owner/need/NeedPublish";
import { useDemo } from "@/state/demo/context";

export function AnimalCarePanel({ pet, query, profile }: {
  pet: Pet; query: URLSearchParams; profile: () => void;
}) {
  const { t } = useTranslation();
  const { state } = useDemo();
  const [, setParams] = useSearchParams();
  const navigate = useNavigate();
  const intent = query.get("intent") === "publish" ? "publish" : "search";
  const label = intent === "publish" ? t("home.animals.publish") : t("home.animals.find");
  const requested = query.get("panel");
  const placed = state.need.petId === pet.id && !!state.need.wilayaCode;
  const step = requested === "needs" ? "needs"
    : placed && (requested === "care" || (intent === "publish" && requested === "publish")) ? requested
    : "location";
  // Carry only this card's context. Post edits and request redirects belong to standalone flows.
  const base = { pet: pet.id, intent, animal: pet.id, panel: step };
  const go = (panel: string) => setParams({ ...base, panel }, { replace: true, preventScrollReset: true });
  const back = () => {
    if (step === "publish") go("care");
    else if (step === "care") go("location");
    else profile();
  };
  return (
    <PanelFlow.Provider value={{
      back, search: "?" + new URLSearchParams(base), label: label + " · " + pet.name,
      results: criteria => setParams({ view: "explore", source: "need", ...Object.fromEntries(criteria) }),
      published: id => navigate(requestsPath("owner", "sent") + "&published=" + encodeURIComponent(id), { replace: true }),
    }}>
      {step === "needs" && <NeedNeeds />}
      {step === "location" && <NeedLocation />}
      {step === "care" && <NeedCare />}
      {step === "publish" && <NeedPublish />}
    </PanelFlow.Provider>
  );
}

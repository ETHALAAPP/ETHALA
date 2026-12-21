import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import OwnerExplore from "@/components/explore/OwnerExplore";
import { PanelFlow } from "@/components/shared/panel-flow";
import { Button } from "@/components/ui/button";
import { postPath, requestsPath } from "@/data/navigation";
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
  const receipt = state.posts.find(post => post.id === query.get("receipt") && post.petId === pet.id);
  const step = intent === "publish" && requested === "done" && receipt ? "done"
    : requested === "needs" ? "needs"
    : intent === "search" && requested === "results" && state.need.petId === pet.id ? "results"
    : placed && (requested === "care" || (intent === "publish" && requested === "publish")) ? requested
    : "location";
  // Carry only this card's context. Post edits and request redirects belong to standalone flows.
  const base = { pet: pet.id, intent, animal: pet.id, panel: step };
  const go = (panel: string, extra: Record<string, string> = {}, replace = false) =>
    setParams({ ...base, panel, ...extra }, { replace, preventScrollReset: true });
  const back = () => {
    if (step === "publish") go("care", {}, true);
    else if (step === "results") go(query.get("via") === "care" ? "care" : "location", {}, true);
    else if (step === "care") go("location", {}, true);
    else profile();
  };
  const heading = (
    <div className="mb-4 flex items-center gap-3 pe-10">
      <Button variant="ghost" size="icon" aria-label={t("common.back")} onClick={back}>
        <ArrowLeft className="rtl:rotate-180" />
      </Button>
      <span className="min-w-0 truncate font-medium text-primary">{label} · <bdi>{pet.name}</bdi></span>
    </div>
  );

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
      {step === "results" && (
        <div className="animate-fade-in">
          <OwnerExplore embedded syncNeed heading={heading} baseParams={{ ...base, via: query.get("via") ?? "location" }} />
        </div>
      )}
      {step === "done" && receipt && (
        <div className="animate-fade-in space-y-4">
          {heading}
          <h2 role="status" className="text-2xl font-bold">
            {query.get("fresh") === "1" ? t("ownerPost.publishedTitle") : t("publish.duplicateTitle")}
          </h2>
          <p>{query.get("fresh") === "1" ? t("ownerPost.publishedBody") : t("publish.duplicateBody")}</p>
          <Button asChild><Link to={postPath("owner", receipt.id)}>{t("publish.duplicateOpen")}</Link></Button>
        </div>
      )}
    </PanelFlow.Provider>
  );
}

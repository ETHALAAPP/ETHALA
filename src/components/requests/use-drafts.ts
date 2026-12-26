import { useTranslation } from "react-i18next";

import { findSitter } from "@/data/repository";
import { clearDraft, hasDraft } from "@/hooks/use-form-draft";
import { useDemo } from "@/state/demo/context";
import { isolate } from "@/utils/format";
import { ANIMAL_DRAFT_SCOPE, draftCategory, useAnimalDraft } from "@/pages/owner/need/animal-draft";
import { carePath } from "@/data/booking-animal";
import { bookingPath, bookingStep } from "@/data/request-draft";

/* The unfinished care requests on this device (Nidz 1.7 §20.3), read once for
   Demandes. */

const NEED_SCOPES = [ANIMAL_DRAFT_SCOPE, "need-location", "need-care"];

export type Draft = {
  key: string;
  to: string;
  title: string;
  body: string;
  discardLabel: string;
  onDiscard: () => void;
  /** The steps of its own journey already behind it, out of all of them:
      the animal, where, the care (a published request or a search), or the
      dates, the animal, sending (a request to one sitter). */
  progress: { done: number; total: number };
};

const JOURNEY_DONE: Record<string, number> = { pet: 0, location: 1, care: 2 };
const REQUEST_DONE: Record<string, number> = { when: 0, pet: 1, review: 2 };

/** The unfinished requests on this device, most explicit first. Empty when
    there is none — the caller decides where they are shown (ETHALA 1.5, D07:
    only under Envoyées; an empty Reçues names the first one). */
export function useDrafts(): Draft[] {
  const { t } = useTranslation();
  const { state, dispatch } = useDemo();
  const [animal] = useAnimalDraft();

  const need = state.need;
  const pet = need.petId ? state.pets.find((p) => p.id === need.petId) : null;
  /* The journey after the animal was saved. */
  const careJourney = Boolean(need.step && pet);
  /* The animal steps, before anything was saved: the panel of Mes animaux
     holds this draft and opens on the step it was left at. */
  const describing = !careJourney && hasDraft(ANIMAL_DRAFT_SCOPE) && Boolean(draftCategory(animal));

  const draft = state.requestDraft;
  const draftSitter = draft ? findSitter(state, draft.sitterId).sitter : null;

  const drafts: Draft[] = [];
  if (careJourney || describing) {
    const animalName = careJourney ? pet!.name : animal.name.trim();
    const category = careJourney ? pet!.species : draftCategory(animal);
    drafts.push({
      key: "journey",
      to: careJourney ? carePath(pet!.id, need.intent, need.step === "care" && need.wilayaCode ? "care" : "location") : "/?panel=add",
      title: animalName
        ? t("drafts.journeyFor", { name: isolate(animalName) })
        : t("drafts.journeyAnimal", { animal: category && category !== "other" ? t(`species.${category}`) : t("catalogue.other") }),
      body: t(careJourney ? `drafts.step.${need.step}` : "drafts.step.pet"),
      progress: { done: careJourney ? (JOURNEY_DONE[need.step ?? "pet"] ?? 0) : 0, total: 3 },
      discardLabel: t("drafts.discard"),
      onDiscard: () => {
        for (const scope of NEED_SCOPES) clearDraft(scope);
        dispatch({ type: "clearNeed" });
      },
    });
  }
  if (draft && draftSitter) {
    const params = new URLSearchParams(draft.search);
    if (draft.petHandoff) params.set("pet", draft.petHandoff);
    const step = bookingStep(params);
    drafts.push({
      key: "request",
      to: bookingPath(draft.sitterId, params.toString()),
      title: t("request.review.titleFor", { sitter: isolate(draftSitter.publicName) }),
      body: t(step === "when" ? "request.steps.when" : step === "pet" ? "request.steps.pet" : "request.steps.send"),
      progress: { done: REQUEST_DONE[step] ?? 0, total: 3 },
      discardLabel: t("home.draft.discard", { sitter: isolate(draftSitter.publicName) }),
      onDiscard: () => dispatch({ type: "discardRequestDraft" }),
    });
  }
  return drafts;
}

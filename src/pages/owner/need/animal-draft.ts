/* ---------------------------------------------------------------------------
   THE ANIMAL BEING DESCRIBED — one draft for the steps of Accueil's
   panel (`AnimalCreation`), and the address the care journey carries.

   The answers are one unsaved draft in this browser (`nidz.draft.need-animal`,
   like every form since Audit 1.3.1): going Back, reloading, closing the app
   or leaving to change the language keeps every answer and the step, and
   nothing becomes an animal until the last step saves it.
   ------------------------------------------------------------------------ */

import type { CarePanelStep } from "@/data/booking-animal";
import { useContext } from "react";
import { PanelFlow } from "@/components/shared/panel-flow";
import { useLocation } from "react-router-dom";

import { validOtherCategory } from "@/data/animal-catalogue";
import { getKind } from "@/data/animal-kinds";
import { restoreVaccination, type Vaccination } from "@/data/health";
import { NEED_TAGS, clampAge, emptyPet, restorePhoto, type NeedTag, type Pet, type PetAge } from "@/data/pets";
import { isPetCategory, type PetCategory } from "@/data/types";
import { useFormDraft } from "@/hooks/use-form-draft";

export const ANIMAL_DRAFT_SCOPE = "need-animal";

export type AnimalDraft = {
  category: string;
  otherCategory: string;
  /** "" not answered · "listed" · "other" (own words) · "unknown" (Je ne sais pas) */
  kindMode: string;
  kindId: string;
  kindOther: string;
  name: string;
  sex: string;
  panelStep: number;
  panelKind: boolean;
  /** "" not answered · "known" · "estimated" · "unknown" */
  ageMode: string;
  ageYears: number;
  ageMonths: number;
  photo: string;
  /** "" not answered · "yes" · "no" — two answers, none chosen in advance. */
  rabies: string;
  otherVaccines: string;
  vaccineIds: string[];
  needTags: string[];
  notes: string;
  /** "" not answered · "nothing" (Rien à signaler) · "declared" */
  needs: string;
};

export const EMPTY_ANIMAL_DRAFT: AnimalDraft = {
  category: "",
  otherCategory: "",
  kindMode: "",
  kindId: "",
  kindOther: "",
  name: "",
  sex: "",
  panelStep: 1,
  panelKind: false,
  ageMode: "",
  ageYears: 0,
  ageMonths: 0,
  photo: "",
  rabies: "",
  otherVaccines: "",
  vaccineIds: [],
  needTags: [],
  notes: "",
  needs: "",
};

export function useAnimalDraft() {
  return useFormDraft<AnimalDraft>(ANIMAL_DRAFT_SCOPE, () => ({ ...EMPTY_ANIMAL_DRAFT }));
}

export function draftCategory(draft: AnimalDraft): PetCategory | null {
  return isPetCategory(draft.category) ? draft.category : null;
}

/** The animal step is answered: a category, and « Autre » named. */
export function categoryAnswered(draft: AnimalDraft): boolean {
  const category = draftCategory(draft);
  if (!category) return false;
  return category !== "other" || validOtherCategory(draft.otherCategory);
}

export function draftAge(draft: AnimalDraft): PetAge | null {
  if (draft.ageMode === "unknown") return { status: "unknown" };
  if (draft.ageMode !== "known" && draft.ageMode !== "estimated") return null;
  if (draft.ageYears < 0 || draft.ageMonths < 0) return null;
  return clampAge({ status: draft.ageMode, years: draft.ageYears, months: draft.ageMonths });
}

/** The vaccination answers so far, read for the chosen species only. */
export function draftVaccination(draft: AnimalDraft, species: PetCategory): Vaccination {
  return restoreVaccination({ rabies: draft.rabies, others: draft.otherVaccines, otherIds: draft.vaccineIds }, species);
}

export function draftNeedTags(draft: AnimalDraft): NeedTag[] {
  return NEED_TAGS.filter((tag) => draft.needTags.includes(tag));
}

/** The finished draft as a new animal — always a NEW id, so nothing saved can
    be overwritten from here. */
export function petFromDraft(draft: AnimalDraft, id: string): Pet | null {
  const category = draftCategory(draft);
  if (!category || !categoryAnswered(draft) || !draft.name.trim()) return null;
  const base = emptyPet(id, category);
  const listed = draft.kindMode === "listed" ? getKind(draft.kindId, category) : null;
  const photo = restorePhoto(draft.photo);
  return {
    ...base,
    sex: draft.sex === "female" || draft.sex === "male" ? draft.sex : "unknown",
    name: draft.name.trim().slice(0, 40),
    otherCategory: category === "other" ? draft.otherCategory.trim() : "",
    kindId: listed?.id ?? null,
    kindOther: draft.kindMode === "other" ? draft.kindOther.trim().slice(0, 40) : "",
    ageInfo: draftAge(draft),
    vaccination: draftVaccination(draft, category),
    needTags: draft.needs === "nothing" ? [] : draftNeedTags(draft),
    notes: draft.needs === "declared" ? draft.notes.trim() : "",
    needsStatus: draft.needs === "nothing" ? "nothing" : null,
    ...(photo ? { photoUrl: photo } : {}),
  };
}

/* ------------------------------------------------------------ the journey */

export type NeedFlow = {
  /** An existing animal the care journey is for (Mes animaux › « Trouver un
      pet-sitter » / « Publier une demande »). */
  petId: string | null;
  /** The method chosen from that card, to put first. */
  intent: "search" | "publish" | null;
  /** The query string to carry from step to step. */
  search: string;
};

export function useNeedFlow(): NeedFlow & { panel: React.ContextType<typeof PanelFlow> } {
  const panel = useContext(PanelFlow);
  const location = useLocation();
  const search = panel?.search ?? location.search;
  const params = new URLSearchParams(search);
  const intent = params.get("intent");
  return {
    panel,
    petId: params.get("pet"),
    intent: intent === "search" || intent === "publish" ? intent : null,
    search,
  };
}

/** Another step of the open journey, carrying its query; My animals without one. */
export function stepPath(step: CarePanelStep | "pet", search: string): string {
  const params = new URLSearchParams(search);
  if (step === "pet" || !params.get("animal")) return "/";
  params.set("panel", step);
  return `/?${params}`;
}

import type { TFunction } from "i18next";

import { asksRabies, vaccinationView, type VaccineState } from "@/data/health";
import type { Pet, SharedPet } from "@/data/pets";
import { toISODate, today } from "@/utils/dates";

/** "Rage : vacciné" — one state in one phrase, never the word « vérifié ». */
export const vaccineLine = (pet: Pet | SharedPet, kind: "rabies" | "others", state: VaccineState, t: TFunction) =>
  t(`vaccination.state.${kind === "others" && !asksRabies(pet.species) ? "any" : kind}.${state}`);

/** The animal's vaccination in one short sentence (the owner's own sheet). */
export function vaccinationSummary(pet: Pet | SharedPet, t: TFunction): string | undefined {
  const view = vaccinationView(pet, toISODate(today()));
  const parts = [
    view.rabies && view.rabies !== "unknown" ? vaccineLine(pet, "rabies", view.rabies, t) : null,
    view.others && view.others !== "unknown" ? vaccineLine(pet, "others", view.others, t) : null,
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : undefined;
}

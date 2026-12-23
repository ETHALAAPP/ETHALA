import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { categoryText } from "@/components/request/pet-facts";
import { serviceFits } from "@/data/animal-catalogue";
import { fitReasons, type Compatibility } from "@/data/compatibility";
import { petFit, type SearchCriteria } from "@/data/criteria";
import type { Pet } from "@/data/pets";
import type { SitterProfile } from "@/data/types";
import { useAppLocale } from "@/hooks/use-locale";
import { useDemo } from "@/state/demo/context";
import { isolate } from "@/utils/format";

const KIND_REASONS: readonly string[] = ["otherCategory", "kindNotGiven", "kindFreeText"];

/** The inline and deep-linked forms must agree on which pets can be sent. */
export function useRequestPets(sitter: SitterProfile | null, criteria: SearchCriteria, urlPetId: string | null, inline = false) {
  const { state } = useDemo();
  const { t } = useTranslation();
  const lng = useAppLocale();
  const sitterName = isolate(sitter?.publicName ?? "");
  /* Every animal the owner has, each judged against THIS sitter. Incompatible
     ones are shown with the reason rather than hidden: an owner with a cat
     looking at a dogs-only sitter has learned something, and an animal that
     silently vanished from the list would look like lost data. */
  const candidates = useMemo(
    () => (sitter ? state.pets.map((pet) => ({ pet, fit: petFit(pet, sitter, criteria.care) })) : []),
    [sitter, state.pets, criteria.care],
  );
  const allowed = (pet: Pet) => !criteria.care || serviceFits(pet.species, criteria.care);
  const selectable = candidates.filter((c) => c.fit.level !== "incompatible" && allowed(c.pet));
  /* What may be chosen FOR the owner, as opposed to by them: an animal this
     sitter can take AND of the species the owner was searching for. Youcef
     takes cats, but an owner who arrived from a dog search did not ask about
     their cat, and pre-selecting it would send the wrong animal. */
  const preselectable = selectable.filter((c) => !criteria.species || c.pet.species === criteria.species);
  /* Only an animal this sitter could take may be selected, from ANY source —
     a hand-off or a URL pointing at a cat for a dogs-only sitter is dropped,
     and the cat stays visible in the list, disabled, with its reason. A
     selected-but-impossible row would look chosen while saying it cannot be
     sent. */
  const exists = (id: string | null | undefined): id is string =>
    Boolean(id) && selectable.some((c) => c.pet.id === id);

  const draft = sitter && state.requestDraft?.sitterId === sitter.id ? state.requestDraft : null;

  /* Which animal, in order of how explicitly it was chosen:
       1. the one just added or edited from this request (the hand-off);
       2. the one named in this URL;
       3. the one the owner picked in the need flow — only if this sitter can
          take it and it is the species being searched for, so a cat chosen for
          another search never lands in a request about a dog;
       4. the owner's only animal that qualifies on the same two counts.
   */
  // Keep an explicit inline choice even when it becomes unavailable. Never
  // silently replace it with a different pet when the owner changes service.
  const handoff = preselectable.find(c => c.pet.id === draft?.petHandoff)?.pet.id;
  const resolvedPetId = inline && urlPetId ? (exists(urlPetId) ? urlPetId : null) :
    (exists(draft?.petHandoff) ? draft?.petHandoff : null) ??
    (exists(urlPetId) ? urlPetId : null) ??
    (state.need.petId && preselectable.some((c) => c.pet.id === state.need.petId) ? state.need.petId : null) ??
    (preselectable.length === 1 ? preselectable[0].pet.id : null);
  const selected = candidates.find((c) => c.pet.id === resolvedPetId) ?? null;

  const fitMessage = (fit: Compatibility, pet: Pet): string | null => {
    if (!allowed(pet)) return t("booking.wrongService");
    if (fit.level === "confirmed") return null;
    if (fit.level === "incompatible") {
      if (fit.reason === "category") return t("request.review.fitCategory", { sitter: sitterName, animal: categoryText(pet, t).toLocaleLowerCase(lng) });
      if (fit.reason === "kind") return t("request.review.fitKind", { sitter: sitterName, name: isolate(pet.name) });
      return `${fitReasons(fit).map((reason) => t(`compat.owner.incompatible.${reason}`)).join(". ")}.`;
    }
    /* What only the kind of animal leaves open names the animal; the rest is
       what this sitter asks for or has not said, in the shared words. */
    return fitReasons(fit)
      .map((reason) =>
        KIND_REASONS.includes(reason)
          ? t(`request.review.fitUnknown.${reason}`, { sitter: sitterName, name: isolate(pet.name) })
          : `${t(`compat.owner.unknown.${reason}`)}.`,
      )
      .join(" ");
  };

  return { candidates, draft, resolvedPetId, selected, fitMessage, allowed, handoff };
}

/* ---------------------------------------------------------------------------
   COMPATIBILITY — can THIS animal be put in front of THIS sitter? (Nidz 1.7)

   Replaces the dog-size model. Three answers, never two:

     confirmed     the sitter accepts the category, and either accepts every
                   breed / species of it or listed exactly this one;
     unknown       ETHALA cannot tell from the data — the owner's « Autre »
                   animal, a breed the owner did not give (or gave in their own
                   words) when the sitter accepts only some, a sitter's own
                   free-text entry. Shown as « à confirmer », and the owner and
                   the sitter are invited to clarify. Never shown as a match;
     incompatible  the category is not accepted, or the sitter listed the
                   breeds they take and this listed breed is not one of them.

   The kind of animal is the first question, not the only one. When a real
   animal is given (`AnimalRef.pet`), what its owner declared is read against
   what the sitter declared: situations they do not take, restrictions, health
   requirements, the animals already at home. The kinds above come first; then
   anything refused makes the pair incompatible, and anything the two
   declarations leave open is « à confirmer » with its reason in words.

   Rabies is apart. For dogs and cats the vaccination is a legal matter, not a
   preference: an animal declared not vaccinated is never offered, whatever
   the sitter requires or does not require. One too young to be vaccinated is
   « à confirmer ».

   What compatibility is NOT. It is never a statement about behaviour, health
   or safety: a breed predicts none of those, and no surface may present
   « confirmed » as more than « this sitter says they take this kind of
   animal ». The sitter's declared limits and the owner's declared needs are
   always shown next to it, because they are free text no rule can read.

   Free text never matches automatically (§19.2). « Berger kabyle » typed by
   an owner and « berger kabyle » typed by a sitter are probably the same dog,
   and probably is exactly what « unknown » is for.
   ------------------------------------------------------------------------ */

import { classificationOf } from "./animal-catalogue";
import { getKind } from "./animal-kinds";
import { ANTIPARASITIC_DAYS, asksAntiparasitic, healthOf, rabiesForbidsCare, tooYoungForRabies, vaccinationConcerns, vaccinationView } from "./health";
import type { Declared, NeedTag, Pet, SharedPet } from "./pets";
import { RESTRICTIONS, type CareType, type KindAcceptance, type PetCategory, type Restriction, type SitterProfile, type Species } from "./types";
import { addDays, fromISODate, toISODate, today } from "@/utils/dates";

/** The animal as matching sees it — a saved pet, a search, a published
    request all reduce to this. */
export type AnimalRef = {
  species: PetCategory;
  /** A listed kind, or null. */
  kindId: string | null;
  /** The owner's own words for the breed, when they typed one. */
  kindOther?: string;
  /** The animal itself, once there is one: a bare search has none, and is
      then judged on the kind of animal alone. */
  pet?: Pet | SharedPet;
};

export type Compatibility =
  | { level: "confirmed"; scope: "category" | "kind" }
  | { level: "unknown"; reason: UnknownReason; also?: UnknownReason[] }
  | { level: "incompatible"; reason: IncompatibleReason; also?: IncompatibleReason[] };

export type UnknownReason =
  | "otherCategory"
  | "kindNotGiven"
  | "kindFreeText"
  | "rabiesUnknown"
  | "rabiesOverdue"
  | "tooYoungForRabies"
  | "complementary"
  | "proof"
  | "antiparasitic"
  | "treatment"
  | "reactive"
  | "disability"
  | "needs"
  | "diet"
  | "residents";
export type IncompatibleReason =
  | "category"
  | "kind"
  | "rabies"
  | "complementary"
  | "treatment"
  | "reactive"
  | "disability"
  | "needs"
  | "young"
  | "senior"
  | "unneutered"
  | "unsociable"
  | "escapeRisk"
  | "residents";

/** Every reason of a result, the main one first. */
export function fitReasons(c: Compatibility): string[] {
  return c.level === "confirmed" ? [] : [c.reason, ...(c.also ?? [])];
}

/** How a sitter accepts one category, or null when they do not accept it. A
    category with no recorded preference — every pre-1.7 profile — is taken
    whole, which is what « j'accepte les chiens » said. */
export function acceptanceOf(sitter: Pick<SitterProfile, "acceptedSpecies" | "acceptedKinds">, species: Species): KindAcceptance | null {
  if (!sitter.acceptedSpecies.includes(species)) return null;
  const entry = sitter.acceptedKinds?.[species];
  if (!entry || entry.mode !== "some" || !classificationOf(species)) return { mode: "all" };
  return entry;
}

/** The restrictions that can be read against an owner's answers, for the
    animals a sitter accepts. A restriction no question answers would be a
    promise the matching cannot keep: those are written in the sitter's words. */
export function restrictionsFor(species: readonly Species[]): Restriction[] {
  const social = species.includes("dog") || species.includes("cat");
  const escapes = species.some((s) => s === "cat" || s === "bird" || s === "parrot");
  return RESTRICTIONS.filter((r) => (r === "escapeRisk" ? escapes : social));
}

/** The parts of a sitter profile a match is decided on. */
export type FitProfile = Pick<
  SitterProfile,
  "acceptedSpecies" | "acceptedKinds" | "accepts" | "restrictions" | "sanitary" | "housing" | "care"
>;

const unknown = (reasons: UnknownReason[]): Compatibility => {
  const [reason, ...also] = reasons;
  return { level: "unknown", reason, ...(also.length ? { also } : {}) };
};

/**
 * @param careType the service asked for, when there is one: the animals living
 *   at the sitter's home only matter to an animal that stays there.
 */
export function compatibility(
  sitter: FitProfile,
  animal: AnimalRef,
  careType: CareType | null = null,
  todayISO: string = toISODate(today()),
): Compatibility {
  const kind = kindFit(sitter, animal);
  if (kind.level === "incompatible" || !animal.pet) return kind;
  const { refused, open } = petReasons(sitter, animal.pet, careType, todayISO);
  if (refused.length > 0) {
    const [reason, ...also] = refused;
    return { level: "incompatible", reason, ...(also.length ? { also } : {}) };
  }
  const reasons = [...(kind.level === "unknown" ? [kind.reason] : []), ...open];
  return reasons.length > 0 ? unknown(reasons) : kind;
}

const YOUNG_UNTIL_MONTHS = 12;
/** From this age, in years, a dog or a cat is senior. Other species live too
    differently for one number: nothing is claimed about them. */
const SENIOR_FROM_YEARS: Partial<Record<PetCategory, number>> = { dog: 8, cat: 11 };

function petReasons(
  sitter: FitProfile,
  pet: Pet | SharedPet,
  careType: CareType | null,
  todayISO: string,
): { refused: IncompatibleReason[]; open: UnknownReason[] } {
  const refused: IncompatibleReason[] = [];
  const open: UnknownReason[] = [];
  /** Refused by a « no », left open by silence. */
  const ask = (accepts: Declared, reason: IncompatibleReason & UnknownReason) => {
    if (accepts === "no") refused.push(reason);
    else if (accepts === "unknown") open.push(reason);
  };

  const age = pet.ageInfo && pet.ageInfo.status !== "unknown" ? pet.ageInfo : null;
  const months = age && age.years * 12 + age.months;

  /* Health, the legal part first. */
  const vaccines = vaccinationView(pet, todayISO);
  const health = healthOf(pet);
  if (vaccines.rabies === "no") {
    if (rabiesForbidsCare(pet)) refused.push("rabies");
    else if (tooYoungForRabies(pet)) open.push("tooYoungForRabies");
  } else if (vaccines.rabies === "overdue") open.push("rabiesOverdue");
  else if (vaccines.rabies === "unknown") open.push("rabiesUnknown");

  const { sanitary, accepts, restrictions } = sitter;
  if (sanitary.complementaryVaccines === "yes" && vaccines.others !== null) {
    if (vaccines.others === "no") refused.push("complementary");
    else if (vaccines.others !== "yes") open.push("complementary");
  }
  /* A document is never read by ETHALA: with one, the sitter still looks. */
  if (sanitary.vaccineProof === "yes" && vaccinationConcerns(pet.species) && !health.hasDocument) open.push("proof");
  if (sanitary.antiparasitic === "yes" && asksAntiparasitic(pet.species)) {
    const last = health.antiparasiticOn;
    if (!last || toISODate(addDays(fromISODate(last), ANTIPARASITIC_DAYS)) < todayISO) open.push("antiparasitic");
  }

  /* What the animal needs, against what the sitter takes today. */
  if (health.treatment === "yes") ask(accepts.oralMedication, "treatment");
  const has = (tag: NeedTag) => pet.needTags.includes(tag);
  if (has("reactive") || has("anxious")) ask(accepts.reactiveAnimals, "reactive");
  if (has("disability")) ask(accepts.disability, "disability");
  if (has("allergy") || has("specialDiet")) {
    ask(accepts.specialNeeds, "needs");
    if (sitter.care.feeding === "limited") open.push("diet");
  }
  /* An age refuses only when it was given as known, and only where the sitter
     said no: being young or old is not something to « confirm ». */
  if (age?.status === "known" && months !== null) {
    if (months < YOUNG_UNTIL_MONTHS && accepts.puppiesKittens === "no") refused.push("young");
    const senior = SENIOR_FROM_YEARS[pet.species];
    if (senior && age.years >= senior && accepts.seniors === "no") refused.push("senior");
  }

  /* Restrictions that the owner's answers can meet. */
  const d = pet.details;
  if (restrictions.includes("unneutered") && "neutered" in d && d.neutered === "no") refused.push("unneutered");
  if (restrictions.includes("escapeRisk") && "escapeRisk" in d && d.escapeRisk === "yes") refused.push("escapeRisk");
  if (restrictions.includes("unsociable") && ((pet.species === "dog" && pet.details.goodWithDogs === "no") || (pet.species === "cat" && pet.details.goodWithCats === "no")))
    refused.push("unsociable");

  /* The animals already there, for one that stays at the sitter's home. */
  if (careType === "boarding" && "goodWithDogs" in d) {
    const lives = (species: Species) => sitter.housing.residentPets.some((r) => r.species === species);
    if ((lives("dog") && d.goodWithDogs === "no") || (lives("cat") && d.goodWithCats === "no")) {
      if (sitter.housing.canSeparateAnimals === "no") refused.push("residents");
      else open.push("residents");
    }
  }
  return { refused, open };
}

function kindFit(sitter: FitProfile, animal: AnimalRef): Compatibility {
  if (animal.species === "other") return { level: "unknown", reason: "otherCategory" };
  const acceptance = acceptanceOf(sitter, animal.species);
  if (!acceptance) return { level: "incompatible", reason: "category" };
  if (acceptance.mode === "all") return { level: "confirmed", scope: "category" };

  const listed = getKind(animal.kindId, animal.species);
  if (listed) {
    if (acceptance.ids.includes(listed.id)) return { level: "confirmed", scope: "kind" };
    /* The sitter also wrote names of their own: one of them might be this
       breed under another spelling. ETHALA cannot tell, so it does not claim
       either way. */
    return acceptance.others.length > 0
      ? { level: "unknown", reason: "kindFreeText" }
      : { level: "incompatible", reason: "kind" };
  }
  if (animal.kindOther?.trim()) return { level: "unknown", reason: "kindFreeText" };
  return { level: "unknown", reason: "kindNotGiven" };
}

/** Order: what is confirmed before what is to be confirmed. */
export function compatibilityRank(c: Compatibility): number {
  return c.level === "confirmed" ? 0 : c.level === "unknown" ? 1 : 2;
}

/** A sitter's acceptance, cleaned: listed ids that belong to the category,
    others trimmed, de-duplicated and bounded. Used by the builder and by
    storage restore, so the two cannot keep different shapes. */
export function normalizeAcceptance(species: Species, value: unknown): KindAcceptance | null {
  if (typeof value !== "object" || value === null) return null;
  const raw = value as Record<string, unknown>;
  if (raw.mode === "all") return { mode: "all" };
  if (raw.mode !== "some") return null;
  const ids = Array.isArray(raw.ids)
    ? [...new Set(raw.ids.filter((id): id is string => typeof id === "string" && getKind(id, species) !== null))]
    : [];
  const others = Array.isArray(raw.others)
    ? [
        ...new Set(
          raw.others
            .filter((o): o is string => typeof o === "string")
            .map((o) => o.trim().slice(0, 40))
            .filter(Boolean),
        ),
      ].slice(0, 10)
    : [];
  return { mode: "some", ids, others };
}

/** « Certaines races uniquement » with nothing chosen is not an answer yet:
    it would exclude every animal of the category. */
export function acceptanceComplete(acceptance: KindAcceptance | undefined): boolean {
  return !acceptance || acceptance.mode === "all" || acceptance.ids.length + acceptance.others.length > 0;
}

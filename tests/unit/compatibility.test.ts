/* Pre-beta — an animal's real sheet against what a sitter declared: situations,
   restrictions, health requirements, the animals already at home. */
import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { compatibility, fitReasons, type FitProfile } from "@/data/compatibility";
import type { Pet } from "@/data/pets";
import type { CareType, SitterProfile } from "@/data/types";
import { completePet, publishableProfile } from "./fixtures";

const TODAY = "2030-06-01";
const YES = Object.fromEntries(
  ["puppiesKittens", "seniors", "oralMedication", "specialNeeds", "reactiveAnimals", "disability"].map((k) => [k, "yes"]),
) as SitterProfile["accepts"];
const base = publishableProfile("s", { acceptedSpecies: ["dog", "cat", "bird", "rabbit"], accepts: YES });
const sitter = (patch: Partial<SitterProfile> = {}): FitProfile => ({ ...base, ...patch });
const fit = (s: FitProfile, pet: Pet, care: CareType | null = null) =>
  compatibility(s, { species: pet.species, kindId: pet.kindId, kindOther: pet.kindOther, pet }, care, TODAY);
const health = (patch: Partial<Pet["health"]>): Pet["health"] => ({ entries: [], documents: [], antiparasiticOn: null, ...patch });
const rabies = (dueOn: string) => [{ id: "e", vaccine: "rabies" as const, otherName: "", givenOn: "2029-01-01", dueOn }];

describe("rabies is not a preference", () => {
  test("declared not vaccinated: a dog or a cat is never offered, whatever the sitter requires", () => {
    for (const species of ["dog", "cat"] as const) {
      const pet = completePet("p", species, { vaccination: { rabies: "no", others: "no", otherIds: [] } });
      assert.deepEqual(fit(sitter(), pet), { level: "incompatible", reason: "rabies" });
    }
  });
  test("too young to be vaccinated, not answered, or overdue: to confirm, never a mismatch", () => {
    const vaccination = { rabies: "no", others: "no", otherIds: [] } as Pet["vaccination"];
    const kitten = completePet("p", "cat", { vaccination, ageInfo: { status: "known", years: 0, months: 2 } as Pet["ageInfo"] });
    assert.deepEqual(fit(sitter(), kitten), { level: "unknown", reason: "tooYoungForRabies" });
    const silent = completePet("p", "dog", { vaccination: { rabies: "unknown", others: "unknown", otherIds: [] } });
    assert.deepEqual(fit(sitter(), silent), { level: "unknown", reason: "rabiesUnknown" });
    const late = completePet("p", "dog", { health: health({ entries: rabies("2030-01-01") }) });
    assert.deepEqual(fit(sitter(), late), { level: "unknown", reason: "rabiesOverdue" });
    assert.equal(fit(sitter(), completePet("p", "dog", { health: health({ entries: rabies("2031-01-01") }) })).level, "confirmed");
  });
  test("no vaccine question for a species it does not concern", () => {
    assert.equal(fit(sitter(), completePet("p", "bird")).level, "confirmed");
  });
});

describe("the sitter's health requirements", () => {
  const require = (patch: Partial<SitterProfile["sanitary"]>) =>
    sitter({ sanitary: { complementaryVaccines: "no", vaccineProof: "no", antiparasitic: "no", ...patch } });
  test("complementary vaccines", () => {
    const s = require({ complementaryVaccines: "yes" });
    assert.deepEqual(fit(s, completePet("p", "dog")), { level: "incompatible", reason: "complementary" });
    assert.equal(fit(s, completePet("p", "dog", { vaccination: { rabies: "yes", others: "yes", otherIds: ["parvovirus"] } })).level, "confirmed");
  });
  test("proof and antiparasitic treatment are to confirm, not refusals", () => {
    const s = require({ vaccineProof: "yes", antiparasitic: "yes" });
    assert.deepEqual(fitReasons(fit(s, completePet("p", "dog"))), ["proof", "antiparasitic"]);
    const documents = [{ id: "d", name: "", type: "image/jpeg" as const, dataUrl: "data:image/jpeg;base64,AAAA", addedAt: "" }];
    assert.equal(fit(s, completePet("p", "dog", { health: health({ documents, antiparasiticOn: "2030-05-01" }) })).level, "confirmed");
    assert.deepEqual(fitReasons(fit(s, completePet("p", "dog", { health: health({ documents, antiparasiticOn: "2030-01-01" }) }))), ["antiparasitic"]);
  });
});

describe("needs, situations and restrictions", () => {
  test("a declined situation refuses, an unanswered one is to confirm, a taken one matches", () => {
    const treated = completePet("p", "dog");
    treated.care = { ...treated.care, treatment: "yes", medication: "Un comprimé" };
    const accepts = (v: "yes" | "no" | "unknown") => sitter({ accepts: { ...YES, oralMedication: v } });
    assert.equal(fit(accepts("yes"), treated).level, "confirmed");
    assert.deepEqual(fit(accepts("no"), treated), { level: "incompatible", reason: "treatment" });
    assert.deepEqual(fit(accepts("unknown"), treated), { level: "unknown", reason: "treatment" });
  });
  test("several refusals are all given", () => {
    const pet = completePet("p", "dog", { needTags: ["reactive", "disability"] });
    const s = sitter({ accepts: { ...YES, reactiveAnimals: "no", disability: "no" } });
    assert.deepEqual(fitReasons(fit(s, pet)), ["reactive", "disability"]);
  });
  test("a restriction reads the owner's answer, and silence is not one", () => {
    const pet = completePet("p", "dog");
    const s = sitter({ restrictions: ["unneutered"] });
    assert.equal(fit(s, pet).level, "confirmed");
    if (pet.species === "dog") pet.details = { ...pet.details, neutered: "no" };
    assert.deepEqual(fit(s, pet), { level: "incompatible", reason: "unneutered" });
  });
  test("animals at the sitter's home count for boarding only", () => {
    const pet = completePet("p", "cat");
    if (pet.species === "cat") pet.details = { ...pet.details, goodWithDogs: "no" };
    const withDog = (canSeparateAnimals: "yes" | "no") =>
      sitter({ housing: { ...base.housing, residentPets: [{ species: "dog" } as SitterProfile["housing"]["residentPets"][number]], canSeparateAnimals } });
    assert.equal(fit(withDog("no"), pet, "atOwner").level, "confirmed");
    assert.deepEqual(fit(withDog("no"), pet, "boarding"), { level: "incompatible", reason: "residents" });
    assert.deepEqual(fit(withDog("yes"), pet, "boarding"), { level: "unknown", reason: "residents" });
  });
  test("free text never decides", () => {
    const pet = completePet("p", "dog", { notes: "Très agressif, sous traitement" });
    assert.equal(fit(sitter({ accepts: { ...YES, reactiveAnimals: "no", oralMedication: "no" } }), pet).level, "confirmed");
  });
});

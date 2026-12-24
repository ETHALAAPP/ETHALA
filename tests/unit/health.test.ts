/* Pre-beta — vaccination declaration, « Carnet de santé », and who reads the
   private details, when. */
import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { careAccess, privateCareFor, sharedProofFor } from "@/data/care-access";
import {
  EMPTY_HEALTH,
  EMPTY_VACCINATION,
  complementaryVaccines,
  entryOverdue,
  entryValid,
  rabiesForbidsCare,
  restoreHealth,
  restoreVaccination,
  vaccinationAnswered,
  vaccinationConcerns,
  vaccinationView,
  type HealthRecord,
  type VaccineEntry,
} from "@/data/health";
import { careConfirmable, emptyPet, forSharing, publishGaps, publishable, requestGaps, restorePet } from "@/data/pets";
import type { CareRequest } from "@/data/types";
import { INITIAL_STATE, reducer, stateFromRaw, type DemoState } from "@/state/demo/reducer";
import { completePet } from "./fixtures";

const TODAY = "2030-06-01";
const entry = (patch: Partial<VaccineEntry> = {}): VaccineEntry => ({ id: "e1", vaccine: "rabies", otherName: "", givenOn: "2029-05-01", dueOn: "2030-05-01", ...patch });

describe("the declaration", () => {
  test("dogs and cats answer two questions; naming a vaccine is part of « yes »", () => {
    assert.equal(vaccinationAnswered("dog", EMPTY_VACCINATION), false);
    assert.equal(vaccinationAnswered("dog", { rabies: "yes", others: "unknown", otherIds: [] }), false);
    assert.equal(vaccinationAnswered("dog", { rabies: "yes", others: "yes", otherIds: [] }), false);
    assert.equal(vaccinationAnswered("dog", { rabies: "yes", others: "yes", otherIds: ["unspecified"] }), true);
    assert.equal(vaccinationAnswered("cat", { rabies: "no", others: "no", otherIds: [] }), true);
  });
  test("other species are asked only what concerns them", () => {
    assert.ok(complementaryVaccines("rabbit").includes("myxomatosis"));
    assert.equal(vaccinationConcerns("bird"), false);
    assert.equal(vaccinationAnswered("bird", EMPTY_VACCINATION), true);
  });
  test("an animal saved before the question has no status made up for it", () => {
    const old = { ...emptyPet("p", "dog"), name: "Rex" } as Record<string, unknown>;
    delete old.vaccination;
    delete old.health;
    const pet = restorePet(old)!;
    assert.deepEqual(pet.vaccination, EMPTY_VACCINATION);
    assert.deepEqual(pet.health, EMPTY_HEALTH);
    assert.ok(publishGaps(pet).includes("vaccination"));
  });
  test("storage: another species' vaccine is dropped", () => {
    assert.deepEqual(restoreVaccination({ rabies: "yes", others: "yes", otherIds: ["felv", "parvovirus", 3] }, "dog").otherIds, ["parvovirus"]);
  });
});

describe("the record", () => {
  test("an entry needs a name and coherent dates", () => {
    assert.equal(entryValid(entry(), TODAY), true);
    assert.equal(entryValid(entry({ givenOn: "2031-01-01", dueOn: null }), TODAY), false);
    assert.equal(entryValid(entry({ dueOn: "2029-01-01" }), TODAY), false);
    assert.equal(entryValid(entry({ vaccine: "other", otherName: " " }), TODAY), false);
  });
  test("a passed reminder shows, unless the vaccine was given again", () => {
    const again = entry({ id: "e2", givenOn: "2030-05-02", dueOn: "2031-05-02" });
    assert.equal(entryOverdue([entry()], entry(), TODAY), true);
    assert.equal(entryOverdue([entry(), again], entry(), TODAY), false);
    const pet = completePet("p", "dog", { health: { ...EMPTY_HEALTH, entries: [entry()] } });
    assert.equal(vaccinationView(pet, TODAY).rabies, "overdue");
    assert.equal(vaccinationView({ ...pet, health: { ...EMPTY_HEALTH, entries: [entry(), again] } }, TODAY).rabies, "yes");
    assert.equal(vaccinationView(forSharing(pet), TODAY).rabies, "overdue", "the sitter's copy says the same");
  });
  test("saving the record answers the question, and never touches the rest of the sheet", () => {
    const pet = completePet("p", "cat", { vaccination: EMPTY_VACCINATION, notes: "Timide" });
    let s: DemoState = { ...INITIAL_STATE, pets: [pet] };
    const health: HealthRecord = { ...EMPTY_HEALTH, entries: [entry(), entry({ id: "e2", vaccine: "felv" })] };
    s = reducer(s, { type: "saveHealth", petId: "p", health });
    assert.deepEqual(s.pets[0].vaccination, { rabies: "yes", others: "yes", otherIds: ["felv"] });
    assert.equal(s.pets[0].notes, "Timide");
    /* The sheet's form holds an older copy of the record: it is not written back. */
    s = reducer(s, { type: "savePet", pet: { ...pet, name: "Mina" } });
    assert.equal(s.pets[0].name, "Mina");
    assert.equal(s.pets[0].health.entries.length, 2);
  });
  test("a file that is neither an image nor a PDF is dropped from storage", () => {
    const doc = (type: string, dataUrl: string) => ({ id: type, name: "x", type, dataUrl, addedAt: "" });
    const read = restoreHealth({ documents: [doc("text/html", "data:text/html;base64,AAAA"), doc("application/pdf", "data:application/pdf;base64,AAAA"), doc("image/png", "javascript:1")] }, "dog");
    assert.deepEqual(read.documents.map((d) => d.type), ["application/pdf"]);
  });
});

const request = (pet = completePet("p", "dog"), patch: Partial<CareRequest> = {}): CareRequest => ({
  id: "r1", createdAt: "2026-01-01T00:00:00Z", sitterId: "amina-b", pet: forSharing(pet), careType: "atOwner",
  dates: { start: "2030-05-30", end: "2030-06-02" }, communeCode: null, ownerName: "Lina K.", displayedRate: null,
  status: "pending", respondedAt: null, ...patch,
});

describe("confidentiality", () => {
  test("the copy a sitter reads before confirming holds neither the details nor the documents", () => {
    const pet = completePet("p", "dog", {
      health: { ...EMPTY_HEALTH, entries: [entry({ dueOn: null })], documents: [{ id: "d", name: "carnet.pdf", type: "application/pdf", dataUrl: "data:application/pdf;base64,AAAA", addedAt: "" }] },
    });
    pet.care = { ...pet.care, treatment: "yes", medication: "SECRET-DOSE", hasVet: "yes", vet: "SECRET-VET", emergencyContact: "SECRET-PHONE", feeding: "SECRET-FOOD" };
    const text = JSON.stringify(forSharing(pet));
    assert.equal(/SECRET|base64|carnet\.pdf/.test(text), false);
    assert.equal(forSharing(pet).shared.treatment, "yes", "that a treatment is needed is said");
    assert.equal(forSharing(pet).shared.hasDocument, true);
  });
  test("open from the confirmation to the last day; closed after it, on completion and on cancellation", () => {
    const pets = [completePet("p", "dog")];
    const at = (patch: Partial<CareRequest>, day = TODAY) => careAccess(request(pets[0], patch), day);
    assert.equal(at({}), "before");
    assert.equal(at({ status: "accepted" }), "open");
    assert.equal(at({ status: "accepted" }, "2030-06-02"), "open");
    assert.equal(at({ status: "accepted" }, "2030-06-03"), "closed");
    assert.equal(at({ status: "cancelled" }), "closed");
    assert.equal(at({ status: "declined" }), "closed");
    assert.ok(privateCareFor(pets, "p", request(pets[0], { status: "accepted" }), TODAY)?.care.feeding);
    assert.equal(privateCareFor(pets, "p", request(pets[0]), TODAY), null);
    assert.equal(privateCareFor([], "p", request(pets[0], { status: "accepted" }), TODAY), null);
  });
  test("nothing private is written into the request, even once accepted", () => {
    const pet = completePet("p", "dog");
    let s: DemoState = { ...INITIAL_STATE, pets: [pet] };
    s = reducer(s, { type: "addRequest", request: request(pet, { dates: { start: "2035-01-01", end: "2035-01-02" } }) });
    s = reducer(s, { type: "respondToRequest", id: "r1", status: "accepted" });
    assert.equal(s.requests[0].status, "accepted");
    assert.equal(/0550 00 00 00/.test(JSON.stringify(s.requests)), false);
  });
});

describe("what is asked, and when", () => {
  test("creation asks the vaccination; publishing the treatment too; confirming all of it", () => {
    const pet = { ...completePet("p", "dog"), care: emptyPet("x", "dog").care };
    assert.deepEqual(publishGaps(pet), ["treatment"]);
    assert.deepEqual(requestGaps(pet), ["feeding", "treatment", "vet", "emergency"]);
    assert.deepEqual(requestGaps(completePet("p", "dog")), [], "« aucun traitement » and « pas de vétérinaire » are answers");
  });
  test("an incomplete animal cannot be sent nor its request accepted; correcting it reaches the waiting copy", () => {
    const pet = { ...completePet("p", "dog"), vaccination: EMPTY_VACCINATION };
    const dates = { start: "2035-01-01", end: "2035-01-02" };
    const s0: DemoState = { ...INITIAL_STATE, pets: [pet] };
    assert.equal(reducer(s0, { type: "addRequest", request: request(pet, { dates }) }), s0);
    const old: DemoState = { ...s0, requests: [request(pet, { dates })] };
    assert.equal(reducer(old, { type: "respondToRequest", id: "r1", status: "accepted" }), old);
    assert.equal(reducer(old, { type: "respondToRequest", id: "r1", status: "declined" }).requests[0].status, "declined");
    const fixed = reducer(old, { type: "savePet", pet: { ...pet, vaccination: { rabies: "yes", others: "no", otherIds: [] } } });
    assert.equal(fixed.requests[0].pet.vaccination.rabies, "yes");
    assert.equal(reducer(fixed, { type: "respondToRequest", id: "r1", status: "accepted" }).requests[0].status, "accepted");
  });
  test("an answered care stays complete after a reload", () => {
    const s = stateFromRaw(JSON.stringify({ version: 7, entered: true, pets: [completePet("p", "dog")] }));
    assert.deepEqual(requestGaps(s.pets[0]), []);
  });
});

describe("rabies is a legal matter for dogs and cats", () => {
  const no = { rabies: "no", others: "no", otherIds: [] } as const;
  const animal = (species: "dog" | "cat" | "ferret", patch = {}) => completePet("p1", species, { vaccination: { ...no, otherIds: [] }, ...patch });
  const age = (months: number) => ({ ageInfo: { status: "known", years: 0, months } as const });
  test("an animal declared not vaccinated is neither published nor confirmed", () => {
    for (const species of ["dog", "cat"] as const) {
      const pet = animal(species);
      assert.equal(rabiesForbidsCare(pet), true);
      assert.equal(publishable([pet], "p1"), false);
      assert.equal(careConfirmable([pet], "p1"), false);
    }
  });
  test("too young to be vaccinated, or a species the rule does not cover, stays possible", () => {
    assert.equal(rabiesForbidsCare(animal("dog", age(2))), false);
    assert.equal(rabiesForbidsCare(animal("dog", age(3))), true);
    assert.equal(careConfirmable([animal("ferret")], "p1"), true);
  });
  test("a request already sent cannot be accepted once the owner answers no", () => {
    const pet = completePet("p1", "dog");
    const request = {
      id: "r1", createdAt: "2030-01-01T00:00:00.000Z", sitterId: "sitter-local", pet: forSharing(pet), careType: "boarding",
      dates: { start: "2099-06-01", end: "2099-06-03" }, communeCode: null, ownerName: "Lina K.", displayedRate: null, status: "pending", respondedAt: null,
    } as CareRequest;
    const sent = { ...INITIAL_STATE, pets: [pet], requests: [request] } as DemoState;
    assert.equal(reducer(sent, { type: "respondToRequest", id: "r1", status: "accepted" }).requests[0].status, "accepted");
    const corrected = reducer(sent, { type: "savePet", pet: { ...pet, vaccination: { ...no, otherIds: [] } } });
    assert.equal(corrected.requests[0].pet.vaccination.rabies, "no");
    assert.equal(reducer(corrected, { type: "respondToRequest", id: "r1", status: "accepted" }), corrected);
  });
});

describe("one proof, shared before the confirmation", () => {
  const doc = (id: string) => ({ id, name: `${id}.pdf`, type: "application/pdf" as const, dataUrl: "data:application/pdf;base64,AAAA", addedAt: "" });
  const withDocs = () => completePet("p", "dog", { health: { ...EMPTY_HEALTH, documents: [doc("vaccin"), doc("autre")] } });
  const future = { dates: { start: "2035-01-01", end: "2035-01-02" } };

  test("only the chosen document, only while the decision is open", () => {
    const pets = [withDocs()];
    assert.equal(sharedProofFor(pets, "p", "vaccin", true)?.id, "vaccin");
    assert.equal(sharedProofFor(pets, "p", "vaccin", false), null, "a decided request ends the share");
    assert.equal(sharedProofFor(pets, "p", undefined, true), null, "nothing shared, nothing shown");
    assert.equal(sharedProofFor(pets, "p", "gone", true), null, "a document removed from the record ends the share");
  });

  test("the owner shares with a sitter who requires a proof, never with another", () => {
    const pet = withDocs();
    let s: DemoState = { ...INITIAL_STATE, pets: [pet] };
    s = reducer(s, { type: "addRequest", request: request(pet, { ...future, id: "asks", sitterId: "nadia-l" }) });
    s = reducer(s, { type: "addRequest", request: request(pet, { ...future, id: "free", sitterId: "amina-b" }) });
    s = reducer(s, { type: "shareProof", target: "request", id: "asks", documentId: "vaccin" });
    s = reducer(s, { type: "shareProof", target: "request", id: "free", documentId: "vaccin" });
    assert.equal(s.requests.find((r) => r.id === "asks")?.sharedProofId, "vaccin");
    assert.equal(s.requests.find((r) => r.id === "free")?.sharedProofId, undefined);
    assert.equal(/base64|vaccin\.pdf/.test(JSON.stringify(s.requests)), false, "an id, never a copy");
    s = reducer(s, { type: "shareProof", target: "request", id: "asks", documentId: "not-in-record" });
    assert.equal(s.requests.find((r) => r.id === "asks")?.sharedProofId, "vaccin", "a document outside the record is refused");
    s = reducer(s, { type: "shareProof", target: "request", id: "asks", documentId: null });
    assert.equal(s.requests.find((r) => r.id === "asks")?.sharedProofId, undefined);
  });

  test("a decided request can no longer be shared with", () => {
    const pet = withDocs();
    let s: DemoState = { ...INITIAL_STATE, pets: [pet] };
    s = reducer(s, { type: "addRequest", request: request(pet, { ...future, sitterId: "nadia-l", status: "declined" }) });
    s = reducer(s, { type: "shareProof", target: "request", id: "r1", documentId: "vaccin" });
    assert.equal(s.requests[0].sharedProofId, undefined);
  });
});

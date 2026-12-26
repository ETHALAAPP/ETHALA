import { describe, test } from "node:test";
import { forSharing } from "@/data/pets";
import { completePet } from "./fixtures";
import assert from "node:assert/strict";

import { carePath } from "@/data/booking-animal";
import { bookingPath, restoreRequestDraft } from "@/data/request-draft";
import { INITIAL_STATE, reducer } from "@/state/demo/reducer";
import type { CareRequest } from "@/data/types";

/* Updated in ETHALA 2.0: a request is prepared on the sitter's profile only. */
describe("the address of a request in preparation", () => {
  const stepOf = (path: string) => new URL(path, "http://ethala.local").searchParams.get("booking");
  test("it is the sitter's own profile, whatever their id holds", () => {
    assert.equal(bookingPath("amina-b").split("?")[0], "/sitters/amina-b");
    assert.equal(bookingPath("a/b").split("?")[0], "/sitters/a%2Fb");
  });
  test("it opens on the first question still without an answer", () => {
    assert.equal(stepOf(bookingPath("a")), "when");
    assert.equal(stepOf(bookingPath("a", "care=walk&from=2030-01-02")), "when");
    assert.equal(stepOf(bookingPath("a", "care=walk&from=2030-01-02&to=2030-01-02")), "pet");
    assert.equal(stepOf(bookingPath("a", "care=walk&from=2030-01-02&to=2030-01-02&pet=p1")), "review");
  });
  test("a step already named is kept, an unknown one is not", () => {
    assert.equal(stepOf(bookingPath("a", "booking=pet")), "pet");
    assert.equal(stepOf(bookingPath("a", "booking=pay")), "when");
  });
  test("every other answer is carried", () => {
    assert.equal(bookingPath("a", "care=walk&commune=hydra"), "/sitters/a?care=walk&commune=hydra&booking=when");
  });
});

/* Added in ETHALA 2.0: an animal and its care journey open in Mes animaux. */
describe("the address of a care journey", () => {
  test("it names the animal, the way chosen and the step", () => {
    assert.equal(carePath("p1", "publish", "care"), "/?pet=p1&intent=publish&animal=p1&panel=care");
    assert.equal(carePath("p1", null, "location"), "/?pet=p1&intent=search&animal=p1&panel=location");
  });
});

describe("request draft (persistence)", () => {
  test("touching with the same URL returns the same state object", () => {
    const once = reducer(INITIAL_STATE, { type: "touchRequestDraft", sitterId: "amina-b", search: "care=walk" });
    const twice = reducer(once, { type: "touchRequestDraft", sitterId: "amina-b", search: "care=walk" });
    assert.equal(twice, once);
    assert.equal(once.requestDraft?.sitterId, "amina-b");
  });
  test("the pet hand-off is consumed once", () => {
    let s = reducer(INITIAL_STATE, { type: "handoffPet", sitterId: "amina-b", search: "", petId: "p1" });
    assert.equal(s.requestDraft?.petHandoff, "p1");
    s = reducer(s, { type: "consumePetHandoff" });
    assert.equal(s.requestDraft?.petHandoff, null);
    assert.equal(s.requestDraft?.sitterId, "amina-b");
  });
  test("sending clears the draft for that sitter only", () => {
    /* Updated in pre-beta: only a complete animal of the owner's can be sent. */
    const pet = completePet("p", "dog");
    const s = reducer({ ...INITIAL_STATE, pets: [pet] }, { type: "touchRequestDraft", sitterId: "amina-b", search: "" });
    const other = { id: "r", sitterId: "youcef-h", pet: forSharing(pet) } as CareRequest;
    assert.ok(reducer(s, { type: "addRequest", request: other }).requestDraft);
    const same = { id: "r2", sitterId: "amina-b", pet: forSharing(pet) } as CareRequest;
    assert.equal(reducer(s, { type: "addRequest", request: same }).requestDraft, null);
  });
  test("a stored draft is restored only if whole", () => {
    assert.equal(restoreRequestDraft({ sitterId: "", search: "" }), null);
    assert.equal(restoreRequestDraft({ sitterId: "a", search: 3 }), null);
    assert.equal(restoreRequestDraft("x"), null);
    assert.equal(restoreRequestDraft({ sitterId: "a", search: "care=walk" })?.petHandoff, null);
  });
});

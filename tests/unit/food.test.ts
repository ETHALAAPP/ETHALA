import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { legacyFoodProvided } from "@/data/care-conditions";
import { getDemoSitter } from "@/data/demo-sitters";
import { FOOD_LABEL_KEY, foodOffer } from "@/data/food";
import type { SitterProfile } from "@/data/types";

/* ETHALA 1.5 (Gate B) — the food icon on a map cartouche, a list row and the
   profile reads ONE three-state answer. « Non renseigné » is never drawn as
   « non fournie ». */

const base = (): SitterProfile => {
  const sitter = getDemoSitter("amina-b");
  assert.ok(sitter, "the demo sitter exists");
  return sitter;
};

const withFood = (foodProvided: boolean | null | undefined, feeding: SitterProfile["care"]["feeding"]): SitterProfile => {
  const sitter = base();
  return { ...sitter, foodProvided, care: { ...sitter.care, feeding } };
};

describe("foodOffer", () => {
  test("the sitter's own declaration wins", () => {
    assert.equal(foodOffer(withFood(true, "limited")), "provided");
    assert.equal(foodOffer(withFood(false, "dietAndSchedule")), "notProvided");
  });

  /* Updated in pre-beta: food is asked once. A plan stored before answers the
     question when the profile is read; « care.feeding » is now the routine. */
  test("a feeding plan stored before the one question still answers it", () => {
    assert.equal(legacyFoodProvided("sitterProvides"), true);
    assert.equal(legacyFoodProvided("ownerFoodOwnRoutine"), false);
    assert.equal(legacyFoodProvided(undefined), null);
    assert.equal(foodOffer(withFood(null, "dietAndSchedule")), "unspecified", "the routine says nothing about who provides");
  });

  test("nothing declared is « non renseigné », never « non fournie »", () => {
    assert.equal(foodOffer(withFood(undefined, null)), "unspecified");
    assert.equal(foodOffer(withFood(null, null)), "unspecified");
  });

  test("each state has its own existing label", () => {
    assert.deepEqual(FOOD_LABEL_KEY, {
      provided: "ethala14.food.provided",
      notProvided: "ethala14.food.notProvided",
      unspecified: "ethala14.food.unspecified",
    });
  });
});
